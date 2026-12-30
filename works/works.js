// Shared by the six pages of works.css: the strip, the film, the sounds, the list of screens and the copy buttons.
(() => {
  const all = (query, root = document) => [...root.querySelectorAll(query)];
  const strip = document.querySelector('.family ul'), here = strip?.querySelector('[aria-current]');
  if (here) strip.scrollLeft = here.offsetLeft - strip.clientWidth / 2 + here.offsetWidth / 2;

  // Only one thing sounds at a time: whoever starts says so, the others stop.
  const hush = who => document.dispatchEvent(new CustomEvent('works-sound', { detail: who }));
  window.works = { hush };

  // ---- Screens
  for (const browser of all('.browser')) {
    const tabs = all('[role=tab]', browser), panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
    const pick = (tab, focus) => {
      tabs.forEach((t, i) => { const on = t === tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; panels[i].hidden = !on; });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.onclick = () => pick(tab);
      tab.onkeydown = event => {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
        if (step) { event.preventDefault(); pick(tabs[(i + step + tabs.length) % tabs.length], true); }
      };
    });
    pick(tabs[0]);
  }

  // ---- Sounds
  for (const list of all('.tracks')) {
    const items = all('li', list), stamp = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    for (const item of items) {
      const sound = item.querySelector('audio'), button = item.querySelector('button'), clock = item.querySelector('time');
      const label = button.getAttribute('aria-label');
      button.onclick = () => { if (sound.paused) { hush(sound); sound.play(); } else sound.pause(); };
      const show = () => { item.classList.toggle('on', !sound.paused); button.setAttribute('aria-label', sound.paused ? label : label.replace('Play', 'Pause')); };
      sound.onplay = sound.onpause = show;
      sound.onended = () => { sound.currentTime = 0; show(); };
      sound.ontimeupdate = () => { item.style.setProperty('--p', sound.currentTime / sound.duration || 0); clock.textContent = stamp(sound.currentTime || +clock.dataset.length); };
      document.addEventListener('works-sound', event => { if (event.detail !== sound) sound.pause(); });
    }
  }

  // ---- The film: YouTube loads only when somebody plays it; the chapters jump to their place.
  for (const film of all('.player[data-video]')) {
    const HOST = 'https://www.youtube-nocookie.com', chapters = all('.chapters button', film.parentElement), clips = all('.clips button', film.parentElement);
    let frame, ready = false, video = film.dataset.video;
    const tell = message => frame.contentWindow.postMessage(JSON.stringify({ id: 1, channel: 'widget', ...message }), HOST);
    const command = (func, ...args) => tell({ event: 'command', func, args });
    const mark = time => {
      const now = chapters.findLastIndex(b => time >= +b.dataset.at - .05);
      chapters.forEach((b, i) => i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
    };
    const run = (time, manualClip = false) => {
      const manual = manualClip || film.hasAttribute('data-manual');
      hush(film);
      if (frame && ready) { if (time !== undefined) command('seekTo', time, true); command('playVideo'); return; }
      frame?.remove(); ready = false;
      frame = document.createElement('iframe');
      frame.title = film.dataset.title;
      frame.allow = (manual ? '' : 'autoplay; ') + 'encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.src = `${HOST}/embed/${video}?autoplay=${manual ? 0 : 1}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}&start=${Math.floor(time || 0)}`;
      frame.onload = () => tell({ event: 'listening' });
      film.replaceChildren(frame);
      mark(time || 0);
    };
    addEventListener('message', event => {
      if (event.origin !== HOST || event.source !== frame?.contentWindow) return;
      try { const news = JSON.parse(event.data); ready = true; if (typeof news.info?.currentTime === 'number') mark(news.info.currentTime); } catch { /* not for us */ }
    });
    document.addEventListener('works-sound', event => { if (event.detail !== film && frame && ready) command('pauseVideo'); });
    film.querySelector('.start').onclick = event => { event.preventDefault(); run(); frame.focus({ preventScroll: true }); };
    for (const button of chapters) button.onclick = () => run(+button.dataset.at);
    const choose = clip => { video = clip.dataset.video; film.dataset.title = clip.querySelector('b').textContent; clips.forEach(c => c === clip ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current')); };
    for (const clip of clips) clip.onclick = () => { choose(clip); ready = false; run(undefined, clip.hasAttribute('data-manual')); };
    for (const link of all(`[data-film="${film.id}"]`)) link.addEventListener('click', () => run());
  }

  // ---- Films kept on this site: silent loops play while they are seen, the others when somebody presses.
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const loop of all('video[data-loop]')) {
    new IntersectionObserver(entries => { if (entries.at(-1).isIntersecting && !calm) loop.play().catch(() => {}); else loop.pause(); }, { threshold: .25 }).observe(loop);
    loop.addEventListener('click', () => loop.paused ? loop.play() : loop.pause());
  }
  for (const box of all('.player:not([data-video])')) {
    const video = box.querySelector('video'), start = box.querySelector('.start');
    if (!video || !start) continue;
    start.onclick = event => { event.preventDefault(); hush(video); start.hidden = true; video.controls = true; video.play(); video.focus({ preventScroll: true }); };
    video.onplay = () => hush(video);
    document.addEventListener('works-sound', event => { if (event.detail !== video) video.pause(); });
    const chapters = all('.chapters button', box.parentElement);
    for (const button of chapters) button.onclick = () => { video.currentTime = +button.dataset.at; if (video.paused) start.click(); };
    video.ontimeupdate = () => { const now = chapters.findLastIndex(b => video.currentTime >= +b.dataset.at - .05); chapters.forEach((b, i) => i === now ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); };
  }

  // ---- Copy
  for (const box of all('.code')) {
    if (!navigator.clipboard) break;
    const button = document.createElement('button');
    button.textContent = 'Copy'; button.setAttribute('aria-live', 'polite');
    button.onclick = async () => { await navigator.clipboard.writeText(box.querySelector('pre').textContent.trim()); button.textContent = 'Copied'; setTimeout(() => button.textContent = 'Copy', 1500); };
    box.append(button);
  }
})();
