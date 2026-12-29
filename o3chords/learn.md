<!-- Copy of https://o3chords.com/o3chords/learn.html for agents. Made by tools/pages.py. -->

# Play your first chords · o3Chords

Side A / Player’s guide

# First session

Play a jazz turnaround with one finger. Each key sends a whole chord to your synth. Push the joystick and it improvises on top.

[Play along ↓](https://o3chords.com/o3chords/learn.html#first) [OLED screen tour ↓](https://o3chords.com/o3chords/learn.html#screens)

[Picture: Controller with the screen and knob on the left and the chord keys on the right]

o3Chords / 3D render

[01 First chords](https://o3chords.com/o3chords/learn.html#first) [02 Controls](https://o3chords.com/o3chords/learn.html#controls) [03 Screens](https://o3chords.com/o3chords/learn.html#screens) [04 Joystick](https://o3chords.com/o3chords/learn.html#presets) [05 System](https://o3chords.com/o3chords/learn.html#system)

01 / Two bars in C

## One, two, jazz.

Try the three keys here. Then play the same eight beats on the controller.

- **Connect a piano.** Use the native USB port and a data cable. In your music software, enable o3Chords as a MIDI input. Load a piano, select channel 1 and turn on track monitoring. The hardware sends MIDI. Your piano makes the sound.
- **Set the harmony.** From Play, tap #. Turn to Scale, press the knob, then turn to Jazz. Press again and use BAK to exit. Leave Key on C, Style on Chord and Trigger on Hold.
- **Count to four, twice.** Hold 1 for two beats, 2 for two and 3 for four. Hear the F in G7 fall to E in Cmaj7.
- **Take a solo.** Play it again and push the stick with the other hand. A new o3Chords starts on the Solo preset: right is busy, left is calm, up is high. Let go and it finishes its line.

Jazz / ii – V – I 100 BPM

Tap a chord to hear it

Browser preview in root position. On the hardware, Smooth may move individual notes by an octave to keep them close.

[Add a solo and try all 22 scales →](https://o3chords.com/o3chords/#stick)

02 / Front panel

## Know your keys

In C major, the seven chord keys follow the scale. In Jazz, the first three become the progression you just played. The letter keys work in both.

**OLED**

At rest it shows what each key does. While you play it shows the chord, its notes and a keyboard.

**Encoder**

Turn to change the setting in the bottom bar. Press to step forward or confirm a menu choice.

**CON / BAK**

CON works like a press on the knob. BAK moves the cursor back or leaves a menu.

**Joystick**

Push to solo, morph, pulse or play notes, depending on the preset. The stick works on the chord screen too.

**1C2Dm3EmAKey +4F5G6AmBKey −7B°8Inv −9Inv +COct +*Panic0Stick#MenuDOct −**

Factory layout / C major

A/B move one semitone. C/D move an octave. Use 8/9 for inversions. Hold * to silence everything. Tap 0 for the joystick screen and # for the menu. Hold # for System.

[1Lead](https://o3chords.com/o3chords/learn.html#lead) [2Solo](https://o3chords.com/o3chords/learn.html#solo) [3Harp](https://o3chords.com/o3chords/learn.html#harp) [ABass](https://o3chords.com/o3chords/learn.html#bass) [4Morph](https://o3chords.com/o3chords/learn.html#morph) [5Pulse](https://o3chords.com/o3chords/learn.html#pulse) [6Colors](https://o3chords.com/o3chords/learn.html#colors) [BDiscover](https://o3chords.com/o3chords/learn.html#discover) [7Voicings](https://o3chords.com/o3chords/learn.html#voicings) [8Drone](https://o3chords.com/o3chords/learn.html#drone) [9Bend](https://o3chords.com/o3chords/learn.html#bend) [CMacro](https://o3chords.com/o3chords/learn.html#macro)

Hold 0 / Joystick presets

### Hold 0, pick a preset

The screen shows the twelve names in the places of the keys. Keep 0 down, press one and let go. Tap a key here to see its screen.

**It plays**

Solo improvises over your chord. Pulse repeats it in rhythm.

**You play**

Lead walks the scale, Harp strums, Bass and Drone sit below.

**Harmony**

Morph changes the held chord. Colors, Discover and Voicings shape the next ones.

**Sound**

Bend and Macro move pitch, vibrato and two MIDI controllers.

03 – 05 / 128 × 64 OLED

## OLED screen tour

Follow the screens in order or jump to a preset. These examples come from the firmware renderer. Values vary with your settings.

**New firmware.** The tour shows the new version, which is on the [feature/live-joystick](https://github.com/trak3r-os/esp-o3Chords/tree/feature/live-joystick) branch. The main branch has the previous one, with eight presets and older screens.

Screen

[Picture: o3Chords startup logo: three linked dots above the name]

Player / 01 of 21

### Power up

Plug the data cable into the native USB port. The o3Chords logo appears for a moment.

The logo gives way to Play. If the screen stays blank, disconnect power and check the [display wiring](https://o3chords.com/o3chords/build.html#wiring).

[Picture: Play screen at rest with a map of the keypad in C major: seven chords, key, octave and inversion keys]

Player / 02 of 21

### Find your key

The screen is a map of the keypad. The top line shows the key, the scale, the beat and the tempo. Look for 1 C, 2 Dm and 5 G.

The bar at the bottom holds Velocity 90. Turn the encoder to change it or press to move to the next setting. The map comes back after five seconds of silence.

[Picture: C major chord with its degree I, the notes C E G and a keyboard with three marks]

Player / 03 of 21

### Hold down 1

In C major, hold 1. The large C names the chord and the I on the right its place in the key. The line below spells out C, E and G. Release the key to stop it with Hold selected.

The marks above the keyboard show what sounds. Press 9 to step through the inversions and watch them move.

[Picture: Chords menu with Key highlighted above Scale, Style, Trigger, Velocity and Voicing]

Player / 04 of 21

### Open the menu

Tap # on the chord screen for the Chords menu. Turn the encoder to move the bar. The right column shows the current values.

Press CON or the encoder to open a row. Rows that would do nothing right now stay hidden, so the menu grows when you choose Arp or Strum. BAK returns to Play.

[Picture: Scale list with Bossa Nova selected between Salsa and Bachata]

Player / 05 of 21

### Change the groove

Open Scale and turn until Bossa Nova fills the bar. You hear the change at once. Press CON and then BAK. In C, try keys 1, 5, 2 and 3 for Cmaj7, Fmaj7, Dm7 and G7.

Try Style → Strum for a softer attack. Set Scale back to Major for the next examples. A short “Saved” message tells you that your settings are stored.

[Picture: Circle of fifths with C selected and a suggestion to go to F via Dm]

Player / 06 of 21

### Travel to another key

Open Key for the circle of fifths. Neighbors on the circle sound closely related.

Hold a chord while you look at it. The screen suggests a key that the chord leads to and another chord to pass on the way. Here it is F, via Dm.

[Picture: Twelve preset names in the places of the keys with Harp highlighted, 120 BPM and a Tap box]

Player / 07 of 21

### Choose a joystick preset

Hold 0. Twelve presets appear in the places of the keys. Keep 0 down, press 3 for Harp and let go.

While 0 is down, tap D in time to set the tempo or turn the encoder. A short tap on 0 switches between the chord screen and the joystick screen.

[Picture: Lead staircase of the C major scale with D highlighted and the note D5]

Joystick / 08 of 21

### Walk a melody

Hold 0 and press 1. Hold a C chord and push the stick up again and again to climb the scale. Down goes back.

The staircase shows your place. A harder push plays louder, and the note lasts as long as you push. Right and left raise and lower the volume.

[Picture: Solo screen with the melody drawn as a line over an A minor chord, now at A5]

Joystick / 09 of 21

### Let it improvise

Hold 0 and press 2, or just switch on a new o3Chords. Hold a chord and push the stick. Right is busy, left is calm, up climbs and down falls.

The solo lands on notes of your chord and follows every change. Press the encoder once and turn it for Melodic, Blues, Bebop or Flow. [Try it in the browser](https://o3chords.com/o3chords/#stick).

[Picture: Harp with three strings in motion, the string C6 and the chord Cmaj7]

Joystick / 10 of 21

### Sweep the strings

Hold 0 and press 3. Hold a chord and sweep the stick from bottom to top. Each string is a note of that chord, over about three octaves.

A faster sweep plays louder. Letting the stick spring back plays nothing. Sweep up, change the chord at the top and sweep down.

[Picture: Bass dial with C2 at the top and seven more notes of the scale around it]

Joystick / 11 of 21

### Play around the clock

Hold 0 and press A. Push straight up for C2 in C major. Return to center, then aim at another note around the dial.

The line sits two octaves below your chords, one note at a time. Root and fifth are straight up and straight down: alternate them under a steady pulse.

[Picture: Morph screen: C becomes Cmaj7 with the stick pushed up, and eight outcomes around the dial]

Joystick / 12 of 21

### Bend the harmony

Hold 0 and press 4. Hold 1 and push up: C becomes Cmaj7 while it sounds. Let go and it is C again. The dial names the outcome of all eight directions.

Hold 5 for G, push right for Gsus4 and let go. The suspension resolves by itself. Turn on Latch to keep a direction for every chord you play.

[Picture: Pulse screen with 3-3-2 selected and its hits drawn along the bottom]

Joystick / 13 of 21

### Put it in rhythm

Hold 0 and press 5. Hold a chord and push. Up plays quarter notes, up-right eighths and down-left the 3-3-2 you see here.

The hits follow the clock, so the first one may take a moment. Push harder to play louder. With Latch on, the rhythm keeps going and you change chords with both hands free.

[Picture: Colors dial with the Classic palette and add9 armed for the next chord]

Joystick / 14 of 21

### Add a ninth

Hold 0 and press 6. Push toward add9 and return to center. The stick alone plays no note.

Press 1 in C major to hear Cadd9. Every chord takes the color until you push the same way again. Press the encoder and turn it for twelve more palettes.

[Picture: Discover dial with the Sevenths palette sorted around it and add9 armed]

Joystick / 15 of 21

### Follow a suggestion

Hold 0 and press B. Play a chord and look at the dial. The top holds the color your ear expects, the bottom the one that leads furthest away.

Push one and play the same key again. The dial sorts itself after every chord, so look before you push.

[Picture: Voicings dial with eight spreads and Open selected]

Joystick / 16 of 21

### Spread the voices

Hold 0 and press 7. Hold 1 and push down for Open, then up-right for Close. The same harmony takes up a different amount of space.

Try Rootless with a bass player, then push up for Default. The choice stays and is saved.

[Picture: Drone dial holding two chords, C3 at the top and B3 at the left]

Joystick / 17 of 21

### Free up both hands

Hold 0 and press 8. Push up and let the stick spring back. The chord on C3 keeps sounding.

Play the other chords over it. Push the same way again to end it, or hold * to end them all.

[Picture: Bend square with the stick to the right: pitch bend plus 7 semitones, vibrato 41]

Joystick / 18 of 21

### Shape a held note

Hold 0 and press 9. Hold a chord and lean sideways to bend it. The pitch stops at the notes of the chord. Up or down adds vibrato.

Match the synth’s pitch bend range to the controller, initially ±12 semitones. If the bottom line says “Release the stick”, let it return to the center first.

[Picture: Macro square with CC 1 at 42 and CC 11 at 98]

Joystick / 19 of 21

### Draw an expression curve

Hold 0 and press C. Map CC 1 to modulation and CC 11 to expression in your synth. Hold a key and trace a slow circle.

The dot follows your hand and the numbers show what goes out. Set X CC to 74 in the menu to open and close a filter.

[Picture: System menu with USB as linked device and Bluetooth on and waiting]

System / 20 of 21

### Check the connection

Hold # to open System. For a computer, set USB to Device. If “Restart needed” appears at the top, choose Restart. Look for “linked” in the USB row.

For wireless use, turn Bluetooth on and connect to o3Chords in your host’s Bluetooth MIDI settings. Enable just one input per track to avoid doubled notes.

[Picture: Calibration page asking to let go of the stick and press to measure]

System / 21 of 21

### Set the center

In System, go to Calibrate stick in the last row and press CON. Put the instrument on a steady surface. Release the stick, then press CON to measure.

Leave the stick alone until the bar is full. The new center is saved. Check Macro again for movement at rest.

[Playing modes →](https://o3chords.com/o3chords/#modes) [Build the instrument →](https://o3chords.com/o3chords/build.html)
