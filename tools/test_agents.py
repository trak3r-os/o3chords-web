"""Run against the repository served on loopback port 8210."""
import os
import re
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

base = 'http://127.0.0.1:8210'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    print(browser.version)
    catalog = browser.new_context().request.get(base + "/agents/catalog-v1.json").json()
    assert catalog["demo"]["status"] == "demo"
    assert len(catalog["projects"]) == 3
    for project in catalog["projects"]:
        assert project["status"] == "owner-confirmed"
        assert "project owner confirms" in project["evidence"]
    for width in (1280, 390):
        p = browser.new_page(viewport={'width': width, 'height': 850}, has_touch=width == 390)
        p.set_default_timeout(6000)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.add_init_script("""Object.defineProperty(navigator,'modelContext',{value:undefined});
            Object.defineProperty(document,'modelContext',{value:undefined});""")
        p.goto(base + '/together/')
        assert p.is_hidden('#agent-option')
        p.get_by_text('Agent Hub', exact=True).click()
        p.wait_for_url(base + '/agents/')
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
        links = p.eval_on_selector_all('a', 'links=>links.map(a=>a.href)')
        for path in ('/llms.txt', '/agents/guide.md'):
            links.extend(re.findall(r'https://o3chords.com/[^)]+', p.request.get(base+path).text()))
        ours = {urlsplit(base).netloc, 'o3chords.com', 'www.o3chords.com'}
        for link in {link for link in links if urlsplit(link).netloc in ours}:
            assert p.request.get(base + urlsplit(link).path).ok, link
        p.get_by_text('Together demo').click()
        p.wait_for_selector('#pads button')
        if width == 390:
            p.tap('#pads button:first-child')
            p.wait_for_selector('#quiet')
        assert not errors, errors
        p.close()
        print(width, 'fallback and links OK')

    p = browser.new_page()
    p.set_default_timeout(7000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script("""window.tools = {};
      Object.defineProperty(document,'modelContext',{value:{
        registerTool(t,{signal}) {
          tools[t.name]=t;
          signal.addEventListener('abort',()=>delete tools[t.name]);
        }
      }});""")
    p.goto(base + '/together/#together')
    assert p.evaluate('Object.keys(tools).length') == 0
    p.check('#agent-toggle')
    p.wait_for_function('Object.keys(tools).length===6')
    p.evaluate('''async () => {
      const call=(name,args={})=>tools[name].execute(args);
      const {choices}=await call('explore_catalog');
      if (!(await call('engine_presets', {engine:choices[0].engine})).presets.includes(choices[0].preset))
        throw Error('bank');
      if (!(await call('build_plan',{project:'rpi-audio'})).steps.length) throw Error('plan');
      for (const [name,args] of [['select_sound',choices[0]],['build_plan',{project:'bad'}],
          ['demo_state',{extra:1}],['stop_demo',{}],['engine_presets',null]]) {
        try { await call(name,args); } catch { continue; }
        throw Error(name);
      }
      window.notes=[]
      const note=Zero.prototype.note
      Zero.prototype.note=function(...args){notes.push(args);return note.apply(this,args)}
    }''')
    assert p.is_visible('#power')
    p.click('#power')
    p.wait_for_function('notes.some(([n,v])=>n===60 && v===0)')
    for first in ('4', '1'):
        p.evaluate('notes.length=0')
        p.keyboard.down('1')
        p.keyboard.down('4')
        p.keyboard.up(first)
        assert not p.evaluate('notes.some(([n,v])=>n===60 && v===0)')
        p.keyboard.up('1' if first == '4' else '4')
        assert p.evaluate('notes.filter(([n,v])=>n===60 && v===0).length') == 1
    p.evaluate("""async () => {
        notes.length=0;
        const {choices}=await tools.explore_catalog.execute({});
        for (const pair of choices) await tools.select_sound.execute(pair);
        if (notes.length) throw Error('autoplay');
        await tools.stop_demo.execute({});
        window.stale=tools.demo_state;
        try {await tools.select_sound.execute({...choices[0],preset:choices[1].preset})}
        catch {return}
        throw Error('mismatched preset');
    }""")
    p.uncheck('#agent-toggle')
    assert p.evaluate('Object.keys(tools).length') == 0
    assert p.evaluate('()=>{try{stale.execute({})}catch{return true}}')
    assert not errors, errors
    print('mock, consent, real WASM and shared notes OK')
    browser.close()

    native = pw.chromium.launch(executable_path=os.getenv('CHROME'),
                                args=['--enable-experimental-web-platform-features'])
    page = native.new_page()
    page.goto(base + '/together/#together')
    if page.is_visible('#agent-toggle'):
        for _ in range(2):
            page.check('#agent-toggle')
            page.wait_for_function("document.querySelector('#agent-status').textContent === 'Tools enabled'", timeout=4000)
            page.uncheck('#agent-toggle')
        print('Native experimental registration and re-registration OK')
    else:
        print('Native API unavailable, registration skipped')
