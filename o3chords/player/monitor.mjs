// A simple local monitor for the controller's MIDI. The board has no synth.
export function monitor(button) {
  const voices = new Map(), bends = new Map();
  let ctx, enabled = true;
  function unlock() {
    if (!enabled) return;
    try {
      ctx ??= new AudioContext();
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch {
      button.textContent = 'Monitor unavailable';
      enabled = false;
      button.disabled = true;
    }
  }
  function end(key, at) {
    const v = voices.get(key);
    if (!v) return;
    v.gain.gain.setTargetAtTime(0, at, .008);
    v.osc.stop(at + .05);
    voices.delete(key);
  }
  function panic() {
    for (const key of voices.keys()) end(key, ctx.currentTime);
    bends.clear();
  }
  button.onclick = e => {
    if (!e.isTrusted) return;
    enabled = !enabled;
    button.textContent = enabled ? 'Monitor on' : 'Monitor off';
    button.setAttribute('aria-pressed', String(enabled));
    if (enabled) unlock();
    else panic();
  };
  function send(type, source, a, b, at) {
    if (!enabled || !ctx) return;
    const t = ctx.currentTime + Math.max(0, at - performance.now()) / 1000;
    const key = source * 128 + a;
    if (type === 0x90 && b) {
      end(key, t);
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 440 * 2 ** ((a - 69) / 12);
      osc.detune.value = bends.get(source) || 0;
      gain.gain.value = b / 127 * .085;
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      voices.set(key, {osc, gain, source});
    } else if (type === 0x80 || type === 0x90) end(key, t);
    else if (type === 0xe0) {
      const cents = ((a + 128 * b) / 8192 - 1) * 200;
      bends.set(source, cents);
      for (const v of voices.values()) if (v.source === source) v.osc.detune.setValueAtTime(cents, t);
    } else if (type === 0xb0 && (a === 120 || a === 123)) panic();
  }
  return {unlock, send, panic};
}
