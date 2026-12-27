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
  let zero, loading, ready = false, held = -1, last = 0, struck = -1, timer;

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
        say.textContent = 'Hold a pad, or 1 to 7 on your keyboard. Pick another sound under the screen.';
      } catch (error) {
        power.disabled = false;
        loading = undefined;
        say.textContent = 'The synth could not start in this browser. The three projects below have pictures and videos.';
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
    if (struck >= 0 && struck !== held) release(struck);
    struck = i;
    sound(i);
    timer = setTimeout(() => { struck = -1; if (held !== i) release(i); }, 1100);
  }
  async function play(i) {
    pads.children[i].classList.add('on');
    held = last = i;
    if (ready) return sound(i);
    try { await start(); } catch { return pads.children[i].classList.remove('on'); }
    if (last !== i) return;
    if (held === i) sound(i); else strike(i);
  }
  function release(i) {
    if (!pads.children[i].classList.contains('on')) return;
    pads.children[i].classList.remove('on');
    if (held === i) held = -1;
    if (zero) for (const note of chords[i].slice(1)) if (held < 0 || !chords[held].includes(note)) zero.note(note, 0);
  }

  power.onclick = () => start().then(() => { if (held < 0) strike(last); }, () => {});
  quiet.onclick = () => zero?.panic();
  const typing = event => event.ctrlKey || event.metaKey || event.altKey || event.target.closest?.('input,select,textarea');
  addEventListener('keydown', event => {
    if (event.repeat || typing(event) || !(event.key >= '1' && event.key <= '7')) return;
    const box = $('together').getBoundingClientRect();
    if (zero || (box.top < innerHeight && box.bottom > 0)) play(event.key - 1);
  });
  addEventListener('keyup', event => { if (event.key >= '1' && event.key <= '7') release(event.key - 1); });
  addEventListener('blur', () => chords.forEach((_, i) => release(i)));

  // A picture on the screen before anything is loaded.
  if (window.Zero?.preview) Zero.draw(oled, Zero.preview, {on: '#fff', off: '#000'});
  else { const still = new Image(); still.onload = () => { const pen = oled.getContext('2d'); pen.imageSmoothingEnabled = false; pen.drawImage(still, 0, 0, oled.width, oled.height); }; still.src = 'art/oled-zero.png'; }

  // ---- The wires of the map, drawn between the boxes wherever the layout puts them.
  const map = $('map'), svg = map.querySelector('svg');
  const wires = [['o3', 'rpi', 'midi', -14], ['rpi', 'zero', 'midi', -14], ['zero', 'rpi', 'audio', 14], ['rpi', 'out', 'audio', 0], ['rpi', 'host', 'audio', 0], ['gear', 'rpi', 'audio', 0]];
  function wire() {
    const base = map.getBoundingClientRect(), tall = innerWidth <= 760;
    const box = name => { const r = map.querySelector(`[data-n=${name}]`).getBoundingClientRect(); return {l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top, y: (r.top + r.bottom) / 2 - base.top}; };
    const paths = wires.map(([from, to, kind, shift], n) => {
      const a = box(from), b = box(to);
      let d;
      if (tall) { const x = 3 + n * 7, at = (name, y) => y + (name === 'rpi' ? (n - 2.5) * 11 : shift / 2); d = `M${a.l} ${at(from, a.y)}H${x}V${at(to, b.y)}H${b.l}`; }
      else {
        const right = b.l > a.r - 1, x1 = right ? a.r : a.l, x2 = right ? b.l : b.r, y1 = a.y + shift, y2 = b.y + (b.y === a.y ? shift : Math.sign(a.y - b.y) * 26 + shift), m = (x1 + x2) / 2;
        d = `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`;
      }
      return `<path class="${kind}" d="${d}"/><path class="${kind} run" d="${d}"/>`;
    });
    svg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);
    svg.innerHTML = paths.join('');
  }
  new ResizeObserver(wire).observe(map);
})();
