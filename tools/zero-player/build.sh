#!/bin/sh
# Builds zero-synth/player/zero.wasm and presets.json, and the still in zero.js, from a zero-synth checkout.
# Usage: tools/zero-player/build.sh path/to/zero-synth [build directory]
# Needs zig 0.17, for example from "pip install ziglang" (then ZIG="python3 -m ziglang"),
# and node 18 or newer. JOBS sets how many files are compiled at once (default 4).
# Nothing of zero-synth is copied here: its sources are compiled as they are.
# Then check it: node tools/zero-player/test.mjs (sound), panel.mjs (screens).
set -e
here=$(cd "$(dirname "$0")" && pwd)
src=$(cd "$1" && pwd)
out="$here/../../zero-synth/player"
build=${2:-/tmp/zero-player-build}
mkdir -p "$build/obj" "$out"
version=$(sed -n 's/^project(zero-os VERSION \([0-9.]*\).*/\1/p' "$src/CMakeLists.txt")

echo "#define ZERO_OS_VERSION \"$version\"" > "$build/version.h"

target="-target wasm32-wasi -mexec-model=reactor -O3 -msimd128 -flto -fno-math-errno -DNDEBUG"
include="-I$here/shim -I$src/src -I$src/third_party/plaits"
cxx="c++ $target -std=c++17 -fno-exceptions -fno-rtti -w -include $here/shim/no_exceptions.h -include $build/version.h $include"
cc="cc $target -std=gnu99 -w $include"

# The core as CMakeLists.txt lists it, without what needs a Pi, a USB port or files:
# daemon, GPIO, LINK, Tracker discovery, configuration, WAV and offline rendering.
core=$(sed -n '/^add_library(zero_core STATIC/,/^)/p' "$src/CMakeLists.txt" | grep -o 'src/.*\.cpp' |
  grep -vE 'daemon_main|gpio_panel_input|track3r_link|tracker_discovery|app_config|wav_writer|offline_backend|engine_switcher|midi_parser')
plaits=$(sed -n '/^add_library(plaits_dsp STATIC/,/^)/p' "$src/CMakeLists.txt" | grep -o 'third_party/.*\.cc')
{
  for f in $core; do
    case $f in src/engines/*|src/dsp/*) size= ;; *) size=-Os ;; esac # only the sound has to be fast
    echo "$cxx $size -c $src/$f -o $build/obj/$(echo $f | tr / _).o"
  done
  for f in $plaits; do echo "$cxx -DTEST -c $src/$f -o $build/obj/$(echo $f | tr / _).o"; done
  for f in src/engines/felucca/felucca_bridge.c src/engines/fm6/fm6_bridge.c; do
    echo "$cc -c $src/$f -o $build/obj/$(echo $f | tr / _).o"
  done
  echo "$cxx -c $here/zero_player.cpp -o $build/obj/zero_player.o"
} > "$build/commands"
rm -f "$build"/obj/*.o
xargs -P "${JOBS:-4}" -I{} sh -c "${ZIG:-zig} {}" < "$build/commands"
${ZIG:-zig} c++ $target -s "$build"/obj/*.o -Wl,-z,stack-size=1048576 -Wl,--initial-memory=33554432 -o "$build/zero.wasm"
node "$here/flush.mjs" "$build/zero.wasm" "$out/zero.wasm" # no denormal numbers
chmod 644 "$out/zero.wasm"
ls -l "$out/zero.wasm"
[ -n "$NO_PACK" ] || node "$here/pack.mjs" "$src/presets"
