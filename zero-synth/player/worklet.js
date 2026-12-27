// The audio side of zero.js: ZERO-OS (zero.wasm) inside an AudioWorklet, with
// the few system calls its C library needs. The factory presets are files for
// the firmware, so a small file system in memory serves them; presets saved on
// the panel are written there too and last as long as the page.
// tools/zero-player/test.mjs runs this same file in node.

const E = {OK: 0, BADF: 8, EXIST: 20, INVAL: 28, NOENT: 44, NOTDIR: 54};
const DIRECTORY = 3, REGULAR = 4;

const text = bytes => { // no TextDecoder in a worklet, and the firmware only writes ASCII
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return s;
};
const bytes = string => Uint8Array.from(string, c => c.charCodeAt(0));
const seconds = globalThis.performance ? () => performance.now() / 1000 : () => Date.now() / 1000;

// Files by path without the leading slash. A file is a Uint8Array, a directory
// is null, and a function is a file that is made when it is first opened.
class Files {
  constructor() {
    this.nodes = new Map([["", null]]);
    this.open = new Map();
    this.next = 4; // 3 is the root directory
    this.clock = 0;
  }
  put(path, data) {
    for (let at = path.indexOf("/"); at > 0; at = path.indexOf("/", at + 1)) this.nodes.set(path.slice(0, at), null);
    this.nodes.set(path, data);
  }
  read(path) {
    let data = this.nodes.get(path);
    if (typeof data === "function") this.nodes.set(path, data = data());
    return data;
  }
  list(path) {
    const start = path ? path + "/" : "", names = [];
    for (const name of this.nodes.keys())
      if (name && name.startsWith(start) && !name.includes("/", start.length)) names.push(name.slice(start.length));
    return names;
  }

