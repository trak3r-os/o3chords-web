// Runs zero-synth/player/worklet.js in node, outside a browser.
import {readFileSync, readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";

export const player = fileURLToPath(new URL("../../zero-synth/player/", import.meta.url));
let Processor;
globalThis.sampleRate = 44100;
globalThis.AudioWorkletProcessor = class { constructor() { this.port = {postMessage() {}}; } };
globalThis.registerProcessor = (name, processor) => { Processor = processor; };
await import(player + "worklet.js");
export const Core = Processor.Core;

export const wasm = () => readFileSync(player + "zero.wasm");
export const bank = () => JSON.parse(readFileSync(player + "presets.json", "utf8"));

// The presets of a zero-synth checkout: {engine: {file: preset}}
export function presetFolder(root) {
  const all = {};
  for (const engine of readdirSync(root).filter(name => !name.startsWith(".")).sort()) {
    all[engine] = {};
    for (const file of readdirSync(`${root}/${engine}`).sort())
      if (file.endsWith(".json")) all[engine][file.slice(0, -5)] = JSON.parse(readFileSync(`${root}/${engine}/${file}`, "utf8"));
  }
  return all;
}
