# tracker-player

Three apps of the Tracker hardware as WebAssembly modules for the web page: `o3-303.wasm`, `o3-voc03er.wasm` and `o3-sdk.wasm`
(the SDK's example app, HELLO), played by `../../works/tracker/tracker.js` (its head comment is the API). It is the o3-sdk simulator
(`sim::Harness`) with the app's own code, compiled as it is.

```sh
python3 -m venv venv && venv/bin/pip install ziglang
ZIG="$PWD/venv/bin/python -m ziglang" tools/tracker-player/build.sh ../o3-sdk ../o3-303 ../o3-voc03er
node tools/tracker-player/test.mjs
node tools/tracker-player/test.mjs o3-303 --native o3-303=../o3-303/build-host/app/o3_303_sim   # same steps, both, compared
```

- `player.cpp` stands in for the simulator's `sim_main.cpp`: buttons, pads, encoder, input in; screen, LEDs, sound out.
- `shim/` is what the browser lacks (`<fstream>`, `<filesystem>`), and `raster_display.cpp`, which replaces the simulator's file of
  that name: a frame is rasterised only when the page takes a picture, and not at all when nothing changed.
- One line of o3-voc03er (`namespace live = o3_voc03er::live;`) is accepted by GCC and refused by clang: `build.sh` compiles a
  copy of that file without it, in the build directory.
- `flush.mjs` (from tools/zero-player) turns denormal numbers into zeroes in the module.
- There is no SD card: nothing is saved, and the screens that need a card say NO CARD.

Licences: o3-sdk, o3-303 and o3-voc03er are GPL-3.0-or-later (their LICENSE and THIRD_PARTY.md files), so the modules are too:
the page that serves them should link to the sources.
