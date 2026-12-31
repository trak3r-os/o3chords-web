<!-- Copy of https://o3chords.com/zero-synth/play.html for agents. Made by tools/pages.py. -->

# Turn, push, hold

Turn the knob to browse. Press ACCEPT to select and BACK to return. The browser runs the same actions as a short press and a long press on the encoder.

## First session

### Wake it up

- Turn it on and play some keys. Home shows the engine in large type, the sound that is loaded, its waveform, its level and one small square for each voice.
- The row at the bottom is the menu. Everything else starts there.
- [Picture: Home: engine name, waveform, level and menu]

### Change the engine

- to ENGINE to open to a card to load
- Each engine has a card with its emblem, its family and its number of voices. Turn slowly to go one by one. Flick the knob and it jumps from family to family.
- [Picture: The card of Chorus Poly, engine 2 of 36]

### Find a preset

- to PRESET to open and wait to keep
- Presets are sorted by category: bass, lead, pad and so on. As soon as the knob rests, the highlighted one is loaded and you can play it. Hold brings back the sound you had.
- [Picture: The preset list of an engine, in the category Bass]

### Roll the die

- to RANDOM to open to roll
- NEW breeds a sound from the presets of the engine. Turn first for MUTATE, a close relative, for WILD, or for one section such as FILTER. The old sound plays on until the new one lands. UNDO goes back up to eight sounds.
- [Picture: The die has landed and the new sound is called Lunar Motel]

### Open the sound

- to SOUND to open to a page into it to edit to change
- Every parameter is here, up to six to a page, with a picture that follows the knob. Push again to keep a value, hold to undo it.
- Push twice quickly on a page and the die rolls that page alone.
- [Picture: The envelope page while the decay is edited, 330 milliseconds]

### Move the macros

- to MACROS to open to edit to change
- Four dials that matter most on this engine. They are the same four that your controller moves with CC 21 to 24, and the four bars under the screen here.
- [Picture: The macros page while PWM is edited, 52 percent]

### Keep it

- to SAVE to open to store
- The sound is stored as USER 01, 02 and so on, up to 99 for each engine. Factory presets never change. On this page your presets last until you close it; on the Pi Zero they stay on the card.
- [Picture: Home with the message Saved User 01]

[Picture: The screen of the synth: Chorus Poly plays, with its waveform and the menu]

Runs the firmware in this page, with sound.

Volume

C3 to C5

**Macro 1**

**Macro 2**

**Macro 3**

**Macro 4**

Once it runs, the % on its screen is the load of your own device, not of a Pi Zero.

## One knob, five gestures

**Turn**

Next or previous. While you edit a value: more or less.

**Turn fast**

Values move in bigger steps. The engine and preset lists jump from group to group.

**Push / ACCEPT**

Enter, choose or confirm.

**Push twice**

On a page of SOUND: random values for this page only.

**Hold / BACK**

Hold the encoder for 0.6 seconds or tap BACK. Go back, undo an edit or switch the picture on Home.

Nothing makes you wait: a new gesture always interrupts the animation of the last one.

## Every screen, place by place

45 pictures of 128 × 64 pixels, drawn by the code that drives the OLED. They are renders of the firmware, not photographs.

### Home

The place you play from. Hold the knob here to change the picture.

[Picture: Home: Fill]

**Fill** The waveform with a shaded body. This is the picture it starts with. The lamp at the top left fills while MIDI arrives.

[Picture: Home: Line]

**Line** The waveform as a line. Below it, turning the knob moves along the menu.

[Picture: Home: Spectrum]

**Spectrum** 31 bands over seven octaves, with peak hold.

[Picture: Home: Mirror]

**Mirror** The level of the last two seconds, mirrored, rolling to the left.

[Picture: Home: XY]

**XY** Left against right. The right side runs a quarter period late, so that a mono sound draws a figure too.

[Picture: Home: A controller moves]

**A controller moves** When CC 21 to 24 moves a macro, its name and value take the place of the waveform for 1.3 seconds. The pencil says that the sound was changed since it was loaded.

[Picture: Home: Silence]

**Silence** Nothing sounds, so nothing is drawn. A silent Home costs no processor time.

[Picture: Home: Trouble]

**Trouble** The load is above 90 %, so it is shown in reverse. After an audio dropout XRUN takes its place for eight seconds.

### Engine

One card for each of the 36 engines, grouped by family.

[Picture: Engine: The one that plays]

**The one that plays** The strip at the bottom shows where you are among the 36 engines.

[Picture: Engine: Another card]

**Another card** Its emblem, what it is in a few words and how many voices it has.

[Picture: Engine: Chosen]

**Chosen** The large emblem confirms the choice for 0.6 seconds, or until you touch the knob.

### Preset

Factory presets by category, then your own.

[Picture: Preset: A category]

**A category** The title is the category, here Bass, and the counter says where you are in the list. A flick jumps to the next category.

[Picture: Preset: Your own]

**Your own** Presets that you saved come last, with a small figure in front of the name.

### Random

A die that breeds new sounds.

[Picture: Random: Ready]

**Ready** Turn to choose how it rolls: NEW, MUTATE, WILD, or one section. Push to roll.

[Picture: Random: In the air]

**In the air** The synth is listening to its own ideas in silence. The old sound plays on. Hold to call it off.

[Picture: Random: Landed]

**Landed** The new sound plays and has a name. SAVE keeps it, UNDO goes back.

[Picture: Random: One section]

**One section** Only the filter is rolled. The rest of the sound stays.

