// Plays the three modules in node, through the page's own glue (works/tracker/tracker.js), and checks them.
//   node test.mjs [o3-303] [o3-voc03er] [o3-sdk]     which apps (default: all)
//     --out DIR                where the WAV and PNG files go (default: a folder in the system's temporary one)
//     --native o3-303=PATH     compares with that app's native simulator (o3_303_sim, o3_voc03er_sim, hello_sim) on the same
//     --native o3-voc03er=PATH   scenario: the display-list digest, the picture, the sound. Repeatable.
//     --native o3-sdk=PATH
// Fails on silence, on clipping, on a frame the screen refused, and on a load over 50 % of real time.
import {execFileSync} from "node:child_process";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {dirname, join, resolve} from "node:path";
import {fileURLToPath} from "node:url";
import {deflateSync, inflateSync} from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const player = join(here, "../../works/tracker");
await import(join(player, "tracker.js"));
const Core = globalThis.TrackerCore;

const RATE = 44100;
const args = process.argv.slice(2);
const native = {};
let out = join(tmpdir(), "tracker-player-test");
const apps = [];
for (let i = 0; i < args.length; ++i) {
  if (args[i] === "--out") out = args[++i];
  else if (args[i] === "--native") { const [app, path] = args[++i].split("="); native[app] = resolve(path); }
  else apps.push(args[i]);
}
out = resolve(out);

// The scenario language of the simulator (o3-sdk sim/README.md), the lines used here. The same text goes to the native one.
const SCENARIOS = {
  "o3-303": `
    wait 300
    record on
    tap play
    wait 1500
    press f1
    turn 20
    wait 1000
    turn -8
    wait 500
    release f1
    wait 1000
    snap end
    tap play
    wait 500
    wav take`,
  "o3-voc03er": `
    input wav VOICE
    wait 300
    record on
    paddown 24
    paddown 28
    wait 1800
    snap end
    padup 24
    padup 28
    wait 500
    wav take`,
  "o3-sdk": `
    wait 300
    record on
    paddown 36
    paddown 40
    paddown 43
    wait 1200
    snap end
    padup 36
    padup 40
    padup 43
    wait 800
    wav take`,
};

// ---- files ------------------------------------------------------------------------------------------------------------------------

