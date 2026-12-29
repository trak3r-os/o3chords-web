<!-- Copy of https://o3chords.com/rpi-audio/build/ for agents. Made by tools/pages.py. -->

# Build one

A Raspberry Pi 5, a small DAC and a display with a knob, in a printed case of 133 × 118 × 52 mm. There is no circuit board to make: ready-made modules, 15 jumper wires and 18 screws.

[Start with the parts](https://o3chords.com/rpi-audio/build/#parts) [Get the case files](https://o3chords.com/rpi-audio/build/#print)

[Picture: The box taken apart: the lid with its four screws on top; below it the Raspberry Pi with its cooler, the DAC, the splitter and the short cable; around the open tub, the side plate, the hatch, the clamp, the display module, the front panel and the knob]

Render of the parts. The jumper wires are left out

[Parts](https://o3chords.com/rpi-audio/build/#parts) [Print](https://o3chords.com/rpi-audio/build/#print) [Assemble](https://o3chords.com/rpi-audio/build/#assemble) [Wire](https://o3chords.com/rpi-audio/build/#wire) [Power](https://o3chords.com/rpi-audio/build/#power) [Install](https://o3chords.com/rpi-audio/build/#install) [Check](https://o3chords.com/rpi-audio/build/#check)

## Parts for one box

Tick what you have. The ticks stay in this browser, so you can close the page and come back.

The hub alone has no DAC, display or case. It joins your USB gear for a computer or sampler and starts by itself. You can add the rest later. This page now shows only what the hub needs.

### The hub

What joins your USB gear and shows it to the computer.

- **1** Raspberry Pi 5The memory size does not matter much: the reference one has 1 GB. A Pi 4 runs the same software, but this case is drawn for the Pi 5. [Raspberry Pi 5](https://www.raspberrypi.com/products/raspberry-pi-5/)
- **1** Active CoolerDo not skip it. Without a fan the Pi 5 reaches 80 °C while a computer streams, slows down and the sound can break up. The case is drawn around this one. [Active Cooler](https://www.raspberrypi.com/products/active-cooler/)
- **1** microSD card32 GB is plenty. Raspberry Pi asks for at least 8 GB for the system without a desktop, which is the one to use. You also need a card reader once. [Raspberry Pi cards](https://www.raspberrypi.com/products/sd-cards/)
- **1** USB-C power supplyThe official 27 W one (5.1 V, 5 A). The splitter is made for the official supplies and may not suit other chargers. [27 W supply](https://www.raspberrypi.com/products/27w-power-supply/)
- **1** USB-C power and data splitterThe Pi has a single USB-C port for its power and for the computer. This board gives each its own socket. The reference is the 8086 USB-C/PWR Splitter. A headphone adapter or a Y cable is not the same thing. [Lectronz, the maker’s shop](https://www.lectronz.com/products/usb-c_pwr-splitter) [Tiendatec, Spain](https://www.tiendatec.es/raspberry-pi/raspberry-pi-alimentacion/1765-splitter-usb-c-datos-alimentacion-5065012371161.html)
- **1** Short USB-C to USB-C cableFrom the splitter to the Pi. It must carry data. For this case: straight plugs no longer than 30 mm and no thicker than 12 × 7.5 mm, and about 15 cm in all.
- **1** USB cable to the computer or samplerUSB-C at the box, and whatever your computer has at the other end. A data cable: many cables only charge. [A-to-C example](https://www.adafruit.com/product/4474)
- **1** Powered USB hub optionalFor gear that takes its power from USB. Behind the splitter, the Pi gives 600 mA to all its USB sockets together. See [Power](https://o3chords.com/rpi-audio/build/#power).

### Sound without a computer

A line output of its own, which also keeps the clock.

- **1** Pimoroni pHAT DACStereo line output, with a PCM5102A chip. Its 40-pin socket comes loose and has to be soldered. Pimoroni no longer sells it, so look for old stock or a second-hand one. Another PCM5102A board that works with the `hifiberry-dac` overlay may do, but none has been tried and the case would not fit it. [Pimoroni, retired](https://shop.pimoroni.com/products/phat-dac) [Its pins](https://pinout.xyz/pinout/phat_dac)
- **1** Dual RCA block optionalKobiconn 161-4218-E, soldered to the DAC. Without it, use the 3.5 mm jack and print the side plate with a single hole. [Pimoroni, retired](https://shop.pimoroni.com/products/dual-phono-connector-for-phat-dac) [Drawing (PDF)](https://www.electrokit.com/upload/product/41015/41015551/41015551.pdf)
- **1** Stereo line cable3.5 mm jack or RCA at this end, and what your mixer or active speakers take at the other. The output does not drive headphones or passive speakers.

### Front panel

The display and everything you turn and press.

- **1** Display module with knob and two keysOne board with a 128 × 64 **SH1106** display on I²C, an EC11 encoder with a push switch, and the keys CONFIRM and BACK. It has nine pins and runs on 3.3 V. Modules with an SSD1306 or an SPI display will not work. The case is drawn for a board of 66 × 36 mm with holes 59.2 × 29.2 mm apart; the linked one is listed as 65.2 × 35.1 mm, so print the fit test first. [Bits & Parts, example](https://www.bitsandparts.nl/en/display-oled-128x160-1.3-inch-i2c-white-with-ec11-rotary-encoder-p1931809)

### Wires and screws

Every machine screw is M3, straight into the plastic. No inserts.

- **6** Jumper wires, male to female, 5 or 10 cmFrom the Pi’s pins to the DAC’s socket. [10 cm, choose Pin to Socket](https://shop.pimoroni.com/products/jumper-jerky-junior)
- **9** Jumper wires, female to female, 10 cmFrom the display module to the Pi. [10 cm, choose Socket to Socket](https://shop.pimoroni.com/products/jumper-jerky-junior)
- **6** M3 × 8 screws, countersunkFour for the lid, two for the side hatch. ISO 10642 or DIN 7991.
- **7** M3 × 8 screws, button or cap headFive for the clips, two for the clamp behind the display. ISO 7380 or 912. No washers.
- **4** Self-tapping screws, 2.5 to 3 mm × 5 to 6 mmFor the display module. The kind made for circuit boards and plastic.
- **1** M3 countersunk screw, 8 to 10 mm with the RCA blockIt holds the side plate to the block’s lug. Check the lug’s thread and depth first.
- **4** Stick-on rubber feet optionalThe floor is flat, so any size will do.

### The case

Yours to print, or to have printed.

- **1** Set of printed parts12 pieces from 8 files. Printed solid they would take 160 cm³: just under 200 g of PLA. [Files and settings](https://o3chords.com/rpi-audio/build/#print)

**Tools:** a computer that reads microSD cards. Also a small screwdriver for each kind of screw, a soldering iron for the DAC’s socket, and a multimeter to look for shorts. Links were checked on 27 December 2026. They show what each part is. Shops run out of them.

## Print the case

Every part lies flat on a 180 × 180 mm bed, already turned the right way. No supports.

Print the fit test, measure your own parts, and tell us [what did not fit](https://github.com/trak3r-os/rpi5-audioface/issues).

[Download everything (zip)](https://o3chords.com/rpi-audio/cad/rpi-audio-case.zip) [See the files on GitHub](https://github.com/trak3r-os/rpi5-audioface/tree/main/hardware/enclosure)

[Picture: The printed parts laid out as they go on the bed: tub, lid, front panel, side plate, clamp, hatch, five clips and the knob]

Render of the printed parts

| Part | How many | Size on the bed | Good to know | File |
| --- | --- | --- | --- | --- |
| Fit test | 1, first | 70 × 44 × 5 mm | The left part of the front panel. Screw the display module to it before you print the rest. | [STL, 615 KB](https://o3chords.com/rpi-audio/cad/fit_test.stl) |
| Tub | 1 | 133 × 118 × 49 mm | Floor down. The longest print. | [STL, 2.2 MB](https://o3chords.com/rpi-audio/cad/tub.stl) |
| Lid | 1 | 133 × 118 × 5 mm | Top face down. It has the grille over the fan. | [STL, 1.3 MB](https://o3chords.com/rpi-audio/cad/lid.stl) |
| Front panel | 1 | 128 × 49 × 28 mm | Front face down, dark. Its thin rod presses the Pi’s power button. | [STL, 1021 KB](https://o3chords.com/rpi-audio/cad/fascia.stl) |
| Side plate | 1 | 49 × 54 × 3 mm | Outer face down, dark. Holes for the jack and the RCA block. | [STL, 361 KB](https://o3chords.com/rpi-audio/cad/audio_plate.stl) |
| Side plate, jack only | or this one | 49 × 54 × 2 mm | For a DAC without the RCA block. | [STL, 104 KB](https://o3chords.com/rpi-audio/cad/audio_plate_norca.stl) |
| Hatch | 1 | 30 × 45 × 2 mm | Outer face down. It covers the Pi’s own USB-C. | [STL, 698 KB](https://o3chords.com/rpi-audio/cad/hatch.stl) |
| Hatch with a notch | or this one | 30 × 45 × 2 mm | For a cable straight into the Pi. | [STL, 713 KB](https://o3chords.com/rpi-audio/cad/hatch_bypass.stl) |
| Clamp | 1 | 68 × 15 × 40 mm | Base down and solid. It presses the display against its window. | [STL, 243 KB](https://o3chords.com/rpi-audio/cad/oled_clamp.stl) |
| Clip | 5 | 14 × 7 × 3 mm | Flat. Two for the Pi, two for the DAC, one for the splitter. | [STL, 53 KB](https://o3chords.com/rpi-audio/cad/clip.stl) |
| Knob | 1 | 13 × 13 × 14 mm | Back face down. For a 6 mm shaft with a flat. | [STL, 174 KB](https://o3chords.com/rpi-audio/cad/knob.stl) |

### Settings

**Material**

PLA or PETG. The front panel and the side plate look best in a dark colour.

**Nozzle and layers**

0.4 mm nozzle, 0.2 mm layers.

**Walls and infill**

3 walls, 15 to 20 % infill.

**Supports**

Off, even if the slicer warns about the tub. What it sees are the tops of the openings: bridges of 23 mm at most.

**The clamp**

Solid: 4 walls, 100 % infill, in PETG if you can. It works as a spring.

### Measure these before the long prints

If yours differ, change the number in the [OpenSCAD source](https://o3chords.com/rpi-audio/cad/rpi-audio-enclosure.scad) and export the part again. The [case’s own page](https://github.com/trak3r-os/rpi5-audioface/blob/main/hardware/enclosure/README.md) lists all of them and the commands.

- **The display module, with the fit test.** The glass should rest on the window frame, the four holes meet the posts, and both keys click. Loose glass: lower `mod_gap` by 0.2.
- **The module’s nine pins.** The case expects a row along the top edge, left of the middle seen from the front (`hdr_c`).
- **The splitter.** The pocket is for a board of 27 × 20 mm with its three sockets where the photos show them (`spl_w`, `spl_d`, `spl_data`, `spl_pwr`).
- **The short cable’s plugs.** At most 30 mm long and 12 × 7.5 mm thick (`usbc_head`, `usbc_body`).
- **The DAC’s jack.** Its centre should be 14.7 mm from the edge next to pin 1 (`jack`).
- **The encoder.** The knob fits a 6 mm shaft with a flat, on a body that stands 6.5 mm above the board (`enc_h`).

## Put it together

Keep the power off until the end of step 7. In the pictures, what each step adds is red.

### First, on the table

- **Write the card now.** Once the box is closed, the card is behind the front panel. In [Raspberry Pi Imager](https://www.raspberrypi.com/software/) choose Raspberry Pi OS Lite, 64-bit, and in its settings a user, a password, your WiFi if you need it, and SSH turned on.
- **Solder the DAC’s socket**, on the side without components, and the RCA block if you use it. Do it with the board connected to nothing.
- **Fit the Active Cooler on the Pi** and plug its cable into the fan socket. Put the card in.
- [Picture: Render: the splitter in its pocket at the back right corner of the empty tub, held by one clip]

### Splitter

- Drop it into the pocket at the back right, with its sockets against the openings marked PWR and HOST. Hold it with one clip.
- 1 clip, 1 M3 × 8 button head Done
- [Picture: Render: the Raspberry Pi with its cooler in the middle of the tub, its USB and network sockets through the back wall, two clips on its front corners]

### Raspberry Pi

- Rest it on the back posts with the front a little raised. Slide it back until the USB and network sockets are in their windows, then lower the front. Fit two clips on the front corners.
- 2 clips, 2 M3 × 8 button heads Done
- [Picture: Render: a short USB-C cable that leaves the splitter, turns round in the right-hand channel and enters the side of the Raspberry Pi]

### Short cable

- Plug one end into the splitter’s third socket, DATA POWER. Lay the cable in a U along the right wall and plug the other end into the Pi. The opening in the side wall lets you push the plug straight in.
- 1 short USB-C cable Done
- [Picture: Render: the DAC upside down along the left wall, fixed to the side plate, with two clips and six jumper wires that cross to the Raspberry Pi’s header]

### DAC

- Push its jack and RCAs through the side plate, and screw the plate to the RCA block’s lug. Lower both together: the plate slides down the slots of the left wall and the board, upside down, lands on its posts. Fit two clips.
- Then the six jumpers, each from a pin of the Pi to the same pin of the DAC: 2, 4, 6, 12, 35 and 40. Pin 1 is at the front on both. [See the drawing](https://o3chords.com/rpi-audio/build/#wire).
- Side plate, 1 M3 countersunk for the lug, 2 clips, 2 M3 × 8 button heads, 6 male to female wires Done
- [Picture: Render: the front panel lying face down, the display module above its four posts, and a screw over each corner of the module]

### Display on the front panel

- Rest the panel face down on two books, because the encoder’s shaft will stick out through the front. Set the module on the four posts: glass in the window, encoder through its hole. Drive the four screws in turns, crosswise, until they are snug. They bite straight into the plastic, so stop there.
- Leave its wires for step 7.
- Front panel, 4 self-tapping screws Done
- [Picture: Render: the front panel in its slots at the front of the tub, and the clamp standing behind the display module]

### Front panel and clamp

- Slide the panel down into the slots at both sides. The thin rod behind it, which presses the Pi’s power button, drops into its fork.
- Lower the clamp behind the module, held back about 1 mm. Push it forward by hand until its four pads touch the board, and only then fit and tighten its two screws, without washers. They pull it forward and press the glass against the window.
- Clamp, 2 M3 × 8 button heads Done
- [Picture: Render: nine jumper wires from the pins at the top left of the display module, back over the clamp to the inner row of the Raspberry Pi’s header]

### Display wires

- Nine wires, from the module’s pins to the inner row of the Pi’s header. Follow the names printed on the module, not the order of the drawing. Lead them back and down, clear of the fan. [See the drawing](https://o3chords.com/rpi-audio/build/#wire).
- With the multimeter, make sure that 3.3 V, 5 V and ground do not touch each other.
- 9 female to female wires Done
- **Stop here and try it with the lid off.** Do [Power](https://o3chords.com/rpi-audio/build/#power), [Install](https://o3chords.com/rpi-audio/build/#install) and [Check](https://o3chords.com/rpi-audio/build/#check), unplug it, and come back.
- [Picture: Render: the lid above the box with its four screws, the hatch at the right side with two, and the knob in front of its shaft]

### Lid, hatch and knob

- Check that no wire is caught and none touches the fan. Fit the lid: its lip covers the top of the front panel. Then the hatch at the side, and push the knob on.
- Lid, hatch and knob, 6 M3 × 8 countersunk Done

Getting the card out later

Take off the lid. Unplug the display’s wires from the module, undo the clamp’s two screws and lift the clamp out, then lift the front panel with its module. The card slides out towards you.

Building without the printed case

The DAC can sit straight on the Pi’s header, with spacers under it. It then covers the pins, so the display needs a stacking header or a breakout; the reference unit has its wires soldered to the pads on top of the DAC. Pin 6 is free in that case and is as good a ground as pin 9. A bare SH1106 display, an encoder and two buttons work as well as the module. Chapter 16 of the [guide](https://o3chords.com/rpi-audio/manual/index.html#16-build-your-own-device) has the details.

## Wiring

Fifteen wires, all on the Pi’s 40-pin header. Do it with nothing plugged in.

Looking down into the case, with its front towards you. Pin 1 is at the front. The DAC lies upside down, so its rows are the other way round.

### Display module to the Pi

| Module | Pi pin | Signal |
| --- | --- | --- |
| VCC | 1 | 3.3 V supply |
| SDA | 3 | Display data, GPIO 2 |
| SCL | 5 | Display clock, GPIO 3 |
| GND | 9 | Ground |
| TRA | 11 | Encoder A, GPIO 17 |
| TRB | 13 | Encoder B, GPIO 27 |
| PUSH | 15 | Pressing the knob, GPIO 22 |
| CONFIRM | 29 | Confirm key, GPIO 5 |
| BACK | 31 | Back key, GPIO 6 |

Use 3.3 V for the module, never 5 V: its switches may be tied to its supply, and 5 V can damage the Pi’s inputs. Some modules shorten the names to PSH, CON and BAK. If the knob turns the wrong way there is a setting for it, so you need not swap A and B.

### DAC to the Pi

| DAC pin | Pi pin | Signal |
| --- | --- | --- |
| 2 | 2 | 5 V supply |
| 4 | 4 | 5 V supply |
| 6 | 6 | Ground |
| 12 | 12 | I²S bit clock, GPIO 18 |
| 35 | 35 | I²S left and right clock, GPIO 19 |
| 40 | 40 | I²S data, GPIO 21 |

If your DAC board also needs 3.3 V, add pin 17.

## Power and the computer

| Splitter socket | On the case | Goes to |
| --- | --- | --- |
| POWER | PWR, at the back | The USB-C power supply |
| USB2 DATA | HOST, at the back | Your computer or sampler. It carries data and no power, in either direction |
| DATA POWER | Inside | The Pi’s USB-C, with the short cable |

Your mixers, instruments and keyboards go in the Pi’s USB-A sockets. The DAC’s output, at the left side, goes to a line input of your mixer or active speakers. Start with them turned down.

Connect the box straight to the computer or sampler, without a hub in between.

### How much your USB gear can draw

The splitter has no USB-PD, so the Pi 5 cannot tell what your supply can give and counts on 3 A. It then allows **600 mA for all four USB-A sockets together**. Gear with a supply of its own takes nothing from that. For the rest, use a powered hub.

### The fan

With a computer streaming, the Pi 5 ran at 79 to 81 °C without a fan and at 49 to 53 °C with one. It lowers its speed at 80 °C. The fan follows the temperature by itself.

[Picture: Render of the back of the box: network socket, four USB-A sockets, and the openings marked HOST and PWR]

Back: USB and network from the Pi, HOST and PWR from the splitter

[Picture: Render of the left side of the box: the dark plate with the line output jack and two RCA sockets, marked LINE, R and L]

Left side: the DAC’s line output, as a 3.5 mm jack and two RCAs

Going round the splitter

To power the Pi directly, or if the splitter fails: unplug PWR and HOST, take off the side hatch, pull the short cable out of the Pi and plug your own in. The hatch with a notch closes around it. One cable then does everything: with a power supply there is no computer, and with a computer its port must be able to feed a Pi 5.

## Install and first start

- **Power it** with the computer still unplugged, and wait for the Pi to join your network.
- **Connect to it** from another computer: `ssh YOUR-USER@YOUR-PI.local`, with the names you chose in Imager.
- **Run these commands.** It needs the Internet and may take several minutes.

```sh
sudo apt update
sudo apt install -y git
git clone https://github.com/trak3r-os/rpi5-audioface.git
cd rpi5-audioface
# Whole box:
sudo ./install.sh --hat --network
# Only the USB hub:
sudo ./install.sh
sudo reboot
```

Whole box: `--hat` sets up the DAC and the display. `--network` adds sound over the network; leave it out if you will not use it. The restart is what turns the DAC and the display on.

Only the USB hub: Run it again with `--hat` when you add the DAC and the display.

After the restart, connect again and check:

```sh
rpi-audiod doctor
rpi-audiod status
```

`doctor` prints one line for each thing it looks at.

### What you should see

- [Picture: Display: live screen with the input and output meters at rest, and the line No USB host] The live screen, first of all. A fresh box is in **USB host only** mode, so it waits for a computer.
- [Picture: Display: Audio mode, with All outputs, USB host only (in use) and DAC only] To hear it through the DAC, open **System**, then **Audio mode**, and choose **All outputs**.
- [Picture: Display: Change mode? The sound stops briefly. Cancel, Change] It asks before it does anything that stops the sound. Turn to **Change** and press.
- [Picture: Display: a cable drawn from Mixer to pHAT DAC, on] In **Audio**, press a source and then an output. Now it plays.

### With the computer

Plug in the splitter’s USB2 DATA side. The computer lists an audio interface and MIDI ports called **rpi-audio**. Choose it in your music program: each device on the Pi has channels of its own.

## Check it, one thing at a time

- **Power.** The Pi starts and stays on.
- **Display.** The live screen appears, all of it, inside the window.
- **Knob and keys.** Each click of the knob moves one place. Pressing it and CONFIRM do the same; BACK returns.
- **DAC.** With **All outputs**, a USB source connected to **pHAT DAC** is heard.
- **Computer.** It lists **rpi-audio**, and a track set to the right channels records your gear.
- **Temperature.** After an hour, look at **System**, **Diagnostics**, **Machine**. Run `cat /sys/class/thermal/thermal_zone0/temp` after an hour: it is in thousandths of a degree. It should stay well below 80 °C.

Whole box: All ticked? Switch it off with **Power**, **Shut down**, wait until the green light on the Pi stops blinking, unplug it and go back to [step 8](https://o3chords.com/rpi-audio/build/#step8) to close the box. Then look at the temperature once more with the lid on.

### If something is wrong

The display stays dark

Unplug everything first. Check 3.3 V and ground at the module, then SDA on pin 3 and SCL on pin 5. The display has to be an SH1106 at address 0x3C. If it still stays dark, run the test from the folder you installed from:

```sh
sudo systemctl stop rpi-audio-ui
sudo python3 tools/oled-test.py --hold 5
sudo systemctl start rpi-audio-ui
```

The knob turns the wrong way

Turn on **System**, **Display**, **Knob reversed**. No need to touch the wires.

A key does nothing

The first touch only wakes a dark screen. Then check pins 15, 29 and 31 and ground. This prints every turn and press for 20 seconds:

```sh
sudo systemctl stop rpi-audio-ui
sudo python3 tools/panel-test.py --seconds 20
sudo systemctl start rpi-audio-ui
```

No sound from the DAC

Press the knob: if something stops the sound, it opens on **Check**, which says what and how to fix it. If the DAC is not listed by `aplay -l` as `sndrpihifiberry`, look at its six wires and restart.

The computer does not see it

Try another cable at HOST: a cable that only charges is the usual reason. Check that the short cable goes from DATA POWER to the Pi’s USB-C, not to a USB-A socket, and that there is no hub on the way to the computer.

A device does not start

Older and simpler USB gear shares a small allowance on each socket. **Check** says **USB port full** when it runs out. Move the device to another USB-A socket, without a hub.

Clicks, or sound that breaks up

Look at the temperature first, then at the power: `vcgencmd get_throttled` says `0x0` when neither has been a problem.

The [guide](https://o3chords.com/rpi-audio/manual/index.html#11-if-something-is-not-working) goes through every message of the display.
