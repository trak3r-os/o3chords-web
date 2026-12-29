// The panel of the Tracker around a WebAssembly instrument (tracker.js): screen, soft keys, pads, keys and wheel, all playable.
// <div class="unit" data-app="o3-303"> holds the picture and the start button; the list .tries runs small scripts (data-do) on it.
(() => {
  const KEYS = [['params', 'Params'], ['performance', 'Perform'], ['file', 'File'], ['config', 'Config'], ['master', 'Master'],
    ['sampleload', 'Sample load'], ['sampleplay', 'Sample play'], ['sampleedit', 'Sample edit'], ['samplerec', 'Sample rec'], ['song', 'Song'],
    ['note', 'Note'], ['instr', 'Instr'], ['vol', 'Vol'], ['fx', 'Fx'], ['pattern', 'Pattern'],
    ['play', 'Play'], ['copy', 'Copy'], ['insert', 'Insert'], ['up', 'Up', '▲'], ['delete', 'Delete'],
    ['rec', 'Rec'], ['shift', 'Shift'], ['left', 'Left', '◀'], ['down', 'Down', '▼'], ['right', 'Right', '▶']];
  const wait = ms => new Promise(done => setTimeout(done, ms));
  const here = document.currentScript.src.replace(/unit\.js.*/, '');

  for (const unit of document.querySelectorAll('.unit[data-app]')) {
    const lcd = unit.querySelector('.lcd'), start = unit.querySelector('.start'), start_label = start.querySelector('span'), say = start_label.textContent;
    const box = unit.closest('.machine') ?? unit.closest('section'), tries = [...box.querySelectorAll('.tries [data-do]')], off = box.querySelector('.unit-off'), mic = box.querySelector('.unit-mic');
    let machine = null, run = 0;
    const make = (parent, cls, label, text = label) => { const b = document.createElement('button'); b.className = cls; b.textContent = text; if (text !== label) b.setAttribute('aria-label', label); parent.append(b); return b; };
    const part = cls => { const d = document.createElement('div'); d.className = cls; unit.append(d); return d; };
    const fkeys = part('fkeys'), pads = part('pads'), side = part('side'), dial = document.createElement('div'), keys = document.createElement('div');
    dial.className = 'dial'; dial.tabIndex = 0; dial.setAttribute('role', 'slider'); dial.setAttribute('aria-label', 'Wheel: turn it, or use the arrow keys'); dial.setAttribute('aria-valuenow', 0); dial.innerHTML = '<i></i>';
    keys.className = 'keys'; side.append(dial, keys);
    pads.setAttribute('role', 'group'); pads.setAttribute('aria-label', 'Pads'); keys.setAttribute('role', 'group'); keys.setAttribute('aria-label', 'Keys');

    // Switched off, the panel is a picture: the Tab key goes past it.
    const asleep = off => { for (const p of [fkeys, pads, side]) p.inert = off; };
    asleep(true);
    const mic_say = mic?.textContent;

    const buttons = new Map(), cells = [];
    const press = (name, on) => { buttons.get(name)?.classList.toggle('down', on); machine?.[on ? 'press' : 'release'](name); };
    const pad = (n, on) => { cells[n].classList.toggle('down', on); machine?.[on ? 'padDown' : 'padUp'](n); };
    let angle = 0;
    const turn = n => { angle += n * 15; dial.firstChild.style.rotate = angle + 'deg'; dial.setAttribute('aria-valuenow', Math.round(angle / 15)); machine?.turn(n); };
    // Shift stays down for the next key: with a mouse or one finger nobody can hold two.
    let sticky = false;
    const loose = () => { if (sticky) { sticky = false; press('shift', false); } };
    // A finger holds a key as long as it stays; the keyboard gives a short press.
    const hold = (b, set) => {
      let held = false;
      b.onpointerdown = e => { if (!machine || e.button) return; e.preventDefault(); run++; b.setPointerCapture(e.pointerId); held = true; set(true); };
      b.onpointerup = b.onpointercancel = () => { if (held) { held = false; set(false); loose(); } };
      b.oncontextmenu = e => e.preventDefault();
      b.onclick = async e => { if (e.detail === 0 && machine) { run++; set(true); await wait(120); set(false); loose(); } };
    };
    for (let i = 1; i <= 8; i++) { const b = make(fkeys, 'key', 'F' + i); buttons.set('f' + i, b); hold(b, on => press('f' + i, on)); }
    for (let n = 0; n < 48; n++) { const b = make(pads, 'pad', `Pad ${n + 1}`, ''); cells.push(b); hold(b, on => pad(n, on)); }
    for (const [name, label, sign] of KEYS) { const b = make(keys, `key k-${name}`, label, sign); buttons.set(name, b); if (name !== 'shift') hold(b, on => press(name, on)); }
    buttons.get('shift').onclick = () => { if (!machine) return; run++; sticky = !sticky; press('shift', sticky); };

    // ---- The wheel
    let grip = null;
    const at = e => { const r = dial.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
    dial.onpointerdown = e => { if (!machine) return; e.preventDefault(); run++; dial.setPointerCapture(e.pointerId); grip = { last: at(e), sum: 0 }; };
    dial.onpointermove = e => {
      if (!grip) return;
      const now = at(e); let d = now - grip.last; if (d > 180) d -= 360; if (d < -180) d += 360;
      grip.last = now; grip.sum += d; const steps = Math.trunc(grip.sum / 15);
      if (steps) { grip.sum -= steps * 15; turn(steps); }
    };
    dial.onpointerup = dial.onpointercancel = () => { grip = null; };
    dial.addEventListener('wheel', e => { if (!machine) return; e.preventDefault(); turn(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    dial.onkeydown = e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d && machine) { e.preventDefault(); turn(d); } };

    // ---- Start and stop
    // One machine at a time: whoever asks while it loads waits for the same one, and switching off also cancels a load.
    let loading = null, turn_on = 0;
    async function power() { return machine ?? await (loading ??= boot()); }
    async function boot() {
      const mine = ++turn_on;
      start.disabled = true; start_label.textContent = 'Loading'; unit.classList.add('loading'); if (off) off.disabled = false;
      try {
        const m = await Tracker.create({ wasm: `${here}${unit.dataset.app}.wasm`, audio: true, onprogress: p => { if (mine === turn_on) start_label.textContent = `Loading ${Math.round(p * 100)}%`; } });
        if (mine !== turn_on) { m.stop(); return null; }
        window.works?.hush(unit);
        const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 480; canvas.setAttribute('aria-hidden', 'true');
        const g = canvas.getContext('2d');
        m.addEventListener('frame', ({ detail }) => {
          g.putImageData(new ImageData(detail.pixels, 800, 480), 0, 0);
          detail.leds.forEach((v, n) => cells[n].style.setProperty('--led', v / 255));
        });
        m.addEventListener('error', () => stop('It stopped. Start it again'));
        lcd.append(canvas); machine = m; loading = null; unit.classList.remove('loading'); unit.classList.add('on'); start.hidden = true; asleep(false); if (off) off.disabled = false; if (mic) mic.disabled = false;
        await m.running;
        if (unit.dataset.voice && m.hasInput) voice = await speech(unit.dataset.voice), m.input(voice);
        if (machine !== m) return null;
        document.dispatchEvent(new Event('o3-demo-used'));
        return m;
      } catch (error) { console.warn(error); if (mine === turn_on) stop('This browser could not run it'); return null; }
    }
    let voice = null;
    async function speech(url) { return (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch(url)).arrayBuffer())).getChannelData(0); }
    function stop(message = say) {
      const focused = document.activeElement === off || document.activeElement === mic || unit.contains(document.activeElement);
      run++; turn_on++; loading = null; sticky = false; machine?.stop(); machine = null; unit.classList.remove('on', 'loading'); lcd.querySelector('canvas')?.remove(); if (off) off.disabled = true;
      if (mic) { mic.disabled = true; mic.textContent = mic_say; mic.setAttribute('aria-pressed', false); }
      asleep(true);
      start.hidden = false; start.disabled = false; if (focused) start.focus({ preventScroll: true }); start_label.textContent = message; cells.forEach(c => c.style.removeProperty('--led')); tries.forEach(t => t.removeAttribute('aria-current'));
      for (const b of unit.querySelectorAll('.down')) b.classList.remove('down');
    }
    start.onclick = async () => { if (await power() && tries[0] && unit.dataset.first !== undefined) script(tries[0]); };
    if (off) off.onclick = () => stop();
    document.addEventListener('works-sound', e => { if (e.detail !== unit && (machine || loading)) stop(); });
    if (mic) mic.onclick = async () => {
      const on = mic.getAttribute('aria-pressed') !== 'true';
      try { if (on) await machine.microphone(); else { await machine.microphone(false); machine.input(voice); } mic.setAttribute('aria-pressed', on); } catch { mic.textContent = 'The microphone is not available'; }
    };

    // ---- The things to try: "tap:play wait:200 turn:-24 down:7 up:7 hold:pattern let:pattern"
    async function script(button) {
      const mine = ++run, held = [];
      if (!await power() || mine !== run) return;
      tries.forEach(t => t === button ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'));
      for (const step of button.dataset.do.split(' ')) {
        if (mine !== run) break;
        const [what, value] = step.split(':');
        if (what === 'tap') { press(value, true); await wait(90); press(value, false); await wait(110); }
        else if (what === 'hold') { press(value, true); held.push(() => press(value, false)); await wait(120); }
        else if (what === 'let') { press(value, false); held.pop(); await wait(80); }
        else if (what === 'down') { pad(+value, true); held.push(() => pad(+value, false)); }
        else if (what === 'up') { pad(+value, false); held.pop(); }
        else if (what === 'pad') { pad(+value, true); await wait(120); pad(+value, false); await wait(80); }
        else if (what === 'wait') await wait(+value);
        else if (what === 'turn') for (let i = 0; i < Math.abs(value) && mine === run; i++) { turn(Math.sign(value)); await wait(45); }
      }
      if (mine !== run) held.forEach(release => release());
    }
    for (const button of tries) button.onclick = () => script(button);
  }
})();
