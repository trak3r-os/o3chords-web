// ZERO-OS in the page: the firmware's 36 engines, its 2132 presets and its
// panel, compiled to WebAssembly and running in an AudioWorklet. The sound and
// the 128x64 picture come from the same code as on the Pi Zero.
// Built from zero-synth by tools/zero-player/build.sh; licences in LICENSES.txt.
//
// Load it with <script defer src="player/zero.js"></script>, then, in a click:
//
//   const zero = await Zero.create({base: "player/"});
//     base        folder of these files (default: where zero.js is)
//     context     an AudioContext of yours, any sample rate. Without it one is
//                 made at 44100 Hz, the rate of the engines, or at the rate of
//                 the sound card where that is refused; then the player converts.
//     volume      0..1, default 0.8
//     onprogress  called with 0..1 while the files arrive (about 0.7 MB on a
//                 server that compresses, 2.3 MB otherwise)
//   Outside a click create() works too, but nothing sounds or moves until the
//   next touch, click or key on the page: the player asks for the sound at each
//   one while it is off. It throws when the browser cannot do it (needs
//   AudioWorklet and WebAssembly SIMD, and https or localhost).
//
//   zero.engines    [{id, name, family, tagline, voices, presets: [{name, category}]}],
//                   both lists in the order of the panel
//   zero.output     the last AudioNode, connected to context.destination
//   zero.volume     0..1
//   zero.running    a promise that resolves once the browser lets it sound. A
//                   phone allows that when a finger is lifted, not when it lands
//   zero.context, zero.resume(), zero.suspend(), zero.close()
//
//   zero.note(n, velocity)    MIDI note; velocity 0..1 (or 2..127), 0 releases
//   zero.bend(-1..1), zero.sustain(true or false), zero.panic()
//   zero.macro(1..4, 0..1)    the engine's four macros, sent as CC 21-24
//   zero.control(cc, 0..127)  any other controller
//
//   zero.turn(detents)        the knob: + is clockwise, "next" and "more"
//   zero.push(), zero.hold(), zero.doublePush()
//     Two push() calls within 0.3 s are a double push as well. As on the unit,
//     the first touch during the boot picture only ends it, and hold() on Home
//     changes the picture of the scope.
//   zero.home()               back to Home, from any screen
//   zero.load(engineId, preset)  goes Home and loads: an index in the list above,
//                             a preset's name, or nothing for the start sound
//   zero.random()             opens RANDOM and rolls the die
//
//   zero.addEventListener("frame", e => e.detail)
//     Uint8Array(1024) whenever the picture changed, at most 25 a second. Layout
//     of the SSD1306: 8 rows of 128 bytes, a byte is 8 pixels down, bit 0 on top.
//   zero.addEventListener("state", e => e.detail)
//     up to 12 times a second, only when something changed:
//     {engine, engineName, preset, presetIndex (-1: not a listed one), edited,
//      screen ("splash", "home", "engine", "preset", "random", "sound", "macros",
//      "save", "performance", "settings"), rolling,
//      macros: [{name, value 0..1, text}], voices, maxVoices,
//      load (percent of real time spent on the sound, on this computer),
//      brightness (0..1, what the panel asks of the OLED: it dims after two
//      minutes without a touch and shows its screensaver)}
//   zero.addEventListener("error", e => e.detail)   the player has stopped
//   zero.frame, zero.state    the latest of each. Before the first event frame is
//                             Zero.preview and state is null.
//
//   Zero.draw(canvas, frame, {on: "#fff", off: "#000"})
//     Pixel exact, at the largest whole scale that fits canvas.width (the canvas
//     is set to 128x64 times that scale).
//   Zero.preview    a frame to show before create(): Home, with a chord playing
//
// Presets saved on the panel live in memory until the page is closed. PERIOD in
// Settings really changes the block the engines work in; USB MODE changes nothing.
"use strict";

