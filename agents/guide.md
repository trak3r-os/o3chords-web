# Building the three instruments

Use the linked build guides for complete parts lists, wiring and power requirements. The [v1 catalog](https://o3chords.com/agents/catalog-v1.json) lists key components only. Its source URLs pin firmware snapshots for reference. Exact installed versions and stable release status are unknown unless explicitly documented. A snapshot does not identify the binary in a particular unit.

## o3Chords

[Fit and wiring guide](https://o3chords.com/o3chords/build.html) · [esp-o3Chords](https://github.com/trak3r-os/esp-o3Chords/tree/d486b7cc6d775bfaaacb7654e7a21b3085f0efc9)

Check the printed fit test, mount the keypad and joystick, and follow the ESP32-S3 pin table. Use feature/live-joystick for the preview screens and build the esp32s3 environment. Confirm MIDI output through a host and calibrate the stick before closing. The site marks o3Chords CC BY-NC-SA 4.0, including the non-commercial restriction. Check individual source notices before reuse.

## rpi-audio

[Hub and box guide](https://o3chords.com/rpi-audio/build/) · [rpi5-audioface](https://github.com/trak3r-os/rpi5-audioface/tree/25a7836a77bdd4ac8b958f44ca16beec1c590482)

Choose the hub or the Pi 5 enclosure first. Fit the DAC and panel for the box, then use the selected setup’s installer. Confirm USB routing before bringing up the mix. GPL-3.0-or-later. The [reported hardware run](https://o3chords.com/rpi-audio/) covers a specific rig only.

## zero-synth

[Panel and installation guide](https://o3chords.com/zero-synth/build.html) · [ZERO-OS](https://github.com/trak3r-os/zero-synth/tree/019452f3443b1b029084be4253b48c4d7556d977)

Prepare Raspberry Pi OS Lite 32-bit, wire the panel, install dependencies, build and run the test scripts. Select audioface when rpi-audio hosts the Zero. Standalone reverses the USB role. Use a single power source as described in the USB warning. MIT firmware with [additional notices](https://o3chords.com/zero-synth/player/LICENSES.txt).

## Reading v1

The [schema](https://o3chords.com/agents/schema-v1.json) separates projects from the demo. Project `status` is `owner-confirmed` when the owner reports testing the hardware and enclosure. This makes no claim about independent verification or release stability. Read evidence and compatibility together. Front-page device images are renders. The demo lists the Together scale and the full shipped bank by engine ID and preset name. Only the six featured pairs can be loaded on the front page.

## Optional browser tools

Visit [Together](https://o3chords.com/#together) and enable tools in the footer if offered. Use explore_catalog, engine_presets and build_plan for lookup. After manual audio start, inspect demo_state and use select_sound with a matching engine and preset from choices. Release keys first. stop_demo sends panic. No hardware control. Untick to revoke. Browser tests cannot certify physical connections.
