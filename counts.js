// Empty until the dedicated collector has been provisioned and reviewed.
(() => {
  const endpoint = '';
  const page = document.currentScript.dataset.page;
  const key = 'o3.counts.v1';
  const visit = key + '.last';
  const sent = new Set();
  const host = document.createElement('div');
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = `
    <style>
      :host{display:block;background:#f1f3f5;color:#15181d;font:14px/1.5 system-ui;text-align:center;padding:12px}
      a,button{color:inherit}button{background:white;border:1px solid #777;border-radius:5px;font:inherit;padding:7px 13px;margin:4px;cursor:pointer}
      button[aria-pressed=true]{border-color:currentColor;font-weight:bold}
      @media print{:host{display:none}}
    </style>
    <a href="/privacy.html">Privacy</a>
    <span hidden> · Allow anonymous page, visit, source, country and demo counts via Cloudflare?
      <button>Allow</button><button>Decline</button> <output></output>
    </span>`;
  document.body.append(host);
  if (!endpoint || window.top !== window.self || location.origin !== 'https://o3chords.com') return;

  const [allow, decline] = root.querySelectorAll('button');
  root.querySelector('span').hidden = false;
  function choice() {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function source() {
    if (!document.referrer) return 'direct';
    const host = new URL(document.referrer).hostname;
    if (host === location.hostname) return 'internal';
    const domains = ['synthtopia.com', 'github.com', 'google.com', 'bing.com',
      'youtube.com', 'reddit.com', 'facebook.com', 'instagram.com', 'matrixsynth.com',
      'sonicstate.com', 'gearnews.com', 'modwiggler.com', 'lines.community', 't.co'];
    return domains.find(domain => host === domain || host.endsWith('.' + domain)) || 'other';
  }

  function count(event) {
    if (sent.has(event) || choice() !== 'yes' || document.prerendering) return;
    sent.add(event);
    const data = {page, event};
    if (event === 'view') {
      data.source = source();
      try {
        const last = Number(sessionStorage.getItem(visit));
        data.entry = Date.now() - last >= 1800000 || !['internal', 'direct'].includes(data.source);
        sessionStorage.setItem(visit, String(Date.now()));
      } catch { data.entry = false; }
    }
    fetch(endpoint, {method: 'POST', body: JSON.stringify(data), credentials: 'omit',
      referrerPolicy: 'no-referrer', redirect: 'error', keepalive: true}).catch(() => {});
  }

  function refresh() {
    const value = choice();
    allow.setAttribute('aria-pressed', value === 'yes');
    decline.setAttribute('aria-pressed', value === 'no');
    root.querySelector('output').textContent = value === 'yes' ? 'On' : 'Off';
    if (value === 'yes') count('view');
    else try { sessionStorage.removeItem(visit); } catch {}
  }
  function choose(value) {
    try { localStorage.setItem(key, value); }
    catch { root.querySelector('output').textContent = 'Preference storage unavailable'; return; }
    refresh();
  }
  allow.onclick = () => choose('yes');
  decline.onclick = () => choose('no');
  addEventListener('storage', e => { if (!e.key || e.key === key) refresh(); });
  addEventListener('pageshow', refresh);
  document.addEventListener('prerenderingchange', refresh);
  document.addEventListener('o3-demo-used', () => count('demo'));
  refresh();
})();
