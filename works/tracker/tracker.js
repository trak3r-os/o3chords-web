// The o3 instruments for the Tracker hardware in the page: the firmware's app, its 800x480 screen, its 48 pad LEDs and its sound,
// compiled to WebAssembly from the same code as on the unit (o3-sdk's headless simulator, see tools/tracker-player).
//
// Load it with <script defer src="player/tracker.js"></script>, then, in a click (with no await before it in the handler, or an
// iPhone no longer counts it as one):
//
//   const t = await Tracker.create({wasm: "player/o3-303.wasm", audio: true});
//     wasm        the app: o3-303.wasm, o3-voc03er.wasm or o3-sdk.wasm (the URL is relative to the page)
//     audio       false: no sound and no AudioContext, for a still (the unit's time then runs only for a moment after a press)
//     volume      0..1, default 0.8
//     onprogress  called with 0..1 while the file arrives
//   It throws when the browser cannot do it (needs Worker, AudioWorklet, WebAssembly SIMD and https or localhost).
//
//   t.addEventListener("frame", e => e.detail)
//     {pixels: Uint8ClampedArray, RGBA 800x480, for new ImageData(pixels, 800, 480), leds: Uint8Array(48), 0..255 per pad},
//     only when something changed, at most 25 a second. Pad 0 is the top left one, row by row, 12 to a row.
//     The first one is dispatched right after create() resolves; t.frame always holds the latest.
//   t.addEventListener("error", e => e.detail)     a message; the player has stopped
//   t.press(name), t.release(name), t.tap(name, ms = 60)
//     the button names of the simulator's scenarios; t.buttons lists them. An unknown name throws.
//   t.padDown(n), t.padUp(n), t.tapPad(n, ms = 150)      n = 0..47
//   t.turn(detents)                                      the encoder, + clockwise
//   t.input(Float32Array, mono 44100 Hz)   o3-voc03er only: what its line and microphone input hear, looped. null: silence
//   await t.microphone(stream)             o3-voc03er only: a live input. Without a stream it asks for the microphone itself
//                                          (which an iPhone needs); t.microphone(false) stops it
//   t.running   a promise: resolves once the AudioContext runs (at once with audio: false)
//   t.context, t.output (a GainNode connected to context.destination), t.volume
//   t.stats     {underruns, queuedMs, targetMs, loadPercent (of real time, the sound and the screen, on this computer)}
//   t.stop()
//
// How it runs: a Worker holds the WebAssembly module and renders ahead in small pieces, an AudioWorklet plays them from a short
// queue (60 ms to start with, more if it runs dry) and asks for the next ones. The unit's clock is the sound card's. No
// SharedArrayBuffer, so no special headers: it works on GitHub Pages. This one file is the page's script, the Worker's and the
// AudioWorklet's.
"use strict";