  // The WASI calls the module imports. `memory` is set once it is running.
  imports() {
    const view = () => new DataView(this.memory.buffer);
    const name = (at, length) => { // the C library only names files from the root
      const parts = [];
      for (const part of text(new Uint8Array(this.memory.buffer, at, length)).split("/"))
        if (part === "..") parts.pop(); else if (part && part !== ".") parts.push(part);
      return parts.join("/");
    };
    const stat = (at, path) => {
      const data = this.read(path);
      new Uint8Array(this.memory.buffer, at, 64).fill(0);
      view().setUint8(at + 16, data ? REGULAR : DIRECTORY);
      view().setBigUint64(at + 24, 1n, true);
      view().setBigUint64(at + 32, BigInt(data ? data.length : 0), true);
      return E.OK;
    };
    const vectors = function* (at, count) {
      for (let i = 0; i < count; ++i, at += 8) yield [view().getUint32(at, true), view().getUint32(at + 4, true)];
    };
    const file = (fd, use) => { const f = this.open.get(fd); return f ? use(f) : E.BADF; };
    return {
      fd_prestat_get: (fd, at) => {
        if (fd !== 3) return E.BADF;
        view().setUint32(at, 0, true);
        view().setUint32(at + 4, 1, true);
        return E.OK;
      },
      fd_prestat_dir_name: (fd, at) => { view().setUint8(at, 47); return E.OK; },
      path_open: (dir, flags, at, length, how, rights, inherited, mode, result) => {
        const path = name(at, length);
        if (!this.nodes.has(path)) {
          if (!(how & 1)) return E.NOENT;
          this.put(path, new Uint8Array(0));
        } else if (how & 4) return E.EXIST;
        if (how & 2 && this.nodes.get(path) !== null) return E.NOTDIR;
        if (how & 8) this.nodes.set(path, new Uint8Array(0));
        this.open.set(this.next, {path, at: 0});
        view().setUint32(result, this.next++, true);
        return E.OK;
      },
      fd_close: fd => this.open.delete(fd) ? E.OK : E.BADF,
      fd_read: (fd, at, count, result) => file(fd, f => {
        const data = this.read(f.path);
        let done = 0;
        for (const [to, size] of vectors(at, count)) {
          const part = data.subarray(f.at, f.at + size);
          new Uint8Array(this.memory.buffer).set(part, to);
          f.at += part.length;
          done += part.length;
        }
        view().setUint32(result, done, true);
        return E.OK;
      }),
      fd_write: (fd, at, count, result) => {
        let done = 0;
        const f = this.open.get(fd);
        for (const [from, size] of vectors(at, count)) {
          const part = new Uint8Array(this.memory.buffer, from, size);
          if (f) {
            const old = this.read(f.path), data = new Uint8Array(Math.max(old.length, f.at + size));
            data.set(old);
            data.set(part, f.at);
            f.at += size;
            this.nodes.set(f.path, data);
          } else if (this.log) this.log(text(part));
          done += size;
        }
        view().setUint32(result, done, true);
        return E.OK;
      },
      fd_seek: (fd, offset, whence, result) => file(fd, f => {
        f.at = Number(offset) + (whence === 1 ? f.at : whence === 2 ? this.read(f.path).length : 0);
        view().setBigUint64(result, BigInt(f.at), true);
        return E.OK;
      }),
      fd_readdir: (fd, at, size, cookie, used) => file(fd, f => {
        // The list is kept while the directory is open.
        const names = f.names ??= this.list(f.path), end = at + size, start = at;
        for (let i = Number(cookie); i < names.length && at < end; ++i) {
          const entry = new Uint8Array(24 + names[i].length), v = new DataView(entry.buffer);
          v.setBigUint64(0, BigInt(i + 1), true);
          v.setBigUint64(8, BigInt(i + 1), true); // without an inode the C library would ask for every file
          v.setUint32(16, names[i].length, true);
          v.setUint8(20, this.nodes.get(f.path ? f.path + "/" + names[i] : names[i]) === null ? DIRECTORY : REGULAR);
          entry.set(bytes(names[i]), 24);
          const part = entry.subarray(0, end - at);
          new Uint8Array(this.memory.buffer).set(part, at);
          at += part.length;
        }
        view().setUint32(used, at - start, true);
        return E.OK;
      }),
      fd_fdstat_get: (fd, at) => {
        const f = this.open.get(fd);
        if (fd > 3 && !f) return E.BADF;
        new Uint8Array(this.memory.buffer, at, 24).fill(0);
        view().setUint8(at, fd === 3 || (f && this.nodes.get(f.path) === null) ? DIRECTORY : fd < 3 ? 2 : REGULAR);
        view().setBigUint64(at + 8, 0x1fffffffn, true);
        view().setBigUint64(at + 16, 0x1fffffffn, true);
        return E.OK;
      },
      fd_fdstat_set_flags: () => E.OK,
      fd_sync: () => E.OK,
      path_filestat_get: (dir, flags, at, length, result) => {
        const path = name(at, length);
        return this.nodes.has(path) ? stat(result, path) : E.NOENT;
      },
      path_create_directory: (dir, at, length) => {
        const path = name(at, length);
        if (this.nodes.has(path)) return E.EXIST;
        this.nodes.set(path, null);
        return E.OK;
      },
      path_remove_directory: () => E.NOENT,
      path_unlink_file: (dir, at, length) => this.nodes.delete(name(at, length)) ? E.OK : E.NOENT,
      path_rename: (dir, from, fromLength, to, at, length) => {
        const path = name(from, fromLength);
        if (!this.nodes.has(path)) return E.NOENT;
        this.nodes.set(name(at, length), this.nodes.get(path));
        this.nodes.delete(path);
        return E.OK;
      },
      environ_sizes_get: (count, size) => { view().setUint32(count, 0, true); view().setUint32(size, 0, true); return E.OK; },
      environ_get: () => E.OK,
      // The steady clock moves two milliseconds every time it is read. The
      // firmware uses it to cut slow jobs (reading a bank, rolling a sound)
      // into slices of 14 ms of a Pi Zero; here a slice is then a fixed, small
      // amount of work that fits between two audio blocks. The panel's own time
      // is counted in audio frames.
      clock_time_get: (id, precision, at) => {
        view().setBigUint64(at, BigInt(id === 0 ? Date.now() : this.clock += 2) * 1000000n, true);
        return E.OK;
      },
      proc_exit: code => { throw new Error("zero.wasm stopped with code " + code); }
    };
  }
}

