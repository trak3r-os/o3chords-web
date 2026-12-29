# o3Chords in the browser

[Open the controller](https://o3chords.com/o3chords/#play) and choose **Start instrument**. For a first chord, hold **1**. Hold **0**, press **4**, release both, then hold **1** and press **↑** to hear Morph add a seventh in the factory C major setup. Turn **Monitor** off to play only through an external receiver.

## Control map

Shortcuts work with focus inside the instrument, outside form fields. Click the screen to return focus after choosing a port. On a focused button, Enter activates that button. Use the number row or numeric keypad with Num Lock. The physical keypad order and alternatives are:

| First column | Second | Third | Fourth |
| --- | --- | --- | --- |
| 1 chord | 2 chord | 3 chord | A key up |
| 4 chord | 5 chord | 6 chord | B key down |
| 7 chord | 8 inversion down | 9 inversion up | C octave up |
| * or Z back | 0 layer | # or X menu | D octave down |

- Hold multiple pads by touch. A new chord takes over from the last. Releasing an older pad leaves the newer chord sounding. Names follow the firmware's scale or genre mapping. A dash is an unmapped slot.
- Use **arrow keys** together for eight directions. Drag the stick for continuous travel, including intermediate positions for Solo, Bend, Harp and Macro. Release to center. With **Keypad as joy** enabled in System, 1–9 become directions around 5. This overrides chords and inversion.
- **[ / ]**, the minus and plus buttons, dial drag and wheel turn the encoder. Its push, **CON** and **Enter** advance or confirm. **BAK** and **Backspace** step back. Turn to scroll or edit. **X** opens or closes a menu. Hold **X** for System. **Z** backs out of a menu. Hold **Z** for firmware panic and return to Play. **Escape** or **Panic** stops the instrument immediately.
- Tap **0** on Play to switch CHORD / JOY. Hold **0** and turn for tempo or tap **D** repeatedly for tap tempo. With **0** down, choose any preset in the top three rows.

| 1 / 4 / 7 | 2 / 5 / 8 | 3 / 6 / 9 | A / B / C |
| --- | --- | --- | --- |
| Lead · scale steps | Solo · steer improvisation | Harp · sweep strings | Bass · directional bass |
| Morph · alter held chord | Pulse · rhythm | Colors · arm a chord type | Discover · ordered colors |
| Voicings · spread notes | Drone · toggle sustained chords | Bend · pitch and vibrato | Macro · two controllers |

## Firmware inventory

The [manual at the compiled revision](https://github.com/trak3r-os/esp-o3Chords/blob/d9a0fada9487232f20140d03f3ffb2ed51e30ef6/docs/manual.md) describes the screens and parameter values. Rows depend on the selected mode and Advanced setting.

- **CHORD → #** gives key, 22 scale and genre maps, Chord, Strum and Arp styles, arp rate, pattern, octaves and gate, strum time and rhythm, Hold, Shot and Repeat triggers, duration, velocity, eight voicings, voice leading, roll and direction, swing, humanize, accent and velocity randomness. The Play footer gives quick edits through CON and BAK. For example, from fresh defaults press CON three times and turn once for Strum or twice for Arp.
- **JOY → #** gives preset-dependent controls including Solo style, speed, octave, runs and release, note source, gesture, voices, sustain, mono, velocity mode, octave, channel, note length, palette, order, retrigger and latch, bend snap and range, controller targets and CCs, curve and deadzone. Direction assignments include target, role, hold and amount where supported.
- **Hold #** for system settings, including tempo/clock, channel routing, joystick mapping, inversion and curve, keypad as joystick, advanced settings, About, panic and reset. Browser settings use the firmware config codec in local storage. Reset through the firmware menu or clear site data. Storage restrictions can limit persistence.
- The C++ app, music engine, note ledger, scheduler, UI and OLED renderer run inside WebAssembly with the firmware's host harness. The adapter uses a deterministic random seed and virtual stick thresholds, a 2 ms loop and 10 ms stick sampling. The OLED plug indicates a **virtual** USB sink. The connection line below the pads indicates the actual browser state.
- Browser limits include board boot keys, flashing/DFU, reboot, analog calibration, GPIO scanning and debounce, physical display transfer, Bluetooth and USB role changes. Hardware menu entries cannot operate the board. Use the internal clock or Auto. External clock, MIDI input/thru, sync output and USB host mode have no browser bridge. Audio is a local triangle-wave monitor with velocity and a fixed two-semitone pitch bend range. Use the receiver for controller expression. Browser scheduling can add latency and jitter. A long stall stops playback.

## MIDI OUT for a DAW or Akai

1. Use HTTPS or localhost in a browser with [Web MIDI](https://developer.mozilla.org/en-US/docs/Web/API/Web_MIDI_API), such as supported Chrome or Edge installations. Safari on iOS lacks native Web MIDI support. Local play works without permission.
2. Connect the receiving USB MIDI synth or Akai with a data cable and enable its MIDI input and sound program. Some Akai devices only transmit MIDI. For these, route to a DAW instrument instead. On macOS open Audio MIDI Setup → MIDI Studio → IAC Driver, put it online and create a bus. On other systems use a virtual MIDI bus already available to the OS. Select the bus as a DAW track **input**, load a synth and enable monitoring. Avoid sending the track output back to that bus.
3. Click **Enable MIDI OUT** and approve the browser prompt. Choose an output and channel 1–16 matching the receiver. Outputs are numbered in browser order to keep device names private. If ambiguous, make only the intended output available before enabling. Dedicate the port and channel to this instrument. Both firmware lanes are folded onto that single channel, including pitch bend.
4. Start at low volume. Click the screen, hold 1 and check note-on/off on the receiver. Try a chord with Morph, Strum and Arp. Disable the local monitor to avoid doubling. **Panic** before unplugging. Changing the port or channel, losing focus, leaving the page, disconnecting or losing permission stops the stream and attempts cleanup. If a cable or permission is already gone, use panic on the receiver. **Disable MIDI OUT** closes the port. Revoke site permission in your browser to forget approval.
5. The [Web MIDI API](https://www.w3.org/TR/webmidi/) sends only notes, pitch bend, channel pressure and CC 1, 11 and 74, plus channel-scoped panic (CC 123 and 120). SysEx, program changes, clock and other controllers are filtered. No device identifiers are stored or sent to analytics. No MIDI destination is restored on reload.

The separate **Quick practice** section, beat, phrases and WebMCP tools stay local. They cannot arm, play or silence the firmware controller. The controller checks browser-trusted gestures and ignores script-dispatched input. Browser trust cannot distinguish OS-level automation from human input. Do not authorize a physical output in an unattended browser.

## Source and licence

© 2026 o3Chords / no3z. [Firmware source](https://github.com/trak3r-os/esp-o3Chords/tree/d9a0fada9487232f20140d03f3ffb2ed51e30ef6) and this browser adaptation are available under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) ([licence text](LICENSE.txt)). Changes include the single-threaded host adapter, virtual controls, USB sink capture, storage, monitor and MIDI output. [Build and test sources](https://github.com/trak3r-os/o3chords-web/tree/main/tools/o3-player) · [Runtime notices](NOTICES.txt). Host/browser parity tests use simulated peripherals. They do not certify a physical MIDI device.
