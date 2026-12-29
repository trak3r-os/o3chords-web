#!/bin/sh
# Builds works/tracker/o3-303.wasm, o3-voc03er.wasm and o3-sdk.wasm from three checkouts.
# Usage: tools/tracker-player/build.sh path/to/o3-sdk path/to/o3-303 path/to/o3-voc03er [build directory]
# Needs zig 0.17, for example from "pip install ziglang" (then ZIG="python3 -m ziglang"),
# python3 for the SDK's generators, and node 18 or newer to check the result.
# JOBS sets how many files are compiled at once (default 4). APPS="o3-303" builds one.
# Nothing of the three projects is copied here or changed: their sources are compiled as they are.
# Then check it: node tools/tracker-player/test.mjs
set -e
here=$(cd "$(dirname "$0")" && pwd)
sdk=$(cd "$1" && pwd)
acid=$(cd "$2" && pwd)
voc=$(cd "$3" && pwd)
build=${4:-/tmp/tracker-player-build}
mkdir -p "$build" "$here/../../works/tracker"
build=$(cd "$build" && pwd)
out=$(cd "$here/../../works/tracker" && pwd)
apps=${APPS:-o3-303 o3-voc03er o3-sdk}
py="${PYTHON:-python3} -I -B"
rm -rf "$build/obj" "$build/gen"
mkdir -p "$build/obj" "$build/gen"

version() { sed -n 's/^project([a-z0-9_]* VERSION \([0-9.]*\).*/\1/p' "$1/CMakeLists.txt"; }

# ---- what the SDK's CMake generates at build time -----------------------------------------------------------------------------
fonts=$sdk/third_party/fonts
$py "$sdk/tools/font_convert.py" --out "$build/gen/font_data.cpp" \
  --face "f16x32=$fonts/terminus/ter-u32b.bdf" --face "f10x20=$fonts/terminus/ter-u20b.bdf" \
  --face "f8x16=$fonts/spleen/spleen-8x16.bdf" --face "f6x12=$fonts/spleen/spleen-6x12.bdf" >/dev/null
$py "$sdk/tools/icon_convert.py" --out "$build/gen/icon_data.cpp" >/dev/null
$py "$acid/tools/gen_skin.py" --out "$build/gen/303" --check "$acid/tools/skin_assets.sha256" >/dev/null
$py "$sdk/tools/logo_convert.py" --png "$acid/logo/logo.png" --out "$build/gen/303/boot_logo.cpp" >/dev/null
echo "#define O3_303_VERSION \"$(version "$acid")\"" > "$build/gen/o3-303.version.h"
echo "#define O3_VOC03ER_VERSION \"$(version "$voc")\"" > "$build/gen/o3-voc03er.version.h"
for id in o3_303 o3_voc03er hello; do
  printf '#include <o3sdk/app/app.h>\nconst char* o3sdk_app_id() noexcept { return "%s"; }\n' "$id" > "$build/gen/$id.app_id.cpp"
done

# ---- compiler settings ---------------------------------------------------------------------------------------------------------
# No exceptions and no RTTI, as in the SDK's own build. -fsingle-precision-constant is a GCC flag clang does not have.
target="-target wasm32-wasi -mexec-model=reactor -msimd128 -flto -fno-math-errno -ffp-contract=off -DNDEBUG"
defs="-DO3SDK_RATE_44100=1 -DO3SDK_SGTL5000_I2S_CTRL=0x0130"
inc="-I$here/shim"
for d in "$sdk"/kit/*/include "$sdk/kit/ui/plot/include" "$sdk/platform/host/include" "$sdk/platform/mk66/include" \
  "$sdk/platform/mk66/audio/include" "$sdk/sim/include" "$sdk"/units/*/include "$sdk/extras/tract/include"; do
  [ -d "$d" ] && inc="$inc -I$d"
done
cxx="c++ $target -std=gnu++17 -fno-exceptions -fno-rtti -w -include $here/shim/port.h $defs"
: > "$build/commands"
: > "$build/done"

# compile <group> <-O3|-Os> <extra flags> <source>...: one object each, in obj/<group>/
compile() {
  group=$1 speed=$2 extra=$3
  shift 3
  mkdir -p "$build/obj/$group"
  for f in "$@"; do
    name=$(echo "$f" | sed "s|^$sdk/|sdk/|;s|^$acid/|o3-303/|;s|^$voc/|voc/|;s|^$build/|build/|;s|^$here/|player/|" | tr / _)
    echo "$cxx $speed $inc $extra -c $f -o $build/obj/$group/$name.o" >> "$build/commands"
  done
}

