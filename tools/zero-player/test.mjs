// Plays the player in node and measures what comes out.
//   node test.mjs                      every engine, a few presets each
//   node test.mjs --all                every preset
//   node test.mjs --engine viper       one engine
//   node test.mjs --rate 48000         through the player's rate converter
//   node test.mjs --native ../zero-synth   compares with that checkout's own
//                                      build/tools/zero-render-preset
// Fails on silence, on a sample that is not a number, and on a mean load over 50 %.
import {execFileSync} from "node:child_process";
import {mkdtempSync, readFileSync, rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {Core, bank, wasm} from "./core.mjs";

const option = (name, otherwise) => { const i = process.argv.indexOf("--" + name); return i < 0 ? otherwise : process.argv[i + 1]; };
const all = process.argv.includes("--all"), only = option("engine"), native = option("native"), rate = Number(option("rate", 44100));
const N = 128, left = new Float32Array(N), right = new Float32Array(N);
const db = x => 10 * Math.log10(x + 1e-12);
const drums = new Set(["drum", "beatbox"]);

class Take {
  constructor(core) { this.core = core; }
  // Renders `seconds`; keeps the sound and the time every block took.
  run(seconds) {
    const blocks = Math.ceil(seconds * rate / N), out = {pcm: new Float32Array(blocks * N * 2), times: []};
    for (let b = 0; b < blocks; ++b) {
      const t = performance.now();
      this.core.render(left, right);
      out.times.push(performance.now() - t);
      for (let i = 0; i < N; ++i) { out.pcm[2 * (b * N + i)] = left[i]; out.pcm[2 * (b * N + i) + 1] = right[i]; }
    }
    return out;
  }
  notes(list, velocity) { for (const n of list) this.core.x.note(n, velocity); }
  state() { return JSON.parse(this.core.state()); }
}

function measure(pcm) {
  let peak = 0, sum = 0, dc = 0, clipped = 0;
  for (const v of pcm) {
    const a = Math.abs(v);
    if (a > peak) peak = a;
    if (a >= 1) ++clipped;
    sum += v * v;
    dc += v;
  }
  return {peak, rms: db(sum / pcm.length), dc: dc / pcm.length, clipped, bad: !Number.isFinite(sum)};
}

// Power in third-octave bands, both channels, over the whole take.
function bands(pcm) {
  const size = 4096, out = new Float64Array(27), re = new Float64Array(size), im = new Float64Array(size);
  for (let at = 0; at + 2 * size <= pcm.length; at += size) {
    for (let i = 0; i < size; ++i) {
      const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / size);
      re[i] = pcm[at + 2 * i] * w;
      im[i] = pcm[at + 2 * i + 1] * w;
    }
    fft(re, im);
    for (let k = 1; k < size / 2; ++k) {
      const band = Math.round(3 * Math.log2(k * 44100 / size / 50));
      if (band >= 0 && band < out.length) out[band] += re[k] ** 2 + im[k] ** 2 + re[size - k] ** 2 + im[size - k] ** 2;
    }
  }
  return out;
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; ++i) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1)
    for (let k = 0; k < len / 2; ++k) {
      const a = -2 * Math.PI * k / len, wr = Math.cos(a), wi = Math.sin(a);
      for (let i = k; i < n; i += len) {
        const j = i + len / 2, r = re[j] * wr - im[j] * wi, m = re[j] * wi + im[j] * wr;
        re[j] = re[i] - r; im[j] = im[i] - m; re[i] += r; im[i] += m;
      }
    }
}

const presets = bank(), t0 = performance.now(), core = await Core.start(wasm(), presets, rate, text => { if (!/screen awake/.test(text)) console.log(text.trim()); });
console.log(`started in ${(performance.now() - t0).toFixed(0)} ms, ${rate} Hz, blocks of ${N}`);
const take = new Take(core);
take.run(1.5); // the boot picture
if (native) compare(); else survey();

