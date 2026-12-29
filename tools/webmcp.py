"""Generate the public tool directory. The browser registers these exact schemas."""
import html
import re

import jsonschema


def directory(root, projects, bank):
    specs = {}
    routes = {}

    def define(name, description, effect='read', **fields):
        properties = {k: {'type': 'string', 'enum': v} if isinstance(v, list) else v
                      for k, v in fields.items()}
        schema = dict(type='object', properties=properties, required=list(fields), additionalProperties=False)
        jsonschema.Draft202012Validator.check_schema(schema)
        specs[name] = dict(description=description, effect=effect, inputSchema=schema)
        return name

    ids = list(projects)
    engines = [e['id'] for e in bank['demo']['engines']]
    common = [
        define('explore_catalog', 'List all projects, their pages and browser modes, plus the tools available here.'),
        define('build_plan', 'Read one project’s parts, source, setup, test scope and limits. Commands are documentation only.', project=ids),
        define('page_tools', 'Read tool descriptions and input schemas for a site page without opening it.', page=['home', 'together', 'agents', *ids]),
    ]
    state = define('demo_state', 'Read the current page controls and readiness without starting anything.')
    stop = define('stop_demo', 'Silence or switch off the current demo. On o3Chords this only stops Quick practice. Start WASM or the deck manually first.', 'session')
    presets = define('engine_presets', 'List shipped preset names for an engine. Together only accepts featured pairs.', engine=engines)
    sound = define('select_sound', 'Load an exact engine/preset pair silently after manual start. Release keys first. Check demo_state after loading.',
                   'session', engine=engines, preset={'type': 'string', 'minLength': 1, 'maxLength': 128})
    scales = re.findall(r'^  "([^"]+)": \[\[', (root / 'o3chords/demo.js').read_text(), re.M)
    wheel = define('turn_wheel', 'Move the running browser Tracker wheel by one detent. Release Shift first. The current screen determines the effect.',
                   'session', direction=['left', 'right'])
    controls = {
        'home': [state, wheel, stop],
        'together': [presets, state, sound, stop],
        'agents': [presets],
        'o3chords': [state, define('set_scale', 'Select a scale or genre in o3Chords Quick practice only, with the beat off. Stops any phrase.',
                                  'session', scale=scales), stop],
        'rpi-audio': [state, define('panel_action', 'After panel load, turn, press or go back one step in the screen simulation. Ends any tour.',
                                    'session', action=['cw', 'ccw', 'confirm', 'back'])],
        'zero-synth': [presets, state, sound, stop],
        'scratchtj': [state, define('mute_beat', 'Mute the backing beat after manual deck start. The record keeps playing.', 'session'), stop],
    }
    for id in ['home', 'together', 'agents', *ids]:
        path = '/' if id == 'home' else '/' + id + '/'
        source = (root / path.strip('/') / 'index.html').read_text()
        names = common + controls.get(id, [state])
        screens = [html.unescape(s) for s in re.findall(r'<button role="tab" [^>]+><b>(.*?)</b>', source)]
        if screens:
            names.append(define('show_' + id.replace('-', '_') + '_screen',
                                'Select a documentation screenshot only. Does not operate the instrument or desk.',
                                'gallery', screen=screens))
        if id == 'track3r-os':
            names.append(define('set_theme', 'Change the preview theme on this page.', 'gallery',
                                theme=re.findall(r'data-theme="(\w+)"', source)))
        if id in ('o3-303', 'o3-voc03er'):
            names.extend([wheel, stop])
        assert len(set(names)) == len(names)
        routes[id] = dict(path=path, tools=names)
    assert all(f.get('enum', [True]) for t in specs.values() for f in t['inputSchema']['properties'].values())
    return dict(version=1, site='https://o3chords.com/', consent='per-document', pages=routes, tools=specs)
