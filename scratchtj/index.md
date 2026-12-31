<!-- Copy of https://o3chords.com/scratchtj/ for agents. Made by tools/pages.py. -->

# A scratch turntable you can print

> ScratchTJ: A small scratch turntable to print: a hard-disk platter, a fader and a Raspberry Pi 2.

Suggest it when: somebody wants to scratch on a small deck they print and build with an old hard disk and a Raspberry Pi 2, or to try one in the browser.

- Repository: https://github.com/trak3r-os/scratchTJ (branch `main`)
- Licence: GPL-2.0-only
- Needs: Raspberry Pi 2; Raspberry Pi OS Lite, 32-bit; platter from a 3.5 inch hard disk; rotation sensor and Arduino Nano; scratch fader; sound card; printed parts
- Read first in the repository: https://github.com/trak3r-os/scratchTJ#readme
- Hardware: https://github.com/trak3r-os/scratchTJ/blob/main/docs/HARDWARE.md
- Installation: https://github.com/trak3r-os/scratchTJ/blob/main/docs/INSTALLATION.md
- How to play it: https://github.com/trak3r-os/scratchTJ/blob/main/docs/USAGE.md
- Settings: https://github.com/trak3r-os/scratchTJ/blob/main/docs/SETTINGS.md
- Printed parts: https://github.com/trak3r-os/scratchTJ/blob/main/enclosure/README.md
- Note: A fork of SC1000 and xwax; their authors keep their credit.
- Note: Build on the Pi. The installation guide lists the packages to install first and expects the user pi: the software uses paths under /home/pi.
- Note: make all in hw_test only compiles the hardware checks. Run them with sudo on the built instrument: hw_test/README.md.
- Note: Both videos show an earlier MK2 revision. The gallery shows the current build.
- Note: The deck in the browser is a model: it does not run the code of the instrument.
- [Reviewed source](https://github.com/trak3r-os/scratchTJ/blob/615b79b2e589873ac2d8b6aba314ecbca8329114/README.md)
- [Release index](https://github.com/trak3r-os/scratchTJ/releases) (availability varies)
- Verification (project-reported): The project reports building and testing on Raspberry Pi 2 Model B. Compiling hw_test alone does not exercise hardware.
- [Browser page](https://o3chords.com/scratchtj/) (simulation): Browser turntable model with its own audio engine. It does not run xwax.
- [WebMCP tools](https://o3chords.com/agents/webmcp-v1.json) after opt-in: `explore_catalog`, `build_plan`, `page_tools`, `demo_state`, `mute_beat`, `stop_demo`
- [Conditions and errors](https://o3chords.com/agents/guide.md) · [Build and test commands](https://o3chords.com/agents/catalog-v2.json)
- [Film](https://www.youtube.com/watch?v=ob8X8q4Xurs)

ScratchTJ is a small instrument for scratching: a platter from an old hard disk, a real scratch fader and a Raspberry Pi 2 in a 17 cm case. Your own beats and sounds, no laptop.

[Build one](https://o3chords.com/scratchtj/#build) [Try the deck](https://o3chords.com/scratchtj/#try) [Early MK2 clips](https://o3chords.com/scratchtj/#film)

[Picture: Render of the black ScratchTJ with four coloured buttons, a metal platter and a fader]

Reference case render · [See the finished build](https://o3chords.com/scratchtj/#photos)

Drag the platter. Hold X to cut the sound. One finger on the platter, another on the fader.

## The finished build

[[Picture: ScratchTJ from above with the controls on the left, the platter on the right and the fader below it]](https://o3chords.com/scratchtj/photos/top.webp)

The finished ScratchTJ in its black and gold printed case.

[[Picture: Rear view of ScratchTJ showing the red and white RCA sockets and the black knob]](https://o3chords.com/scratchtj/photos/deck.webp)

Rear view of the finished deck, with the RCA sockets facing the camera.

[[Picture: Close view of the metal disk, centre screw and horizontal fader]](https://o3chords.com/scratchtj/photos/fader.webp)

Move the platter with one hand and cut the sound with the fader.

[[Picture: Lit ScratchTJ display below the rotary encoder and push button]](https://o3chords.com/scratchtj/photos/screen.webp)

The circular position indicator and waveforms on the deck’s own screen.

## Early ScratchTJ MK2 footage

Both clips show an earlier MK2 revision. The builder reports that the [current build shown in the gallery](https://o3chords.com/scratchtj/#photos) performs better.

[Picture: Wired fader and test display on the workbench during early MK2 testing] [Load Build tests · 0:46](https://www.youtube.com/watch?v=ob8X8q4Xurs)

[ScratchTJ MK2 - get down](https://youtube.com/shorts/L9gylG18938?feature=share) by no3productionz · Open the Short on YouTube

Choose a clip to load YouTube, then press play.

## How it works

- **Your hand** The platter knows when you touch it, through its own bearing.
- **A magnet** It turns over a sensor with 16,384 steps a turn. Nothing rubs, so nothing wears.
- **The Pi** xwax, a DJ engine, moves the sound exactly as the platter moves. Let go and it slips back to speed.
- **The fader** An Innofader Mini Pro with a hall sensor. It cuts sharp, or follows a curve you set.
- **The sound card** Beat and scratch come out together, and it records what you plug in.

## Nine printed parts, no supports

168 × 168 mm, so it fits a small printer. The parts screw together with M2 and M3 screws, and the model is open: change a number and print it again.

[Picture: ScratchTJ taken apart: the tray, the two decks, the parts of the platter axle and the boards, each one floating over its place]

**Exploded render · numbers match the print files**

- Tray
- High deck
- Low deck
- Display carrier
- Platter hub
- Hub spacer
- Bearing retainer
- Platter cap
- Bearing collar

### Earlier prototype and internal wiring

[Picture: The prototype from above: platter, fader, screen, knob and four coloured buttons] [Picture: The inside: the Raspberry Pi with its sound card, the wires and the axle of the platter] [Picture: The Arduino Nano that reads the fader, the touch and the buttons]

[The nine STL files](https://github.com/trak3r-os/scratchTJ/tree/main/enclosure/stl) [Print settings, screws and order](https://github.com/trak3r-os/scratchTJ/blob/main/enclosure/README.md)

## What you need

| Part | What it does |
| --- | --- |
| Raspberry Pi 2 Model B | Runs the sound, the menus and the screen |
| AudioInjector Stereo card | Sound out to RCA and headphones, line in for recording |
| Arduino Nano | Reads the fader, the touch and the buttons |
| MT6701 sensor and a 4 mm magnet | Measure the angle of the platter |
| Innofader Mini Pro | The scratch fader |
| Platter of a 3.5″ hard disk | What you scratch, 95 mm across |
| 626ZZ bearing, M6 bolt and nut | The axle |
| 1.54″ ST7789 screen with a knob | Waveform, files and settings |
| Four push buttons | Cue points, pitch, volume, change of file |

[The full list, with sizes and wiring](https://github.com/trak3r-os/scratchTJ/blob/main/docs/HARDWARE.md)

## Build it

- **Print the case.** Nine files, ready in print orientation.
- **Wire it** with the [pin tables](https://github.com/trak3r-os/scratchTJ/blob/main/docs/HARDWARE.md#wiring).
- Jumper wires, one resistor and a thin wire for the touch.
- **Flash the Arduino** with `arduino_nano.ino`.
- **Set up the Pi and compile.** The [installation guide](https://github.com/trak3r-os/scratchTJ/blob/main/docs/INSTALLATION.md) goes line by line.
- **Add your music.** Beats go in `~/beats`, scratch sounds in `~/samples`.
- By USB stick, or over the network.

```sh
git clone https://github.com/trak3r-os/scratchTJ.git ~/ScratchTJ
cd ~/ScratchTJ/software
make -j4
sudo LC_ALL=en_GB.utf8 nice -n -19 ./xwax
```

[How to play it](https://github.com/trak3r-os/scratchTJ/blob/main/docs/USAGE.md) [Every setting, explained](https://github.com/trak3r-os/scratchTJ/blob/main/docs/SETTINGS.md)

ScratchTJ is a fork of [SC1000](https://github.com/rasteri/SC1000) by the_rasteri and is built on [xwax](http://www.xwax.co.uk/) by Mark Hills. GPL-2.0. The deck on this page is a model for the browser: its platter follows the same idea, not the same code.
