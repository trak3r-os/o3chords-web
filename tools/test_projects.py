"""Run from the repo against a loopback web server. Block all third-party requests."""
import json
import os
from urllib.parse import urlsplit

import jsonschema
from playwright.sync_api import sync_playwright, Error

BASE = 'http://127.0.0.1:8210'
BUILDS = {
    'scratchtj': ('tj', ['top', 'deck', 'fader', 'screen']),
    'rpi-audio': ('rpi', ['hub', 'display', 'audio', 'ports']),
    'zero-synth': ('zero', ['panel', 'usb', 'oled']),
}
SHORT = 'https://youtube.com/shorts/L9gylG18938?feature=share'
TITLE = 'ScratchTJ MK2 - get down'
MOCK = """window.tools = {};
Object.defineProperty(document,'modelContext',{value:undefined});
Object.defineProperty(navigator,'modelContext',{value:{
  registerTool(t,{signal}) {
    if (tools[t.name]) throw Error('Duplicate tool');
    tools[t.name]=t;
    signal.addEventListener('abort',()=>delete tools[t.name]);
  }
}});"""
OFF = """for (const target of [navigator,document])
  Object.defineProperty(target,'modelContext',{value:undefined})"""


def read(path):
    response = api.get(BASE + path)
    assert response.ok, path
    return response.text()


def call(name, **args):
    return page.evaluate('([n,a]) => tools[n].execute(a)', [name, args])


def rejects(name, **args):
    try:
        call(name, **args)
    except Error as e:
        assert any(reason in str(e) for reason in ('Invalid arguments', 'Invalid pair', 'Demo not ready',
                                                  'Turn off the beat', 'Release all keys')), e
        return
    raise AssertionError((name, args))


def enable(i):
    spec = directory['pages'][i]
    assert page.evaluate('Object.keys(tools)') == []
    page.check('#agent-toggle')
    page.wait_for_function("document.getElementById('agent-status').textContent === 'Tools enabled'")
    registered = page.evaluate('Object.values(tools).map(t=>[t.name,t.inputSchema,t.annotations.readOnlyHint])')
    assert registered == [[n, definitions[n]['inputSchema'], definitions[n]['effect'] == 'read'] for n in spec['tools']]
    assert call('page_tools', page=i)['path'] == spec['path']
    assert len(call('explore_catalog')['projects']) == 9
    for name in spec['tools']:
        rejects(name, extra='oops')
        for k in definitions[name]['inputSchema']['required']:
            rejects(name, **{k: 3})
            rejects(name, **{k: '__proto__'})
    if i in projects:
        assert call('build_plan', project=i)['project'] == projects[i]


def disable():
    page.evaluate('window.staleTool=tools.explore_catalog')
    page.uncheck('#agent-toggle')
    assert page.evaluate('Object.keys(tools).length === 0')
    assert page.evaluate("()=>{try{staleTool.execute({})}catch(e){return e.name==='AbortError'}}")


def check_panel():
    for label, screen in [('ACCEPT', 'engine'), ('BACK', 'home')]:
        control = page.get_by_role('button', name=label, exact=True)
        control.tap() if width == 390 else control.click()
        page.wait_for_function('target => synth.state.screen === target', arg=screen)