const crcTable = Array.from({length: 256}, (_, n) => {
  for (let k = 0; k < 8; ++k) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), all = Buffer.alloc(body.length + 8);
  let c = 0xffffffff;
  for (const b of body) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  all.writeUInt32BE(data.length, 0);
  body.copy(all, 4);
  all.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return all;
}
function writePng(path, rgba, width, height) {
  const rows = Buffer.alloc(height * (1 + 4 * width));
  for (let y = 0; y < height; ++y) Buffer.from(rgba.buffer, rgba.byteOffset + y * 4 * width, 4 * width).copy(rows, y * (1 + 4 * width) + 1);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 6, 0, 0, 0], 8);
  writeFileSync(path, Buffer.concat([Buffer.from("\x89PNG\r\n\x1a\n", "latin1"), chunk("IHDR", head), chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0))]));
}
function readPng(path) { // 8-bit RGBA, as the simulator writes it
  const b = readFileSync(path), data = [];
  let width = 0, height = 0;
  for (let at = 8; at < b.length;) {
    const length = b.readUInt32BE(at), type = b.toString("latin1", at + 4, at + 8), body = b.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || body[9] !== 6) throw new Error(`${path}: not 8-bit RGBA`);
    } else if (type === "IDAT") data.push(body);
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data)), stride = 4 * width, rgba = new Uint8Array(height * stride);
  for (let y = 0; y < height; ++y) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; ++x) {
      const a = x >= 4 ? rgba[y * stride + x - 4] : 0, u = y ? rgba[(y - 1) * stride + x] : 0, c = x >= 4 && y ? rgba[(y - 1) * stride + x - 4] : 0;
      let p = 0;
      if (filter === 1) p = a;
      else if (filter === 2) p = u;
      else if (filter === 3) p = (a + u) >> 1;
      else if (filter === 4) {
        const g = a + u - c, pa = Math.abs(g - a), pb = Math.abs(g - u), pc = Math.abs(g - c);
        p = pa <= pb && pa <= pc ? a : pb <= pc ? u : c;
      }
      rgba[y * stride + x] = raw[y * (stride + 1) + 1 + x] + p;
    }
  }
  return {rgba, width, height};
}
function writeWav(path, pcm, channels) {
  const head = Buffer.alloc(44);
  head.write("RIFF", 0);
  head.writeUInt32LE(36 + pcm.length * 2, 4);
  head.write("WAVEfmt ", 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(channels, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2 * channels, 28);
  head.writeUInt16LE(2 * channels, 32);
  head.writeUInt16LE(16, 34);
  head.write("data", 36);
  head.writeUInt32LE(pcm.length * 2, 40);
  writeFileSync(path, Buffer.concat([head, Buffer.from(pcm.buffer, pcm.byteOffset, pcm.length * 2)]));
}

// Something like a voice: a buzz of 130 Hz through three formants that change vowel every half second. 2 s, loops.
function voice() {
  const n = 2 * RATE, v = new Float32Array(n);
  const vowels = [[730, 1090, 2440], [270, 2290, 3010], [570, 840, 2410], [530, 1840, 2480]];
  const state = [[0, 0], [0, 0], [0, 0]];
  let phase = 0, peak = 0;
  for (let i = 0; i < n; ++i) {
    const formants = vowels[Math.floor(i / (RATE / 2)) % 4];
    phase = (phase + (130 + 4 * Math.sin(2 * Math.PI * 5 * i / RATE)) / RATE) % 1;
    const buzz = 1 - 2 * phase;
    let y = 0;
    formants.forEach((f, k) => {
      const r = Math.exp(-Math.PI * (60 + 40 * k) / RATE), s = state[k];
      const o = (1 - r) * buzz + 2 * r * Math.cos(2 * Math.PI * f / RATE) * s[0] - r * r * s[1];
      s[1] = s[0];
      s[0] = o;
      y += o / (k + 1);
    });
    v[i] = y;
    peak = Math.max(peak, Math.abs(y));
  }
  const pcm = Int16Array.from(v, y => Math.round(y / peak * 0.35 * 32767));
  return {pcm, samples: Float32Array.from(pcm, s => s / 32768)};
}

// ---- playing ------------------------------------------------------------------------------------------------------------------------

function play(core, text, sound) {
  const heard = [];
  let recording = false, wall = 0, simulated = 0, snap = null, take = null;
  const run = ms => {
    const t = performance.now();
    core.x.run(ms);
    wall += performance.now() - t;
    simulated += ms;
    for (let n; (n = Math.min(4096, core.x.available())) > 0;) {
      const {left, right} = core.pull(n);
      if (recording) for (let i = 0; i < n; ++i) heard.push(Math.round(left[i] * 32768), Math.round(right[i] * 32768));
    }
  };
  for (const line of text.split("\n").map(l => l.trim()).filter(Boolean)) {
    const [command, a, b] = line.split(/\s+/);
    if (command === "wait") run(+a);
    else if (command === "record") recording = a === "on";
    else if (command === "press" || command === "tap") {
      core.x.button(core.id(a), 1);
      run(1);
      if (command === "tap") { run(+(b || 60)); core.x.button(core.id(a), 0); run(1); }
    } else if (command === "release") { core.x.button(core.id(a), 0); run(1); }
    else if (command === "paddown") { core.x.pad(+a, 1); run(1); }
    else if (command === "padup") { core.x.pad(+a, 0); run(1); }
    else if (command === "turn") { core.x.turn(+a); run(1); }
    else if (command === "input") core.input(sound.samples);
    else if (command === "snap") {
      core.x.draw();
      const at = core.x.panelImage(), height = core.x.panelHeight();
      snap = {rgba: new Uint8Array(core.x.memory.buffer, at, 800 * height * 4).slice(), width: 800, height, digest: (core.x.digest() >>> 0).toString(16).padStart(8, "0")};
    } else if (command === "wav") take = Int16Array.from(heard);
    else throw new Error(`no command "${command}"`);
  }
  return {snap, take, load: 100 * wall / simulated};
}

function measure(pcm) {
  let peak = 0, sum = 0, clipped = 0;
  for (const s of pcm) {
    const v = Math.abs(s);
    if (v > peak) peak = v;
    if (v >= 32767) ++clipped;
    sum += s * s;
  }
  return {peak: peak / 32768, rms: 10 * Math.log10(sum / pcm.length / 32768 ** 2 + 1e-20), clipped};
}

// The Worker's loop: 256 frames at a time, a picture when one is due.
function stress(core, seconds) {
  const times = [];
  let pictures = 0, clock = stress.clock || 0;
  const left = new Float32Array(256), right = new Float32Array(256);
  for (let i = 0, n = Math.ceil(seconds * RATE / 256); i < n; ++i) {
    const t = performance.now();
    core.pull(256, left, right);
    clock += 256000 / RATE;
    const changed = core.picture(clock);
    if (changed) { core.leds().slice(); if (changed & 1) { core.pixels().slice(); ++pictures; } }
    times.push(performance.now() - t);
  }
  stress.clock = clock;
  times.sort((a, b) => a - b);
  return {load: 100 * times.reduce((a, b) => a + b) / (seconds * 1000), median: times[times.length >> 1],
    p99: times[Math.floor(times.length * 0.99)], worst: times[times.length - 1], pictures: pictures / seconds};
}

let failed = false;
const check = (ok, what) => { if (!ok) { failed = true; console.log(`  FAIL: ${what}`); } };

for (const app of apps.length ? apps : Object.keys(SCENARIOS)) {
  const dir = join(out, app);
  mkdirSync(join(dir, "native"), {recursive: true});
  const sound = voice();
  writeWav(join(dir, "voice.wav"), sound.pcm, 1);
  const bytes = readFileSync(join(player, `${app}.wasm`));
  const core = await Core.load(bytes);
  const {snap, take, load} = play(core, SCENARIOS[app], sound);
  writeWav(join(dir, "take.wav"), take, 2);
  writePng(join(dir, "end.png"), snap.rgba, snap.width, snap.height);
  const m = measure(take);
  console.log(`${app}: ${(bytes.length / 1024).toFixed(0)} KB, ${(take.length / 2 / RATE).toFixed(2)} s of sound, peak ${m.peak.toFixed(3)}, ` +
    `rms ${m.rms.toFixed(1)} dBFS, ${m.clipped} clipped, digest ${snap.digest}, scenario at ${load.toFixed(1)} % of real time`);
  check(m.rms > -45, "the sound is silent");
  check(m.clipped === 0, "the sound clips");
  check(core.x.frameFailures() === 0, "the screen refused a frame");

  if (native[app]) {
    const scenario = join(dir, "native", "scenario.txt");
    writeFileSync(scenario, SCENARIOS[app].replace("VOICE", join(dir, "voice.wav")) + "\n");
    execFileSync(native[app], ["--scenario", scenario, "--out", join(dir, "native")], {stdio: ["ignore", "ignore", "inherit"]});
    const digest = readFileSync(join(dir, "native", "digests.txt"), "utf8").trim().split(/\s+/)[1];
    const png = readPng(join(dir, "native", "end.png"));
    let screen = 0, pads = 0;
    check(png.width === snap.width && png.height === snap.height, "the pictures differ in size");
    for (let i = 0; i < snap.width * snap.height; ++i) {
      if (png.rgba[4 * i] !== snap.rgba[4 * i] || png.rgba[4 * i + 1] !== snap.rgba[4 * i + 1] || png.rgba[4 * i + 2] !== snap.rgba[4 * i + 2])
        i < 800 * 480 ? ++screen : ++pads;
    }
    const theirs = new Int16Array(Uint8Array.prototype.slice.call(readFileSync(join(dir, "native", "take.wav")), 44).buffer);
    const n = Math.min(theirs.length, take.length);
    let diff = 0, ref = 0;
    for (let i = 0; i < n; ++i) { diff += (theirs[i] - take[i]) ** 2; ref += theirs[i] ** 2; }
    const t = measure(theirs);
    console.log(`  native: digest ${digest}, ${screen} of 384000 screen pixels and ${pads} pad pixels differ; sound ${(theirs.length / 2 / RATE).toFixed(2)} s, ` +
      `peak ${t.peak.toFixed(3)}, rms ${t.rms.toFixed(1)} dBFS, difference ${(10 * Math.log10(diff / ref + 1e-20)).toFixed(1)} dB under it`);
  }

  // Ten seconds more as the page runs it, with the sequencer running (o3-303, o3-sdk) or a chord held over the voice (o3-voc03er).
  const again = await Core.load(bytes);
  stress.clock = 0;
  again.advance(500);
  if (again.hasInput) { again.input(sound.samples); again.x.pad(24, 1); again.x.pad(28, 1); }
  else { again.x.button(again.id("play"), 1); again.advance(60); again.x.button(again.id("play"), 0); }
  stress(again, 2); // the engine warms up
  const s = stress(again, 10);
  console.log(`  playing 10 s: ${s.load.toFixed(1)} % of real time (sound and screen), per 256-frame piece median ${s.median.toFixed(2)} ms, ` +
    `99 % ${s.p99.toFixed(2)} ms, worst ${s.worst.toFixed(2)} ms of 5.80 ms; ${s.pictures.toFixed(1)} new pictures a second`);
  check(s.load < 50, "too slow");
}
console.log(failed ? "FAILED" : `ok, files in ${out}`);
process.exitCode = failed ? 1 : 0;
