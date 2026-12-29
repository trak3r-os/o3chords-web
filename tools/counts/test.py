"""Intercept the entire Google tag in Chromium. No live destination."""
import os
import re
from pathlib import Path
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8210'
source = Path('counts.js').read_text()
assert "const measurementId = 'G-WYL4QTXFE0'" in source
disabled = re.sub(r"const measurementId = '[^']*'", "const measurementId = ''", source)
script = disabled.replace('https://o3chords.com', base).replace("measurementId = ''", "measurementId = 'G-TESTONLY'")
mock = """document.cookie='_ga=mock;path=/';
window.parent.events = [];
function record(args) { window.parent.events.push(Array.from(args)); }
dataLayer.forEach(record);
dataLayer.push = record;
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for width in (1280, 390):
        p = browser.new_page(viewport={'width': width, 'height': 830}, has_touch=width == 390)
        p.set_default_timeout(6000)
        errors, loads = [], []
        p.on('pageerror', lambda e: errors.append(str(e)))

        def receive(route):
            loads.append(route.request)
            route.fulfill(status=200, content_type='text/javascript', body=mock)

        p.route(re.compile(r'https://[^/]*(googletagmanager|google-analytics)\.com/'), receive)
        p.route('**/counts.js', lambda route: route.fulfill(content_type='text/javascript', body=disabled))
        p.goto(base)
        allow = p.get_by_role('button', name='Allow', exact=True)
        decline = p.get_by_role('button', name='Decline', exact=True)
        assert not allow.is_visible() and not loads
        p.route('**/counts.js', lambda route: route.fulfill(content_type='text/javascript', body=script))
        p.goto(base + '/rpi-audio/?private=secret#panel')
        p.click('#cw')
        decline.click()
        p.reload()
        p.click('#cw')
        assert not loads
        p.goto(base + '/?private=secret', referer='https://www.synthtopia.com/post?secret')
        allow.click()
        allow.click()
        p.wait_for_function('window.events?.length === 5')
        events = p.evaluate('window.events')
        assert events[3][:2] == ['config', 'G-TESTONLY']
        assert events[0][2]['ad_storage'] == 'denied'
        config = events[3][2]
        assert events[1] == ['set', config] and events[2][0] == 'js'
        assert not config['send_page_view'] and not config['allow_google_signals']
        assert not config['allow_ad_personalization_signals']
        assert config['page_referrer'] == 'https://synthtopia.com/' and 'secret' not in str(events)
        for path, selector, demo in [('/', '#go', 'front'),
                                     ('/together/', '#power', 'together'),
                                     ('/o3chords/', '.keys button:first-child', 'o3chords'),
                                     ('/zero-synth/', '#power', 'zero_os'),
                                     ('/rpi-audio/', '#cw', 'rpi_audio')]:
            if path != '/':
                p.goto(base + path + '?secret')
            if width == 390:
                p.tap(selector)
            else:
                p.click(selector)
            if selector not in ('#power', '#go'):
                p.click(selector)
            if demo == 'o3chords':
                p.click('#fw-start')
                p.locator('.fw-grid button').first.click()
                p.wait_for_timeout(150)
            p.wait_for_function('window.events?.length >= 6')
            events = p.evaluate('window.events')
            assert 'secret' not in str(events)
            assert [a[1] for a in events if a[0] == 'event'] == ['page_view', 'demo_' + demo]
        assert len(loads) == 5 and all('referer' not in r.headers for r in loads)
        assert '_ga=mock' in p.evaluate('document.cookie')
        decline.click()
        assert '_ga=' not in p.evaluate('document.cookie')
        assert len(p.frames) == 1
        p.click('#cw')
        p.reload()
        p.click('#cw')
        assert len(loads) == 5 and not errors, errors
        print(width, 'GA consent, sanitized inputs, demo events and withdrawal OK')
        p.close()