### Sound

Every parameter of the engine, with a picture that shows what it does.

[Picture: Sound: Oscillator]

**Oscillator** The waveform that the oscillator plays.

[Picture: Sound: Filter]

**Filter** Its type, slope and resonance as a curve.

[Picture: Sound: One parameter]

**One parameter** Inside the page, the chosen parameter shows its value in large type.

[Picture: Sound: Envelope]

**Envelope** Attack, decay, sustain and release as one line.

[Picture: Sound: Editing]

**Editing** The stage you are changing is filled in. You hear it at once. Hold takes it back.

[Picture: Sound: FM algorithm]

**FM algorithm** Which operator feeds which. The filled ones are the ones you hear.

[Picture: Sound: Choosing an algorithm]

**Choosing an algorithm** FM6 has 32 of them.

[Picture: Sound: Dials]

**Dials** Parameters without a picture of their own are dials. These are delay feedback, delay mix, reverb size and reverb mix.

[Picture: Sound: One dial]

**One dial** A value in reverse is being edited.

[Picture: Sound: A list]

**A list** Waveforms and modes have names, so they open as a list.

[Picture: Sound: Rolling a page]

**Rolling a page** Two quick pushes roll this page only. Hold right after that takes it back.

### Macros

The four macros of the engine as dials.

[Picture: Macros: The four dials]

**The four dials** CC 21 to 24, from left to right.

[Picture: Macros: Editing one]

**Editing one** Push to edit, push to keep, hold to undo.

### Save

Keeps the sound as a preset of your own.

[Picture: Save: A new preset]

**A new preset** It takes the first free number, up to 99 for each engine.

[Picture: Save: One of yours is loaded]

**One of yours is loaded** Then you can also replace it or delete it.

[Picture: Save: It asks first]

**It asks first** NO is chosen until you turn the knob.

[Picture: Save: Done]

**Done** Back on Home, with the new name.

### Performance

How hard the Pi Zero is working.

[Picture: Performance: All well]

**All well** Load with its history, voices, peak level, and three counters that should stay at zero.

[Picture: Performance: Not so well]

**Not so well** XRUN counts dropouts, LATE counts blocks that took too long and CLIP counts samples that were too loud. They turn black on white when they are not zero.

[Picture: Performance: All voices busy]

**All voices busy** A new note takes the place of an old one.

[Picture: Performance: Details]

**Details** Sample rate, block size, the slowest block so far and lost events. The last row resets the counters.

### Settings

Eleven rows. Push to change one, push again to save it.

[Picture: Settings: The list]

**The list** Brightness, dimming and sleep come first.

[Picture: Settings: Changing a value]

**Changing a value** Brightness changes as you turn.

[Picture: Settings: Further down]

**Further down** PERIOD is the size of the audio block. USB MODE chooses between Ethernet and audio.

### At rest

What the screen does when nobody touches it.

[Picture: At rest: Start]

**Start** A short greeting, then Home.

[Picture: At rest: Terrain]

**Terrain** After two minutes the screen dims and draws the last waveforms as a landscape.

[Picture: At rest: Stars]

**Stars** The other screensaver, a flight that moves with the sound.

[Picture: At rest: Sleep]

**Sleep** After ten minutes only the emblem and the name are left. They wander about, which protects the OLED.

## Settings

| Row | Values | What it does |
| --- | --- | --- |
| BRIGHTNESS | 10 to 100 % | Changes while you turn. |
| AUTO DIM | off, 1 to 30 min | Dims after this time without a touch. MIDI does not count as a touch. |
| DIM LEVEL | 5 to 50 % | How dim. |
| SLEEP | off, 5 to 120 min | Goes down to the minimum. The screen is never switched off. |
| FLIP | on, off | Turns the picture by 180 degrees. |
| ENCODER | normal, reverse | If the knob turns the wrong way. |
| PERIOD | 64, 128, 256, 512 frames | Audio block. Smaller answers faster and leaves less time for each block. Sounding notes stop when you change it. |
| USB MODE | ethernet, audio | AUDIO makes the Pi Zero a sound card with MIDI. In that mode it has no Ethernet and no SSH. |
| SCOPE | line, fill, mirror, spectrum, XY | The picture on Home. |
| SAVER | off, terrain, stars | The picture while it is dimmed. |

It starts at 80 % brightness, dims after 2 minutes and sleeps after 10. The eleventh row takes you back.

## MIDI map

| Message | What it does |
| --- | --- |
| Note on, note off | Plays the engine. Velocity changes level and tone. |
| Pitch bend | Two semitones up or down. DRUM bends by six and some simulators have a BEND setting of their own. |
| CC 1, mod wheel | Vibrato on most engines. The simulators use it for throttle, echo or squeeze. |
| Channel pressure | Brightness on most engines. |
| CC 7 | Volume |
| CC 21, 22, 23, 24 | The four macros of the engine that is loaded |
| CC 64 | Sustain pedal |
| CC 120, CC 123 | All sound off, all notes off |

Drum engines follow the usual keys: 36 kick, 38 snare, 42 closed hat, 46 open hat. The macro names of every engine are in [the engine list](https://github.com/trak3r-os/zero-synth/blob/main/docs/ENGINES.md).

## Want one on your desk?

The reference build uses a Pi Zero, a screen, a push encoder and eight wires. The guide goes from the parts list to the first note.

[Open the build guide](https://o3chords.com/zero-synth/build.html) [Browse the engines](https://o3chords.com/zero-synth/#engines)
