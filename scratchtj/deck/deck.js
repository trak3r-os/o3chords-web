// The ScratchTJ you can play on its page. Drag the platter with a finger or the mouse; the fader cuts the record.
(() => {
  const deck = document.querySelector('.deck'), platter = deck.querySelector('.platter'), disc = deck.querySelector('.disc'), fader = deck.querySelector('.fader');
  const screen = deck.querySelector('canvas'), power = document.getElementById('power'), show = document.getElementById('show'), off = document.getElementById('off');
  const cues = [...deck.querySelectorAll('[data-cue]')], beatButton = deck.querySelector('[data-beat]');
  const TURN = 1.8, NAMES = ['FRESH', 'AHH', 'YEAH'], COLOURS = ['#4aa3ff', '#ffd23c', '#3ddc84'];
  let context, node, record, rate = 24000, at = 0, speed = 0, open = 1, hand = null, slide = null, on = false, beat = true, peaks = [], loading;
  const send = data => node?.port.postMessage(data);
  const used = () => document.dispatchEvent(new Event('o3-demo-used'));

  async function sound(url) { const data = await (await fetch(url)).arrayBuffer(); return new Int16Array(data, 44); }
  const load = () => loading ??= Promise.all([sound('deck/record.wav'), sound('deck/beat.wav')]).then(all => {
    const [r, b] = all.map(x => Float32Array.from(x, v => v / 32768));
    record = r;
    for (let i = 0; i < 540; i++) { let top = 0; for (let j = Math.floor(i * r.length / 540); j < (i + 1) * r.length / 540; j++) top = Math.max(top, Math.abs(r[j])); peaks.push(top); }
    return [r, b];
  }).catch(error => { loading = null; throw error; });                          // so that "Try again" does try again
  async function start() {
    context ??= new AudioContext({ latencyHint: 'interactive' });
    context.resume();                                                         // inside the tap, or iOS stays silent
    const byKey = power.matches(':focus-visible');
    power.disabled = true;
    try {
      const [r, b] = await load();
      if (!node) {
        await context.audioWorklet.addModule('deck/worklet.js');
        node = new AudioWorkletNode(context, 'deck', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { record: r, beat: b, rate } });
        node.port.onmessage = ({ data }) => { if (data.done) { show.setAttribute('aria-pressed', false); return; } ({ at, speed } = data); if (slide === null) open = data.open; };
        node.connect(context.destination);
      }
    } catch { power.disabled = false; power.textContent = 'It could not start. Try again'; return; }
    window.works?.hush(deck);
    on = true; deck.classList.add('on'); power.hidden = true; off.disabled = show.disabled = false; power.disabled = false;
    send({ power: true, beatOn: beat });
    if (byKey) platter.focus({ preventScroll: true });                        // the button has gone: keyboard users land on the platter
    used();
  }
  function stop() {
    if (!on) return;
    const byKey = off.matches(':focus-visible');
    on = false; deck.classList.remove('on'); power.hidden = false; if (byKey) power.focus({ preventScroll: true }); off.disabled = show.disabled = true; show.setAttribute('aria-pressed', false);
    send({ power: false, show: false, held: false });
    setTimeout(() => { if (!on) context.suspend(); }, 700);
  }
  power.onclick = start; off.onclick = stop;
  document.addEventListener('works-sound', event => { if (event.detail !== deck) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  // Half a megabyte of sound: fetched when somebody reaches for the deck, not with the page.
  for (const near of ['pointerenter', 'focusin']) deck.addEventListener(near, () => load().catch(() => {}), { once: true });
  show.onclick = () => { const go = show.getAttribute('aria-pressed') !== 'true'; show.setAttribute('aria-pressed', go); send({ show: go, held: false, open: 1 }); };
  const mine = () => { if (show.getAttribute('aria-pressed') === 'true') { show.setAttribute('aria-pressed', false); send({ show: false }); } };

  // ---- The hand on the platter
  const angle = event => { const box = platter.getBoundingClientRect(); return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2); };
  platter.onpointerdown = event => {
    if (!on || hand) return;
    event.preventDefault(); platter.setPointerCapture(event.pointerId); mine();
    hand = { id: event.pointerId, angle: angle(event), at };
    send({ held: true, to: at });
  };
  platter.onpointermove = event => {
    if (event.pointerId !== hand?.id) return;
    for (const e of event.getCoalescedEvents?.() ?? [event]) {
      const now = angle(e); let turn = now - hand.angle;
      if (turn > Math.PI) turn -= 2 * Math.PI; else if (turn < -Math.PI) turn += 2 * Math.PI;
      hand.angle = now; hand.at += turn / (2 * Math.PI) * TURN * rate;
    }
    send({ to: hand.at });
  };
  platter.onpointerup = platter.onpointercancel = event => { if (event.pointerId === hand?.id) { hand = null; send({ held: false }); } };
  platter.onkeydown = event => {
    const push = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!push || !on) return;
    event.preventDefault(); mine();
    if (!hand) { hand = { id: 'keys', at }; send({ held: true, to: at }); }
    hand.at += push * rate * .06; send({ to: hand.at });
    const seconds = ((hand.at / rate) % 5.4 + 5.4) % 5.4;                      // what a screen reader says
    platter.setAttribute('aria-valuenow', Math.round(seconds / 5.4 * 100)); platter.setAttribute('aria-valuetext', `${seconds.toFixed(1)} seconds into the record`);
  };
  platter.onkeyup = () => { if (hand?.id === 'keys') { hand = null; send({ held: false }); } };

  // ---- The fader: a sharp cut near its left end, as on the real one
  const cut = value => { open = Math.max(0, Math.min(1, value)); fader.setAttribute('aria-valuenow', Math.round(open * 100)); send({ open: open > .12 ? 1 : 0 }); };
  const drag = event => { const box = fader.getBoundingClientRect(); cut((event.clientX - box.left - box.width * .11) / (box.width * .78)); };
  fader.onpointerdown = event => { event.preventDefault(); mine(); slide = event.pointerId; fader.setPointerCapture(slide); drag(event); };
  fader.onpointermove = event => { if (event.pointerId === slide) drag(event); };
  fader.onpointerup = fader.onpointercancel = () => { slide = null; };
  fader.onkeydown = event => { const to = { ArrowLeft: 0, ArrowDown: 0, Home: 0, ArrowRight: 1, ArrowUp: 1, End: 1 }[event.key]; if (to !== undefined) { event.preventDefault(); mine(); cut(to); } };
  let keyCut = false;
  addEventListener('keydown', event => { if (event.key.toLowerCase() === 'x' && on && !event.repeat && !event.metaKey && !event.ctrlKey) { mine(); keyCut = true; cut(0); } });
  addEventListener('keyup', event => { if (event.key.toLowerCase() === 'x' && keyCut) { keyCut = false; cut(1); } });

  cues.forEach((cue, i) => cue.onclick = () => { if (!on) return; mine(); const to = i * TURN * rate; if (hand) hand.at = to; send({ at: to, held: Boolean(hand), open: 1 }); });
  beatButton.onclick = () => { beat = !beat; beatButton.setAttribute('aria-pressed', beat); send({ beatOn: beat }); };

  // ---- What moves: the disc, the fader and the little screen
  const g = screen.getContext('2d'), mono = '700 15px ui-monospace, Menlo, Consolas, monospace';
  let seen = true;
  new IntersectionObserver(entries => { seen = entries.at(-1).isIntersecting; }).observe(deck);
  function draw() {
    requestAnimationFrame(draw);
    if (!seen) return;
    const place = at / rate, total = 5.4, here = ((place % total) + total) % total;
    disc.style.transform = `rotate(${place / TURN * 360}deg)`;
    fader.style.setProperty('--at', open);
    g.fillStyle = '#05070a'; g.fillRect(0, 0, 240, 240);
    if (!on) return;
    g.font = mono; g.fillStyle = '#35e0ff'; g.fillText('SCRATCHTJ', 10, 22); g.fillStyle = '#7d8794'; g.fillText('DECK 2', 172, 22);
    g.fillStyle = hand ? '#ff5a3c' : '#e9edf2'; g.fillText(`${speed < 0 ? '-' : ' '}${Math.abs(speed).toFixed(2)}x`, 160, 52);
    g.fillStyle = '#7d8794'; g.fillText(here.toFixed(2) + 's', 166, 74);
    g.strokeStyle = hand ? '#ff5a3c' : '#35e0ff'; g.lineWidth = 3; g.beginPath(); g.arc(62, 74, 38, 0, 7); g.stroke();
    const a = place / TURN * 2 * Math.PI - Math.PI / 2; g.beginPath(); g.moveTo(62, 74); g.lineTo(62 + 36 * Math.cos(a), 74 + 36 * Math.sin(a)); g.stroke();
    for (let x = 0; x < 220; x++) {                                          // two seconds of the record around the needle
      const i = Math.floor((here + (x - 110) / 110) / total * 540), v = peaks[(i % 540 + 540) % 540] ?? 0;
      g.fillStyle = open > .12 ? '#3ddc84' : '#4b535e'; g.fillRect(10 + x, 160 - v * 32, 1, Math.max(1, v * 64));
    }
    g.fillStyle = '#fff'; g.fillRect(120, 124, 2, 72);
    NAMES.forEach((name, i) => { g.fillStyle = COLOURS[i]; g.fillText(name, 10 + i * 78, 226); });
  }
  draw();
})();
