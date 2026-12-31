<!-- Copy of https://o3chords.com/together/ for agents. Made by tools/pages.py. -->

# Three devices that work as one

o3Chords sends the notes, zero-synth plays them, and rpi-audio carries everything to your speakers or your computer. Each one also works by itself. [Watch the film](https://o3chords.com/#together-film).

## Four ways to connect them

- o3Chords sends the chords, zero-synth plays them, and the sound leaves through the line output of the hub.
- One USB cable goes to your computer or sampler. Each device keeps its own channels, up to 26 in and 26 out.
- Mixers, keyboards, guitar processors and trackers join over USB, and a keyboard can play zero-synth. A scene brings your levels and connections back.
- o3Chords plays any music app that takes MIDI, over USB or Bluetooth. zero-synth plugs into a Linux computer as a sound card with MIDI.

**o3Chords** plays the chords

**rpi-audio** connects and mixes

**zero-synth** makes the sound

**Speakers**

**Computer or sampler**

**Your gear**

Notes Sound

## Try it here

Seven keys, one chord each, as on o3Chords. The sound and the screen come from zero-synth's own firmware, running in this page.

Loads the synth, then press the keys, or 1 to 7 on your keyboard.

- [Try the joystick of o3Chords](https://o3chords.com/o3chords/#play)
- [Turn the knob of rpi-audio](https://o3chords.com/rpi-audio/)
- [Play all 36 engines of zero-synth](https://o3chords.com/zero-synth/)

## Which of the three do you need?

|  | o3Chords Controller | rpi-audio Hub | zero-synth Synthesizer |
| --- | --- | --- | --- |
| Choose it if | you want to play harmony without a keyboard | you have several USB instruments and one computer or sampler | you want a small box full of sounds |
| Makes sound alone | No. It sends MIDI to your sounds | No. It carries the sound of your gear, and can play it through its own line output | Yes, when something plays it. The sound leaves over USB; it has no audio jack |
| Connects by | USB and Bluetooth MIDI | USB audio and MIDI, line output | USB audio and MIDI, on one cable |
| Controls | Screen, knob, two buttons, joystick, 16 keys | Screen, knob, two buttons | Screen and push encoder. The [prototype](https://o3chords.com/zero-synth/#photos) adds ACCEPT and BACK. |
| Runs on | ESP32-S3 DevKitC-1 | Raspberry Pi 5, or a Pi 4 | Raspberry Pi Zero, the original |
| Printed case | 169 × 120 × 56 mm | 133 × 118 × 52 mm | 133 × 118 × 39 mm |
| Licence | CC BY-NC-SA 4.0 | GPL 3.0 or later | MIT |
| Build it | [Build guide](https://o3chords.com/o3chords/build.html) [Parts list](https://o3chords.com/o3chords/#bom) | [Build guide](https://o3chords.com/rpi-audio/build/) [Parts list](https://o3chords.com/rpi-audio/build/#parts) | [Build guide](https://o3chords.com/zero-synth/build.html) [Parts list](https://o3chords.com/zero-synth/build.html#parts) |
