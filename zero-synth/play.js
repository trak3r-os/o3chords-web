// The guided session (it turns the real knob for you) and the tour of the screens.
(() => {
  const MENU = ['engine', 'preset', 'random', 'sound', 'macros', 'save', 'performance', 'settings'];
  const buttons = [...document.querySelectorAll('[data-show]')];
  let run = 0;
  const step = (z, ms) => { const mine = run; return synth.wait(ms).then(() => { if (mine !== run) throw 'stopped'; return z; }); };

  // The panel remembers its place in the menu, so we look where a push leads and walk from there.
  let at = null, last = 'home';
  synth.bus.addEventListener('state', ({detail: {screen}}) => {
    if (last === 'home' && MENU.includes(screen)) at = MENU.indexOf(screen);
    last = screen;
  });
  const turned = synth.turn;
  async function go(place) {
    const z = synth.zero, goal = MENU.indexOf(place);
    synth.cancel(); z.home(); await step(z, 350);
    if (at === null) { synth.push(); await step(z, 250); z.home(); await step(z, 350); }
    let d = goal - (at ?? 0);
    if (d > 4) d -= 8; if (d < -4) d += 8;
    for (; d; d -= Math.sign(d)) { synth.turn(Math.sign(d)); await step(z, 330); }
    at = goal;
    await step(z, 250); synth.push(); await step(z, 700);
    return z;
  }
  async function turns(z, n, ms = 380) { for (; n; n -= Math.sign(n)) { synth.turn(Math.sign(n)); await step(z, ms); } }
  const chord = z => synth.phrase('', 'PAD');
  const SHOW = {
    async wake() { await synth.play('chorus_poly', 'Polar Keys'); },
    async engine() { const z = await go('engine'); await turns(z, 3, 600); synth.push(); await step(z, 1300); synth.phrase('', 'KEYS'); },
    async preset() { const z = await go('preset'); for (let n = 0; n < 3; n++) { synth.turn(1); await step(z, 400); synth.phrase('', 'KEYS'); await step(z, 2300); } synth.push(); },
    async random() { const z = await go('random'); chord(z); await step(z, 300); synth.push(); await step(z, 5200); chord(z); },
    async sound() { const z = await go('sound'); chord(z); await turns(z, 2, 700); synth.push(); await step(z, 700); synth.push(); await step(z, 500); await turns(z, 10, 130); await step(z, 500); synth.push(); },
    async macros() { const z = await go('macros'); chord(z); await step(z, 200); synth.push(); await step(z, 400); await turns(z, -14, 90); await turns(z, 14, 90); synth.push(); },
    async save() { const z = await go('save'); await step(z, 600); synth.push(); }
  };
  for (const b of buttons) b.addEventListener('click', async () => {
    const li = b.closest('li');
    if (li.classList.contains('doing')) return stop();
    stop();
    const mine = ++run;
    try {
      if (!synth.zero && b.dataset.show !== 'wake') { await synth.play('chorus_poly', 'Polar Keys'); await synth.wait(1900); }
      if (mine !== run) return;
      li.classList.add('doing'); b.lastChild.textContent = 'Stop showing';
      await SHOW[b.dataset.show]();
      await step(0, 1200);
    } catch (e) {
      if (e !== 'stopped') document.querySelector('#synth').scrollIntoView({block: 'center'});
    }
    if (mine === run) clear();
  });
  const names = new Map(buttons.map(b => [b, b.lastChild.textContent]));
  function clear() { for (const [b, t] of names) { b.closest('li').classList.remove('doing'); b.lastChild.textContent = t; } }
  function stop() { run++; synth.cancel(); clear(); }
  // The visitor's own hand always wins.
  for (const s of ['#knob', '.nudge', '#keys', '#silence', '.macros']) document.querySelector(s)?.addEventListener('pointerdown', () => { if (document.querySelector('.doing')) { stop(); at = null; } }, true);
  document.querySelector('#knob').addEventListener('keydown', () => { if (document.querySelector('.doing')) { stop(); at = null; } });

  // ---- tour ---------------------------------------------------------------------
  const tour = document.querySelector('#tour'), places = [...tour.querySelectorAll('.place')], shots = [...tour.querySelectorAll('figure')];
  const icon = flip => `<svg class="i" viewBox="0 0 7 5"${flip ? ' style="transform:scaleX(-1)"' : ''} aria-hidden="true"><use href="img/marks.svg#i-arrow"/></svg>`;
  const nav = document.createElement('div'); nav.className = 'tour-places'; nav.setAttribute('role', 'tablist'); nav.setAttribute('aria-label', 'Places of the panel');
  const tabs = places.map((p, i) => {
    const b = document.createElement('button');
    b.textContent = p.dataset.name; b.id = 'tab-' + i; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', p.id);
    p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
    b.onclick = () => pick(p.querySelector('figure'));
    b.onkeydown = e => {
      const n = {ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1}[e.key]; if (!n) return;
      e.preventDefault(); const t = tabs[(i + n + tabs.length) % tabs.length]; t.focus(); t.click();
    };
    const strip = document.createElement('div'); strip.className = 'strip';
    for (const f of p.querySelectorAll('figure')) {
      const t = document.createElement('button'); t.setAttribute('aria-label', f.dataset.name); t.title = f.dataset.name;
      t.append(Object.assign(new Image(128, 64), {src: f.querySelector('img').src, alt: ''}));
      t.onclick = () => pick(f); f.thumb = t; strip.append(t);
    }
    p.append(strip); nav.append(b);
    return b;
  });
  const bar = document.createElement('div'); bar.className = 'tour-go';
  bar.innerHTML = `<button>${icon(true)}Back</button><span aria-live="polite"></span><button>Next${icon(false)}</button>`;
  const [back, next] = bar.querySelectorAll('button'), where = bar.querySelector('span');
  tour.prepend(nav); tour.append(bar); tour.classList.add('live');
  let now = 0;
  function pick(figure, remember = true) {
    now = shots.indexOf(figure);
    const place = figure.closest('.place');
    places.forEach((p, i) => { p.classList.toggle('open', p === place); tabs[i].setAttribute('aria-selected', p === place); tabs[i].tabIndex = p === place ? 0 : -1; });
    for (const f of shots) { f.classList.toggle('open', f === figure); f.thumb.setAttribute('aria-pressed', f === figure); }
    where.textContent = `${now + 1} of ${shots.length}: ${figure.dataset.name}`;
    if (remember) history.replaceState(null, '', '#' + figure.id);
  }
  back.onclick = () => pick(shots[(now - 1 + shots.length) % shots.length]);
  next.onclick = () => pick(shots[(now + 1) % shots.length]);
  function follow(scroll) {
    const id = location.hash.slice(1), f = shots.find(s => s.id === id) ?? places.find(p => p.id === id)?.querySelector('figure');
    pick(f ?? shots[now], false);
    if (f && scroll) tour.scrollIntoView({block: 'start'});
  }
  follow(true);
  addEventListener('hashchange', () => follow(true));
})();