# The kit, the host fakes and the simulator: only the sound and the rasteriser have to be fast.
a=$sdk/platform/mk66/audio/src
compile common -Os "-I$sdk/third_party" \
  "$sdk"/kit/core/src/*.cpp "$sdk"/kit/eve/src/*.cpp "$sdk"/kit/ui/src/*.cpp "$sdk"/kit/ui/plot/src/*.cpp \
  "$sdk"/kit/app/src/*.cpp "$sdk"/kit/formats/src/*.cpp "$sdk"/kit/usb/src/*.cpp "$sdk/platform/mk66/src/crash_record.cpp" \
  "$a/pipeline.cpp" "$a/status.cpp" "$a/test_tone.cpp" "$a/diag.cpp" "$a/stem_map.cpp" "$a/test_signal.cpp" "$a/si4703.cpp" \
  "$sdk/platform/host/src/fakes.cpp" "$sdk/platform/host/src/png.cpp" "$sdk/platform/host/src/stb_image_write_impl.cpp" \
  "$sdk/platform/host/src/host_cycles.cpp" "$sdk/platform/host/src/fake_storage.cpp" "$sdk/platform/host/src/sha256.cpp" \
  "$sdk/sim/src/harness.cpp" "$here/shim/raster_display.cpp" "$build/gen/font_data.cpp" "$build/gen/icon_data.cpp"
# The rasteriser is nearly all the work there is: compiled on its own (no LTO) with a high inline limit, which measured fastest.
compile common -O2 "-fno-lto -mllvm -inline-threshold=2000" "$sdk/sim/src/eve_raster.cpp"
compile common -O3 "-I$sdk/third_party" "$sdk"/kit/dsp/src/*.cpp \
  "$a/taps.cpp" "$a/kernels.cpp" "$a/record_service.cpp" "$a/usb_audio_service.cpp" "$here/player.cpp"

tract_inc=""
tract_src=$(ls "$sdk"/extras/tract/src/*.cpp)

for app in $apps; do
  case $app in
    o3-303)
      i="-I$acid/app/include -I$build/gen/303"
      for d in "$acid"/units/*/include "$acid/app/seq/include"; do [ -d "$d" ] && i="$i -I$d"; done
      compile o3-303 -Os "$i -include $build/gen/o3-303.version.h" "$acid"/app/src/*.cpp "$acid"/app/src/skin/*.cpp "$build/gen/303/skin_assets.cpp" \
        "$build/gen/303/boot_logo.cpp" "$build/gen/o3_303.app_id.cpp"
      compile o3-303 -O3 "$i" "$acid"/app/seq/src/*.cpp "$acid"/units/*/src/*.cpp "$sdk/units/delay/src/delay.cpp" $tract_src
      ;;
    o3-voc03er)
      i="-I$voc/app/include"
      for d in "$voc"/units/*/include; do [ -d "$d" ] && i="$i -I$d"; done
      sources=$(sed -n 's/^o3sdk_app(o3_voc03er SOURCES \(.*\) DEPENDS .*/\1/p' "$voc/app/CMakeLists.txt")
      set --
      # One line GCC takes and clang refuses (an alias, inside namespace o3_voc03er, for its own namespace live): such a file is
      # compiled from a copy in the build directory without that line. It changes nothing: the name already means the same.
      alias='^namespace live = o3_voc03er::live;$'
      mkdir -p "$build/gen/voc"
      for f in $sources; do
        if grep -q "$alias" "$voc/app/$f"; then
          copy=$build/gen/voc/$(basename "$f")
          { printf '#line 1 "%s"\n' "$voc/app/$f"; sed "s/$alias//" "$voc/app/$f"; } > "$copy"
          set -- "$@" "$copy"
        else
          set -- "$@" "$voc/app/$f"
        fi
      done
      compile o3-voc03er -Os "$i -I$voc/app/src -include $build/gen/o3-voc03er.version.h" "$@" "$build/gen/o3_voc03er.app_id.cpp"
      compile o3-voc03er -O3 "$i" "$voc"/units/vocoder/src/*.cpp "$voc"/units/tract/src/*.cpp $tract_src
      ;;
    o3-sdk)
      compile o3-sdk -Os "" "$sdk/apps/hello/src/hello_app.cpp" "$build/gen/hello.app_id.cpp"
      compile o3-sdk -O3 "" "$sdk/units/synth/src/synth.cpp" "$sdk/units/delay/src/delay.cpp"
      ;;
    *) echo "unknown app $app" >&2; exit 1 ;;
  esac
done

xargs -P "${JOBS:-4}" -I{} sh -c "${ZIG:-zig} {}" < "$build/commands"

for app in $apps; do
  # The app's own objects are all linked in (nothing else names o3sdk_app()); the rest is dropped when nothing uses it.
  ${ZIG:-zig} c++ $target -O3 -s "$build"/obj/common/*.o "$build/obj/$app"/*.o \
    -Wl,-z,stack-size=1048576 -Wl,--initial-memory=33554432 -Wl,--max-memory=268435456 -o "$build/$app.wasm"
  node "$here/flush.mjs" "$build/$app.wasm" "$out/$app.wasm" # no denormal numbers
  chmod 644 "$out/$app.wasm"
  ls -l "$out/$app.wasm"
done

# The licences of what is in the modules, to be served next to them (the fonts' licences ask for it).
{
  echo "o3-303.wasm, o3-voc03er.wasm and o3-sdk.wasm are built from o3-sdk, o3-303 and o3-voc03er (GPL-3.0-or-later);"
  echo "their sources are those repositories. The screen's glyphs are Spleen (BSD-2-Clause) and Terminus (SIL OFL 1.1)."
  for f in "$sdk/LICENSE" "$fonts/spleen/LICENSE" "$fonts/terminus/OFL.TXT" "$sdk/third_party/stb/LICENSE" \
    "$sdk/THIRD_PARTY.md" "$acid/THIRD_PARTY.md" "$voc/THIRD_PARTY.md" "$sdk/extras/tract/LICENSES.md" "$acid"/third_party/*/LICENSE*; do
    [ -f "$f" ] || continue
    printf '\n\n======== %s ========\n\n' "$(echo "$f" | sed "s|^$sdk/|o3-sdk/|;s|^$acid/|o3-303/|;s|^$voc/|o3-voc03er/|")"
    cat "$f"
  done
} > "$out/LICENSES.txt"
