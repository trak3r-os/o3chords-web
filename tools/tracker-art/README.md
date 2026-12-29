# Original Polyend Tracker artwork

These are Cycles renders of the original black Tracker. The same instrument appears in four projects, with a different 800 × 480 screen capture from this repository in each one. The interactive demos are separate.

| Artwork | Screen source |
| --- | --- |
| line-os | [track3r-os Pattern](../../track3r-os/img/pattern.webp) |
| line-acid | [o3-303 home](../../o3-303/img/home.webp) |
| line-voice | [o3-voc03er bands](../../o3-voc03er/img/bands.webp) |
| line-kit | [o3-sdk light theme example](../../o3-sdk/img/theme-white.webp) |

The [Polyend Tracker manual, p. 13](https://polyend-website.fra1.digitaloceanspaces.com/wp-content/uploads/2023/11/29122938/Polyend-Tracker-Manual-1v9v2a.pdf#page=13) gives the overall dimensions of 282 × 207 × 33 mm. We scaled the [front view](https://media.guitarcenter.com/is/image/MMGS7/L76074000000000-03-2000x2000.jpg) of the [original model](https://www.guitarcenter.com/Polyend/Tracker-Standalone-Audio-Workstation-1500000326752.gc) to that footprint for the display, 8 soft keys, 12 × 4 pads, 15 mode and 10 editing/transport keys, and jog wheel. The reference photo is not embedded in the artwork.

This is a visual reconstruction. Control positions, key heights, materials and bevels are estimates. The legends use Liberation Sans as an approximation. We did not measure a physical unit or use manufacturer CAD. Hidden ports and internal parts are outside the model's scope.

## Rebuild from the repository root

Use Blender 4.3 with Cycles, Liberation Sans Regular (see the Linux path in render.py) and ImageMagick 7.

```sh
blender -b -t 8 --factory-startup --python-exit-code 1 -P tools/tracker-art/render.py -- /tmp/pt 2100 os acid voice kit
for f in os acid voice kit; do
  magick /tmp/pt/$f.png -resize 1400x910 -define webp:method=6 -quality 88 art/line-$f.webp
  magick /tmp/pt/$f.png -resize 560x364 -define webp:method=6 -quality 87 art/line-$f-s.webp
done
```

To refresh sharing cards, run `python tools/social.py` with Pillow, Playwright and Chromium installed. This also rebuilds unrelated cards and icons, so review the diff and keep only the homepage and four relevant JPEGs. After changing page markup, run `python tools/pages.py` and `python tools/pages.py --check`.
