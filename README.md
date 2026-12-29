# o3chords.com

The home of nine projects that make music, or light for it. Every project is a note and every row of the front page is a chord:

| Chord | Notes |
|---|---|
| **C major** | C [o3Chords](https://o3chords.com/o3chords/) · E [rpi-audio](https://o3chords.com/rpi-audio/) · G [zero-synth](https://o3chords.com/zero-synth/) |
| **F major** | F [track3r-os](https://o3chords.com/track3r-os/) · A [o3-303](https://o3chords.com/o3-303/) · C [o3-voc03er](https://o3chords.com/o3-voc03er/) |
| **G major** | B [o3-sdk](https://o3chords.com/o3-sdk/) · D [ScratchTJ](https://o3chords.com/scratchtj/) · G [KuboShow](https://o3chords.com/kuboshow/) |

It is a folder of static files: GitHub Pages serves `main` as it is, with no build step, and every push goes live in about a
minute. To look at it before a push: `python3 -m http.server` in this folder.

## Where things are

| Folder | What it is | Where its content comes from |
|---|---|---|
| `/` | Front page: `index.html`, `hub.css`, `hub.js`, and `chords.js`, which plays the notes and the chords. Neutral ground, one typeface (Archivo) and one colour for each project. The three bars of the mark are the first chord: orange, dark red and blue, always in that order | Written here |
| `family.css` | The strip that joins the projects on top of every page | The styles are written here; `tools/pages.py` writes the strip |
| `o3chords/` | [o3Chords](https://github.com/trak3r-os/esp-o3Chords). Its pictures, films and CAD files stay in `/art`, `/media` and `/cad`, so that older links keep working | Written here; `art/solo.wasm` comes from `tools/build-solo.sh` |
| `rpi-audio/` | [rpi-audio](https://github.com/trak3r-os/rpi5-audioface) | **Generated.** Run `python3 tools/build-manual.py --site PATH/rpi-audio` in that repository, and then `python tools/pages.py` here; `media/` and `case/` are kept here |
| `zero-synth/` | [zero-synth](https://github.com/trak3r-os/zero-synth). `player/` is the real firmware compiled to WebAssembly | Pages written here; the player comes from `tools/zero-player/`, the case files from `tools/zero-case/` |
| `track3r-os/`, `o3-303/`, `o3-voc03er/`, `o3-sdk/`, `scratchtj/`, `kuboshow/` | A page for each of the other six, with its own type and colour in `style.css` | Written here. The screens come from the simulator of each project |
| `works/` | What those six share: `works.css`, `works.js` and their typefaces | Written here |
| `works/tracker/` | o3-303 and o3-voc03er, playable: their real code compiled to WebAssembly, and `unit.js`, the panel of the Tracker | `tools/tracker-player/build.sh` |
| `scratchtj/deck/` | The turntable you can scratch with a finger | Written here |
| `agents/`, `llms.txt`, `llms-full.txt`, `*.md` beside each page | The same site for AI agents | See below |

`learn.html`, `build.html` and `es.html` at the root only redirect to the place where the o3Chords pages live now, and
`index.html` does the same for its old section links (`/#bom`, `/#play`…).

The films are on YouTube (`data-video`) and load only when somebody plays them. `kuboshow/film.mp4` and `o3-sdk/film.mp4` are kept here.

## After changing a page

```sh
python tools/pages.py           # strip, footer, data for search engines, Markdown copies, llms.txt and the sitemap
python tools/pages.py --check   # fails if something is out of date
python tools/social.py          # icons and the pictures for sharing, when a title, a note or a render changes
```

`agents/catalog-v2.json` is the list of projects that all of it comes from: name, note, chord, repository, branch, licence, parts,
documents and commands. To add a project, add it there and give it a page with the marks `<!-- foot -->` and `<!-- data -->`.

## For agents

[llms.txt](llms.txt) follows the [proposal](https://llmstxt.org/) and is where an agent starts. [catalog-v2.json](agents/catalog-v2.json) has the nine projects and its [schema](agents/schema-v2.json); the [guide](agents/guide.md) says how to help somebody with them. Every page has a Markdown copy beside it.

[Catalog v1](agents/catalog-v1.json) preserves the first three build plans and the browser sound bank. V2 contains all nine records. Pin the reviewed upstream commit in `revision`, describe the scope of the hardware evidence separately from release status and check the source links before changing a record. The first three owner reports must match v1. The ScratchTJ Short comes from the v2 record, including its direct link and author. The player uses the manual-load clip flag.

`tools/webmcp.py` derives the page directory and input schemas from the catalogue, the bank, keypad scales and gallery controls. `python tools/pages.py` regenerates [webmcp-v1.json](agents/webmcp-v1.json), checks its [schema](agents/schema-webmcp-v1.json) and updates the guide, page metadata and Markdown. Each supported document loads the small consent adapter. Only an explicit opt-in imports the handlers and fetches the catalogues. Controls stay on the current page. The KuboShow service is separate and the adapter never contacts it.

When the player changes, run `python tools/catalog.py` from the root to rebuild all engine and preset entries from the shipped bank. Review upstream revisions and site build guides before editing agents/projects.json. Update guide.md alongside changes. This deliberately keeps external branches from changing published hardware advice unattended. No scheduled jobs or secrets.

With Python 3, jsonschema, playwright and Chromium installed:

```sh
python tools/pages.py --check
python tools/catalog.py --check
python -m http.server 8210 --bind 127.0.0.1
# In another terminal, optionally set CHROME to a local Chromium executable.
python tools/test_agents.py
python tools/test_projects.py
python tools/counts/test.py
```

[Chrome WebMCP](https://developer.chrome.com/docs/ai/agents) registration uses [AbortSignal](https://developer.chrome.com/docs/ai/webmcp/updates) and rejects stale calls even on implementations that ignore it. The suite exercises fallback and mock calls with real local WASM. The experimental browser check covers registration only. Validate discovery, invocation and revocation with an actual browser agent before claiming interoperability. No physical devices are exercised.

### Future remote MCP proposal

Consider a separate read-only service exposing catalog versions as resources and project lookup as a tool. Pin validated snapshots, reject arbitrary URLs, cap response sizes and rate-limit requests. Review hosting cost, access policy and licence attribution before deployment. Keep audio and hardware controls out of the service.
