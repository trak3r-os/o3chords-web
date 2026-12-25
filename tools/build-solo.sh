#!/bin/sh
# Builds art/solo.wasm from the firmware sources.
# Usage: tools/build-solo.sh path/to/esp-o3Chords
# Needs zig 0.17, for example from "pip install ziglang" (then ZIG="python3 -m ziglang").
set -e
here=$(cd "$(dirname "$0")" && pwd)
${ZIG:-zig} c++ -target wasm32-wasi -mexec-model=reactor -std=c++17 -Os -flto -s \
  -fno-exceptions -fno-rtti -I "$1/src" \
  "$here/solo.cpp" "$1/src/engine/solo_player.cpp" -o "$here/../art/solo.wasm"
