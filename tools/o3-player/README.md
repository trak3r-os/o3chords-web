# Rebuilding the o3Chords browser controller

[Control map, licensing, MIDI setup and limits](../../o3chords/player/guide.md)

The build takes a clean **esp-o3Chords** checkout. The pinned main revision includes the live joystick, all twelve presets and the production UI. The older feature/live-joystick branch is unnecessary. No ESP32 binary, service or runtime package is required. The built reactor is served from the same origin as the page.

## Reproduce

Use Python 3.12, Zig 0.17.1 (the ziglang Python wheel also works), g++ with C++17, Node 24 and Playwright Chromium on Linux. From the web repository root, use a fresh scratch directory and a separate virtual environment for build tools.

```sh
work=$(mktemp -d)
git clone https://github.com/trak3r-os/esp-o3Chords.git "$work/fw"
git -C "$work/fw" checkout --detach d9a0fada9487232f20140d03f3ffb2ed51e30ef6
python -m pip install --target "$work/compiler" ziglang==0.17.1
export ZIG="$work/compiler/ziglang/zig"
python tools/o3-player/build.py "$work/fw"
sha256sum o3chords/player/controller.wasm
python tools/o3-player/build.py "$work/fw" "$work/host.so"
python tools/o3-player/parity.py "$work/host.so"
python tools/catalog.py --check
python tools/pages.py --check
```

The checked-in module has SHA-256 `8c1a854b7284cc043f045a416530e156700f2a34a7fb69349a5429d1d5078d0c`. Both builds use the upstream host source lists from test/CMakeLists.txt. The script copies only stubs to a temporary directory. The USB write hook captures timestamped channel messages and esp_random gets the same deterministic sequence in both builds. The WASI target runs single-threaded, including timer callbacks, so its lock types are inert. The only WASI imports return bad-file-descriptor errors. No guest filesystem access is needed.

The bridge uses test/tools/device.h for the production loop, including the scheduler, note ledger, app state, input processing, settings and OLED renderer. The host and WASM tests compare clock, raw channel messages, status, framebuffer and encoded settings after every step. Identical results measure parity with the firmware host harness. They cannot measure USB delivery or audio latency.

## Browser checks

Install Python packages jsonschema and playwright, then run `python -m playwright install chromium` or point CHROME to a local Chromium executable. Serve the web root with `python -m http.server 8210 --bind 127.0.0.1`. Run these in a second terminal.

```sh
python tools/o3-player/browser.py
python tools/test_projects.py
python tools/test_agents.py
python tools/counts/test.py
```

The instrument suite enters through the demo link and substitutes MIDIAccess before any page code. It needs no device or permission. For manual checks use [the local page](http://127.0.0.1:8210/o3chords/#play).

## Updating

Review changes to the host source list, Rig, production controls, config version, licences and USB sink. Update PIN in build.py, this file, the guide, agents/projects.json and agents/catalog-v2.json together. Review the storage key and codec when the config version changes. Refresh LICENSE.txt from upstream and NOTICES.txt if the runtime changes. Rebuild twice, update the hash, run parity, regenerate with `python tools/catalog.py && python tools/pages.py` and repeat all browser checks. Keep the physical output allowlist and gesture boundary separate from WebMCP and practice playback.
