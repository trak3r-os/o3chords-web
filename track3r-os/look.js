// The three themes of track3r-os: the picture and the page change together, as Shift + Master does on the unit.
(() => {
  const buttons = [...document.querySelectorAll('[data-theme]')], picture = document.getElementById('theme');
  for (const button of buttons) button.onclick = () => {
    for (const b of buttons) b.setAttribute('aria-pressed', b === button);
    picture.src = `img/${button.dataset.theme}.webp`;
    picture.alt = `The Pattern screen of track3r-os in the ${button.textContent} theme`;
    document.documentElement.dataset.look = button.dataset.theme;
  };
})();
