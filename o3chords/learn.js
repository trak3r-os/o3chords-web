(() => {
  const viewer = document.querySelector('.viewer');
  const pages = Array.from(viewer.querySelectorAll('article'));
  const chooser = document.querySelector('#scene');
  const previous = document.querySelector('#backward');
  const next = document.querySelector('#forward');
  pages.forEach(({dataset}, i) => chooser.add(new Option((i+1)+' · '+dataset.name, i)));

  function show(index) {
    chooser.selectedIndex = index;
    pages.forEach((page, i) => page.hidden = index !== i);
    previous.disabled = !index;
    next.disabled = index === pages.length-1;
  }
  function select(index) {
    show(index);
    history.replaceState(null, '', '#' + pages[index].id);
  }
  function openLink() {
    const index = pages.findIndex(page => '#'+page.id === location.hash);
    if (index >= 0) {
      show(index);
      viewer.scrollIntoView({block:"start"});
    } else if (location.hash === '#screens') show(0);
  }
  viewer.classList.add('interactive');
  show(0);
  openLink();
  window.addEventListener('hashchange', openLink);
  // A fragment that targets a slide should keep its navigation in view.
  window.addEventListener('load', openLink, {once:true});
  previous.onclick = () => select(chooser.selectedIndex-1);
  next.onclick = () => select(chooser.selectedIndex+1);
  chooser.onchange = () => select(chooser.selectedIndex);

  const pads = [...document.querySelectorAll('.pads button')];
  const names = ['D · F · A · C', 'G · B · D · F', 'C · E · G · B'];
  const notes = [[62,65,69,72], [55,59,62,65], [60,64,67,71]];
  const output = document.querySelector('.song output');
  let context, timer, gain;
  function stop() {
    clearTimeout(timer);
    pads.forEach(button => button.classList.remove('lit'));
    output.textContent = 'Tap a chord to hear it';
    if (gain) {
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, .008);
      const old = gain;
      setTimeout(() => old.disconnect(), 80);
      gain = null;
    }
  }
  function strike(i, run) {
    stop();
    if (!window.AudioContext) {
      output.textContent = 'Audio unavailable';
      return;
    }
    // Otherwise an iPhone with its ring switch off plays nothing.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    context ??= new AudioContext();
    context.resume().catch(() => {output.textContent = 'Audio blocked';});
    const t = context.currentTime;
    const duration = [2,2,4][i] * 60 / 100;
    gain = context.createGain();
    gain.connect(context.destination);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(.13, t+.018);
    gain.gain.exponentialRampToValueAtTime(.023, t+duration-.06);
    gain.gain.linearRampToValueAtTime(0, t+duration);
    for (const note of notes[i]) {
      const voice = context.createOscillator();
      voice.type = 'triangle';
      voice.frequency.value = 440 * 2 ** ((note-69)/12);
      voice.connect(gain);
      voice.start(t);
      voice.stop(t+duration);
    }
    output.textContent = names[i];
    pads[i].classList.add('lit');
    timer = setTimeout(() => run && i<2 ? strike(i+1, true) : stop(), duration*1000);
  }
  pads.forEach((button, i) => button.onclick = () => strike(i, false));
  document.querySelector('#hear').onclick = () => strike(0, true);
  document.querySelector('#quiet').onclick = stop;
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') stop();
  });
  document.addEventListener('visibilitychange', () => {if (document.hidden) stop();});
})();