(() => {
  const RATE = 44100;           // the engine's rate
  const WIDTH = 800, HEIGHT = 480, PADS = 48;
  const CHUNK = 256;            // frames rendered at a time (5.8 ms)
  const TARGET = 2646;          // frames of queue to begin with (60 ms)
  const TARGET_MAX = 5292;      // and at most (120 ms)
  const FRAME_MS = 55;          // a picture every 55 ms at the soonest (18 a second), later on a slow computer

  // ---- the module (the Worker, and test.mjs in node) ------------------------------------------------------------------------------

  class Core {
    static async load(bytes) {
      let memory;
      const view = () => new DataView(memory.buffer);
      let line = "";
      const wasi = {
        fd_close: () => 0,
        fd_seek: () => 70,
        fd_prestat_get: () => 8,        // no directories
        fd_prestat_dir_name: () => 8,
        clock_time_get: (id, precision, result) => {
          view().setBigUint64(result, BigInt(Math.round(performance.now() * 1e6)), true);
          return 0;
        },
        fd_write: (fd, iovs, count, written) => {
          let total = 0;
          for (let i = 0; i < count; ++i) {
            const at = view().getUint32(iovs + 8 * i, true), length = view().getUint32(iovs + 8 * i + 4, true);
            for (const c of new Uint8Array(memory.buffer, at, length)) {
              if (c === 10) { console.warn(line); line = ""; }
              else line += String.fromCharCode(c);
            }
            total += length;
          }
          view().setUint32(written, total, true);
          return 0;
        },
        proc_exit: code => { throw new Error(`the module stopped (${code})`); }
      };
      const {instance} = await WebAssembly.instantiate(bytes, {wasi_snapshot_preview1: wasi});
      const x = instance.exports;
      memory = x.memory;
      x._initialize();
      if (!x.create()) throw new Error("the app did not start");
      return new Core(x);
    }

    constructor(x) {
      this.x = x;
      this.buttons = [];
      for (let id = 0; id < x.buttonCount(); ++id) this.buttons.push(this.string(x.buttonName(id)));
      this.hasInput = x.hasInput() !== 0;
      this.drawn = -1e9;          // when the last picture was taken, ms of the unit
      this.every = FRAME_MS;
    }

    // Takes a picture when one is due at the unit's time `clock`: 0 nothing new, else bit 0 the screen, bit 1 the LEDs.
    // Rasterising is most of the work, so the slower it is here, the rarer: a quarter of the time at the most or so.
    picture(clock) {
      if (clock - this.drawn < this.every) return 0;
      const t = performance.now();
      const changed = this.x.update();
      if (!changed) return 0;
      this.drawn = clock;
      if (changed & 1) this.every = Math.min(200, Math.max(FRAME_MS, 3.5 * (performance.now() - t)));
      return changed;
    }

    string(at) {
      const bytes = new Uint8Array(this.x.memory.buffer, at);
      let text = "";
      for (let i = 0; bytes[i]; ++i) text += String.fromCharCode(bytes[i]);
      return text;
    }

    id(name) {
      const id = this.buttons.indexOf(String(name).toLowerCase());
      if (id < 0) throw new Error(`No button "${name}"`);
      return id;
    }

    // Takes n frames (at most 4096), letting the unit's time pass as far as that needs.
    pull(n, left = new Float32Array(n), right = new Float32Array(n), at = 0) {
      this.x.pull(n);
      left.set(new Float32Array(this.x.memory.buffer, this.x.left(), n), at);
      right.set(new Float32Array(this.x.memory.buffer, this.x.right(), n), at);
      return {left, right};
    }

    // Time passes and nobody listens.
    advance(ms) {
      this.x.run(ms);
      for (let n; (n = this.x.available()) > 0;) this.x.pull(n);
    }

    pixels() { return new Uint8ClampedArray(this.x.memory.buffer, this.x.pixels(), WIDTH * HEIGHT * 4); }
    leds() { return new Uint8Array(this.x.memory.buffer, this.x.leds(), PADS); }

    input(samples) {
      const at = this.x.inputBuffer(samples ? samples.length : 0);
      if (samples) new Float32Array(this.x.memory.buffer, at, samples.length).set(samples);
      this.x.inputCommit();
    }
    mic(samples) {
      const at = this.x.micBuffer(samples.length);
      new Float32Array(this.x.memory.buffer, at, samples.length).set(samples);
      this.x.micCommit();
    }
    micStop() { this.x.micStop(); }
  }

  // ---- the Worker: the unit ------------------------------------------------------------------------------------------------------

  function workerMain() {
    let core = null, port = null;
    let clock = 0;                // the unit's time in ms, as far as this Worker has moved it
    let load = 0, busy = 0, made = 0;
    let timer = 0, awake = 0, last = 0;
    const later = [];             // releases to come: {at (ms of the unit), run}
    const down = new Map();       // what is held: key -> when it went down
    const waiting = [];           // messages that came before the module

    const due = () => {
      while (later.length && later[0].at <= clock) later.shift().run();
    };
    const after = (ms, run) => {
      const at = clock + ms;
      let i = later.length;
      while (i > 0 && later[i - 1].at > at) --i;
      later.splice(i, 0, {at, run});
    };

    function picture() {
      const changed = core.picture(clock);
      if (!changed) return;
      const message = {frame: true, leds: core.leds().slice(), load};
      const transfer = [message.leds.buffer];
      if (changed & 1) {
        message.pixels = core.pixels().slice();
        transfer.push(message.pixels.buffer);
      }
      self.postMessage(message, transfer);
    }

    // The sound card asks for n frames more.
    function supply(n) {
      while (n > 0) {
        const size = Math.min(CHUNK, n);
        n -= size;
        due();
        const t = performance.now();
        const {left, right} = core.pull(size);
        clock += size * 1000 / RATE;
        port.postMessage({left, right}, [left.buffer, right.buffer]);
        picture();
        busy += performance.now() - t;
        made += size;
        if (made >= RATE) {
          load = Math.round(100 * busy / (made * 1000 / RATE));
          busy = made = 0;
        }
      }
    }

    // Without sound: the unit's time follows the wall clock while something is held or was just touched.
    function wake() {
      awake = performance.now() + 2500;
      if (timer) return;
      last = performance.now();
      timer = setInterval(() => {
        const now = performance.now(), ms = Math.min(100, Math.floor(now - last));
        last += ms;
        for (let i = 0; i < ms; i += 5) {
          due();
          core.advance(5);
          clock += 5;
        }
        picture();
        if (now > awake && !down.size && !later.length) {
          core.drawn = -1e9;    // the last picture is the one that stays
          picture();
          clearInterval(timer);
          timer = 0;
        }
      }, 20);
    }

    function set(key, on, send) {
      if (on) {
        down.set(key, clock);
        send(1);
        return;
      }
      // The unit must see it down for a moment, however short the click was.
      const since = down.get(key);
      const release = () => { down.delete(key); send(0); };
      if (since !== undefined && clock - since < 25) after(25 - (clock - since), release);
      else release();
    }

    function handle(m) {
      if (m.button !== undefined) set("b" + m.button, m.down, on => core.x.button(m.button, on));
      else if (m.pad !== undefined) set("p" + m.pad, m.down, on => core.x.pad(m.pad, on));
      else if (m.turn !== undefined) core.x.turn(m.turn);
      else if (m.tap) {
        const [kind, id] = m.tap;
        const key = kind[0] + id;
        down.set(key, clock);
        core.x[kind](id, 1);
        after(m.ms, () => { down.delete(key); core.x[kind](id, 0); });
      }
      else if (m.input !== undefined) core.input(m.input);
      else if (m.micStop) core.micStop();
      else return;
      if (!port) wake();
    }

    async function start({wasm, audio}) {
      core = await Core.load(wasm);
      if (audio) {
        port = audio;
        port.onmessage = ({data}) => {
          try {
            if (data.want) supply(data.want);
            else if (data.mic) core.mic(data.mic);
          } catch (error) {
            self.postMessage({error: String(error && error.message || error)});
            port.onmessage = null;
          }
        };
      }
      core.advance(500);          // past the first screen
      clock += 500;
      core.x.update();
      const message = {ready: true, buttons: core.buttons, hasInput: core.hasInput, pixels: core.pixels().slice(), leds: core.leds().slice()};
      self.postMessage(message, [message.pixels.buffer, message.leds.buffer]);
      for (const m of waiting.splice(0)) handle(m);
    }

    self.onmessage = ({data}) => {
      const fail = error => self.postMessage({error: String(error && error.message || error)});
      try {
        if (data.start) start(data.start).catch(fail);
        else if (!core) waiting.push(data);
        else handle(data);
      } catch (error) { fail(error); }
    };
  }

  // ---- the AudioWorklet: the sound card's end of the queue -------------------------------------------------------------------------

  function workletMain() {
    const SIZE = 16384, TAPS = 16, PHASES = 128;

    // A windowed sinc: from the engine's rate to the card's (and, for a microphone, back).
    function table(step) {
      const cut = Math.min(1, 1 / step) * 0.94, rows = [];
      for (let p = 0; p <= PHASES; ++p) {
        const row = new Float32Array(TAPS);
        let sum = 0;
        for (let t = 0; t < TAPS; ++t) {
          const x = t - (TAPS / 2 - 1) - p / PHASES, w = x / (TAPS / 2);
          const window = w <= -1 || w >= 1 ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * w) + 0.08 * Math.cos(2 * Math.PI * w);
          const a = Math.PI * x * cut;
          row[t] = (Math.abs(a) < 1e-9 ? 1 : Math.sin(a) / a) * window;
          sum += row[t];
        }
        for (let t = 0; t < TAPS; ++t) row[t] /= sum;
        rows.push(row);
      }
      return rows;
    }

    class Player extends AudioWorkletProcessor {
      constructor() {
        super();
        this.left = new Float32Array(SIZE);
        this.right = new Float32Array(SIZE);
        this.read = 0;              // a position in the ring, fractional when the rates differ
        this.write = 0;
        this.fill = 0;              // frames queued
        this.asked = 0;             // asked for and not yet here
        this.target = TARGET;
        this.underruns = 0;
        this.primed = false;
        this.alive = true;
        this.step = RATE / sampleRate;
        this.table = this.step === 1 ? null : table(this.step);
        this.micStep = sampleRate / RATE;
        this.micAt = 0;
        this.micLast = 0;
        this.micOut = [];
        this.blocks = 0;
        this.unit = null;
        this.port.onmessage = ({data}) => {
          if (data.unit) {
            this.unit = data.unit;
            this.unit.onmessage = ({data}) => this.receive(data);
          } else if (data === "stop") this.alive = false;
        };
      }

      receive({left, right}) {
        const n = left.length;
        this.asked = Math.max(0, this.asked - n);
        if (this.fill + n > SIZE) return;
        for (let i = 0; i < n; ++i) {
          this.left[this.write] = left[i];
          this.right[this.write] = right[i];
          this.write = (this.write + 1) % SIZE;
        }
        this.fill += n;
      }

      // The microphone at the card's rate to mono 44100 for the unit.
      listen(input) {
        for (; this.micAt < input.length; this.micAt += this.micStep) {
          const i = Math.floor(this.micAt), f = this.micAt - i;
          const a = i > 0 ? input[i - 1] : this.micLast;
          this.micOut.push(a + (input[i] - a) * f);
        }
        this.micAt -= input.length;
        this.micLast = input[input.length - 1];
        if (this.micOut.length >= CHUNK) {
          const mic = Float32Array.from(this.micOut);
          this.micOut.length = 0;
          this.unit.postMessage({mic}, [mic.buffer]);
        }
      }

      process(inputs, outputs) {
        if (!this.alive) return false;
        if (!this.unit) return true;
        const [l, r] = outputs[0], n = l.length;
        if (inputs[0] && inputs[0][0]) this.listen(inputs[0][0]);

        if (!this.primed && this.fill >= this.target - CHUNK) this.primed = true;
        if (this.primed) {
          const need = this.table ? Math.ceil(n * this.step) + TAPS + 1 : n;
          if (this.fill < need) {
            ++this.underruns;
            this.primed = false;
            this.target = Math.min(TARGET_MAX, this.target + 2 * CHUNK);
          } else if (!this.table) {
            for (let i = 0; i < n; ++i) {
              l[i] = this.left[this.read];
              r[i] = this.right[this.read];
              this.read = (this.read + 1) % SIZE;
            }
            this.fill -= n;
          } else {
            for (let i = 0; i < n; ++i) {
              const first = Math.floor(this.read), phase = (this.read - first) * PHASES, p = Math.floor(phase), mix = phase - p;
              const a = this.table[p], b = this.table[p + 1];
              let x = 0, y = 0;
              for (let t = 0; t < TAPS; ++t) {
                const c = a[t] + mix * (b[t] - a[t]), at = (first + t) % SIZE;
                x += c * this.left[at];
                y += c * this.right[at];
              }
              l[i] = x;
              r[i] = y;
              const next = this.read + this.step;
              this.fill -= Math.floor(next) - first;
              this.read = next % SIZE;
            }
          }
        }

        const short = this.target - this.fill - this.asked;
        if (short >= CHUNK) {
          const want = short - short % CHUNK;
          this.asked += want;
          this.unit.postMessage({want});
        }
        if (++this.blocks % 64 === 0)
          this.port.postMessage({underruns: this.underruns, queuedMs: 1000 * this.fill / RATE, targetMs: 1000 * this.target / RATE});
        return true;
      }
    }
    registerProcessor("tracker-player", Player);
  }

  // ---- the page -------------------------------------------------------------------------------------------------------------------

  function pageMain() {
    const script = document.currentScript ? document.currentScript.src : new URL("player/tracker.js", document.baseURI).href;
    const modules = new WeakMap(); // AudioContext -> the promise of its worklet

    // Asks for the sound at every touch, click and key until it is there, and again when a call or the lock screen took it away.
    class Waker {
      #context; #events = ["pointerup", "touchend", "click", "keydown"];
      constructor(context) {
        this.#context = context;
        this.running = new Promise(resolve => {
          const look = () => { if (context.state === "running") { context.removeEventListener("statechange", look); resolve(); } };
          context.addEventListener("statechange", look);
          look();
        });
        for (const type of this.#events) addEventListener(type, this.ask, {capture: true, passive: true});
        this.ask();
      }
      ask = () => { if (this.#context.state !== "running" && this.#context.state !== "closed") this.#context.resume().catch(() => {}); };
      stop() { for (const type of this.#events) removeEventListener(type, this.ask, {capture: true}); }
    }

    const clamp = (v, low, high) => Math.min(high, Math.max(low, Number(v) || 0));

    async function fetchFile(url, onprogress) {
      const answer = await fetch(url);
      if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
      if (!onprogress || !answer.body) return answer.arrayBuffer();
      const total = Number(answer.headers.get("content-length")) || 1e6;
      const parts = [], reader = answer.body.getReader();
      let length = 0;
      for (let r; !(r = await reader.read()).done;) {
        parts.push(r.value);
        onprogress(Math.min(0.95, (length += r.value.length) / total));
      }
      const all = new Uint8Array(length);
      let at = 0;
      for (const part of parts) { all.set(part, at); at += part.length; }
      return all.buffer;
    }

    class Tracker extends EventTarget {
      static async create({wasm = new URL("o3-303.wasm", script).href, audio = true, volume = 0.8, onprogress} = {}) {
        const t = new Tracker();
        let waker = null;
        try {
          if (audio) {
            // Otherwise an iPhone with its ring switch off plays nothing.
            if (navigator.audioSession) navigator.audioSession.type = "playback";
            let context;
            try { context = new AudioContext({sampleRate: RATE, latencyHint: "interactive"}); }
            catch { context = new AudioContext(); }
            t.context = context;
            if (!context.audioWorklet) throw new Error("This browser has no AudioWorklet, or the page is not served over https.");
            waker = new Waker(context); // now, while the click still counts
            t.#waker = waker;
            t.running = waker.running;
          }
          await t.#start(new URL(wasm, document.baseURI).href, clamp(volume, 0, 1), onprogress);
          return t;
        } catch (error) {
          t.stop();
          throw error;
        }
      }

      #worker; #node; #waker; #volume = 0.8; #pixels; #stopped = false; #mic = null; #micRequest = 0;

      constructor() {
        super();
        this.context = null;
        this.output = null;
        this.running = Promise.resolve();
        this.frame = null;
        this.buttons = [];
        this.hasInput = false;
        this.stats = {underruns: 0, queuedMs: 0, targetMs: 0, loadPercent: 0};
      }

      async #start(url, volume, onprogress) {
        const context = this.context;
        this.#worker = new Worker(script);
        let channel = null, module = null;
        if (context) {
          module = modules.get(context);
          if (!module) modules.set(context, module = context.audioWorklet.addModule(script));
        }
        const [bytes] = await Promise.all([fetchFile(url, onprogress), module]);
        if (context) {
          channel = new MessageChannel();
          this.#node = new AudioWorkletNode(context, "tracker-player",
            {numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], channelCount: 1, channelCountMode: "explicit"});
          this.output = context.createGain();
          this.output.gain.value = this.#volume = volume;
          this.#node.connect(this.output).connect(context.destination);
          this.#node.port.onmessage = ({data}) => Object.assign(this.stats, data);
          this.#node.onprocessorerror = () => this.#fail("The audio worklet has stopped.");
        }
        await new Promise((resolve, reject) => {
          this.#worker.onerror = e => { reject(new Error(e.message || "The worker did not start.")); this.#fail(e.message); };
          this.#worker.onmessage = ({data}) => {
            if (data.error) { reject(new Error(data.error)); this.#fail(data.error); }
            else if (data.ready) {
              this.buttons = data.buttons;
              this.hasInput = data.hasInput;
              this.#receive(data);
              resolve();
            } else this.#receive(data);
          };
          this.#worker.postMessage({start: {wasm: bytes, audio: channel && channel.port1}},
            channel ? [bytes, channel.port1] : [bytes]);
          if (channel) this.#node.port.postMessage({unit: channel.port2}, [channel.port2]);
        });
        if (onprogress) onprogress(1);
        // For whoever adds a listener right after create().
        setTimeout(() => { if (!this.#stopped) this.#emit(); }, 0);
      }

      #receive({pixels, leds, load}) {
        if (pixels) this.#pixels = pixels;
        if (load !== undefined) this.stats.loadPercent = load;
        this.frame = {pixels: this.#pixels, leds};
        this.#emit();
      }
      #emit() { this.dispatchEvent(new CustomEvent("frame", {detail: this.frame})); }
      #fail(message) {
        if (this.#stopped) return;
        this.dispatchEvent(new CustomEvent("error", {detail: message}));
        this.stop();
      }
      #send(message, transfer) { if (!this.#stopped) this.#worker.postMessage(message, transfer || []); }

      #id(name) {
        const id = this.buttons.indexOf(String(name).toLowerCase());
        if (id < 0) throw new Error(`No button "${name}"`);
        return id;
      }
      #pad(n) {
        if (!Number.isInteger(n) || n < 0 || n >= PADS) throw new Error(`No pad ${n}`);
        return n;
      }

      press(name) { this.#send({button: this.#id(name), down: true}); }
      release(name) { this.#send({button: this.#id(name), down: false}); }
      tap(name, ms = 60) { this.#send({tap: ["button", this.#id(name)], ms: clamp(ms, 1, 60000)}); }
      padDown(n) { this.#send({pad: this.#pad(n), down: true}); }
      padUp(n) { this.#send({pad: this.#pad(n), down: false}); }
      tapPad(n, ms = 150) { this.#send({tap: ["pad", this.#pad(n)], ms: clamp(ms, 1, 60000)}); }
      turn(detents = 1) { if (Math.trunc(detents)) this.#send({turn: Math.trunc(detents)}); }

      input(samples) {
        if (!this.hasInput) throw new Error("This app has no audio input.");
        const copy = samples ? Float32Array.from(samples) : null;
        this.#send({input: copy}, copy ? [copy.buffer] : []);
      }

      async microphone(stream) {
        if (!this.hasInput) throw new Error("This app has no audio input.");
        if (!this.context) throw new Error("The microphone needs audio: true.");
        const request = ++this.#micRequest;
        if (this.#mic) {
          this.#mic.source.disconnect();
          if (this.#mic.own) for (const track of this.#mic.stream.getTracks()) track.stop();
          this.#mic = null;
          this.#send({micStop: true});
          if (navigator.audioSession) navigator.audioSession.type = "playback";
        }
        if (stream === false) return;
        const own = !stream;
        if (own) {
          if (navigator.audioSession) navigator.audioSession.type = "play-and-record";
          stream = await navigator.mediaDevices.getUserMedia(
            {audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}});
        }
        const drop = () => { if (own) for (const track of stream.getTracks()) track.stop(); };
        if (request !== this.#micRequest || this.#stopped) return drop();
        try {
          const source = this.context.createMediaStreamSource(stream);
          source.connect(this.#node);
          this.#mic = {source, stream, own};
        } catch (error) {
          drop();
          throw error;
        }
      }

      get volume() { return this.#volume; }
      set volume(v) {
        this.#volume = clamp(v, 0, 1);
        if (this.output) this.output.gain.setTargetAtTime(this.#volume, this.context.currentTime, 0.015);
      }

      stop() {
        if (this.#stopped) return Promise.resolve();
        this.#stopped = true;
        ++this.#micRequest;
        if (this.#mic) {
          this.#mic.source.disconnect();
          if (this.#mic.own) for (const track of this.#mic.stream.getTracks()) track.stop();
          this.#mic = null;
        }
        if (this.#worker) this.#worker.terminate();
        if (this.#node) {
          this.#node.port.postMessage("stop");
          this.#node.disconnect();
          this.output.disconnect();
        }
        if (this.#waker) this.#waker.stop();
        return this.context ? this.context.close().catch(() => {}) : Promise.resolve();
      }
    }

    window.Tracker = Tracker;
  }

  if (typeof registerProcessor === "function") workletMain();
  else if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) workerMain();
  else if (typeof document !== "undefined") pageMain();
  else globalThis.TrackerCore = Core; // node: test.mjs
})();
