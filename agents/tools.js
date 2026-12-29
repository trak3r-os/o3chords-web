// The generated directory is shared by discovery and registration. Only the
// handlers below can run. No URL, selector or command comes from a caller.
function validate(args, schema) {
  if (!args || typeof args !== 'object' || Array.isArray(args) ||
      Object.keys(args).length !== schema.required.length ||
      schema.required.some(key => {
        const field = schema.properties[key];
        const value = args[key];
        return !Object.hasOwn(args, key) || typeof value !== 'string' ||
          (field.enum ? !field.enum.includes(value) : value.length < field.minLength || value.length > field.maxLength);
      })) throw TypeError('Invalid arguments');
}

function control(selector) {
  const element = document.querySelector(selector);
  if (!element) throw Error('Control unavailable');
  return element;
}
const pressed = selector => control(selector).getAttribute('aria-pressed') === 'true';
const tabs = () => [...document.querySelectorAll('.browser [role=tab]')];
const label = tab => tab?.querySelector('b')?.textContent;
function choose(options, matches) {
  const button = options.find(matches);
  if (!button || button.disabled || !button.onclick) throw Error('Control unavailable');
  button.click();
}

// The homepage hosts two machines. Resolve the visible one again for each call.
const trackerPanel = id => id === 'home' ? control('.machine:not([hidden])') : document;
function state(id, together) {
  switch (id) {
    case 'together': return together.state();
    case 'home': {
      const machine = trackerPanel(id);
      return {app: machine.querySelector('.unit').dataset.app, ready: !machine.querySelector('.unit-off').disabled,
        wheel: Number(machine.querySelector('.dial').getAttribute('aria-valuenow'))};
    }
    case 'o3chords': return {ready: !!control('#scale').onchange, scale: control('#scale').value, beat: pressed('#beat')};
    case 'rpi-audio': {
      const display = control('#reads').textContent;
      return {ready: !!display, display, message: control('#note').textContent};
    }
    case 'zero-synth': {
      const synth = window.synth;
      return {ready: !!synth?.state && synth.zero?.context.state === 'running',
        active: !!synth?.active, engine: synth?.state?.engine ?? null, preset: synth?.state?.preset ?? null};
    }
    case 'scratchtj': return {ready: !control('#off').disabled, beat: pressed('[data-beat]')};
    default: {
      const screen = label(tabs().find(t => t.getAttribute('aria-selected') === 'true'));
      if (!screen) throw Error('Screens unavailable');
      if (id === 'track3r-os') return {screen, theme: control('[data-theme][aria-pressed=true]').dataset.theme};
      if (id === 'o3-sdk' || id === 'kuboshow') return {screen};
      return {screen, ready: !control('.unit-off').disabled, wheel: Number(control('.unit .dial').getAttribute('aria-valuenow'))};
    }
  }
}

export async function register(context, signal, id, together) {
  async function read(file) {
    const response = await fetch('/agents/' + file, {signal});
    if (!response.ok) throw Error('Catalog unavailable');
    return response.json();
  }
  const [catalog, legacy, directory] = await Promise.all([
    read('catalog-v2.json'), read('catalog-v1.json'), read('webmcp-v1.json')
  ]);
  const names = directory.pages[id].tools;
  const bank = legacy.demo;
  const choices = together?.sounds.map(([engine, preset]) => ({engine, preset})) ?? [];
  const current = () => state(id, together);
  function running() {
    const info = current();
    if (!info.ready) throw Error('Demo not ready. Start manually or wait for loading');
    return info;
  }
  const engineInfo = engine => {
    const item = bank.engines.find(e => e.id === engine);
    if (!item) throw Error('Unknown engine');
    return item;
  };
  const handlers = {
    explore_catalog: () => ({
      projects: catalog.projects.map(({id, role, name, page, markdown, browser}) => ({id, role, name, page, markdown, browser})),
      page: id, tools: names, choices, scales: bank.scales, engines: bank.engines.map(e => e.id)
    }),
    build_plan({project}) {
      const record = catalog.projects.find(p => p.id === project);
      if (!record) throw Error('Unknown project');
      const old = legacy.projects.find(p => p.id === project);
      return {...(old ?? record), project: record};
    },
    page_tools({page}) {
      const route = directory.pages[page];
      return {path: route.path, tools: route.tools.map(name => ({name, ...directory.tools[name]}))};
    },
    engine_presets: ({engine}) => engineInfo(engine),
    demo_state: current,
    select_sound({engine, preset}) {
      if (!engineInfo(engine).presets.includes(preset) ||
          (id === 'together' && !choices.some(c => c.engine === engine && c.preset === preset))) throw Error('Invalid pair');
      if (running().active) throw Error('Release all keys first');
      if (id === 'together') {
        together.choose(engine);
        return current();
      }
      window.synth.silence();
      window.synth.zero.load(engine, preset);
      return {requested: {engine, preset}};
    },
    stop_demo() {
      running();
      if (id === 'together') {
        together.stop();
        return {panicSent: true};
      }
      if (id === 'zero-synth') window.synth.silence();
      else if (id === 'o3chords' || id === 'scratchtj') control(id === 'o3chords' ? '#stop' : '#off').click();
      else trackerPanel(id).querySelector('.unit-off').click();
      return current();
    },
    set_scale({scale}) {
      if (running().beat) throw Error('Turn off the beat first');
      const menu = control('#scale');
      if (![...menu.options].some(o => o.value === scale)) throw Error('Scale unavailable');
      menu.value = scale;
      menu.dispatchEvent(new Event('change'));
      return current();
    },
    panel_action({action}) {
      running();
      choose(['cw', 'ccw', 'back', 'confirm'].map(key => document.getElementById(key)), b => b?.id === action);
      return current();
    },
    turn_wheel({direction}) {
      running();
      const panel = trackerPanel(id);
      if (panel.querySelector('.unit .k-shift.down')) throw Error('Release Shift first');
      const wheel = panel.querySelector('.unit .dial');
      if (!wheel.onkeydown) throw Error('Control unavailable');
      wheel.dispatchEvent(new KeyboardEvent('keydown', {key: direction === 'right' ? 'ArrowRight' : 'ArrowLeft'}));
      return current();
    },
    mute_beat() {
      if (running().beat) control('[data-beat]').click();
      return current();
    },
    set_theme({theme}) {
      choose([...document.querySelectorAll('[data-theme]')], b => b.dataset.theme === theme);
      return current();
    },
    ['show_' + id.replaceAll('-', '_') + '_screen']({screen}) {
      choose(tabs(), tab => label(tab) === screen);
      return current();
    }
  };
  for (const name of names) {
    signal.throwIfAborted();
    const {description, inputSchema, effect} = directory.tools[name];
    if (!Object.hasOwn(handlers, name)) throw Error('Unknown tool');
    await context.registerTool({
      name, description, inputSchema, annotations: {readOnlyHint: effect === 'read'},
      execute(args) {
        signal.throwIfAborted();
        validate(args, inputSchema);
        return handlers[name](args);
      }
    }, {signal});
    // Early implementations offered explicit removal instead of AbortSignal.
    if (typeof context.unregisterTool === 'function') {
      const remove = () => {
        try { Promise.resolve(context.unregisterTool(name)).catch(() => {}); } catch { /* already removed */ }
      };
      if (signal.aborted) remove();
      else signal.addEventListener('abort', remove, {once: true});
    }
  }
}