// The factory bank as files. presets.json keeps the values by parameter, one
// list per id with a value for every preset; the firmware gets the text of
// docs/PRESET_FORMAT.md back.
function mount(files, bank) {
  for (const engine of bank.engines)
    engine.presets.forEach(([file, name, category], i) => files.put(`presets/${engine.id}/${file}.json`, () => {
      const parameters = {};
      for (const id in engine.values) parameters[id] = engine.values[id][i];
      return bytes(JSON.stringify({version: 1, name, engine: engine.id, category, parameters}));
    }));
}

class Core {
  constructor(files, exports, rate) {
    this.files = files;
    this.x = exports;
    exports._initialize();
    exports.create(rate);
  }
  static async start(wasm, bank, rate, log) {
    const files = new Files();
    files.log = log;
    if (bank) mount(files, bank);
    const wasi = files.imports();
    const {instance} = await WebAssembly.instantiate(wasm, {env: {seconds}, wasi_snapshot_preview1: wasi});
    files.memory = instance.exports.memory;
    return new Core(files, instance.exports, rate);
  }
  render(left, right) {
    const n = left.length, x = this.x;
    x.render(n);
    const buffer = x.memory.buffer;
    if (buffer !== this.buffer) { // the memory grew
      this.buffer = buffer;
      this.left = new Float32Array(buffer, x.left(), 2048);
      this.right = new Float32Array(buffer, x.right(), 2048);
    }
    for (let i = 0; i < n; ++i) {
      left[i] = this.left[i];
      right[i] = this.right[i];
    }
  }
  string(at) {
    const m = new Uint8Array(this.x.memory.buffer);
    let end = at;
    while (m[end]) ++end;
    return text(m.subarray(at, end));
  }
  frame() { return new Uint8Array(this.x.memory.buffer, this.x.frame(), 1024).slice(); }
  state() { return this.string(this.x.state()); }
  load(engine, preset) {
    new Uint8Array(this.x.memory.buffer).set(bytes(engine), this.x.textBuffer());
    this.x.load(engine.length, preset);
  }
}

class ZeroProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.running = true;
    this.waiting = [];
    this.last = "";
    this.sinceState = 0;
    this.port.onmessage = ({data}) => this.receive(data);
  }
  async receive([what, ...args]) {
    if (what === "start") {
      try {
        const core = await Core.start(args[0], args[1], sampleRate);
        for (const [call, ...rest] of this.waiting) this.call(core, call, rest);
        this.core = core;
        this.port.postMessage({ready: true, frame: core.frame(), state: core.state()});
      } catch (error) {
        this.port.postMessage({error: String(error && error.stack || error)});
      }
    } else if (what === "stop") this.running = false;
    else if (this.core) this.call(this.core, what, args);
    else this.waiting.push([what, ...args]);
  }
  call(core, what, args) {
    if (what === "load") core.load(...args);
    else core.x[what](...args);
  }
  process(inputs, [output]) {
    const core = this.core;
    if (!core) return this.running;
    try {
      core.render(output[0], output[1] ?? output[0]);
      if (core.x.frameChanged()) this.port.postMessage({frame: core.frame()});
      if ((this.sinceState += output[0].length) > sampleRate / 12) {
        this.sinceState = 0;
        const state = core.state();
        if (state !== this.last) this.port.postMessage({state: this.last = state});
      }
    } catch (error) {
      this.core = null;
      this.port.postMessage({error: String(error && error.stack || error)});
    }
    return this.running;
  }
}
ZeroProcessor.Core = Core; // for the tools

registerProcessor("zero-synth", ZeroProcessor);
