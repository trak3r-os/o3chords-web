# o3chords.com

The website of three open music projects. It is a folder of static files: GitHub Pages serves `main` as it is, with no
build step, and every push goes live in about a minute.

| Folder | What it is | Where its content comes from |
|---|---|---|
| `/` | Front page: `index.html`, `hub.css`, `hub.js`. Neutral ground, one typeface (Archivo) and one colour for each product: o3Chords `#ff5025`, rpi-audio `#b3123f`, zero-synth `#1a3cff`, always in that order. The three bars of the mark are the three products | Written here |
| `family.css` | The strip that joins the projects on top of every page | Written here |
| `o3chords/` | [o3Chords](https://github.com/trak3r-os/esp-o3Chords). Its pictures, films and CAD files stay in `/art`, `/media` and `/cad`, so that older links keep working | Written here; `art/solo.wasm` comes from `tools/build-solo.sh` |
| `rpi-audio/` | [rpi-audio](https://github.com/trak3r-os/rpi5-audioface) | **Generated.** Run `python3 tools/build-manual.py --site PATH/rpi-audio` in that repository; `media/` and `case/` are kept here |
| `zero-synth/` | [zero-synth](https://github.com/trak3r-os/zero-synth). `player/` is the real firmware compiled to WebAssembly | Pages written here; the player comes from `tools/zero-player/`, the case files from `tools/zero-case/` |

`learn.html`, `build.html` and `es.html` at the root only redirect to the place where the o3Chords pages live now, and
`index.html` does the same for its old section links (`/#bom`, `/#play`…).

To look at the site before a push: `python3 -m http.server` in this folder.
