// The demo adapter only receives capabilities for the current page.
export async function register(context, signal, demo) {
  const response = await fetch('/agents/catalog-v1.json', {signal});
  if (!response.ok) throw Error('Catalog unavailable');
  const {projects, demo: bank} = await response.json();
  const choices = demo.sounds.map(([engine, preset]) => ({engine, preset}));

  async function tool(name, description, fields, run) {
    signal.throwIfAborted();
    const required = Object.keys(fields);
    const properties = Object.fromEntries(required.map(key =>
      [key, {type: 'string', enum: fields[key]}]));
    await context.registerTool({
      name, description,
      inputSchema: {type: 'object', properties, required, additionalProperties: false},
      execute(args) {
        signal.throwIfAborted();
        if (!args || typeof args !== 'object' || Array.isArray(args) ||
            Object.keys(args).length !== required.length ||
            required.some(key => !Object.hasOwn(args, key) || !fields[key].includes(args[key]))) {
          throw TypeError('Invalid arguments');
        }
        return run(args);
      }
    }, {signal});
  }

  await tool('explore_catalog', 'List projects, demo choices and bank engine IDs.', {}, () => ({
    projects: projects.map(({id, role}) => ({id, role})),
    choices, scales: bank.scales, engines: bank.engines.map(e => e.id)
  }));
  await tool('engine_presets', 'List bank presets. Only demo choices can be selected here.',
    {engine: bank.engines.map(e => e.id)}, ({engine}) => bank.engines.find(e => e.id === engine));
  await tool('build_plan', 'Read parts, steps, sources and compatibility.',
    {project: projects.map(p => p.id)}, ({project}) => projects.find(p => p.id === project));
  await tool('demo_state', 'Inspect readiness, active pads and selected engine.', {}, demo.state);
  await tool('select_sound', 'Load a listed demo pair after manual start, without playing.',
    {engine: choices.map(c => c.engine), preset: choices.map(c => c.preset)}, ({engine, preset}) => {
      if (!choices.some(c => c.engine === engine && c.preset === preset)) throw Error('Invalid pair');
      const {ready, active} = demo.state();
      if (!ready || active) throw Error('Start manually and release all keys first');
      demo.choose(engine);
      return demo.state();
    });
  await tool('stop_demo', 'Send all notes off to the running synth.', {}, () => {
    if (!demo.state().ready) throw Error('Demo not running');
    demo.stop();
    return {panicSent: true};
  });
}
