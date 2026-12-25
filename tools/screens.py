#!/usr/bin/env python3
"""Renders the site's OLED pictures from the firmware's test framebuffers.

Usage: python3 tools/screens.py path/to/esp-o3Chords     (needs Pillow)
"""
import pathlib
import sys

from PIL import Image

SCALE = 8
DARK, LIT = (9, 11, 16), (210, 235, 255)
# art/oled-<name>.png: golden file
SCREENS = {
    "boot": "boot_screen",
    "ready": "ui_play_idle",
    "play": "ui_play_held",
    "menu": "select_list_screen",
    "scale": "ui_edit_scale",
    "key": "ui_edit_key_ideas",
    "presets": "ui_layer",
    "lead": "ui_lead",
    "solo": "ui_solo",
    "harp": "ui_harp",
    "bass": "ui_bass",
    "morph": "ui_morph",
    "pulse": "ui_pulse",
    "colors": "chord_colors_screen",
    "discover": "ui_discover",
    "voicings": "ui_voicings",
    "drone": "ui_drone",
    "bend": "ui_bend",
    "macro": "ui_macro",
    "system": "ui_menu_system",
    "calibration": "ui_calibration",
}

art = pathlib.Path(__file__).resolve().parents[1] / "art"
golden = pathlib.Path(sys.argv[1]) / "test" / "golden"
for name, source in SCREENS.items():
    rows = [row for row in (golden / f"{source}.txt").read_text().splitlines() if row]
    image = Image.new("P", (len(rows[0]), len(rows)))
    image.putpalette(DARK + LIT)
    image.putdata([pixel == "#" for row in rows for pixel in row])
    size = (image.width * SCALE, image.height * SCALE)
    image.resize(size, Image.NEAREST).save(art / f"oled-{name}.png", optimize=True, bits=1)
