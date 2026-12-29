"""Use real browser gestures and a fake MIDI boundary. Never grant a real device."""
import os
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8210'
mock = """
window.tools = {};
Object.defineProperty(document,'modelContext',{value:undefined});
Object.defineProperty(navigator,'modelContext',{value:{registerTool(t){tools[t.name]=t}}});
window.sent = []; window.cleared = []; window.requests = []; window.notes = 0;
const original = AudioContext.prototype.createOscillator;
AudioContext.prototype.createOscillator = function(){notes++;return original.call(this)};
window.watch = {state:'granted'};
navigator.permissions.query = async () => watch;
const output = id => ({
  id, name:'PRIVATE-HARDWARE', state:'connected',
  async open(){return this}, async close(){},
  clear(){cleared.push(id)}, send(bytes, time){sent.push({id, bytes, time, now:performance.now()})}
});
window.access = {outputs:new Map([[0,output(0)],[1,output(1)]])};
Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:async opts=>{
  requests.push(opts); if(window.deny) throw new Error('denied'); return access;
}});
"""


def open_panel(width, extra=''):
    global page, errors, traffic, js, key
    page = browser.new_page(viewport={'width':width, 'height':900}, has_touch=width < 700)
    page.set_default_timeout(5500)
    errors, traffic = [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda r: traffic.append(r.url + (r.post_data or '')))
    page.route('**/*', lambda route: route.continue_() if route.request.url.startswith(base+'/') else route.abort())
    page.add_init_script(mock + extra)
    page.goto(base+'/o3chords/')
    page.locator('.actions a[href="#play"]').first.click()
    js, key = page.evaluate, page.keyboard
    assert not js('requests.length || sent.length || notes')
    assert not any('controller.wasm' in url for url in traffic)
    page.click('#fw-start')
    page.wait_for_selector('.fw-grid button')
    assert not js('requests.length || sent.length || notes')
    assert js('document.documentElement.scrollWidth <= innerWidth')
    js("document.getElementById('fw-link').click()")
    assert not js('requests.length')


def check():
    assert not errors, errors
    assert 'PRIVATE-HARDWARE' not in str(traffic) + page.content() + js('JSON.stringify(localStorage)')
    assert not js('sent.some(({bytes})=>bytes[0]>=240 || bytes.slice(1).some(b=>b>127))')
    page.close()


def choose(selector, *keys):
    page.locator(selector).focus()
    for k in keys:
        key.press(k)
    page.focus('#controller')


def enable():
    page.click('#fw-link')
    page.wait_for_function('requests.length === 1')
    assert js('requests') == [{'sysex': False}]
    choose('#fw-port', 'ArrowDown')
    page.wait_for_function("document.querySelector('#fw-connection').textContent.startsWith('Connected')")
    assert not js('sent.length')


def messages():
    return [m['bytes'] for m in js('sent')]


def wait(ms=100):
    page.wait_for_timeout(ms)


def test_desktop():
    open_panel(1280)
    page.check('#agent-toggle')
    page.wait_for_function("!!tools.set_scale")
    enable()
    js("""async () => {
      await tools.set_scale.execute({scale:'Dorian'}); await tools.stop_demo.execute({});
      document.querySelector('.fw-grid button').dispatchEvent(new PointerEvent('pointerdown'));
      document.querySelector('#controller').dispatchEvent(new KeyboardEvent('keydown',{key:'1'}));
      document.querySelector('.keys button').click();
    }""")
    wait()
    assert not messages()
    page.click('#fw-audio')
    page.focus('#controller')
    before = js('notes')
    key.down('1')
    wait()
    assert js('notes') == before
    assert sorted(messages()) == [[144,n,90] for n in [60,64,67]], messages()
    assert js('sent.every(m => Math.abs(m.now - m.time)<100) && sent[2].time>=sent[0].time')
    key.down('4')
    wait()
    mid = messages()
    key.up('1')
    wait()
    assert mid == messages()
    key.up('4')
    wait()
    assert sorted(messages()[-3:]) == [[128,n,0] for n in [60,65,69]]
    assert messages().count([144,60,90]) == messages().count([128,60,0]) == 2
    key.down('1')
    wait()
    choose('#fw-channel','End')
    assert messages()[-1] == [176,120,0] and js('cleared.at(-1)===0')
    key.up('1')
    key.down('2')
    wait()
    assert messages()[-1][0] == 159
    choose('#fw-port','ArrowDown')
    key.up('2')
    assert messages()[-1] == [191,120,0] and js('sent.at(-1).id===0')
    page.click('#fw-audio')
    first = page.locator('.fw-grid button').first
    first.hover()
    page.mouse.down()
    wait()
    assert js('sent.at(-1).id===1') and js('notes') > before
    page.mouse.move(4,4)
    page.mouse.up()
    wait()
    assert messages()[-1][0] == 143
    page.focus('#controller')
    key.down('0')
    key.press('4')
    key.up('0')
    key.down('1')
    key.down('ArrowUp')
    wait(170)
    assert 'Cmaj7' in page.inner_text('#fw-text'), page.inner_text('#fw-text')
    key.down('ArrowRight')
    wait()
    assert js("document.querySelector('#fw-stick i').style.transform.includes('53')")
    key.up('ArrowUp')
    key.up('ArrowRight')
    key.up('1')
    key.press('0')
    key.press('Enter')
    wait()
    assert 'Trigger' in page.inner_text('#fw-text')
    key.press('Backspace')
    key.press(']')
    wait()
    assert 'Velocity 91' in page.inner_text('#fw-text')
    key.down('1')
    wait()
    js("window.dispatchEvent(new Event('blur'))")
    key.up('1')
    assert messages()[-1] == [191,120,0]
    key.down('1')
    wait()
    js("access.outputs.get(1).state='disconnected'; access.onstatechange()")
    key.up('1')
    assert messages()[-1] == [191,120,0]
    cut = messages()
    key.press('1')
    wait()
    assert messages() == cut
    choose('#fw-port','ArrowDown')
    key.down('1')
    wait()
    js("watch.state='denied';watch.onchange()")
    key.up('1')
    assert messages()[-1] == [191,120,0]
    cut = messages()
    key.press('1')
    wait()
    assert messages() == cut
    assert 'permission lost' in page.inner_text('#fw-connection')
    page.reload()
    page.click('#fw-start')
    page.wait_for_selector('.fw-grid button')
    assert 'Velocity 91' in page.inner_text('#fw-text'), page.inner_text('#fw-text')
    assert not js('requests.length || sent.length')
    check()
    print('Desktop, agent isolation, timing, overlap, routing, revocation and reload OK', flush=True)


