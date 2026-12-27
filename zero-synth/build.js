// Ticks of the parts list (kept in this browser), copy buttons, and print.
(() => {
  const KEY = 'zero-synth-parts', boxes = [...document.querySelectorAll('[data-part]')], count = document.querySelector('#count');
  let have = {};
  try { have = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch {}
  const show = () => {
    const n = boxes.filter(b => b.checked).length;
    count.textContent = n ? `${n} of ${boxes.length} parts ticked` : `${boxes.length} parts to find`;
  };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(have)); } catch {} show(); };
  for (const b of boxes) {
    b.checked = !!have[b.dataset.part];
    b.addEventListener('change', () => { if (b.checked) have[b.dataset.part] = 1; else delete have[b.dataset.part]; keep(); });
  }
  document.querySelector('#clear').addEventListener('click', () => { have = {}; for (const b of boxes) b.checked = false; keep(); });
  show();

  const root = document.documentElement;
  document.querySelector('#print').addEventListener('click', () => { root.classList.add('only-parts'); print(); });
  let opened = [];
  addEventListener('beforeprint', () => { opened = [...document.querySelectorAll('details:not([open])')]; for (const d of opened) d.open = true; });
  addEventListener('afterprint', () => { root.classList.remove('only-parts'); for (const d of opened) d.open = false; });

  for (const s of document.querySelectorAll('.sh')) {
    const b = document.createElement('button');
    b.textContent = 'Copy'; b.type = 'button';
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(s.querySelector('code').textContent); b.textContent = 'Copied'; }
      catch { getSelection().selectAllChildren(s.querySelector('code')); b.textContent = 'Selected'; }
      setTimeout(() => { b.textContent = 'Copy'; }, 1600);
    });
    s.append(b);
  }
  // A link to the bench test or to a fix opens it.
  const reveal = () => { const d = location.hash && document.getElementById(location.hash.slice(1)); if (d?.tagName === 'DETAILS') d.open = true; };
  addEventListener('hashchange', reveal); reveal();
})();
