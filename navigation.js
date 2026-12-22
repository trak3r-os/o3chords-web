(() => {
  const menu = document.querySelector('#menu');
  const nav = document.querySelector('#navigation');
  const groups = nav.querySelectorAll('details');

  function closeGroups(except) {
    for (const group of groups) if (group !== except) group.open = false;
  }

  function toggle(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    if (!open) closeGroups();
  }

  menu.onclick = () => toggle(!nav.classList.contains('open'));
  nav.addEventListener('click', event => {
    if (event.target.closest('a')) toggle(false);
    else closeGroups(event.target.closest('details'));
  });
  function dismiss(event) {
    if (!nav.contains(event.target) && !menu.contains(event.target)) toggle(false);
    else closeGroups(event.target.closest('details'));
  }
  document.addEventListener('click', dismiss);
  document.addEventListener('focusin', dismiss);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const group = nav.querySelector('details[open]');
    if (group) {
      group.open = false;
      group.querySelector('summary').focus();
    } else if (nav.classList.contains('open')) {
      toggle(false);
      menu.focus();
    }
  });
  // The hamburger comes after the links in the desktop tab order.
  menu.addEventListener('keydown', event => {
    if (event.key === 'Tab' && !event.shiftKey && nav.classList.contains('open')) {
      event.preventDefault();
      nav.querySelector('a').focus();
    }
  });
  document.querySelector('.print-guide')?.addEventListener('click', () => window.print());
})();
