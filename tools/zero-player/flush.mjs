// Gives a WebAssembly module something like the flush-to-zero mode in which the
// unit's audio thread runs (core/fp_mode.h of zero-synth). WebAssembly has none,
// and filters, strings and reverbs that ring out end in denormal numbers, which
// cost a desktop processor many times the sound itself.
// Every 32-bit float on its way to memory passes "x + 1e-20 - 1e-20": numbers
// that matter (above -270 dBFS) come out as they went in, what is left of a
// decay becomes a plain zero, and the filter that reads it back is at rest.
// Usage: node flush.mjs in.wasm out.wasm
import {readFileSync, writeFileSync} from "node:fs";

const [source, target] = process.argv.slice(2);
const b = readFileSync(source);
let at = 8;
const u32 = () => { // LEB128, also skips signed ones up to 64 bits
  let v = 0n, shift = 0n, c;
  do { c = b[at++]; v |= BigInt(c & 127) << shift; shift += 7n; } while (c & 128);
  return Number(BigInt.asUintN(32, v));
};
const leb = v => {
  const out = [];
  do { out.push(v & 127 | (v > 127 ? 128 : 0)); v >>>= 7; } while (v);
  return Buffer.from(out);
};

const tiny = Buffer.alloc(4);
tiny.writeFloatLE(1e-20);
const lanes = Buffer.concat([tiny, tiny, tiny, tiny]);
const scalar = Buffer.concat([Buffer.of(0x43), tiny, Buffer.of(0x92, 0x43), tiny, Buffer.of(0x93)]);
const vector = Buffer.concat([Buffer.of(0xfd, 0x0c), lanes, Buffer.of(0xfd, 0xe4, 0x01, 0xfd, 0x0c), lanes, Buffer.of(0xfd, 0xe5, 0x01)]);
// Vector instructions that leave four floats: only behind one of these is a
// vector on its way to memory known to be floats and not integers.
const floats = new Set([0x13, 0x20, 0x5e, 0x67, 0x68, 0x69, 0x6a, 0xe0, 0xe1, 0xe3, 0xe4, 0xe5, 0xe6, 0xe7, 0xe8, 0xe9, 0xea, 0xeb, 0xfa, 0xfb]);
const count = {scalar: 0, vector: 0, unknown: 0};

function body() {
  const size = u32(), end = at + size, parts = [];
  let from = at, isFloat = false; // what the previous instruction left
  for (let groups = u32(); groups > 0; --groups) { u32(); ++at; }
  while (at < end) {
    const start = at, op = b[at++];
    let next = false;
    const insert = code => { parts.push(b.subarray(from, start), code); from = start; };
    if (op === 0x02 || op === 0x03 || op === 0x04 || op === 0x0c || op === 0x0d || op === 0x10 ||
        op === 0x20 || op === 0x21 || op >= 0x23 && op <= 0x26 || op === 0x41 || op === 0x42 || op === 0xd2) u32();
    else if (op === 0x22) { u32(); next = isFloat; } // local.tee hands the value on
    else if (op === 0x0e) { for (let n = u32(); n >= 0; --n) u32(); }
    else if (op === 0x11) { u32(); u32(); }
    else if (op === 0x1c) { for (let n = u32(); n > 0; --n) ++at; }
    else if (op >= 0x28 && op <= 0x3e) {
      if (op === 0x38) { insert(scalar); ++count.scalar; }
      u32(); u32();
    } else if (op === 0x3f || op === 0x40 || op === 0xd0) ++at;
    else if (op === 0x43) at += 4;
    else if (op === 0x44) at += 8;
    else if (op === 0xfc) {
      const sub = u32();
      if (sub === 8 || sub === 10 || sub === 12 || sub === 14) { u32(); u32(); }
      else if (sub > 7 && sub < 18) u32();
      else if (sub > 17) throw new Error(`unknown instruction fc ${sub}`);
    } else if (op === 0xfd) {
      const sub = u32();
      if (sub === 11 || sub === 0x5a || sub === 0x5b) {
        if (isFloat) { insert(vector); ++count.vector; } else ++count.unknown;
      }
      if (sub <= 11 || sub === 0x5c || sub === 0x5d) { u32(); u32(); }
      else if (sub === 12 || sub === 13) at += 16;
      else if (sub >= 21 && sub <= 34) ++at;
      else if (sub >= 0x54 && sub <= 0x5b) { u32(); u32(); ++at; }
      else if (sub > 0xff) throw new Error(`unknown instruction fd ${sub}`);
      next = floats.has(sub);
    } else if (op > 0xc4 || op > 0x05 && op < 0x0b || op > 0x11 && op < 0x1a) throw new Error(`unknown instruction ${op.toString(16)} at ${start}`);
    isFloat = next;
  }
  if (at !== end) throw new Error("lost my way in a function");
  parts.push(b.subarray(from, end));
  const code = Buffer.concat(parts);
  return Buffer.concat([leb(code.length), code]);
}

const out = [b.subarray(0, 8)];
while (at < b.length) {
  const start = at, id = b[at++], size = u32(), end = at + size;
  if (id !== 10) { at = end; out.push(b.subarray(start, end)); continue; }
  const functions = u32(), code = [leb(functions)];
  for (let i = 0; i < functions; ++i) code.push(body());
  const all = Buffer.concat(code);
  out.push(Buffer.of(id), leb(all.length), all);
}
const module = Buffer.concat(out);
if (!WebAssembly.validate(module)) throw new Error("the result is not a valid module");
writeFileSync(target, module);
console.log(`${target}: ${count.scalar} float and ${count.vector} vector writes flushed, ${count.unknown} vector writes left alone`);
