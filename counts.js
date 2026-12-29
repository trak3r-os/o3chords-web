// Dedicated o3Chords Web stream. Load gtag only after explicit consent.
(() => {
  const measurementId = 'G-WYL4QTXFE0';
  const page = document.currentScript.dataset.page;
  const key = 'o3.ga4.v1';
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
    <span hidden> · Allow Google Analytics cookies for visits, sources, countries and demo use?
      <button>Allow</button><button>Decline</button> <output></output>
    </span>`;
  document.body.append(host);
  if (!/^G-[A-Z0-9]{6,16}$/.test(measurementId) || window.top !== window.self || location.origin !== 'https://o3chords.com') return;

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

  const demos = new Map([['/', 'front'], ['/together/', 'together'], ['/o3chords/', 'o3chords'],
    ['/zero-synth/', 'zero_os'], ['/zero-synth/play.html', 'zero_os'], ['/rpi-audio/', 'rpi_audio'],
    ['/o3-303/', 'o3_303'], ['/o3-voc03er/', 'o3_voc03er'], ['/scratchtj/', 'scratchtj']]);
  let frame, tag, pending = false;
  function emit(name) {
    if (!tag || sent.has(name) || choice() !== 'yes') return;
    sent.add(name);
    tag('event', name, {send_to: measurementId});
  }

  function start() {
    if (frame || document.prerendering) return;
    // A disposable document keeps Google away from demo controls and raw URL parameters.
    const child = document.createElement('iframe');
    frame = child;
    child.hidden = true;
    child.referrerPolicy = 'no-referrer';
    child.src = '/tools/counts/frame.html';
    child.onload = () => {
      if (child !== frame || choice() !== 'yes' || !child.contentDocument?.getElementById('ga-frame')) return;
      const win = child.contentWindow;
      const doc = child.contentDocument;
      win.dataLayer = [];
      tag = win.gtag = function () { win.dataLayer.push(arguments); };
      const domain = source();
      tag('consent', 'default', {analytics_storage: 'granted', ad_storage: 'denied',
        ad_user_data: 'denied', ad_personalization: 'denied'});
      // Apply defaults before the tag can initialize automatic page measurement.
      const settings = {
        send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        cookie_domain: location.hostname, cookie_path: '/', cookie_expires: 60 * 60 * 24 * 90,
        cookie_update: false, page_location: location.origin + page, page_title: page,
        page_referrer: domain.includes('.') ? 'https://' + domain + '/' : ''
      };
      tag('set', settings);
      tag('js', new Date());
      tag('config', measurementId, settings);
      emit('page_view');
      if (pending) emit('demo_' + demos.get(page));
      const script = doc.createElement('script');
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
      doc.head.append(script);
    };
    root.append(child);
  }

  function stop() {
    pending = false;
    if (frame) {
      frame.contentWindow['ga-disable-' + measurementId] = true;
      frame.remove();
      frame = tag = null;
    }
    for (const name of ['_ga', '_ga_' + measurementId.slice(2)]) {
      document.cookie = name + '=; Max-Age=0; Path=/';
      document.cookie = name + '=; Max-Age=0; Path=/; Domain=' + location.hostname;
    }
  }

  function refresh() {
    const value = choice();
    allow.setAttribute('aria-pressed', value === 'yes');
    decline.setAttribute('aria-pressed', value === 'no');
    root.querySelector('output').textContent = value === 'yes' ? 'On' : 'Off';
    if (value === 'yes') start();
    else if (frame || value === 'no') stop();
  }
  function choose(value) {
    if (value === 'no') stop();
    try { localStorage.setItem(key, value); }
    catch { root.querySelector('output').textContent = 'Preference storage unavailable'; return; }
    refresh();
  }
  allow.onclick = () => choose('yes');
  decline.onclick = () => choose('no');
  addEventListener('storage', e => { if (!e.key || e.key === key) refresh(); });
  addEventListener('pageshow', refresh);
  document.addEventListener('prerenderingchange', refresh);
  document.addEventListener('o3-demo-used', () => {
    if (!frame || !demos.has(page) || pending || choice() !== 'yes') return;
    pending = true;
    emit('demo_' + demos.get(page));
  });
  refresh();
})();
