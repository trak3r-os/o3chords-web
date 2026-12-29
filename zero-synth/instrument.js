// The live instrument: front panel, knob, macros and keys around player/zero.js (the firmware in WebAssembly).
// Pages talk to it through window.synth: on(), play(engine, preset), roll(), silence(), and the "synth" events.
(() => {
  const box = document.querySelector('#synth');
  if (!box) return;
  const $ = (s, el = box) => el.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#1a3cff', PAPER = '#f4f7ff';
  const bus = new EventTarget();
  const screens = new Set();
  let zero = null, starting = null, state = null, lastFrame = null;

  // ---- parts of the panel -------------------------------------------------
  const oled = $('#oled'), knob = $('#knob'), dial = $('#dial'), keys = $('#keys');
  const power = $('#power'), note = $('#power-note'), live = $('#synth-live');
  const macros = [...box.querySelectorAll('.macro')];
  screens.add(oled);

  function paint(frame) {
    lastFrame = frame;
    for (const c of screens) if (c.isConnected && c.offsetParent !== null) Zero.draw(c, frame, {on: PAPER, off: '#000'});
  }

  // ---- the knob, drawn in one bit ------------------------------------------
  const SIZE = 72, HALF = 35.5;
  const BAYER = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
                 3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
  let angle = -2.2, goal = -2.2, down = false, raf = 0;
  function drawKnob() {
    const g = dial.getContext('2d'), out = g.createImageData(SIZE, SIZE), px = new Uint32Array(out.data.buffer);
    const ink = 0xffff3c1a, paper = 0xfffff7f4, sx = Math.sin(angle), cx = -Math.cos(angle), body = down ? 28 : 29;
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const dx = x - HALF, dy = y - HALF, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx), i = y * SIZE + x;
      let on = false;
      if (r > 32.5) {
        if (r < 35.6) { const step = Math.PI / 10, off = Math.abs((a + Math.PI * 4) % step - step / 2) - step / 2; on = Math.abs(off) * r < .9; }
        else continue;
        if (!on) continue;
      } else if (r > body + 1.2) continue;
      else {
        const light = .5 - .5 * Math.cos(a + 2.35);
        let dark;
        if (r > 22.6) { const t = ((a - angle) * 26 / (2 * Math.PI) % 1 + 1) % 1; dark = t < .5 ? 1 : .15 + .85 * light; }
        else if (r > 21.4) dark = 0;
        else {
          dark = .28 + .5 * light + (down ? .2 : 0) + .16 * Math.cos(2 * (a - .8));
          const along = dx * sx + dy * cx, side = Math.abs(dx * -cx + dy * sx);
          if (along > 5 && along < 20 && side < 3.4) dark = side < 1.7 && along > 6.6 && along < 18.6 ? 0 : 1;
        }
        on = dark > (BAYER[(y & 7) * 8 + (x & 7)] + .5) / 64;
      }
      px[i] = on ? ink : paper;
    }
    g.putImageData(out, 0, 0);
  }
  function spin() {
    raf = 0;
    const d = goal - angle;
    angle = calm.matches || Math.abs(d) < .01 ? goal : angle + d * .45;
    drawKnob();
    if (angle !== goal) raf = requestAnimationFrame(spin);
  }
  const redraw = () => { raf ||= requestAnimationFrame(spin); };
  drawKnob();

  const DETENT = Math.PI / 10; // 20 detents to a turn, like an EC11
  function turn(n) {
    if (!n) return;
    goal += n * DETENT; redraw();
    zero?.turn(n);
  }
  function push() { zero?.push(); blink(); }
  function hold() { zero?.hold(); blink(); }
  // Before it is on, every control turns it on. A key brings its own note, the rest a phrase.
  const wake = notes => synth.play('chorus_poly', 'Polar Keys', notes).catch(() => {});
  function blink() { down = true; redraw(); setTimeout(() => { down = false; redraw(); }, 110); }

  let grip = null, holdTimer = 0;
  const bearing = e => { const b = knob.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); };
  knob.addEventListener('pointerdown', e => {
    if (e.button) return;
    if (!zero) return void (e.preventDefault(), wake());
    knob.setPointerCapture(e.pointerId);
    grip = {id: e.pointerId, x: e.clientX, y: e.clientY, a: bearing(e), rest: 0, moved: false, held: false};
    down = true; redraw();
    holdTimer = setTimeout(() => { if (grip && !grip.moved) { grip.held = true; zero.hold(); down = false; redraw(); } }, 600);
  });
  knob.addEventListener('pointermove', e => {
    if (!grip || e.pointerId !== grip.id) return;
    if (!grip.moved) {
      if (Math.hypot(e.clientX - grip.x, e.clientY - grip.y) < 7 || grip.held) return;
      grip.moved = true; grip.a = bearing(e); clearTimeout(holdTimer); down = false; redraw();
      return;
    }
    const a = bearing(e);
    let d = a - grip.a;
    if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
    grip.a = a; grip.rest += d;
    const n = Math.trunc(grip.rest / DETENT);
    if (n) { grip.rest -= n * DETENT; turn(n); }
  });
  function letGo(e) {
    if (!grip || e.pointerId !== grip.id) return;
    clearTimeout(holdTimer);
    if (e.type === 'pointerup' && !grip.moved && !grip.held) zero?.push();
    grip = null; down = false; redraw();
  }
  knob.addEventListener('pointerup', letGo);
  knob.addEventListener('pointercancel', letGo);

  // The wheel turns the knob, but never catches a page that is being scrolled past it.
  let scrolled = 0, wheelRest = 0;
  addEventListener('scroll', () => { scrolled = performance.now(); }, {passive: true});
  knob.addEventListener('wheel', e => {
    if (!zero || performance.now() - scrolled < 350) return;
    e.preventDefault();
    wheelRest += e.deltaMode ? e.deltaY * 40 : e.deltaY;
    const n = Math.trunc(wheelRest / 45);
    if (n) { wheelRest -= n * 45; turn(Math.sign(n) * Math.min(4, Math.abs(n))); }
  }, {passive: false});
  knob.addEventListener('keydown', e => {
    if (!zero) return;
    const n = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5}[e.key];
    if (n) turn(n);
    else if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) push(); }
    else if (e.key === 'Backspace' || e.key === 'Escape') { if (!e.repeat) hold(); }
    else return;
    e.preventDefault();
  });
  const act = {left: () => turn(-1), right: () => turn(1), push, hold};
  for (const b of box.querySelectorAll('[data-knob]')) b.addEventListener('click', () => zero ? act[b.dataset.knob]() : wake());

  // ---- macros ---------------------------------------------------------------
  macros.forEach((m, i) => {
    const r = $('input', m);
    r.addEventListener('input', () => { r.style.setProperty('--v', r.value / 10 + '%'); zero?.macro(i + 1, r.value / 1000); });
    r.addEventListener('pointerdown', () => { m.held = true; });
    for (const t of ['pointerup', 'pointercancel', 'blur']) r.addEventListener(t, () => { m.held = false; });
  });
  function showMacros(list) {
    list.forEach(({name, value, text}, i) => {
      const m = macros[i]; if (!m) return;
      $('b', m).textContent = name;
      const r = $('input', m); r.setAttribute('aria-label', `Macro ${i + 1}, ${name}, CC ${21 + i}`);
      $('output', m).textContent = text ?? Math.round(value * 100) + ' %';
      if (m.held) return;
      r.value = value * 1000; r.style.setProperty('--v', value * 100 + '%');
    });
  }

  // ---- keys -------------------------------------------------------------------
  const SEMI = {KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16};
  const LETTER = 'A W S E D F T G Y H U J K O L P ;'.split(' ');
  const NAMES = ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'];
  let base = 48;
  const cap = [];
  for (let o = 0; o < 2; o++) {
    const oct = document.createElement('div'); oct.className = 'octave';
    for (let s = 0; s < (o ? 13 : 12); s++) {
      const n = o * 12 + s, k = document.createElement('div');
      k.className = [1, 3, 6, 8, 10].includes(s) ? 'black' : 'white'; k.dataset.n = n; k.dataset.s = s;
      k.innerHTML = `<i>${LETTER[n] ?? ''}</i>`; cap[n] = k; oct.append(k);
    }
    keys.append(oct);
  }
  const sounding = new Map(); // source -> midi note
  const count = new Map();
  function start(source, n, velocity) {
    const old = sounding.get(source); if (old === n) return;
    if (old !== undefined) stop(source);
    if (!zero || n < 0 || n > 127) return;
    sounding.set(source, n); count.set(n, (count.get(n) ?? 0) + 1);
    zero.note(n, velocity); cap[n - base]?.classList.add('lit');
  }
  function stop(source) {
    const n = sounding.get(source); if (n === undefined) return;
    sounding.delete(source);
    const left = count.get(n) - 1; count.set(n, left);
    if (left > 0) return;
    count.delete(n); zero?.note(n, 0); cap[n - base]?.classList.remove('lit');
  }
  function stopAll() { for (const s of [...sounding.keys()]) stop(s); }
  function octave(b) {
    base = Math.max(12, Math.min(84, b)); stopAll();
    $('#range').textContent = `C${base / 12 - 1} to C${base / 12 + 1}`;
    cap.forEach((k, i) => { k.title = NAMES[i % 12] + ' ' + (Math.floor((base + i) / 12) - 1); });
  }
  octave(48);
  const under = e => { const k = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#keys [data-n]'); return k; };
  const touch = e => {
    const k = under(e); if (!k) return stop('p' + e.pointerId);
    const b = k.getBoundingClientRect();
    start('p' + e.pointerId, base + +k.dataset.n, Math.round(55 + 72 * Math.min(1, Math.max(0, (e.clientY - b.top) / b.height))));
  };
  const down2 = new Set();
  keys.addEventListener('pointerdown', async e => {
    if (e.button) return;
    e.preventDefault();
    if (!zero) { const k = under(e); return void (k && wake([[[base + +k.dataset.n], 1, 1]])); }
    keys.focus({preventScroll: true});
    keys.releasePointerCapture?.(e.pointerId); down2.add(e.pointerId); touch(e);
  });
  addEventListener('pointermove', e => { if (down2.has(e.pointerId)) touch(e); });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (down2.delete(e.pointerId)) stop('p' + e.pointerId); });
  addEventListener('keydown', e => {
    if (!zero || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('select,textarea,input:not([type=range]):not([type=checkbox])')) return;
    if (e.code === 'KeyZ') return octave(base - 12);
    if (e.code === 'KeyX') return octave(base + 12);
    if (e.code in SEMI) { cancel(); start(e.code, base + SEMI[e.code], 100); }
  });
  addEventListener('keyup', e => { if (e.code in SEMI) stop(e.code); });
  addEventListener('blur', stopAll);
  document.addEventListener('visibilitychange', () => { if (document.hidden) silence(); });
  for (const b of box.querySelectorAll('[data-octave]')) b.addEventListener('click', () => octave(base + 12 * b.dataset.octave));

  // ---- short phrases, so that a preset shows what it is for --------------------
  let playing = 0;
  const run = new Set();
  function cancel() {
    playing++;
    for (const n of run) { zero?.note(n, 0); cap[n - base]?.classList.remove('lit'); }
    run.clear();
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const CHORDS = ['PAD', 'STRINGS', 'VOICE', 'CHORD', 'BRASS', 'ORGAN'], HELD = ['FX', 'REAL', 'LOOP', 'ARP'];
  function tune(engine, category) {
    if (engine === 'drum' || engine === 'beatbox') { // general MIDI keys: kick 36, snare 38, hats 42 and 46
      const bar = [[36, 42], [42], [38, 42], [42], [36, 42], [36], [38, 42], [46]];
      return [...bar, ...bar].map(n => [n, .2, .23]);
    }
    if (engine === 'tract' && category === 'DRUM') return [60, 64, 62, 64, 60, 60, 62, 67].map(n => [[n], .2, .24]);
    if (category === 'DRUM') return [48, 48, 55, 48, 60, 48].map(n => [[n], .2, .28]);
    if (category === 'BASS') return [36, 36, 48, 36, 39, 41, 34, 36].map((n, i) => [[n], i === 7 ? .9 : .2, .25]);
    if (category === 'LEAD') return [60, 63, 67, 70, 72, 67, 63, 65].map((n, i) => [[n], i === 7 ? 1.1 : .24, .26]);
    if (CHORDS.includes(category)) return [[[48, 55, 63, 67], 2.2, 2.3], [[44, 56, 60, 63], 2.2, 2.3]];
    if (HELD.includes(category)) return [[[category === 'ARP' ? 48 : 60], 3.6, 3.7]];
    return [48, 55, 60, 63, 67, 72, 67, 63].map((n, i) => [[n], i === 7 ? .8 : .24, .25]);
  }
  async function phrase(engine, category, notes = tune(engine, category)) {
    cancel();
    const mine = playing;
    await wait(60);
    for (const [chord, length, step] of notes) {
      if (mine !== playing) return;
      for (const n of chord) { run.add(n); zero.note(n, 96); cap[n - base]?.classList.add('lit'); }
      await wait(length * 1000);
      if (mine !== playing) return;
      for (const n of chord) { run.delete(n); zero.note(n, 0); cap[n - base]?.classList.remove('lit'); }
      await wait(Math.max(0, (step - length) * 1000));
    }
  }
  function silence() { cancel(); stopAll(); zero?.panic(); }

  // ---- power ------------------------------------------------------------------
  function on() {
    if (zero) return Promise.resolve(zero);
    return starting ??= (async () => {
      power.disabled = true; power.lastElementChild.textContent = 'Starting';
      box.classList.add('starting'); note.setAttribute('role', 'status');
      try {
        if (!window.Zero) throw new Error('its files did not load');
        if (!window.WebAssembly || !(window.AudioContext || window.webkitAudioContext) || !window.AudioWorkletNode) throw new Error('this browser has no WebAssembly audio');
        const z = await Zero.create({base: 'player/', onprogress: p => { if (!starting) return; note.textContent = p < 1 ? `Loading ${Math.round(p * 100)} %` : 'Almost there'; box.style.setProperty('--p', p * 100 + '%'); }});
        z.addEventListener('frame', e => paint(e.detail));
        z.addEventListener('state', e => heed(e.detail));
        z.volume = $('#volume').value / 100;
        zero = synth.zero = z;
        box.classList.remove('starting'); box.classList.add('on');
        bus.dispatchEvent(new Event('on'));
        await z.running; // on a phone, until the finger is lifted
        document.dispatchEvent(new Event('o3-demo-used'));
        return z;
      } catch (err) {
        console.info('zero-synth:', err);
        starting = null; box.classList.remove('starting');
        power.disabled = false; power.lastElementChild.textContent = 'Try again';
        note.textContent = `The live synth cannot start here: ${err.message}. Everything else on this page works without it.`;
        bus.dispatchEvent(new Event('failed'));
        throw err;
      }
    })();
  }
  let said = '';
  function heed(s) {
    const before = state; state = synth.state = s;
    if (s.macros) showMacros(s.macros);
    if (before?.engine !== s.engine) octave(['drum', 'beatbox'].includes(s.engine) ? 36 : 48);
    const e = window.ZERO_ENGINES.find(x => x.id === s.engine), text = `${e?.name ?? s.engine}, ${s.preset}`;
    if (text !== said) { said = text; live.textContent = text; }
    bus.dispatchEvent(new CustomEvent('state', {detail: s}));
  }
  power.addEventListener('click', async () => { try { await synth.play('chorus_poly', 'Polar Keys'); knob.focus({preventScroll: true}); } catch {} });
  $('#volume').addEventListener('input', e => { e.target.style.setProperty('--v', e.target.value + '%'); if (zero) zero.volume = e.target.value / 100; });
  $('#silence').addEventListener('click', silence);
  $('#roll').addEventListener('click', () => synth.roll());

  // A small copy of the screen stays in reach while the instrument is out of sight.
  const dock = document.querySelector('#dock');
  if (dock) {
    screens.add($('canvas', dock));
    $('button', dock).addEventListener('click', silence);
    let seen = true;
    const show = () => { dock.hidden = seen || !zero; if (!dock.hidden && lastFrame) paint(lastFrame); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; show(); }, {rootMargin: '-60px 0px'}).observe(box);
    bus.addEventListener('on', show);
    bus.addEventListener('state', () => { $('span', dock).textContent = said; });
  }

  const synth = window.synth = {
    on, silence, bus, screens, zero: null, state: null, turn, push, hold, phrase, cancel, wait, repaint: () => lastFrame && paint(lastFrame),
    get active() { return sounding.size > 0 || run.size > 0; },
    async play(engine, name, notes) {
      const z = await on();
      cancel(); stopAll(); z.panic();
      const list = z.engines.find(e => e.id === engine).presets, i = Math.max(0, list.findIndex(p => p.name === name));
      z.load(engine, i);
      const mine = playing;
      await wait(120);
      if (mine === playing) phrase(engine, list[i].category, notes);
    },
    async roll() {
      const z = await on();
      cancel(); z.random();
    }
  };
  document.dispatchEvent(new Event('synth'));
})();
