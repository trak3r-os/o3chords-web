// Films start silently as soon as they are on screen. One tap anywhere on the
// picture turns on the sound and the full controls. It does not rewind: a jump
// back can hold Safari's player for several seconds, sound comes in at once.
// If a file gives no picture, a lighter one takes its place.
for (const video of document.querySelectorAll('.screen video')) {
  const screen = video.parentElement;
  const button = screen.querySelector('button');
  const cuts = {
    wide: {src: video.getAttribute('src'), poster: video.getAttribute('poster'), spare: video.dataset.spare},
    tall: {src: video.dataset.tall, poster: video.dataset.tallPoster, spare: video.dataset.tallSpare}
  };
  const choices = [...document.querySelectorAll(`.formats[data-for="${video.id}"] button`)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  let cut = cuts.wide, inView = false, withSound = false, timer = 0;

  // A refused start leaves the poster and the button in place.
  const run = () => video.play().catch(() => {});

  function preview() {
    if (withSound || calm) return;
    if (inView) run(); else video.pause();
  }
  function start() {
    withSound = true;
    button.hidden = true;
    video.controls = true;
    video.muted = false;
    run();
    video.focus({preventScroll: true});
  }
  function load(src) {
    const wasRunning = !video.paused, position = withSound ? video.currentTime : 0;
    clearTimeout(timer);
    video.src = src;
    if (position) video.currentTime = position;
    if (wasRunning) run();
  }
  function choose(name) {
    if (cut === cuts[name]) return;
    cut = cuts[name];
    video.classList.toggle('portrait', name === 'tall');
    video.poster = cut.poster;
    for (const choice of choices) choice.setAttribute('aria-pressed', choice.dataset.cut === name);
    screen.querySelector('.no-film')?.remove();
    load(cut.src);
  }
  function noPicture() {
    clearTimeout(timer);
    if (video.getAttribute('src') !== cut.spare) {
      load(cut.spare);
      if (withSound || inView && !calm) run();
      return;
    }
    if (screen.querySelector('.no-film')) return;
    const help = document.createElement('p');
    help.className = 'no-film';
    help.innerHTML = `This browser cannot show the film here. <a href="${cut.src}">Open the film on its own</a>`;
    button.hidden = true;
    screen.append(help);
  }

  video.addEventListener('error', noPicture);
  // Some players run the clock and the sound but never paint a frame.
  video.addEventListener('play', () => {
    clearTimeout(timer);
    if (!video.requestVideoFrameCallback) return;
    video.requestVideoFrameCallback(() => clearTimeout(timer));
    timer = setTimeout(() => { if (inView && !document.hidden && !video.paused) noPicture(); }, 8000);
  });
  video.addEventListener('pause', () => clearTimeout(timer));

  for (const choice of choices) choice.onclick = () => choose(choice.dataset.cut);
  if (choices.length) choices[0].parentElement.hidden = false;
  if (matchMedia('(max-width: 600px) and (orientation: portrait)').matches) choose('tall');

  video.controls = false;
  video.muted = true;
  button.hidden = false;
  screen.addEventListener('click', event => {
    if (!withSound && !event.target.closest('a')) start();
  });
  for (const link of document.querySelectorAll(`[data-film="${video.id}"]`)) link.addEventListener('click', start);
  new IntersectionObserver(entries => {
    inView = entries.at(-1).isIntersecting;
    preview();
  }, {threshold: .35}).observe(video);
}
