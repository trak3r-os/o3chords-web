(() => {
  const $ = id => document.getElementById(id);

  // ---- Seven chords in C major, close voicings with a bass note; o3Chords puts the same degrees on keys 1 to 7.
  const chords = [['C', 36, 60, 64, 67], ['Dm', 38, 62, 65, 69], ['Em', 40, 59, 64, 67], ['F', 41, 60, 65, 69],
    ['G', 43, 59, 62, 67], ['Am', 45, 60, 64, 69], ['B°', 47, 59, 62, 65]];
  // engine, one of its presets, label
  const sounds = [['chorus_poly', 'Polar Keys', 'Warm poly'], ['soline', 'Velvet Ensemble', 'Strings'],
    ['fm6', 'Tine Piano', 'FM piano'], ['physical', 'Bright Mallet', 'Struck bars'],
    ['tract', 'Cathedral Aah', 'Choir'], ['motor', 'Opera V12', 'V12 engine']];
  const pads = $('pads'), oled = $('oled'), say = $('say'), power = $('power'), quiet = $('quiet');
  let zero, loading, ready = false, last = 0, struck = -1, timer;

  const held = new Set();
  for (const [i, [name]] of chords.entries()) {
    const pad = document.createElement('button');
    pad.innerHTML = `<span>${i + 1}</span><b>${name}</b>`;
    pad.setAttribute('aria-label', `Key ${i + 1}, ${name}`);
    pad.addEventListener('pointerdown', event => { pad.setPointerCapture(event.pointerId); play(i); });
    for (const end of ['pointerup', 'pointercancel']) pad.addEventListener(end, () => release(i));
    pad.addEventListener('keydown', event => { if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) { event.preventDefault(); play(i); } });
    pad.addEventListener('keyup', event => { if (event.key === ' ' || event.key === 'Enter') release(i); });
    pad.addEventListener('blur', () => release(i));
    pads.append(pad);
  }
  for (const [id, , label] of sounds) {
    const button = document.createElement('button');
    button.textContent = label;
    button.dataset.engine = id;
    button.setAttribute('aria-pressed', id === sounds[0][0]);
    button.onclick = async () => { try { await start(); } catch { return; } choose(id); setTimeout(strike, 150, last); };
    $('sounds').append(button);
  }

  function choose(id) {
    for (const b of $('sounds').children) b.setAttribute('aria-pressed', b.dataset.engine === id);
    if (zero) zero.load(id, sounds.find(s => s[0] === id)[1]);
  }

  function start() {
    return loading ??= (async () => {
      power.disabled = true;
      say.textContent = 'Loading the synth…';
      try {
        if (!window.Zero) throw new Error('player missing');
        zero = await Zero.create({base: 'zero-synth/player/'});
        zero.addEventListener('frame', event => Zero.draw(oled, event.detail, {on: '#fff', off: '#000'}));
        choose($('sounds').querySelector('[aria-pressed=true]').dataset.engine);
        power.hidden = true;
        quiet.hidden = false;
        if (zero.context.state !== 'running') say.textContent = 'Lift your finger, or tap once more, to let the sound out.';
        await zero.running;
        ready = true;
        document.dispatchEvent(new Event('o3-demo-used'));
        say.textContent = 'Hold a key, or 1 to 7 on your keyboard. Pick another sound under the screen.';
      } catch (error) {
        power.disabled = false;
        loading = undefined;
        say.textContent = 'The synth could not start in this browser. The film above shows how it sounds.';
        throw error;
      }
    })();
  }

  function sound(i) {
    pads.children[i].classList.add('on');
    for (const [j, note] of chords[i].slice(1).entries()) zero.note(note, j ? 92 : 84);
  }
  // A chord by itself, so that the first tap, the button and every new sound are heard.
  function strike(i) {
    clearTimeout(timer);
    if (struck >= 0 && !held.has(struck)) release(struck);
    struck = i;
    sound(i);
    timer = setTimeout(() => { struck = -1; if (!held.has(i)) release(i); }, 1100);
  }
  async function play(i) {
    pads.children[i].classList.add('on');
    held.add(i);
    last = i;
    if (ready) return sound(i);
    try { await start(); } catch { return pads.children[i].classList.remove('on'); }
    if (held.has(i)) sound(i); else if (last === i) strike(i);
  }
  function release(i) {
    if (!pads.children[i].classList.contains('on')) return;
    pads.children[i].classList.remove('on');
    held.delete(i);
    if (zero) for (const note of chords[i].slice(1)) {
      const shared = chords.some((chord, j) => chord.includes(note) && pads.children[j].classList.contains('on'));
      if (!shared) zero.note(note, 0);
    }
  }

  power.onclick = () => start().then(() => { if (!held.size) strike(last); }, () => {});
  quiet.onclick = () => zero?.panic();
  const typing = event => event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.('input,select,textarea');
  addEventListener('keydown', event => {
    if (event.repeat || typing(event) || !(event.key >= '1' && event.key <= '7')) return;
    const box = $('together').getBoundingClientRect();
    if (zero || (box.top < innerHeight && box.bottom > 0)) play(event.key - 1);
  });
  addEventListener('keyup', event => { if (event.key >= '1' && event.key <= '7') release(event.key - 1); });
  addEventListener('blur', () => chords.forEach((_, i) => release(i)));

  // No extra requests until the visitor opts in. Never call start() from a tool.
  const toggle = $('agent-toggle');
  const context = document.modelContext ?? navigator.modelContext;
  if (toggle && typeof context?.registerTool === 'function') {
    $('agent-option').hidden = false;
    let session;
    function disable() {
      session?.abort();
      toggle.checked = false;
      $('agent-status').textContent = '';
    }
    addEventListener('pagehide', disable);
    toggle.onchange = async () => {
      if (!toggle.checked) return disable();
      session = new AbortController();
      const {signal} = session;
      try {
        const {register} = await import('./agents/tools.js');
        if (signal.aborted) return;
        await register(context, signal, {
          sounds, choose,
          stop: () => zero.panic(),
          state: () => ({
            ready, active: [...pads.children].some(p => p.classList.contains('on')),
            engine: $('sounds').querySelector('[aria-pressed=true]').dataset.engine
          })
        });
        if (!signal.aborted) $('agent-status').textContent = 'Tools enabled';
      } catch {
        if (signal.aborted) return;
        disable();
        $('agent-status').textContent = 'Tools unavailable';
      }
    };
  }

  // A picture on the screen before anything is loaded.
  if (window.Zero?.preview) Zero.draw(oled, Zero.preview, {on: '#fff', off: '#000'});
  else { const still = new Image(); still.onload = () => { const pen = oled.getContext('2d'); pen.imageSmoothingEnabled = false; pen.drawImage(still, 0, 0, oled.width, oled.height); }; still.src = 'art/oled-zero.png'; }

  // ---- Four ways to connect them: the chosen one shows its devices and their wires.
  const map = $('map'), svg = map.querySelector('svg'), ways = [...$('ways').querySelectorAll('button')];
  const node = name => map.querySelector(`[data-n=${name}]`);
  // name: from, side and height on it, to, side and height, what it carries
  const wires = {
    'o3-rpi': ['o3', 'r', .5, 'rpi', 'l', .22, 'midi'], 'rpi-zero': ['rpi', 'l', .58, 'zero', 'r', .34, 'midi'],
    'zero-rpi': ['zero', 'r', .66, 'rpi', 'l', .8, 'audio'], 'rpi-out': ['rpi', 'r', .25, 'out', 'l', .5, 'audio'],
    'rpi-host': ['rpi', 'r', .5, 'host', 'l', .5, 'audio'], 'gear-notes': ['gear', 'l', .3, 'rpi', 'r', .68, 'midi'],
    'gear-rpi': ['gear', 'l', .66, 'rpi', 'r', .84, 'audio'], 'o3-host': ['o3', 'r', .5, 'host', 'l', .25, 'midi'],
    'host-zero': ['host', 'l', .55, 'zero', 'r', .34, 'midi'], 'zero-host': ['zero', 'r', .66, 'host', 'l', .8, 'audio']
  };
  const chosen = () => ways.find(b => b.getAttribute('aria-pressed') === 'true');
  function wire() {
    const base = map.getBoundingClientRect(), tall = innerWidth <= 760, used = chosen().dataset.wires.split(' ');
    const at = (name, side, share) => { const r = node(name).getBoundingClientRect(); return [(side === 'l' ? r.left : r.right) - base.left, r.top + r.height * share - base.top]; };
    svg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);
    svg.innerHTML = used.map((key, n) => {
      const [from, side, share, to, side2, share2, kind] = wires[key];
      let d;
      if (tall) {
        const [x1, y1] = at(from, 'l', share), [x2, y2] = at(to, 'l', share2), x = 14 + n * 10;
        d = `M${x1} ${y1}H${x + 7}Q${x} ${y1} ${x} ${y1 + Math.sign(y2 - y1) * 7}V${y2 - Math.sign(y2 - y1) * 7}Q${x} ${y2} ${x + 7} ${y2}H${x2}`;
      } else {
        const [x1, y1] = at(from, side, share), [x2, y2] = at(to, side2, share2), m = Math.max(26, Math.abs(x2 - x1) / 2), out = s => s === 'l' ? -m : m;
        d = `M${x1} ${y1}C${x1 + out(side)} ${y1} ${x2 + out(side2)} ${y2} ${x2} ${y2}`;
      }
      return `<path class="${kind}" d="${d}"/>` + (kind === 'audio' ? `<path class="pulse" d="${d}"/>` : '');
    }).join('');
  }
  function connect(button) {
    for (const b of ways) b.setAttribute('aria-pressed', b === button);
    const used = button.dataset.wires.split(' ').flatMap(key => [wires[key][0], wires[key][3]]);
    for (const n of map.querySelectorAll('.node')) n.classList.toggle('off', !used.includes(n.dataset.n));
    if (button.dataset.host) $('host').textContent = button.dataset.host;
    wire();
  }
  for (const b of ways) b.onclick = () => connect(b);
  connect(chosen());
  new ResizeObserver(wire).observe(map);

  const film = $('family-film');
  if (film) cinema();
  function cinema() {
    // ---- The film. YouTube loads only when somebody plays it; the chapters jump to their place.
    const HOST = 'https://www.youtube-nocookie.com';
    const chapters = [[0, 'o3Chords', 'o3'], [14.4, 'zero-synth', 'zero'], [26.4, 'rpi-audio', 'rpi'], [36, 'All three together'], [50.4, 'What you can do'], [67.2, 'Each one by itself']];
    const list = $('chapters');
    let frame = null, ready = false;
    const tell = message => frame.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...message }), HOST);
    const command = (func, ...args) => tell({ event: 'command', func, args });
    const mark = time => {
      const now = chapters.findLastIndex(([start]) => time >= start - .05);
      list.querySelectorAll('button').forEach((b, i) => i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    };
    const run = time => {
      zero?.panic();                       // the film and the synth do not play over each other
      if (frame && ready) {
        if (time !== undefined) command('seekTo', time, true);
        command('playVideo');
        return;
      }
      frame?.remove();
      ready = false;
      frame = document.createElement('iframe');
      frame.title = film.dataset.title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';   // YouTube refuses to play without it
      frame.src = `${HOST}/embed/${film.dataset.video}?autoplay=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}&start=${Math.floor(time || 0)}`;
      frame.onload = () => tell({ event: 'listening' });
      film.replaceChildren(frame);
      mark(time || 0);
    };
    addEventListener('message', event => {
      if (event.origin !== HOST || event.source !== frame?.contentWindow) return;
      let news;
      try { news = JSON.parse(event.data); } catch { return; }
      ready = true;
      if (typeof news.info?.currentTime === 'number') mark(news.info.currentTime);
    });
    film.querySelector('.start').onclick = event => { event.preventDefault(); run(); frame.focus({ preventScroll: true }); };
    for (const [time, name, own] of chapters) {
      const item = document.createElement('li'), button = document.createElement('button'), whole = Math.floor(time);
      if (own) item.className = own;
      button.innerHTML = `<span>${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}</span>${name}`;
      button.onclick = () => run(time);
      item.append(button);
      list.append(item);
    }
    for (const link of document.querySelectorAll('[data-film]')) link.addEventListener('click', () => run());
  }
})();
