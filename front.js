// The front page: the Tracker that plays, the film, and the prompts to copy. unit.js runs the machine itself.
(() => {
  const $ = id => document.getElementById(id);
  const hero = $('play'), go = $('go'), swaps = [...hero.querySelectorAll('.swap button')], machines = [...hero.querySelectorAll('.machine')];
  const now = () => machines.find(m => !m.hidden), first = m => m.querySelector('.tries [data-do]');
  function quiet() { for (const m of machines) { const off = m.querySelector('.unit-off'); if (!off.disabled) off.click(); } }

  // The render is 1400 by 910; the controls are laid out on it in those pixels and follow its size.
  const fit = new ResizeObserver(list => { for (const { target, contentRect } of list) target.style.setProperty('--fit', contentRect.width / 1400); });
  for (const device of hero.querySelectorAll('.device')) fit.observe(device);

  const has = c => now().querySelector('.unit').classList.contains(c);
  go.onclick = () => { if (has('on')) quiet(); else if (!has('loading')) first(now()).click(); };
  for (const button of swaps) button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const playing = !now().querySelector('.unit-off').disabled;
    quiet();
    for (const b of swaps) b.setAttribute('aria-pressed', b === button);
    for (const m of machines) { m.hidden = m.dataset.machine !== button.dataset.to; hero.classList.toggle(m.dataset.machine, !m.hidden); }
    name();
    if (playing) first(now()).click();
  };

  const name = () => { go.querySelector('span').textContent = has('on') ? 'Switch it off' : has('loading') ? 'Loading' : swaps.find(b => b.getAttribute('aria-pressed') === 'true').dataset.go; };

  // While it plays, the page takes the colour of the machine.
  const look = new MutationObserver(() => {
    const on = machines.some(m => m.querySelector('.unit').classList.contains('on'));
    document.documentElement.classList.toggle('playing', on);
    name();
    document.documentElement.style.setProperty('--now', on ? getComputedStyle(now()).getPropertyValue('--own') : '');
    document.documentElement.style.setProperty('--ink-now', on ? getComputedStyle(now()).getPropertyValue('--on') : '');
  });
  for (const m of machines) look.observe(m.querySelector('.unit'), { attributes: true, attributeFilter: ['class'] });

  for (const button of document.querySelectorAll('[data-copy]')) button.onclick = async () => {
    try { await navigator.clipboard.writeText(button.closest('li').querySelector('p').textContent); button.textContent = 'Copied'; }
    catch { button.textContent = 'Select the text to copy it'; }
    setTimeout(() => { button.textContent = 'Copy'; }, 2000);
  };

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
      quiet();                             // the film and the machine do not play over each other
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
