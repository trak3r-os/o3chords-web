# o3chords.com

The website of three open music projects. It is a folder of static files: GitHub Pages serves `main` as it is, with no
build step, and every push goes live in about a minute.

| Folder | What it is | Where its content comes from |
|---|---|---|
| `/` | Front page: `index.html`, `hub.css`, `hub.js`. Neutral ground, one typeface (Archivo) and one colour for each product: o3Chords `#ff5025`, rpi-audio `#b3123f`, zero-synth `#1a3cff`, always in that order. The three bars of the mark are the three products. The film is on YouTube (`data-video` in `index.html`) and loads only when somebody plays it; its chapters are in `hub.js` | Written here |
| `family.css` | The strip that joins the projects on top of every page | Written here |
| `o3chords/` | [o3Chords](https://github.com/trak3r-os/esp-o3Chords). Its pictures, films and CAD files stay in `/art`, `/media` and `/cad`, so that older links keep working | Written here; `art/solo.wasm` comes from `tools/build-solo.sh` |
| `rpi-audio/` | [rpi-audio](https://github.com/trak3r-os/rpi5-audioface) | **Generated.** Run `python3 tools/build-manual.py --site PATH/rpi-audio` in that repository; `media/` and `case/` are kept here |
| `zero-synth/` | [zero-synth](https://github.com/trak3r-os/zero-synth). `player/` is the real firmware compiled to WebAssembly | Pages written here; the player comes from `tools/zero-player/`, the case files from `tools/zero-case/` |

`learn.html`, `build.html` and `es.html` at the root only redirect to the place where the o3Chords pages live now, and
`index.html` does the same for its old section links (`/#bom`, `/#play`…).

To look at the site before a push: `python3 -m http.server` in this folder.

## Agent Hub v1

GitHub Pages serves the committed files directly. The [guide](agents/guide.md) covers the public contract. llms.txt follows the [proposal](https://llmstxt.org/) for discovery, with no ranking guarantee.

When the player changes, run `python tools/catalog.py` from the root to rebuild all engine and preset entries from the shipped bank. Review upstream revisions and site build guides before editing agents/projects.json. Update guide.md alongside changes. This deliberately keeps external branches from changing published hardware advice unattended. No scheduled jobs or secrets.

With Python 3, jsonschema, playwright and Chromium installed:

```sh
python tools/catalog.py --check
python -m http.server 8210 --bind 127.0.0.1
# In another terminal, optionally set CHROME to a local Chromium executable.
python tools/test_agents.py
```

[Chrome WebMCP](https://developer.chrome.com/docs/ai/agents) registration uses [AbortSignal](https://developer.chrome.com/docs/ai/webmcp/updates) and rejects stale calls even on implementations that ignore it. The suite exercises fallback and mock calls with real local WASM. The experimental browser check covers registration only. Validate discovery, invocation and revocation with an actual browser agent before claiming interoperability. No physical devices are exercised.

### Future remote MCP proposal

Consider a separate read-only service exposing catalog versions as resources and project lookup as a tool. Pin validated snapshots, reject arbitrary URLs, cap response sizes and rate-limit requests. Review hosting cost, access policy and licence attribution before deployment. Keep audio and hardware controls out of the service.