function survey() {
  let worst = {load: 0}, failures = 0, loudest = {peak: 0}, count = 0;
  for (const engine of presets.engines) {
    if (only && engine.id !== only) continue;
    const total = engine.presets.length, tried = all ? total : 4, row = {rms: [], load: [], slow: 0, peak: 0, clipped: 0, tail: 0};
    for (let k = 0; k < tried; ++k) {
      const index = all ? k : Math.floor(k * total / tried), name = engine.presets[index][1];
      core.x.panic();
      core.load(engine.id, index);
      take.run(0.25);
      const s = take.state();
      if (s.engine !== engine.id || s.preset !== name) { console.log(`FAIL ${engine.id}: asked for ${name}, got ${s.engine} ${s.preset}`); ++failures; continue; }
      const chord = drums.has(engine.id) ? [36, 38, 42, 46, 49, 45] : [48, 55, 60, 64, 67, 72, 76, 79];
      take.notes(chord, 100);
      const held = take.run(1.2);
      take.notes(chord, 0);
      const after = take.run(0.4);
      const m = measure(held.pcm), late = measure(after.pcm);
      const load = held.times.reduce((a, b) => a + b) / held.times.length / (N / rate * 1000) * 100;
      const sorted = [...held.times].sort((a, b) => a - b), slow = sorted[Math.floor(sorted.length * 0.99)];
      ++count;
      row.rms.push(m.rms);
      row.load.push(load);
      row.slow = Math.max(row.slow, slow);
      row.peak = Math.max(row.peak, m.peak);
      row.clipped += m.clipped;
      if (m.bad || late.bad || core.x.badSamples()) { console.log(`FAIL ${engine.id} ${name}: not a number`); ++failures; }
      if (m.rms < -50) { console.log(`FAIL ${engine.id} ${name}: silent (${m.rms.toFixed(1)} dB)`); ++failures; }
      if (load > 50) { console.log(`FAIL ${engine.id} ${name}: load ${load.toFixed(0)} %`); ++failures; }
      if (load > worst.load) worst = {load, slow, name: engine.id + " " + name};
      if (m.peak > loudest.peak) loudest = {peak: m.peak, name: engine.id + " " + name};
    }
    const min = Math.min(...row.rms), max = Math.max(...row.rms), mean = row.load.reduce((a, b) => a + b, 0) / row.load.length;
    console.log(`${engine.id.padEnd(12)} ${String(row.rms.length).padStart(3)} presets  rms ${min.toFixed(1).padStart(6)} .. ${max.toFixed(1).padStart(6)} dB  peak ${row.peak.toFixed(2)}  ` +
      `clamped ${String(row.clipped).padStart(5)}  load ${mean.toFixed(1).padStart(4)} % (max ${Math.max(...row.load).toFixed(1).padStart(4)})  p99 block ${row.slow.toFixed(2)} ms`);
  }
  console.log(`${count} presets, heaviest ${worst.name}: ${worst.load.toFixed(1)} % of real time, p99 block ${worst.slow.toFixed(2)} ms of ${(N / rate * 1000).toFixed(2)} ms; ` +
    `loudest ${loudest.name}: ${loudest.peak.toFixed(2)}; ${failures} failures`);
  process.exitCode = failures ? 1 : 0;
}

// The same note through the whole player and through the firmware's own tool.
function compare() {
  const folder = mkdtempSync(tmpdir() + "/zero-compare-");
  let failures = 0;
  for (const engine of presets.engines) {
    if (only && engine.id !== only) continue;
    const index = Math.floor(engine.presets.length / 3), [file, name] = engine.presets[index], note = drums.has(engine.id) ? 36 : 57;
    execFileSync(native + "/build/tools/zero-render-preset", ["--engine", engine.id, "--preset", `${native}/presets/${engine.id}/${file}.json`,
      "--out", folder + "/a.wav", "--seconds", "2.0", "--phrase", `0.3:${note}:0.7874:1.0`], {stdio: "ignore"});
    const b = readFileSync(folder + "/a.wav"), pcm = Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset + 44)), v => v / 32767);
    core.x.panic();
    core.load(engine.id, index);
    take.run(0.3);
    take.notes([note], 100);
    const on = take.run(1.0);
    take.notes([note], 0);
    const off = take.run(0.7), here = new Float32Array(on.pcm.length + off.pcm.length);
    here.set(on.pcm);
    here.set(off.pcm, on.pcm.length);
    const theirs = pcm.subarray(Math.round(0.3 * 44100) * 2);
    const x = bands(theirs), y = bands(here), floor = Math.max(...x) * 1e-4; // bands within 40 dB of the strongest
    let sum = 0, used = 0;
    x.forEach((v, i) => { if (v > floor) { sum += Math.abs(db(v) - db(y[i])); ++used; } });
    const level = measure(here).rms - measure(theirs).rms, colour = sum / used, ok = Math.abs(level) < 1.5 && colour < 3;
    if (!ok) ++failures;
    console.log(`${ok ? "ok  " : "FAIL"} ${engine.id.padEnd(12)} ${name.padEnd(18)} level ${level.toFixed(2).padStart(6)} dB, third-octave bands off by ${colour.toFixed(2)} dB on average (${used} bands)`);
  }
  rmSync(folder, {recursive: true});
  console.log(`${failures} failures`);
  process.exitCode = failures ? 1 : 0;
}
