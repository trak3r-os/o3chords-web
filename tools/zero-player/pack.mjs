// Packs the factory presets of zero-synth into one JSON file, in the order the
// panel shows them (the firmware itself is asked for it, so build zero.wasm first).
// Also draws the still that zero.js shows before anything is loaded.
// Usage: node pack.mjs path/to/zero-synth/presets
import {readFileSync, writeFileSync} from "node:fs";
import {Core, player, presetFolder, wasm} from "./core.mjs";

const root = process.argv[2], target = player + "presets.json";
const presets = presetFolder(root);
const pack = (id, files) => ({
  presets: files.map(file => [file, presets[id][file].name, presets[id][file].category]),
  // By parameter: one list per id with a value for every preset. Packs better.
  values: Object.fromEntries(Object.keys(presets[id][files[0]].parameters)
    .map(p => [p, files.map(file => presets[id][file].parameters[p])]))
});

let count = 0;
for (const [id, files] of Object.entries(presets)) {
  const ids = Object.keys(files[Object.keys(files)[0]].parameters).join();
  for (const [file, p] of Object.entries(files)) {
    ++count;
    if (p.version !== 1 || p.engine !== id || typeof p.name !== "string" || typeof p.category !== "string" ||
        Object.keys(p.parameters).join() !== ids || !Object.values(p.parameters).every(v => Number.isFinite(v)) ||
        /[^\x20-\x7e]/.test(JSON.stringify(p)))
      throw new Error(`${id}/${file}: not a preset this packer understands`);
  }
}

const unsorted = {engines: Object.keys(presets).map(id => ({id, ...pack(id, Object.keys(presets[id]))}))};
const core = await Core.start(wasm(), unsorted, 44100, console.log);
const engines = JSON.parse(core.string(core.x.catalog()))
  .map(({files, ...card}) => ({...card, ...pack(card.id, files)}));
const packed = engines.reduce((n, e) => n + e.presets.length, 0);
if (packed !== count) throw new Error(`the firmware lists ${packed} of ${count} presets`);
writeFileSync(target, JSON.stringify({engines}));
console.log(`${target}: ${engines.length} engines, ${count} presets`);

// Zero.preview: Home while a chord sounds, one real frame.
const still = await Core.start(wasm(), {engines}, 44100, console.log);
const play = seconds => {
  const left = new Float32Array(128), right = new Float32Array(128);
  for (let i = 0; i < seconds * 44100 / 128; ++i) still.render(left, right);
};
still.load("chorus_poly", engines.find(e => e.id === "chorus_poly").presets.findIndex(p => p[0] === "polar_keys"));
play(3);
for (const n of [48, 55, 64, 71]) still.x.note(n, 100);
play(1);
const code = readFileSync(player + "zero.js", "utf8"), marked = /(static preview = .*?atob\(")[^"]*/;
if (!marked.test(code)) throw new Error("zero.js has no place for the preview");
writeFileSync(player + "zero.js", code.replace(marked, (_, start) => start + Buffer.from(still.frame()).toString("base64")));
