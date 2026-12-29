<!-- Copy of https://o3chords.com/o3chords/build.html for agents. Made by tools/pages.py. -->

# Build your o3Chords · o3Chords

Side B / Build guide

# Build it

One base, two panels and an ESP32-S3. Start with a fit check, wire the controls, then play a chord before you close the case.

[Parts checklist →](https://o3chords.com/o3chords/#bom) [STL + STEP ↓](https://o3chords.com/o3Chords-case.zip) [Watch the assembly · 0:45](https://o3chords.com/o3chords/build.html#assembly-film)

[Picture: Exploded view with the control panel on the left, the keypad panel on the right and the base below]

3D render / 169 × 120 mm

[01 Assembly](https://o3chords.com/o3chords/build.html#assembly) [02 Wiring](https://o3chords.com/o3chords/build.html#wiring) [03 Firmware](https://o3chords.com/o3chords/build.html#flash) [04 Test & close](https://o3chords.com/o3chords/build.html#test)

3D preview / 45 seconds

## See it go together

Every part and screw in order, with the case and screens of this guide.

[Download the film, 12.5 MB](https://o3chords.com/media/o3Chords-Assembly.mp4)

01 / On the bench

## Fit the parts

Print the fit test, try your screen module on it, and only then print the rest. The electronics carrier is a separate part you supply or adapt.

**Building with separate parts?** For a bare 0.96″ OLED, an encoder and two buttons, use [the previous case](https://o3chords.com/o3Chords-studio.zip). It comes with its own notes. The wiring is the same.

### Before you print

**Module**

65.2 × 35.1 mm board with 3.2 mm holes at 59.5 × 29.5 mm. The lid leaves 7 mm above the board, for an encoder body up to 5.4 mm high.

**Buttons**

The caps are made for switches 2.5 mm high. If yours are different, change `mod_btn_h` in the CAD file.

**Joystick**

32 × 24 mm board. Check the 27 × 19 mm mounting pitch and full travel through the 27 mm opening.

**Keypad**

Adafruit 3844. Check the 69.4 × 65.9 mm recess and 60.5 × 57 mm M3 hole spacing.

**Carrier**

70 × 80 mm with 40.6 × 76 mm mounting pitch. Align the native USB connector with the rear 13 × 6 mm opening, centered 16 mm above the floor.

[Individual CAD files →](https://o3chords.com/o3chords/#build)

### Assemble with power off

- **Print the fit test.** Slice the STL in millimetres at 100%, as it comes. Screw your module to it with the two button caps in place. If all is well, print the base on its floor and both lids face down. Only the keypad recess needs supports.
- **Start with the base.** Face the low edge toward you. Fix the carrier and the joystick with four 3 × 6 mm screws each. Verify clearance for the USB plug with the cable disconnected from power.
- **Fit the screen module.** Solder its pins on the back. Drop the button caps into the lid from inside, wide end last. Lay the module over them, with the knob through its hole, and fix it with four 3 × 6 mm screws for plastic. Longer screws come out at the front. Tighten gently.
- **Seat the keypad.** Feed its wires through the right panel from above. Check that 1 is at the top left and D at the bottom right. Check access to all four M3 mounting points.
- **Leave both lids loose.** Route wires through the divider, keeping them clear of screw posts. Leave enough slack to lift each lid for testing.

02 / ESP32-S3 DevKitC-1

## Wire the controls

**Unplug USB and all power before wiring.** Use 3.3 V and a shared ground. A 5 V signal can damage the GPIOs. Follow signal labels on your modules, since connector orders vary.

### Signal map

| Part | Lead | Board pin |
| --- | --- | --- |
| Screen module + stick | VCC / GND | 3V3 / GND |
| Module, screen | SDA / SCL | GPIO 8 / 9 |
| Module, encoder | TRA / TRB | GPIO 4 / 5 |
| Module, encoder | PSH | GPIO 6 |
| Module, buttons | CON / BAK | GPIO 7 / 14 |
| Joystick | VRx / VRy | GPIO 1 / 2 |
| Keypad | R1 → R4 | GPIO 10–13 |
| Keypad | C1 → C4 | GPIO 15–18 |

The screen, encoder and buttons share one board, so it needs nine wires: power, ground and seven signals. The firmware switches on the pull-up resistors for the encoder and the buttons. The screen should answer at I²C address 0x3C. Leave the joystick switch disconnected.

[Check firmware pin definitions ↗](https://github.com/trak3r-os/esp-o3Chords/blob/feature/live-joystick/src/config/pins.h)

| GPIO | 15 | 16 | 17 | 18 |
| --- | --- | --- | --- | --- |
| 10 | 1 | 2 | 3 | A |
| 11 | 4 | 5 | 6 | B |
| 12 | 7 | 8 | 9 | C |
| 13 | * | 0 | # | D |

Keypad / Front view / Passive matrix

Map the disconnected keypad with a continuity meter. Press 1 to find its pair. Press 2 to find the shared top row. Key 1 should join GPIO 10 and 15, key 2 should join 10 and 16, and D should join 13 and 18. The matrix needs no power lead.

03 / Firmware

## First boot

- **Check for shorts.** Verify polarity and continuity with power disconnected. Support the open panels on a nonconductive surface before connecting USB.
- **Build.** Install Git and [PlatformIO Core](https://docs.platformio.org/en/latest/core/installation/index.html). Run the first block in a terminal. The 1.3″ screen of the parts list works as it is. For a 0.96″ one, change both `col_offset = 2` lines in `src/main.cpp` to 0. The first build downloads the ESP32 toolchain.
- **Identify the port.** Use a USB data cable. Compare the device list before and after connecting the board. Disconnect other development boards or add `--upload-port PORT` to the upload command with your actual port.
- **Upload.** Flash the esp32s3 target. After restart, check the OLED for the boot logo, then the map of the keys. Use the board’s native USB port for MIDI.

**New firmware.** This site describes the new version, on the [feature/live-joystick](https://github.com/trak3r-os/esp-o3Chords/tree/feature/live-joystick) branch. To try it, run `git checkout feature/live-joystick` before the build. Without that you get the previous one, with eight joystick presets and older screens.

### Get the firmware

```sh
git clone --branch feature/live-joystick https://github.com/trak3r-os/esp-o3Chords.git
cd esp-o3Chords
pio run -e esp32s3
pio device list
```

### Upload to your board

```sh
pio run -e esp32s3 -t upload
```

### Optional serial log

```sh
pio device monitor -b 115200
```

Close the monitor before another upload. On a board already running o3Chords, hold D during power-up for USB download mode. For a blank board, use the board’s BOOT and RESET procedure.

04 / Sound check

## Test before closing

### On the open bench

- **Check the screen.** Look for C Major on a fresh install. Tap #, turn to Scale, press the knob and turn it. Restore Major. Press CON and BAK to get back to Play.
- **Play the keys.** Enable the o3Chords MIDI input and monitor a piano on channel 1. With Hold, 1 should play C, E and G together and release cleanly. Test 1–7, inversions 8/9 and the A/B and C/D pairs.
- **Check the stick.** Hold 0 and press C for Macro. Push in each direction and watch the dot follow. Then hold 0 and press 2 for Solo, hold a chord and push. If values drift, [calibrate the joystick](https://o3chords.com/o3chords/learn.html#calibrate).
- **Close the case.** Wait for the “Saved” message after your last change, unplug power and check for trapped wires. Close the lids with eight 3 × 10 mm screws for plastic and tighten gently. Reconnect and repeat the sound check.

### If something is off

Blank OLED

Unplug first. Check VCC and ground against the module labels, then SDA on 8 and SCL on 9. Verify the display type, 128 × 64 resolution and 0x3C address.

Picture shifted by two pixels

The display offset does not match your panel. Set both `col_offset` lines in `src/main.cpp` to 0 for an SSD1315 or SSD1306 and to 2 for an SH1106. Then build and upload again.

Key labels do not match

Verify row and column order against the matrix. For a serial wiring test, upload the keypad test target and read the log at 115200 baud. This replaces the normal app. Close the monitor and upload esp32s3 again afterward.

```sh
pio run -e esp32s3_keypadtest -t upload
pio device monitor -b 115200
```

No sound or doubled notes

Check track monitoring, a loaded instrument and the MIDI channel. Hold #, check that USB is set to Device and restart if requested. If notes double, enable only one MIDI input on the track, either USB or Bluetooth.

Joystick moves on its own

Leave the stick untouched during System → Calibrate stick. If a direction is reversed, check X/Y wiring and the Stick X and Stick Y settings. Check for contact with the rim after fitting the lid.

Notes keep sounding

Hold * for a moment to silence everything. A tag in the top line, such as DRONE or PULSE, shows that a preset is latched. Push the same direction again to end it.

[Play your first session →](https://o3chords.com/o3chords/learn.html) [Back to the parts list](https://o3chords.com/o3chords/#bom)
