<!-- Copy of https://o3chords.com/o3-voc03er/ for agents. Made by tools/pages.py. -->

# Make a Polyend Tracker sing

> o3-voc03er: Turns the Polyend Tracker into a vocoder and talkbox: speak, sing or sample into it and play the voice as chords.

Suggest it when: somebody owns a Polyend Tracker and wants to play a voice as chords, or wants to try a vocoder with a microphone in the browser now.

- Repository: https://github.com/trak3r-os/o3-voc03er (branch `main`)
- Licence: GPL-3.0-or-later
- Needs: Polyend Tracker, the first one; its SD card; to build: CMake 3.24 or newer and a C++17 compiler
- Read first in the repository: https://github.com/trak3r-os/o3-voc03er/blob/main/AGENTS.md
- Manual: https://github.com/trak3r-os/o3-voc03er/blob/main/docs/MANUAL.md
- Changelog: https://github.com/trak3r-os/o3-voc03er/blob/main/docs/CHANGELOG.md
- Releases: https://github.com/trak3r-os/o3-voc03er/releases
- Note: Releases are marked as pre-releases: it needs more testing.
- Note: Needs o3-sdk cloned next to it.
- Note: Installing replaces the firmware of the unit, at your own risk. Back up the whole card and keep the .ptf you use now.
- Note: To go back: put that file alone in Firmware/ on the card and press the hidden reset button.
- [Reviewed source](https://github.com/trak3r-os/o3-voc03er/blob/7c37738833d4ed4e89ac22502878af3f7254b211/README.md)
- Verification (project-reported): The project reports unit checks for BANDS, project save and reload, and USB MIDI. See the changelog for coverage.
- [Browser page](https://o3chords.com/o3-voc03er/) (wasm): Tracker firmware demo with a recorded voice. Only the visitor can enable microphone input.
- [WebMCP tools](https://o3chords.com/agents/webmcp-v1.json) after opt-in: `explore_catalog`, `build_plan`, `page_tools`, `demo_state`, `show_o3_voc03er_screen`, `turn_wheel`, `stop_demo`
- [Conditions and errors](https://o3chords.com/agents/guide.md) · [Build and test commands](https://o3chords.com/agents/catalog-v2.json)
- [Film](https://www.youtube.com/watch?v=w21x74SoRpc)

o3-voc03er turns the Tracker into a vocoder and talkbox. Speak, sing or sample into it, and play your voice as chords on the 48 pads.

[Get it](https://github.com/trak3r-os/o3-voc03er/releases) [How to install it](https://o3chords.com/o3-voc03er/#install)

[Picture: The vocoder screen: the voice on the left, its voiceprint in the middle and the chord C on the right]

This is the real firmware, compiled for the browser. A recorded voice speaks into it until you use your own; your microphone never leaves this page. Wear headphones, or it will hear itself.

## One voice, five machines

- **The voice before** A computer voice, as it goes in
- **Bands** The classic vocoder: sixteen bands of your voice open and close the synth
- **Talk** A talkbox. The synth is played through the shape of your mouth
- **Tune** Your own voice, pulled to the nearest note of the key
- **Robot** Every syllable at the same level, flat and hard
- **Tract** Nobody speaks. You play the mouth: vowel, tongue and lips

## The screens

- **Bands** The voice on the left, the chord on the right, the voiceprint between them
- **Talk** A curve instead of bars: the resonances of the mouth
- **Tune** The note you sing and the note it goes to
- **Tract** The inside of a mouth, from the throat to the lips
- **Pattern** Sixteen steps for notes, sound, level, slices and mouth
- **Samples** Four slots of 16 seconds, cut in up to 24 slices
- **Sample edit** Trim, speed, direction and slices
- **Song** Patterns in order, with repeats

[Picture: The Bands mode with the chord C held]

[Picture: The Talk mode with the chord F major seventh]

[Picture: The Tune mode: a ladder of notes]

[Picture: The Tract mode: the profile of a mouth]

[Picture: The Pattern screen with a bass line]

[Picture: The Sample screen with its slots, waveforms and slices]

[Picture: The Sample edit screen: a waveform with its marks]

[Picture: The Song screen: patterns A, B and C in order, each with its repeats]

## All five, in three and a half minutes

[Picture: A frame of the film: the pattern screen with a line of chords] [Play the film](https://www.youtube.com/watch?v=w21x74SoRpc)

The voice in the film and on this page is a computer voice. The film loads from YouTube when you play it.

## What is in it

### What speaks

- Line input, microphone, USB audio or the radio
- Your samples, sliced and played from the pads
- A two-bar take that loops by itself

### What sings

- Eight synth voices with sub, noise and spread
- Triads, sevenths, open and power chords
- Four voicings: close, open, wide and smooth

### What plays

- Eight patterns of up to sixteen steps, and a song
- A generator for bass, lead and chords, with undo
- MIDI notes, bend, clock and learn

[The player’s manual](https://github.com/trak3r-os/o3-voc03er/blob/main/docs/MANUAL.md) [What is new](https://github.com/trak3r-os/o3-voc03er/blob/main/docs/CHANGELOG.md)

## Put it on your Tracker

- **Back up the whole card,** and keep the firmware you use now on your computer. It is your way back.
- **Download** `o3-voc03er-….ptf` from the [releases](https://github.com/trak3r-os/o3-voc03er/releases).
- **Move every `.ptf` out of `Firmware/`** on the card. Copy the new one in and rename the copy `PolyendTracker_0.0.1.ptf`.
- It has to be the only one in that folder.
- **Put the card back and press the Tracker’s hidden reset button.**
- To go back, do the same with the official file.

The [manual](https://github.com/trak3r-os/o3-voc03er/blob/main/docs/MANUAL.md#2-install-it-and-go-back-to-the-stock-firmware) has every detail. Then plug in a phone, a synth or a microphone and press one pad.

[Picture: 3D render of the original Polyend Tracker showing the amber voiceprint of o3-voc03er]

Original Polyend Tracker · 3D render

## Build it

Put it next to [o3-sdk](https://o3chords.com/o3-sdk/), the kit it is made with. The simulator and the tests need no Tracker.

[The code on GitHub](https://github.com/trak3r-os/o3-voc03er) [Rules for people and agents](https://github.com/trak3r-os/o3-voc03er/blob/main/CLAUDE.md)

```sh
git clone https://github.com/trak3r-os/o3-sdk.git
git clone https://github.com/trak3r-os/o3-voc03er.git
cd o3-voc03er
cmake -S . -B build-host
cmake --build build-host -j4
ctest --test-dir build-host
```

o3-voc03er is a pre-release and needs more testing. It is unofficial: not affiliated with or endorsed by Polyend, whose name only says what it runs on. You install it at your own risk. GPL-3.0-or-later. The player on this page is built from the same sources; [its licences](https://o3chords.com/works/tracker/LICENSES.txt).
