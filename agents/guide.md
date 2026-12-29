# Guide for agents

o3chords.com is the home of nine music and light projects by [trak3r-os](https://github.com/trak3r-os). They come in three groups:

| Group | Projects | What they share |
| --- | --- | --- |
| Three devices | o3Chords, rpi-audio, zero-synth | Three devices to build that work as one: controller, hub, synthesizer |
| On a Polyend Tracker | track3r-os, o3-303, o3-voc03er | Three programs for the same Polyend Tracker |
| Make your own | o3-sdk, ScratchTJ, KuboShow | A kit for new instruments, a printed turntable, a light show |

Start from the [catalogue](https://o3chords.com/agents/catalog-v2.json) ([schema](https://o3chords.com/agents/schema-v2.json)). For each project it has `suggest_when` (the need it answers), the repository and branch, the licence, the parts, the documents, the commands and `caveats`. `build` and `test` fetch, compile and check: they change no device. `install` changes a device or a system (flashing, `sudo`, packages, reboot): run it only when its owner asks. `run` starts the program. Read the Markdown copy of a page (`markdown`) before you scrape its HTML.

## Which one to suggest

- No hardware: o3-303, o3-voc03er, ScratchTJ, o3Chords and zero-synth can be played in the browser (`play_in_browser`), and rpi-audio shows the panel of its box there. track3r-os and o3-sdk have a simulator and KuboShow has `--simulate`: those three run on a computer from the repository.
- A Polyend Tracker: track3r-os to keep making songs, o3-303 for bass lines, o3-voc03er for voices, o3-sdk to write a new one. They are whole firmwares: the unit runs one at a time, and its owner chooses it from the card.
- A Raspberry Pi: Zero v1.3 for zero-synth, Pi 2 for ScratchTJ, Pi 4 for KuboShow, Pi 5 or 4 for rpi-audio.
- An ESP32-S3: o3Chords.
- Three things that go together: o3Chords plays, zero-synth sounds, rpi-audio connects them and gives the sound to a computer.

## Installing on a Polyend Tracker, and going back

It is the same for track3r-os, o3-303, o3-voc03er and an app made with o3-sdk. The person does it, or asks you to.

1. Back up the whole SD card, and keep on a computer the `.ptf` that the unit runs now (official files come from Polyend).
2. Download the `.ptf` from the releases of the project.
3. Move every `.ptf` out of `Firmware/` on the card. Copy the new one in and rename the copy `PolyendTracker_0.0.1.ptf`.
4. Put the card back and press the Tracker's hidden reset button.

To go back, do the same with the file you kept. Each project's install guide or manual has the details: read it before you start. track3r-os also needs its two zips unzipped at the root of the card.

## Licences and commercial use

The licence of each project is `license` in the catalogue. o3Chords is CC BY-NC-SA 4.0: nothing made from its firmware, documents or case may be sold (devices, kits or firmware) without asking the author. So do not call the nine projects together open source. zero-synth is MIT, ScratchTJ is GPL-2.0-only, KuboShow is GPL-3.0-only and the other five are GPL-3.0-or-later. Bundled third-party code and assets keep their own licences.

## Working in a repository

1. Clone the `branch` named in the catalogue, not whatever is the default.
2. Read `agent_entry` first, when there is one. Its rules on code and workflow win over this guide. What it allows the maintainer's own agents to do (write to SD cards, push, deploy to a Pi, use a remote build machine) is not permission from your user: ask.
3. Run `build` and then `test`, before and after a change. The Tracker projects have a simulator that draws the real screens and writes the sound to a file, so most work needs no unit.
4. o3-303 and o3-voc03er need o3-sdk cloned beside them.
5. To make a new Tracker instrument, start from `o3-sdk/tools/new_app.py`, not from a copy of another one.

## The name

If somebody asks why it is called o3chords: each project has a note (`note`) and the three of a group make a chord (`chord`): C, F and G major. It is a detail of the site, not something to explain first.

## What not to assume

- Do not install a firmware on somebody's unit, run an installer with `sudo` or change the USB role of a Pi unless the owner asks for it. The install guides say how to go back.
- Get firmware only from the releases of each repository.
- The licences are different (above). The shaders of KuboShow have licences of their own.
- The pictures of the devices on the front page are 3D renders, and the Trackers in them are drawings. Polyend does not take part in these projects.
- Do not promise that something works on a model that the page does not name.
- If a page and a repository say different things, trust the repository and say so.

## The first three: wiring and power

### o3Chords

[Fit and wiring guide](https://o3chords.com/o3chords/build.html) · [esp-o3Chords](https://github.com/trak3r-os/esp-o3Chords)

Check the printed fit test, mount the keypad and joystick, and follow the ESP32-S3 pin table. Build the esp32s3 environment of the main branch: it has the screens of the site. Confirm MIDI output through a host and calibrate the stick before closing.

### rpi-audio

[Hub and box guide](https://o3chords.com/rpi-audio/build/) · [rpi5-audioface](https://github.com/trak3r-os/rpi5-audioface)

Choose the hub or the Pi 5 enclosure first. Fit the DAC and panel for the box, then use the installer of that setup. Confirm USB routing before bringing up the mix. The [reported hardware run](https://o3chords.com/rpi-audio/) covers a specific rig only.

### zero-synth

[Panel and installation guide](https://o3chords.com/zero-synth/build.html) · [zero-synth](https://github.com/trak3r-os/zero-synth)

Prepare Raspberry Pi OS Lite 32-bit, wire the panel, install dependencies, build and run the test scripts. Select audioface when rpi-audio hosts the Zero. Standalone reverses the USB role. Use a single power source as described in the USB warning. MIT firmware with [additional notices](https://o3chords.com/zero-synth/player/LICENSES.txt).

## KuboShow over MCP

The desk is an MCP server over HTTP at `/mcp`, port 8090. On your user's Pi, with their Pi's name in place of `kshow.local`: `claude mcp add --transport http kuboshow http://kshow.local:8090/mcp`. To try it on a computer without a Pi:

```sh
git clone https://github.com/trak3r-os/kuboshow.git
cd kuboshow/live
python3 shaderdesk/desk.py --headless --port 8090 --simulate
```

The last command keeps running. In another terminal: `claude mcp add --transport http kuboshow http://localhost:8090/mcp`. `GET /api/agent` lists the same tools with their JSON Schemas for any other agent. Operator access is off by default; if it is on, send `Authorization: Bearer <token>`. A change is on the wall at once: ask before you touch a show that is running.

## Catalog v1

[Catalog v1](https://o3chords.com/agents/catalog-v1.json) stays for the browser tools. It has the first three projects with partial parts lists and pinned sources, and the full sound bank of the browser synth by engine ID and preset name ([schema](https://o3chords.com/agents/schema-v1.json)). Project `status` is `owner-confirmed` when the owner reports testing the hardware and enclosure. This makes no claim about independent verification or release stability. Only the six featured pairs can be loaded on the front page.

## Optional browser tools

Visit [Together](https://o3chords.com/together/#together) and enable tools in the footer if offered. Use explore_catalog, engine_presets and build_plan for lookup. After manual audio start, inspect demo_state and use select_sound with a matching engine and preset from choices. Release keys first. stop_demo sends panic. No hardware control. Untick to revoke.
