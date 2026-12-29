// No filesystem, network, clock or device capabilities imported by the reactor.
export function boot(module) {
  const badFile = () => 8;
  const instance = new WebAssembly.Instance(module, {
    wasi_snapshot_preview1: {fd_close: badFile, fd_write: badFile, fd_seek: badFile}
  });
  instance.exports._initialize();
  instance.exports.advance(0);
  return instance.exports;
}
