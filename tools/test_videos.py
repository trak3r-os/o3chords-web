"""Check every HTML document offline in Chromium. No navigation, playback or Google requests."""
from datetime import datetime
import os
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
site = 'https://o3chords.com/'


def videos(value):
    if isinstance(value, list):
        for item in value:
            yield from videos(item)
    if isinstance(value, dict):
        if value.get('@type') == 'VideoObject':
            yield value
        for child in value.values():
            yield from videos(child)


def check(path, doc):
    base = urljoin(site, path.relative_to(root).as_posix())
    ids = set(doc['ids'])
    files = {urljoin(base, src): urljoin(base, poster) for src, poster in doc['films']}
    for video in videos(doc['jsonld']):
        assert video['name'].strip() and video['description'].strip(), path
        assert datetime.fromisoformat(video['uploadDate'].replace('Z', '+00:00')).tzinfo, path
        author = video['author']
        assert author['name'].strip() and author['url'].startswith('https://'), path
        image = video['thumbnailUrl']
        if 'embedUrl' in video:
            video_id = video['embedUrl'].split('/')[-1]
            ids.remove(video_id)  # fails on duplicate or absent player
            assert video['embedUrl'] == 'https://www.youtube-nocookie.com/embed/' + video_id
            assert image == f'https://i.ytimg.com/vi/{video_id}/hqdefault.jpg'
            assert author['url'] == 'https://www.youtube.com/@no3productionz'
            if video_id == 'L9gylG18938':
                assert video['uploadDate'] == '2026-04-02T10:32:14-07:00'
                assert video['url'] == 'https://youtube.com/shorts/L9gylG18938?feature=share'
            else:
                assert video['url'] == 'https://www.youtube.com/watch?v=' + video_id
        else:
            src = video['contentUrl']
            assert files.pop(src) == image and urlsplit(src).path.endswith('.mp4'), path
            for url in [image, src]:
                assert url.startswith(site) and (root / urlsplit(url).path[1:]).is_file(), url
        yield video
    assert not ids and not files, (path, ids, files)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    page = browser.new_page()
    page.route('**/*', lambda route: route.abort())
    records = []
    for path in root.rglob('*.html'):
        # Parse separately from tools/pages.py, including nested subjectOf and @graph.
        doc = page.evaluate("""html => {
          const dom = new DOMParser().parseFromString(html, 'text/html');
          return {
            jsonld: [...dom.querySelectorAll('script[type="application/ld+json"]')].map(s => JSON.parse(s.textContent)),
            ids: [...dom.querySelectorAll('[data-video]')].map(el => el.dataset.video),
            films: [...dom.querySelectorAll('video')].map(v => [
              (v.hasAttribute('src') ? v : v.querySelector('source:not([media])')).getAttribute('src'),
              v.getAttribute('poster')
            ])
          };
        }""", path.read_text())
        films = list(check(path, doc))
        if path == root / 'scratchtj/index.html':
            assert len(films) == 2
            assert {r['name'] for r in films} == {'ScratchTJ MK2 - get down', 'ScratchTJ MK2 - Build tests'}
        records.extend(films)
    browser.close()
    for field in ['name', 'description', 'thumbnailUrl']:
        assert len({r[field] for r in records}) == len(records), field
    assert len(records) == 11 and sum('embedUrl' in r for r in records) == 6
    print('11 unique VideoObjects match 6 YouTube and 5 local players. All five video checks passed.')
