// Consent belongs to this document, independently of analytics and media controls.
(() => {
  const id = document.currentScript.dataset.project;
  const toggle = document.getElementById('agent-toggle');
  const status = document.getElementById('agent-status');
  if (!toggle || !status || window.top !== window.self) return;
  let context;
  try {
    context = [document.modelContext, navigator.modelContext].find(c => typeof c?.registerTool === 'function');
  } catch { return; }
  if (!context || !AbortSignal.prototype.throwIfAborted) return;
  document.getElementById('agent-option').hidden = false;
  let session;
  function disable() {
    session?.abort();
    toggle.checked = false;
    status.textContent = '';
  }
  addEventListener('pagehide', disable);
  toggle.checked = false;
  toggle.onchange = async () => {
    if (!toggle.checked) return disable();
    session?.abort();
    session = new AbortController();
    const {signal} = session;
    status.textContent = 'Enabling tools…';
    try {
      const {register} = await import('./tools.js?v=2');
      signal.throwIfAborted();
      await register(context, signal, id, toggle.together);
      if (!signal.aborted) status.textContent = 'Tools enabled';
    } catch {
      if (signal.aborted) return;
      disable();
      status.textContent = 'Tools unavailable';
    }
  };
})();
