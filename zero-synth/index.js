// Engine browser, load chart and the roll button of the front page.
(() => {
  const engines = window.ZERO_ENGINES, $ = s => document.querySelector(s);
  const card = $('#card'), tiles = [...document.querySelectorAll('[data-engine]')], every = $('#every');
  const lower = s => s.charAt(0) + s.slice(1).toLowerCase();
  let shown = null;

  function show(id) {
    const e = engines.find(x => x.id === id);
    shown = e;
    for (const t of tiles) t.setAttribute('aria-pressed', t.dataset.engine === id);
    card.querySelector('use').setAttribute('href', 'img/marks.svg#' + id);
    card.querySelector('.fam').textContent = e.family;
    card.querySelector('h3').textContent = e.name;
    card.querySelector('.line').textContent = e.line;
    const dd = card.querySelectorAll('dd');
    dd[0].textContent = e.voices; dd[1].textContent = e.presets;
    dd[2].textContent = lower(e.macros.join(', '));
    const picks = card.querySelector('.picks');
    picks.replaceChildren(...e.pick.map(([name, category]) => {
      const b = document.createElement('button');
      b.className = 'btn'; b.dataset.preset = name;
      b.innerHTML = '<svg class="i" viewBox="0 0 7 7" aria-hidden="true"><use href="img/marks.svg#i-play"/></svg>';
      const small = document.createElement('small'); small.textContent = lower(category);
      b.append(name, small);
      b.setAttribute('aria-label', `Play ${name}`);
      b.onclick = () => synth.play(id, name).catch(sorry);
      return b;
    }));
    fill(); mark();
  }
  function sorry() { document.querySelector('#synth').scrollIntoView({block: 'center'}); }
  function fill() { // the whole list, once the firmware is there to name it
    const list = window.synth?.zero?.engines.find(e => e.id === shown.id)?.presets;
    card.querySelector('.all').hidden = !list;
    if (!list) return;
    const groups = new Map();
    for (const p of list) (groups.get(p.category) ?? groups.set(p.category, []).get(p.category)).push(p.name);
    every.replaceChildren(new Option('Choose one', ''), ...[...groups].map(([name, names]) => {
      const g = document.createElement('optgroup'); g.label = lower(name || 'other');
      g.append(...names.map(n => new Option(n, n))); return g;
    }));
  }
  function mark() {
    const s = window.synth?.state, here = s && s.engine === shown.id;
    for (const b of card.querySelectorAll('.picks .btn')) b.classList.toggle('now', !!here && b.dataset.preset === s.preset);
    if (!every.closest('.all').hidden) every.value = here && [...every.options].some(o => o.value === s.preset) ? s.preset : '';
  }
  for (const t of tiles) t.addEventListener('click', () => {
    show(t.dataset.engine);
    if (window.synth?.zero) synth.play(shown.id, shown.pick[0][0]);
    if (matchMedia('(max-width:860px)').matches) card.scrollIntoView({block: 'nearest'});
  });
  every.addEventListener('change', () => every.value && synth.play(shown.id, every.value));
  show('tract');

  const filters = document.querySelectorAll('[data-filter]');
  for (const f of filters) f.addEventListener('click', () => {
    for (const o of filters) o.setAttribute('aria-pressed', o === f);
    for (const t of tiles) {
      const out = !!f.dataset.filter && t.parentNode.dataset.family !== f.dataset.filter;
      t.parentNode.classList.toggle('out', out); t.disabled = out;
    }
    const first = tiles.find(t => !t.disabled);
    if (f.dataset.filter && first) show(first.dataset.engine);
  });

  const read = $('#read'), calm = read.textContent;
  for (const li of document.querySelectorAll('.bars li')) {
    const say = () => { read.textContent = `${li.dataset.name}: ${li.dataset.a} % to start with, ${li.dataset.b} % at most`; };
    li.addEventListener('pointerenter', say);
    li.addEventListener('pointerleave', () => { read.textContent = calm; });
  }

  synth.bus.addEventListener('on', fill);
  synth.bus.addEventListener('state', () => {
    const s = synth.state;
    if (s.engine !== shown.id && s.screen === 'home') show(s.engine); else mark();
  });
  $('#roll-here').onclick = () => synth.roll().catch(sorry);
})();
