"""Run from repo root with the same local server as tools/test_agents.py."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8210'
endpoint = 'https://counts.invalid/count'
source = Path('counts.js').read_text()
disabled = re.sub(r"const endpoint = '[^']*'", "const endpoint = ''", source)
script = disabled.replace('https://o3chords.com', base).replace("const endpoint = ''", f"const endpoint = '{endpoint}'")
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for width in (1280, 390):
        p = browser.new_page(viewport={'width': width, 'height': 830}, has_touch=width == 390)
        p.set_default_timeout(7000)
        errors, hits = [], []
        p.on('pageerror', lambda e: errors.append(str(e)))

        def receive(route):
            r = route.request
            hits.append((r.post_data_json, r.headers))
            route.fulfill(status=204, headers={'Access-Control-Allow-Origin': base})

        p.route(endpoint, receive)
        p.route('**/counts.js', lambda route: route.fulfill(content_type='text/javascript', body=disabled))
        p.goto(base)
        allow = p.get_by_role('button', name='Allow', exact=True)
        decline = p.get_by_role('button', name='Decline', exact=True)
        assert not allow.is_visible() and not hits
        p.route('**/counts.js', lambda route: route.fulfill(content_type='text/javascript', body=script))
        p.goto(base + '/rpi-audio/?private=secret#panel')
        p.click('#cw')
        decline.click()
        p.reload()
        p.click('#cw')
        assert not hits
        p.goto(base + '/?private=secret', referer='https://www.synthtopia.com/post?secret')
        with p.expect_request(endpoint):
            allow.click()
        allow.click()
        p.wait_for_timeout(100)
        assert len(hits) == 1 and hits[0][0] == dict(page='/', event='view', entry=True, source='synthtopia.com')
        for path, selector in [('/o3chords/', '.keys button:first-child'),
                               ('/zero-synth/', '#power'), ('/rpi-audio/', '#cw')]:
            p.goto(base + path + '?secret')
            p.wait_for_timeout(150)
            assert hits[-1][0]['event'] == 'view' and not hits[-1][0]['entry']
            with p.expect_request(lambda r: r.url == endpoint and r.post_data_json['event'] == 'demo'):
                if width == 390:
                    p.tap(selector)
                else:
                    p.click(selector)
            if selector != '#power':
                p.click(selector)
            p.wait_for_timeout(150)
            assert [d for d, _ in hits if d['page'] == path] == [
                dict(page=path, event='view', source='direct', entry=False), dict(page=path, event='demo')]
        for data, headers in hits:
            assert 'secret' not in str(data) and 'referer' not in headers and 'cookie' not in headers
        decline.click()
        p.goto(base + '/rpi-audio/')
        p.click('#cw')
        p.wait_for_timeout(150)
        assert len(hits) == 7 and not errors, errors
        print(width, 'consent, referrer, payload and real demo controls OK')
        p.close()
