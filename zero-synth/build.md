<!-- Copy of https://o3chords.com/zero-synth/build.html for agents. Made by tools/pages.py. -->

# Build one

Start with the reference panel, a screen and a push encoder wired to a Pi Zero. See how the [two-button prototype](https://o3chords.com/zero-synth/build.html#panel-options) differs.

- [Parts](https://o3chords.com/zero-synth/build.html#parts)
- [Wiring](https://o3chords.com/zero-synth/build.html#wiring)
- [Firmware](https://o3chords.com/zero-synth/build.html#install)
- [USB and first sound](https://o3chords.com/zero-synth/build.html#usb)
- [Case files](https://o3chords.com/zero-synth/build.html#case)
- [Assembly](https://o3chords.com/zero-synth/build.html#assembly)
- [When it does not work](https://o3chords.com/zero-synth/build.html#fixes)

[Picture: Render of the case in parts: knob, lid, screen, encoder, Pi Zero and box]

## Parts

Tick what you have. The ticks stay in this browser. The links are examples that fit the description, not shops we work with.

### ACCEPT and BACK

The [built prototype](https://o3chords.com/zero-synth/#photos) adds two push buttons below the encoder. The parts list, wiring diagram and printable lid here cover the reference panel only.

On the reference panel, press the encoder to select (ACCEPT) or hold it for 0.6 seconds to go back (BACK). The [published pinout](https://github.com/trak3r-os/zero-synth/blob/3db8997ce7b89ac89fde5642ad1c20e2b29f3897/docs/PINOUT.md) and [firmware](https://github.com/trak3r-os/zero-synth/blob/3db8997ce7b89ac89fde5642ad1c20e2b29f3897/src/ui/gpio_panel_input.cpp#L166-L171) use GPIO17 (physical pin 11) for the encoder switch. They give no separate pin assignments for the extra buttons. Follow the diagram for the encoder only.

13 parts to find

### The reference synth

- **Raspberry Pi Zero v1.3** Quantity: 1
- The original, with one core at 1 GHz. Not a Zero 2 W: the firmware is compiled for the ARMv6 chip and has only been run on this board.
- [Raspberry Pi](https://www.raspberrypi.com/products/raspberry-pi-zero/) [Pimoroni](https://shop.pimoroni.com/products/raspberry-pi-zero) [The Pi Hut](https://thepihut.com/products/raspberry-pi-zero) [Adafruit](https://www.adafruit.com/product/2885)
- **microSD card** Quantity: 1
- 8 GB or more, the least that Raspberry Pi gives for Raspberry Pi OS Lite.
- [Raspberry Pi’s advice](https://www.raspberrypi.com/documentation/computers/getting-started.html)
- **0.96 inch OLED, 128 × 64** Quantity: 1
- Controller SSD1306, I2C, four pins. An SH1106 will not do: the firmware has no driver for it. For the case, the board should be about 27 × 28 mm, with its holes 23.5 × 23.8 mm apart.
- [The Pi Hut](https://thepihut.com/products/0-96-oled-display-module-128x64) [Joy-IT](https://joy-it.net/en/products/SBC-OLED01)
- **EC11 rotary encoder with push key** Quantity: 1
- With a 6 mm D shaft, about 15 mm long, and a threaded neck with its nut. Bare, or on a small board with five pins, often sold as KY-040. A longer shaft works, but shows through the top of the printed knob.
- [Adafruit, bare](https://www.adafruit.com/product/377) [On a board, Joy-IT](https://joy-it.net/en/products/COM-KY040RE) [Data sheet](https://www.bourns.com/docs/Product-Datasheets/PEC11R.pdf)
- **Pin header, 2 × 20** Quantity: 1
- Only if your board comes without pins. There is a kind that you hammer in instead of soldering.
- [Adafruit, to solder](https://www.adafruit.com/product/2822) [Adafruit, to hammer](https://www.adafruit.com/product/3662)
- **Jumper wires, female to female** Quantity: 8
- One more if your encoder board has a + pin. A bare encoder has no pins to plug them on: solder four wires to its legs.
- [Adafruit](https://www.adafruit.com/product/1950)

### Cable and power

- **USB cable to micro-USB, with data** Quantity: 1
- From the host to the port marked USB, next to the HDMI. It carries sound, MIDI and power.
- [Adafruit](https://www.adafruit.com/product/592)
- **5 V supply with micro-USB, 2.5 A** Quantity: 0 or 1
- Only to run the board without a host, or for the [standalone profile](https://o3chords.com/zero-synth/build.html#usb). It goes to the port marked PWR.
- [Adafruit](https://www.adafruit.com/product/1995)

### The case

- **PLA, or what you like to print** Quantity: 165 g
- At most: that is the weight if the three parts were solid, 133 cm³. Your slicer knows the real figure.
- [Print files](https://o3chords.com/zero-synth/build.html#case)
- **M2.5 × 5 mm screws** Quantity: 4
- The board on its bosses. The holes are 3.5 mm deep, 2.3 mm wide and have no thread.
- **M2 × 4 mm self-tapping screws** Quantity: 4
- The screen under the lid. The holes are 3.4 mm deep and 1.8 mm wide.
- **M3 × 12 mm countersunk screws** Quantity: 4
- The lid. They cut their thread in the plastic: the holes are 14 mm deep and 2.6 mm wide. 16 mm long fits too.
- **Stick-on rubber feet** Quantity: 4
- Any height. They keep the box from sliding while you turn the knob.

**Tools.** A small screwdriver, a hex key for the lid screws, a 10 mm spanner or pliers for the nut of the encoder, and a 3D printer or a print service. A soldering iron if the header or the encoder comes without pins.

## Wiring

Four wires for the screen, four for the encoder. All of them go to the first twelve pins.

Thick line: 3.3 V. Dashed: ground. Thin: signals. Go by the names on your parts, because their order changes from maker to maker.

- **3.3 V only.** The pins of the Pi do not survive 5 V. Pins 2 and 4 carry 5 V: leave them alone.
- **Unplug it first.** Connect and move wires only without power.
- **GPIO14 is taken at first.** Linux uses it as a serial console. The encoder works after `free-uart.sh` has run.

Pin 1 is on the inner row, in the corner next to the card slot. Odd numbers follow on the inner row, even ones on the edge.

| Part | Its pin | Pi Zero | Pin number |
| --- | --- | --- | --- |
| Screen | VCC | 3.3 V | 1 |
| Screen | SDA | GPIO2 | 3 |
| Screen | SCL | GPIO3 | 5 |
| Screen | GND | GND | 6 |
| Encoder | CLK | GPIO4 | 7 |
| Encoder | DT | GPIO14 | 8 |
| Encoder | GND | GND | 9 |
| Encoder | KEY, or SW | GPIO17 | 11 |

**Encoder on a small board?** Connect its + to pin 17, which is 3.3 V as well, even if the shop says 5 V. Left open, its resistors tie CLK and DT together. **Bare encoder?** The middle leg of the three and one of the other two both go to GND. No resistors are needed: the Pi has its own.

## Firmware

Raspberry Pi OS Lite underneath, ZERO-OS as a service on top. You need a computer with a USB port and SSH.

### Write the card

- Put [Raspberry Pi OS Lite](https://www.raspberrypi.com/software/) on it, the **32-bit** one. In the Imager’s settings, set a user name and a password and switch SSH on.
- A Pi Zero has no Wi-Fi, so you talk to it over the USB cable. On the boot partition of the card, add `dtoverlay=dwc2` as the last line of `config.txt`, and in `cmdline.txt` add `modules-load=dwc2,g_ether` after `rootwait`, on the same line.
- Newer versions of the Imager can [set up USB networking for you](https://www.raspberrypi.com/news/usb-gadget-mode-in-raspberry-pi-os-ssh-over-usb/).

### Copy the code to it

- Connect the port marked USB to your computer and wait for the board to start. On the computer:

```sh
git clone https://github.com/trak3r-os/zero-synth
scp -r zero-synth USER@BOARD:
ssh USER@BOARD
```

- Put in your own user name and the name of your board. The next step downloads packages, so let the computer share its internet connection with the USB network.

### Build it

```sh
cd zero-synth
sudo scripts/install-dependencies.sh
scripts/build.sh
scripts/test.sh
```

- This is slow on a Pi Zero: a partial build of 60 files took it 57 minutes, and the whole program has more than twice as many. The board on the bench got its program from a PC instead. [How to cross-compile for ARMv6](https://github.com/trak3r-os/zero-synth/blob/main/docs/INSTALLATION.md#cross-compiling-for-armv6).

### Install it

```sh
sudo scripts/install.sh
sudo scripts/enable-panel.sh
sudo scripts/free-uart.sh
sudo reboot
```

- The first installs the service, the tools and the 2132 presets. The second turns on I2C and the panel. The third takes the serial console off GPIO14, which the encoder needs. Each one keeps a copy of the system files it changes.

### Look at the screen

- [Picture: Home: Chorus Poly, its waveform and the menu]
- After the restart the panel comes up by itself and the knob moves the menu. It says NO HOST or AUDIO OFF until something takes the sound: that is the next section.

## USB and first sound

There is no jack. The sound leaves over the same USB cable that brings the notes.

### Switch to AUDIO

- [Picture: Settings: USB MODE] On the panel: SETTINGS, USB MODE, AUDIO. The Pi Zero now shows up as a sound card and MIDI port called ZERO-OS Synth. **In this mode it has no Ethernet and no SSH.** ETHERNET in the same row brings them back.

### Send it notes

- [Picture: Home while notes arrive: the lamp at the top left is filled] On the host, send MIDI to ZERO-OS Synth and record or monitor its input: stereo, 44.1 kHz, 16 bit. A Linux computer and [rpi-audio](https://o3chords.com/rpi-audio/) on a Pi 5 have done this. The lamp at the top left of Home fills when a note arrives.

### Check the figures

- [Picture: The PERFORMANCE screen: load, voices, peak, dropouts] PERF on the panel shows the load, the voices and the dropouts while you play. XRUN should stay at zero.

### Behind a host

The normal way, called `audioface`. The host powers the synth, plays it and records it.

```sh
sudo scripts/set-profile.sh --apply audioface
sudo reboot
```

Without `--apply` the script only tells you what it would change.

### Standalone, with a Polyend Tracker

Here the Pi Zero is the host and the Tracker plugs into it.

**Never connect the Tracker’s own supply and the Pi’s supply at the same time.** Two supplies on one USB line can feed into each other. Check the USB power requirements before connecting.

```sh
sudo scripts/set-profile.sh --apply standalone
sudo reboot
```

[What to measure first](https://github.com/trak3r-os/zero-synth/blob/main/docs/USB_HOST.md)

Bench test without a host for the sound

Linux can loop the sound back into itself, so you can record it over SSH. Load the loopback card and name it in `/etc/zero-os/zero-os.env`:

```sh
sudo modprobe snd-aloop
sudo nano /etc/zero-os/zero-os.env
```

```sh
ZERO_PCM=hw:CARD=Loopback,DEV=0
ZERO_BLOCK=256
```

Restart the service, send notes and record five seconds:

```sh
sudo systemctl restart zero-os
arecord -D hw:CARD=Loopback,DEV=1 -f S16_LE -r 44100 -c 2 -d 5 test.wav
```

Afterwards set `ZERO_PCM` back to `hw:CARD=UAC2Gadget,DEV=0`. Forget it, and the synth shows up on the host but stays silent.

## Case files

Three parts, 133 × 118 mm and 38.6 mm high without the knob. These renders show the reference lid without the two extra button holes.

[[Picture: Render of the three printed parts: box, lid and knob] The render in colour](https://o3chords.com/zero-synth/case/print-parts.webp)

### The box

- 133 × 118 × 36.2 mm Open side up, as it is. [print_tub.stl 280 kB](https://o3chords.com/zero-synth/cad/print_tub.stl)

### The lid

- 133 × 118 × 4.9 mm Face down, as it is. [print_lid.stl 239 kB](https://o3chords.com/zero-synth/cad/print_lid.stl)

### The knob

- 18 × 18 × 12 mm Hollow side up, as it is. [print_knob.stl 47 kB](https://o3chords.com/zero-synth/cad/print_knob.stl)

[All three as a zip 123 kB](https://o3chords.com/zero-synth/cad/zero-synth-case.zip)

### Read this before you print

On the computer everything fits: the openings line up with the Raspberry Pi drawing of the board, and models of the board, the screen and the encoder go in without touching the plastic. Check these four details for your build.

**Did you download the files before 27 December 2026?** Take the new ones. The old box had its USB and HDMI openings in the wrong place.

[Picture: Render of the rear wall with a pocket round the HDMI opening and one round USB and power]

The rear wall: HDMI on the left, USB and power on the right. The pockets make room for the grips of the plugs.

#### Check the fit

- Dimensions vary between modules and printers. **What to do.** Print the lid and the knob first. They are quick, and they show whether your screen, your encoder and your screws fit.

#### Encoders differ in height

- The box has 9 mm between the pillar and the lid, for the board and the body of the encoder together. We counted with 8.2 mm. **What to do.** Measure yours from the underside of its board to the face the neck stands on. Between 7 and 9 mm will do.

#### Screens differ in size

- Modules sold as 0.96 inch come on several boards. **What to do.** Yours should be about 27 × 28 mm, with its holes 23.5 × 23.8 mm apart.

#### The floor is closed

- It has the same outline as the rpi-audio box, but no opening for the fan of that box. **What to do.** Do not put it on top of the rpi-audio box: it would cover the fan grille. Give each box its own place.

### Print notes

- All three files lie on the bed the right way round. The box and the knob need no supports.
- In the lid, the frame round the screen hangs 1.2 mm above the bed and is 2.5 mm wide. If your printer lets it droop, switch on supports there.
- The screw holes are 1.8, 2.3 and 2.6 mm wide. If your printer closes them, clear them with a drill bit by hand.
- The hole of the knob is 0.15 mm wider than the shaft. If it comes out loose, a strip of tape round the shaft helps.
- Other parts, other sizes? The zip also holds the drawing, [zero-synth-case.scad](https://o3chords.com/tools/zero-case/zero-synth-case.scad), for [OpenSCAD](https://openscad.org/). It is under the GPL 3.

## Assembly

When it plays on the table, it can go into the box.

The pictures are renders. The printed parts come from the files; the board, the screen, the encoder and the wires are modelled from drawings and usual sizes.

- [[Picture: The Pi Zero on the four bosses of the box, connectors in the openings of the rear wall] The render in colour](https://o3chords.com/zero-synth/case/step-1.webp)

### Board first

- Put the card in now: the case has no opening for it. Lay the board on its four bosses, pins to the front and a little away from the rear wall. Push it back until the connectors are in their openings, and fix it with the M2.5 screws.
- [[Picture: The lid upside down with the OLED module on its four posts] The render in colour](https://o3chords.com/zero-synth/case/step-2.webp)

### Screen under the lid

- Lay the lid on its face. The screen goes on the four short posts with the glass in the window, held by the M2 screws. Turn them gently: the holes are blind and 1.4 mm of lid is left above them.
- If the picture is upside down later, [FLIP](https://o3chords.com/zero-synth/play.html#settings) in the settings turns it.
- [[Picture: The encoder on the round pillar in the box, with its wires to the board] The render in colour](https://o3chords.com/zero-synth/case/step-3.webp)

### Encoder on its pillar

- Take the nut and the washer off its neck. The encoder sits on its pillar, which has no screw holes: the nut holds it from above once the lid is on. Until then a strip of tape keeps it in place.
- Plug in its wires: pins 7, 8, 9 and 11, as in [the diagram](https://o3chords.com/zero-synth/build.html#wiring).
- [[Picture: The lid held above the box, with the wires of the screen going down to the board] The render in colour](https://o3chords.com/zero-synth/case/step-4.webp)

### Screen wires

- Hold the lid over the box and connect the screen: pins 1, 3, 5 and 6. Then power it and try everything once more, before the lid is closed.
- [[Picture: The closed case in parts: four screws, the nut of the encoder and the knob above the lid] The render in colour](https://o3chords.com/zero-synth/case/step-5.webp)

### Close it

- Lay the wires flat and put the lid on, so that the neck of the encoder comes through its hole. Put the washer and the nut back on the neck and tighten them.
- Now the four M3 screws. Turn them slowly, because they cut their own thread, and stop as soon as the heads sit in the lid. Then the feet under the floor.
- The knob comes last. Turn it until its flat side meets that of the shaft, and push it down. It hides the nut.

## When it does not work

The screen stays dark

Compare the four wires with the table, by their names. Then ask the bus who is there:

```sh
i2cdetect -y 1
```

It should show `3c`. If there is no bus, run `sudo scripts/enable-panel.sh` again and reboot. If the controller is an SH1106, the firmware cannot drive it.

The knob does nothing, or only pushes

The serial console still holds GPIO14. Run `sudo scripts/free-uart.sh` and reboot. On a small encoder board, check that + goes to 3.3 V.

The knob turns the wrong way

Settings, ENCODER: one push swaps the direction.

The computer sees the sound card, but it is silent

Look at `ZERO_PCM` in `/etc/zero-os/zero-os.env`. After a bench test it often still points at the loopback. It should be `hw:CARD=UAC2Gadget,DEV=0`. Then restart the service:

```sh
sudo systemctl restart zero-os
```

NO HOST or AUDIO OFF on the screen

Nothing is taking the sound. Check that USB MODE is AUDIO and that a program on the host is recording from ZERO-OS Synth. The synth tries again by itself, at most 10 seconds later.

I chose AUDIO and lost SSH

That is what AUDIO does. Set USB MODE back to ETHERNET on the panel. Without a panel: put the card in another computer, open `/var/lib/zero-os/panel.conf` on its second partition and change `usb_mode=audio` to `usb_mode=ethernet`.

Clicks, or XRUN on Home

The engine needs more time than it gets. Set PERIOD to 256 frames, play fewer notes at once, or take a lighter preset. [How heavy each engine is](https://o3chords.com/zero-synth/#load).

The picture jumps instead of sliding

The I2C bus runs at its slow default. Add `dtparam=i2c_arm_baudrate=400000` to `/boot/firmware/config.txt` and reboot.

Something else

These only read and change nothing:

```sh
systemctl status zero-os
journalctl -u zero-os
scripts/diagnose.sh
```

`sudo scripts/uninstall.sh` takes the firmware off again. If you are stuck, [open an issue](https://github.com/trak3r-os/zero-synth/issues) with what these three say.

## It plays. Now what?

Seven steps on the knob take you from the first note to your own preset.

[Learn to play it](https://o3chords.com/zero-synth/play.html) [Browse the engines](https://o3chords.com/zero-synth/#engines)