def exercise(i):
    if i == 'agents':
        assert page.locator('table tbody tr').count() == 9
        assert call('page_tools', page='kuboshow')['path'] == '/kuboshow/'
        return
    first = call('demo_state')
    gallery = next((n for n in directory['pages'][i]['tools'] if n.startswith('show_')), None)
    if gallery:
        screen = definitions[gallery]['inputSchema']['properties']['screen']['enum'][-1]
        assert call(gallery, screen=screen)['screen'] == screen != first['screen']
        assert page.locator('.browser [role=tab][aria-selected=true] b').inner_text() == screen
        image = page.locator('.browser [role=tabpanel]:not([hidden]) img')
        image.evaluate('i=>i.scrollIntoView()')
        image.evaluate('i=>i.decode()')
        assert page.locator('.browser [role=tabpanel]:visible').count() == 1
    if i == 'track3r-os':
        assert call('set_theme', theme='black')['theme'] == 'black'
        assert page.locator('#theme').get_attribute('src') == 'img/black.webp'
    if i == 'rpi-audio':
        page.wait_for_function("document.getElementById('reads').textContent")
        before = page.locator('#knob span').get_attribute('style')
        assert call('panel_action', action='cw')['display']
        assert page.locator('#knob span').get_attribute('style') != before
        call('panel_action', action='back')
    if i == 'o3chords':
        assert call('set_scale', scale='Dorian')['scale'] == 'Dorian'
        assert page.locator('#scale').input_value() == 'Dorian'
        page.click('#beat')
        rejects('set_scale', scale='Major')
        assert not call('stop_demo')['beat']
    if i in ('o3-303', 'o3-voc03er'):
        assert not first['ready']
        rejects('stop_demo')
        rejects('turn_wheel', direction='left')
        page.click('.unit .start')
        page.wait_for_selector('.unit.on canvas')
        assert call('demo_state')['ready']
        initial = call('demo_state')['wheel']
        assert call('turn_wheel', direction='right')['wheel'] == initial + 1
        assert call('turn_wheel', direction='left')['wheel'] == initial
        page.click('.unit .pad')
        assert not call('stop_demo')['ready']
        assert page.locator('.unit canvas').count() == 0
    if i == 'zero-synth':
        sound = dict(engine='fm6', preset='Tine Piano')
        assert sound['preset'] in call('engine_presets', engine='fm6')['presets']
        rejects('select_sound', **sound)
        page.click('#power')
        page.wait_for_function('window.synth.state && synth.zero.context.state==="running"')
        call('stop_demo')
        check_panel()
        rejects('select_sound', engine='fm6', preset='Polar Keys')
        page.evaluate('''window.noteOns=0; const z=synth.zero, send=z.note.bind(z);
            z.note=(n,v)=>{if(v)noteOns++;send(n,v)}''')
        call('select_sound', **sound)
        page.wait_for_function("synth.state.preset==='Tine Piano'")
        assert call('demo_state')['engine'] == 'fm6'
        assert page.evaluate('noteOns') == 0
    if i == 'scratchtj':
        assert not first['ready']
        rejects('mute_beat')
        page.click('#power')
        page.wait_for_selector('.deck.on')
        for _ in range(2):
            assert not call('mute_beat')['beat']
        assert not call('stop_demo')['ready']
        clips = page.locator('.clips button').evaluate_all('buttons => buttons.map(b => b.dataset.video)')
        assert clips == ['L9gylG18938', 'ob8X8q4Xurs']
        assert page.locator('.player').get_attribute('data-video') == clips[1]
        assert page.locator('.player .start').get_attribute('href') == 'https://www.youtube.com/watch?v=' + clips[1]
        assert page.locator('.clips [data-manual] b').inner_text() == TITLE
        assert page.locator('.clips [data-manual] span').inner_text() == 'no3productionz'
        assert page.get_by_role('link', name=TITLE, exact=True).get_attribute('href') == SHORT
        assert not external and page.locator('iframe').count() == 0, external
        assert projects[i]['film'] == page.locator('.player .start').get_attribute('href')
        assert 'earlier MK2 revision' in page.locator('#film').inner_text()
        requests = []
        for selector, video in [('.player .start', clips[1]), ('.clips button[data-manual]', clips[0]),
                                ('.clips button:not([data-manual])', clips[1])]:
            with page.expect_request(f'https://www.youtube-nocookie.com/embed/{video}?*') as req:
                page.tap(selector) if width == 390 else page.click(selector)
            requests.append(req.value.url)
            assert 'autoplay=0' in req.value.url and 'autoplay' not in page.locator('.player iframe').get_attribute('allow')
            assert page.locator('.clips [aria-current]').get_attribute('data-video') == video
            assert external == requests, external


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    api = browser.new_context().request
    for version in ('v1', 'v2', 'webmcp-v1'):
        file = 'webmcp-v1' if version == 'webmcp-v1' else 'catalog-' + version
        payload = json.loads(read('/agents/' + file + '.json'))
        schema = json.loads(read('/agents/schema-' + version + '.json'))
        jsonschema.validate(payload, schema, format_checker=jsonschema.FormatChecker())
        if version == 'v2':
            projects = {p['id']: p for p in payload['projects']}
        elif version == 'webmcp-v1':
            directory = payload
    definitions = directory['tools']
    assert len(projects) == 9 and set(directory['pages']) == {'home', 'together', 'agents', *projects}
    for path in ('/llms.txt', '/llms-full.txt', '/scratchtj/index.md'):
        text = read(path)
        assert SHORT in text and TITLE in text and 'no3productionz' in text
    for i, p in projects.items():
        md = read(urlsplit(p['markdown']).path)
        for field in [p['name'], p['repository'], p['revision'], p['license'], p['verification']['scope'], *p['docs'].values()]:
            assert field in md, (i, field)
        for url in p['docs'].values():
            if url.startswith('https://o3chords.com/'):
                read(urlsplit(url).path)
    print('Schemas, 9 Markdown records, guides and Short OK')

    for width in (1440, 390):
        for enabled in (False, True):
            page = browser.new_page(viewport={'width': width, 'height': 900}, has_touch=width == 390, reduced_motion='reduce')
            page.set_default_timeout(10000)
            errors, external, files = [], [], []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.add_init_script(MOCK if enabled else OFF)

            def intercept(route):
                url = route.request.url
                if url.startswith(BASE + '/'):
                    files.append(urlsplit(url).path)
                    return route.continue_()
                external.append(url)
                route.abort()

            page.route('**/*', intercept)
            page.goto(BASE + '/')
            if enabled:
                enable('home')
                for app in ('o3-303', 'o3-voc03er'):
                    if app == 'o3-voc03er':
                        page.click('.swap [data-to=voice]')
                    info = call('demo_state')
                    assert info['app'] == app and not info['ready']
                    rejects('turn_wheel', direction='right')
                    rejects('stop_demo')
                    page.click('#go')
                    page.wait_for_selector('.machine:not([hidden]) .unit.on canvas')
                    assert call('turn_wheel', direction='right')['wheel'] == info['wheel'] + 1
                    assert not call('stop_demo')['ready']
                    assert not page.locator('.machine .unit.on').count()
                disable()
            else:
                assert page.is_hidden('#agent-option')
            page.goto('about:blank')  # A direct visit executes the legacy hash redirect on page load.
            page.goto(BASE + '/#together')
            page.wait_for_url(BASE + '/together/#together')
            if enabled:
                enable('together')
                disable()
            else:
                assert page.is_hidden('#agent-option')
            for i in ['agents', *projects]:
                page.goto(BASE + '/')
                assert page.locator('.row article.panel').count() == 9
                if i in BUILDS:
                    code, views = BUILDS[i]
                    render = f'art/line-{code}.webp'
                    card = page.locator(f'.panel.{code} img')
                    assert card.get_attribute('src') == render
                    card.scroll_into_view_if_needed()
                    card.evaluate('el => el.decode()')
                    assert not page.locator('img[src*="/photos/"]').count()
                external.clear()
                files.clear()
                target = 'a[href="agents/"]' if i == 'agents' else f'.row h3 a[href="{i}/"]'
                link = page.locator(target).first
                link.tap() if width == 390 else link.click()
                page.wait_for_url(BASE + '/' + i + '/')
                page.evaluate('document.fonts.ready')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (i, width)
                assert not any(path.endswith(('.json', 'tools.js')) for path in files if path.startswith('/agents/'))
                assert not external, (i, external)
                if i in projects:
                    assert page.locator('link[type="text/markdown"]').get_attribute('href') == 'index.md'
                    data = json.loads(page.locator('script[type="application/ld+json"]').first.text_content())
                    assert data['name'] == projects[i]['name']
                    if i in BUILDS:
                        hero = page.locator('.hero .reference-case img')
                        assert hero.get_attribute('src') == '../' + render
                        hero.evaluate('el => el.decode()')
                        assert not page.locator('.hero img[src*="photos/"]').count()
                        card_path = 'img/social.png' if i == 'zero-synth' else 'social.jpg'
                        assert page.locator('meta[property="og:image"]').get_attribute('content') == (
                            f'https://o3chords.com/{i}/{card_path}')
                        assert api.head(f'{BASE}/{i}/{card_path}').ok
                        link = page.locator('.reference-case a[href="#photos"]')
                        if i != "zero-synth":
                            assert link.evaluate("a => getComputedStyle(a).color === getComputedStyle(a.closest('.hero')).color")
                        link.tap() if width == 390 else link.click()
                        page.wait_for_url(f'{BASE}/{i}/#photos')
                        assert page.locator('#photos h2').inner_text() == 'The finished build'
                        photos = page.locator('#photos .build-shot img')
                        assert photos.evaluate_all('imgs => imgs.map(img => img.getAttribute("src"))') == [
                            f'photos/{view}.webp' for view in views]
                        assert page.locator('img[src^="photos/"]').count() == len(views)
                        for img in photos.all():
                            img.scroll_into_view_if_needed()
                            img.evaluate('el => el.decode()')
                            assert img.evaluate('''el => el.naturalWidth && el.alt && el.srcset &&
                                el.closest('a').href === el.src &&
                                el.closest('figure').querySelector('figcaption').innerText.trim()''')
                            if width == 390:
                                assert img.evaluate('el => el.currentSrc.endsWith("-s.webp")')
                        assert not external, (i, external)
                    if i == 'scratchtj':
                        assert data['subjectOf']['url'] == SHORT
                        assert page.locator('#photos img[src="photos/deck.webp"]').get_attribute('alt').startswith('Rear view')
                if enabled:
                    enable(i)
                    exercise(i)
                    disable()
                else:
                    assert page.is_hidden('#agent-option')
                if i == 'zero-synth' and not enabled:
                    page.click('header a[href="play.html"]')
                    page.wait_for_url(BASE + '/zero-synth/play.html')
                    page.click('#power')
                    page.wait_for_function('window.synth.state && synth.zero.context.state==="running"')
                    check_panel()
                    page.click('header a[href="build.html"]')
                    page.wait_for_url(BASE + '/zero-synth/build.html')
                    assert 'GPIO17' in page.locator('#panel-options').inner_text()
                    assert not external, external
                assert not errors, (i, errors)
                print(width, 'mock' if enabled else 'fallback', i, 'OK', flush=True)
            page.close()
    browser.close()