(() => {
  const home = document.currentScript ? new URL(".", document.currentScript.src).href : "";
  const SIZE = {"zero.wasm": 1.73e6, "presets.json": 6e5}; // only for the progress figure

  async function fetchFile(url, onbytes) {
    const answer = await fetch(url);
    if (!answer.ok) throw new Error(`${url}: ${answer.status}`);
    if (!answer.body) return answer.arrayBuffer();
    const parts = [], reader = answer.body.getReader();
    let length = 0;
    for (let r; !(r = await reader.read()).done;) {
      parts.push(r.value);
      onbytes(length += r.value.length);
    }
    const all = new Uint8Array(length);
    let at = 0;
    for (const part of parts) { all.set(part, at); at += part.length; }
    return all.buffer;
  }

  const clamp = (v, low, high) => Math.min(high, Math.max(low, Number(v) || 0));

  // Asks for the sound at every touch, click and key until it is there, and
  // again when a call or the lock screen has taken it away.
  class Waker {
    #context; #events = ["pointerup", "touchend", "click", "keydown"];
    wanted = true;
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
    ask = () => { if (this.wanted && this.#context.state !== "running") this.#context.resume().catch(() => {}); };
    stop() { for (const type of this.#events) removeEventListener(type, this.ask, {capture: true}); }
  }

  class Zero extends EventTarget {
    static async create({base = home, context, volume = 0.8, onprogress} = {}) {
      base = new URL(base, document.baseURI);
      const own = !context;
      if (own) {
        // Otherwise an iPhone with its ring switch off plays nothing.
        if (navigator.audioSession) navigator.audioSession.type = "playback";
        try { context = new AudioContext({sampleRate: 44100, latencyHint: "interactive"}); }
        catch { context = new AudioContext(); }
      }
      if (!context.audioWorklet) throw new Error("This browser has no AudioWorklet, or the page is not served over https.");
      const waker = new Waker(context); // now, while the click still counts
      try {
        const seen = {}, total = Object.values(SIZE).reduce((a, b) => a + b);
        const get = name => fetchFile(new URL(name, base), n => {
          seen[name] = Math.min(n, SIZE[name]);
          if (onprogress) onprogress(0.98 * Object.values(seen).reduce((a, b) => a + b) / total);
        });
        const [wasm, presets] = await Promise.all([
          get("zero.wasm"),
          get("presets.json").then(bytes => JSON.parse(new TextDecoder().decode(bytes))),
          context.audioWorklet.addModule(new URL("worklet.js", base))
        ]);
        const zero = new Zero(context, own, presets, volume, waker);
        await zero.#start(wasm, presets);
        if (onprogress) onprogress(1);
        return zero;
      } catch (error) {
        waker.stop();
        if (own) context.close().catch(() => {});
        throw error;
      }
    }

    #node; #own; #volume; #loaded; #waker;

    constructor(context, own, bank, volume, waker) {
      super();
      this.#waker = waker;
      this.running = waker.running;
      this.context = context;
      this.#own = own;
      this.engines = bank.engines.map(({values, presets, ...engine}) =>
        ({...engine, presets: presets.map(([, name, category]) => ({name, category}))}));
      this.frame = Zero.preview;
      this.state = null;
      this.#node = new AudioWorkletNode(context, "zero-synth", {numberOfInputs: 0, outputChannelCount: [2]});
      this.output = context.createGain(); // the unit's own level is within -1..1; converted to another rate, drums can pass it by 1 dB
      this.output.gain.value = this.#volume = clamp(volume, 0, 1);
      this.#node.connect(this.output).connect(context.destination);
      this.#node.port.onmessage = ({data}) => this.#receive(data);
      this.#node.onprocessorerror = () => this.#receive({error: "The audio worklet has stopped."});
    }

    // Some browsers let a worklet work only while the context runs: then this
    // does not wait for it, and the player starts with the sound.
    #start(wasm, presets) {
      return new Promise((resolve, reject) => {
        this.#loaded = {resolve, reject};
        this.#node.port.postMessage(["start", wasm, presets], [wasm]);
        const patience = () => this.context.state === "running" ? setTimeout(patience, 1000) : resolve();
        setTimeout(patience, 1500);
      });
    }

    #receive({frame, state, error}) {
      if (error) {
        this.#loaded.reject(new Error(error));
        this.dispatchEvent(new CustomEvent("error", {detail: error}));
        return;
      }
      if (frame) this.dispatchEvent(new CustomEvent("frame", {detail: this.frame = frame}));
      if (state) this.dispatchEvent(new CustomEvent("state", {detail: this.state = JSON.parse(state)}));
      this.#loaded.resolve();
    }

    #send(...message) { this.#node.port.postMessage(message); }

    get volume() { return this.#volume; }
    set volume(v) {
      this.#volume = clamp(v, 0, 1);
      this.output.gain.setTargetAtTime(this.#volume, this.context.currentTime, 0.015);
    }
    resume() { this.#waker.wanted = true; return this.context.resume(); }
    suspend() { this.#waker.wanted = false; return this.context.suspend(); }
    close() {
      this.#waker.stop();
      this.#send("stop");
      this.#node.disconnect();
      this.output.disconnect();
      return this.#own ? this.context.close() : Promise.resolve();
    }

    note(n, velocity = 0.8) {
      this.#send("note", Math.round(n), velocity > 0 ? Math.max(1, Math.round(velocity > 1 ? velocity : velocity * 127)) : 0);
    }
    bend(amount) { this.#send("bend", Math.round(clamp(amount, -1, 1) * 8192)); }
    sustain(on) { this.#send("control", 64, on ? 127 : 0); }
    control(number, value) { this.#send("control", number, Math.round(clamp(value, 0, 127))); }
    macro(number, value) { this.#send("control", 20 + clamp(Math.round(number), 1, 4), Math.round(clamp(value, 0, 1) * 127)); }
    panic() { this.#send("panic"); }

    turn(detents = 1) { if (Math.trunc(detents)) this.#send("turn", Math.trunc(detents)); }
    push() { this.#send("push"); }
    hold() { this.#send("hold"); }
    doublePush() { this.push(); this.push(); }
    home() { this.#send("home"); }
    random() { this.#send("roll"); }
    load(engineId, preset = -1) {
      const engine = this.engines.find(e => e.id === engineId);
      if (!engine) throw new Error(`No engine "${engineId}"`);
      const index = typeof preset === "string" ? engine.presets.findIndex(p => p.name === preset) : Math.trunc(preset);
      if (index >= engine.presets.length || (index < 0 && preset !== -1)) throw new Error(`No preset "${preset}" in ${engineId}`);
      this.#send("load", engineId, index);
    }

    static draw(canvas, frame, {on = "#fff", off = "#000"} = {}) {
      const scale = Math.max(1, Math.floor(canvas.width / 128)), width = 128 * scale, height = 64 * scale;
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      const c = canvas.getContext("2d");
      c.clearRect(0, 0, width, height);
      c.fillStyle = off;
      c.fillRect(0, 0, width, height);
      c.fillStyle = on;
      for (let y = 0; y < 64; ++y) {
        const row = (y >> 3) * 128, bit = 1 << (y & 7);
        for (let x = 0; x < 128; ++x) {
          if (!(frame[row + x] & bit)) continue;
          const start = x;
          while (x < 127 && frame[row + x + 1] & bit) ++x;
          c.fillRect(start * scale, y * scale, (x - start + 1) * scale, scale);
        }
      }
    }

    static preview = Uint8Array.from(atob("AAAcIiIiHAAAAH8JCQkGADhERDgAP0AAIFRUeAB8CAQAAAAAAH8IFCJBADhUVFgAPEBA/ABIVFQkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAuKioSACYWCDQyAAAAAPj8DAwMHBgA/PyAgID8/AD4/AwMDPz4APz8jIyM/PgA/PwAAAD8/AD4/IyMjJwYAQEAAAAA/PwMDAz8+AD4/AwMDPz4APz8AAAAAAAcfOCAgOB8HAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHz8wMDA4GAA/PwEBAT8/AB8/MDAwPx8APz8BAw89MAAfPzAwMD8fABg5MTExPx8AAAAAAAA/PwMDAwMBAB8/MDAwPx8APz8wMDAwAAAAAT8/AQAAgAAAAAAAAAAAAAAAAAAAAACAgIAAgICAAICAgACAgIAAAAAAAAAAAAAAAAADAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMCAAADAAAAAAAAAAAAAAAAAAAAAAMDAwADAwMAAwMDAAMDAwACAgIAAgICAAAAAHC4eODgsHC8fOAAgACA4LBwsFj4AICAgIDAwIAAgIDgcLDggPC8eLBwwMD4XPgAgACA4LDggODwwPBcrFi4cMAAgACA4PDA+Fj4gIAAgADgcOAAgADgeLjwgODwwOBgwGCweMAAgACAgMCA4Hi44PBY8Fi4cOAAgACA4LgAAAAAAAAAAAAAAAAAAx8OAwEAAAAAAAE/DwEAAAABDx0OAwAAAAMOAwAAAAABAwAAA/+q9R4DAAABAAABAAAAAAAAAwcGAwEAAAEAAAAPBgMGAwEAAQcODwMAAAADAQADAAAAAAAADz0aHwMBAAMAAAABAAAAAAAAAQ8aPQcAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAgADAwMAAgAAAAAAAwODg4OBgIGAgYCNg4ODgYGBgYOBg4ODgYODgYGBg4OBgYGDgYODg4GDgYGBgYODgwAAAAAAAAEBAQEBAAAAAAAAAgEBAQEBAQECAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAQDBBtkGAQEAAAAAA4uH3FxcR8uDgAAAAB/////6sCf0ZHRn8Dq///A29vf/8D8++fA/+Df39vi/9/A3//A/PvnwP/A29vf//9/AAAAAHxFRUVFRUVFfAAAAAA/QFFAREBRQD8AAAAAAAAAAAAAAAAAAA=="), c => c.charCodeAt(0));
  }

  window.Zero = Zero;
})();