def test_timing_and_cleanup():
    open_panel(1280)
    enable()
    page.focus('#controller')
    for _ in range(3):
        key.press('Enter')
    for style in ('Strum', 'Arp'):
        key.press(']')
        wait()
        assert style in page.inner_text('#fw-text')
        js('sent.length=0')
        key.down('1')
        wait(800)
        hits = js('sent.filter(m=>m.bytes[0]===144).map(m=>m.time)')
        assert len(hits) >= 3 and hits == sorted(hits) and hits[2] > hits[0], hits
        key.press('Escape')
        key.up('1')
        assert messages()[-1] == [176,120,0]
        cut = messages()
        wait(450)
        assert cut == messages()
    for action in ('hidden', 'disable', 'pagehide'):
        key.down('1')
        wait(370)
        assert messages()[-1][0] in [128,144]
        if action == 'disable':
            page.click('#fw-link')
        elif action == 'hidden':
            js("""Object.defineProperty(document,'hidden',{value:true,configurable:true});
               document.dispatchEvent(new Event('visibilitychange'))""")
        else:
            js("window.dispatchEvent(new Event('pagehide'))")
        key.up('1')
        assert messages()[-1] == [176,120,0]
        cut = messages()
        wait(400)
        assert cut == messages()
        if action == 'hidden':
            js("delete document.hidden; document.dispatchEvent(new Event('visibilitychange'))")
        elif action == 'disable':
            assert page.is_disabled('#fw-port')
            js('requests.length=sent.length=0')
            enable()
    check()
    print('Strum, Arp, Escape, hidden, Disable and pagehide OK', flush=True)


def test_mobile():
    open_panel(390)
    enable()
    page.locator('.fw-body').scroll_into_view_if_needed()
    session = page.context.new_cdp_session(page)

    def touch(action, *points):
        session.send('Input.dispatchTouchEvent', dict(type='touch'+action, touchPoints=list(points)))
        wait(60)

    def point(selector, i, ident):
        r = page.locator(selector).nth(i).bounding_box()
        return dict(id=ident,x=r['x']+r['width']/2,y=r['y']+r['height']/2)

    pad = lambda i: point('.fw-grid button', i, 1)
    a, b = pad(13), dict(pad(4),id=2)
    touch('Start', a)
    touch('Start', a, b)
    touch('End', a)
    touch('End')
    assert 'Morph' in page.inner_text('#fw-text')
    a = pad(0)
    b = point('#fw-stick', 0, 2)
    touch('Start', a)
    touch('Start', a, b)
    touch('Move', a, dict(b,y=b['y']-52))
    wait()
    assert 'Cmaj7' in page.inner_text('#fw-text')
    touch('Cancel')
    wait()
    assert not js("document.querySelector('.fw-grid .down') !== null")
    assert messages().count([144,60,90]) == messages().count([128,60,0]) == 1, messages()
    knob = point('#fw-knob', 0, 1)
    touch('Start', knob)
    touch('Move', dict(knob, y=knob['y']-13))
    touch('End')
    assert 'Pulse' in page.inner_text('#fw-text'), page.inner_text('#fw-text')
    for i in range(16):
        touch('Start', pad(i))
        assert page.locator('.fw-grid button').nth(i).evaluate("b=>b.classList.contains('down')")
        touch('End')
    page.tap('#fw-panic')
    check()
    print('Mobile, multi-touch layer, joystick, cancel, rotary drag and 16 pads OK', flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    test_desktop()
    test_timing_and_cleanup()
    test_mobile()
    for extra in ['delete navigator.requestMIDIAccess;Object.defineProperty(navigator,"requestMIDIAccess",{value:undefined})','window.deny=true']:
        open_panel(390, extra)
        if 'deny' in extra:
            page.tap('#fw-link')
            assert 'denied' in page.inner_text('#fw-connection')
        else:
            assert page.is_disabled('#fw-link')
        page.locator('.fw-grid button').first.tap()
        wait()
        assert not messages() and js('notes') > 0
        check()
    print('Permission denied and missing Web MIDI OK')
