"""Icons and the pictures that appear when a page is shared: python tools/social.py (needs playwright and pillow).
Use --photos for just the photographic cards and the front page. Writes <page>/icon.svg, <page>/social.jpg and art/social.jpg."""
import asyncio
import html
import io
import json
import os
import re
import sys
from pathlib import Path

from PIL import Image
from playwright.async_api import async_playwright

root = Path(__file__).resolve().parents[1]
projects = json.loads((root / 'agents/catalog-v2.json').read_text())['projects']
# page: background, ink, picture
LOOK = {'o3chords': ('#ff5025', '#15181d', 'o3'), 'rpi-audio': ('#b3123f', '#fff', 'rpi'), 'zero-synth': ('#1a3cff', '#fff', 'zero'), 'track3r-os': ('#b4bccf', '#15181d', 'os'), 'o3-303': ('#5a0d12', '#fff', 'acid'),
        'o3-voc03er': ('#ffc233', '#15181d', 'voice'), 'o3-sdk': ('#e4dfd2', '#15181d', 'kit'), 'scratchtj': ('#0c5f4d', '#fff', 'tj'), 'kuboshow': ('#3a1c86', '#fff', 'house')}
PHOTOS = {'zero-synth': 'panel', 'scratchtj': 'top', 'rpi-audio': 'hub'}
BASE = '''<!doctype html><style>@font-face{font-family:Archivo;src:url(art/archivo.woff2);font-weight:400 700;font-stretch:100% 115%}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;font:600 34px/1.25 Archivo;font-stretch:112%;letter-spacing:-.02em;position:relative}
.mark{display:flex;align-items:center;gap:16px;font-size:26px;letter-spacing:-.01em}.mark svg{width:52px}</style>'''
MARK = lambda a, b, c: f'<svg viewBox="0 0 45 18"><path fill="{a}" d="M8 0h10l-8 18H0z"/><path fill="{b}" d="M21.5 0h10l-8 18h-10z"/><path fill="{c}" d="M35 0h10l-8 18H27z"/></svg>'


def one(p):
    ground, ink, picture = LOOK[p['id']]
    title = html.unescape(re.search(r'<h1[^>]*>(.*?)</h1>', (root / p['id'] / 'index.html').read_text(), re.S)[1])
    if p['id'] in PHOTOS:
        image = f'<img src="{p["id"]}/photos/{PHOTOS[p["id"]]}.webp" style="position:absolute;right:38px;top:50%;transform:translateY(-50%);width:auto;max-width:614px;max-height:540px;border-radius:16px">'
    else:
        image = f'<img src="art/line-{picture}.webp" style="position:absolute;right:-50px;bottom:-34px;width:830px">'
    return BASE + f'''<body style="background:{ground};color:{ink}">
{image}
<div style="position:absolute;inset:52px 60px"><p>{p['role']}</p>
<p style="font-size:{78 if p["id"] in PHOTOS else 100}px;line-height:1.05;margin-top:6px">{p['name']}</p>
<p style="width:12.5em;font-size:34px;font-weight:500;margin-top:14px;text-wrap:balance">{title}</p></div>
<p class="mark" style="position:absolute;left:60px;bottom:46px">{MARK(ink, ink, ink)}o3chords.com</p>'''


def front():
    cells = ''
    for n, p in enumerate(projects):
        ground, _, picture = LOOK[p['id']]
        x, y = n % 3, n // 3
        left = 470 + x * 250 - y * 38
        if p['id'] in PHOTOS:
            # The last column extends beyond the card. Centre the photo in the visible area.
            centre = min(138, (1200 - left) // 2 + 10)
            image = f'<img src="{p["id"]}/photos/{PHOTOS[p["id"]]}-s.webp" style="position:absolute;width:auto;max-width:{min(210, 2 * centre - 64)}px;max-height:180px;left:{centre}px;top:50%;transform:translate(-50%,-50%);border-radius:8px">'
        else:
            image = f'<img src="art/line-{picture}-s.webp" style="position:absolute;width:262px;left:8px;top:18px">'
        cells += f'<div style="position:absolute;left:{left}px;top:{y * 212}px;width:276px;height:206px;background:{ground};clip-path:polygon(38px 0,100% 0,calc(100% - 38px) 100%,0 100%)">{image}</div>'
    return BASE + f'''<body style="background:#fff;color:#15181d">{cells}
<p style="position:absolute;left:56px;top:118px;width:400px;font-size:62px;line-height:1.05">Music machines to play online and build at home</p>
<p class="mark" style="position:absolute;left:56px;bottom:52px;font-size:30px">{MARK('#ff5025', '#b3123f', '#1a3cff')}o3chords.com</p>'''


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=os.getenv('CHROME'))
        page = await browser.new_page(viewport={'width': 1200, 'height': 630})
        selected = [p for p in projects if p['id'] in PHOTOS or ('--photos' not in sys.argv and p in projects[3:])]
        for p, target, text in [(None, 'art/social.jpg', front())] + [(p, p['id'] + '/social.jpg', one(p)) for p in selected]:
            draft = root / '.social.html'
            draft.write_text(text)
            await page.goto(draft.as_uri(), wait_until='networkidle')
            await page.evaluate('document.fonts.ready')
            if not p or p['id'] in PHOTOS:
                await page.screenshot(path=root / target, type='jpeg', quality=88)
            else:
                Image.open(io.BytesIO(await page.screenshot())).convert('RGB').save(root / target, quality=86, optimize=True)
            draft.unlink()
            if p and p in projects[3:] and '--photos' not in sys.argv:
                ground = LOOK[p['id']][0]
                (root / p['id'] / 'icon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path fill="{ground}" d="M18 2h25L30 46H5z"/></svg>\n')
            print(target)
        await browser.close()

asyncio.run(main())
