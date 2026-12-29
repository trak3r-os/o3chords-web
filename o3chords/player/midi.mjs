// Private to the instrument. No MIDI inputs, names, IDs or settings are published.
export function connectMidi(find, silence) {
  const link = find('#fw-link'), ports = find('#fw-port'), channels = find('#fw-channel');
  const status = text => { find('#fw-connection').textContent = text; };
  let access, permission, selected, output, generation = 0, channel = 0;
  const owners = new Map(), controls = new Map();
  let touched = false;
  for (let n = 1; n <= 16; n++) channels.add(new Option(n, n));
  if (!isSecureContext || !navigator.requestMIDIAccess) {
    link.disabled = true;
    status('Web MIDI unavailable. Use HTTPS and a compatible Chrome or Edge platform. Safari on iOS has no native Web MIDI. Local play still works.');
  } else status('MIDI off. Connect a USB or virtual MIDI output before enabling.');

  function panic() {
    // Cancel even future note-offs. A channel panic also covers notes whose
    // scheduled release has left our ledger but has not reached the wire.
    if (output && touched) {
      try { output.clear(); } catch {}
      const send = bytes => { try { output.send(bytes); } catch {} };
      for (const note of owners.keys()) send([0x80 | channel, note, 0]);
      send([0xe0 | channel, 0, 64]);
      send([0xb0 | channel, 123, 0]);
      send([0xb0 | channel, 120, 0]);
    }
    owners.clear();
    controls.clear();
    touched = false;
  }

  function release() {
    generation++;
    silence();
    const old = selected;
    output = selected = null;
    ports.value = '';
    if (old) old.close().catch(() => {});
  }

  function disable(reason) {
    if (access) access.onstatechange = null;
    if (permission) permission.onchange = null;
    access = permission = null;
    devices = [];
    release();
    ports.length = 1;
    ports.disabled = true;
    link.disabled = false;
    link.textContent = 'Enable MIDI OUT';
    status(reason);
  }

  let devices = [];
  function refresh() {
    devices = [...access.outputs.values()].filter(p => p.state === 'connected');
    if (selected && !devices.includes(selected)) {
      release();
      status('Disconnected. Check the receiver and select an output again.');
    }
    ports.length = 1;
    devices.forEach((p, i) => ports.add(new Option('Output ' + (i + 1), String(i), false, p === selected)));
    ports.disabled = !devices.length;
    if (output) ready();
    if (!selected && devices.length) status('Choose a dedicated output. Use the same channel on the receiver.');
    if (!devices.length) status('No connected MIDI outputs. Connect a port to continue.');
  }
  ports.options[0].value = '';
  link.onclick = async e => {
    if (!e.isTrusted) return;
    if (access) return disable('MIDI off.');
    link.disabled = true;
    const ticket = ++generation;
    try {
      const granted = await navigator.requestMIDIAccess({sysex: false});
      if (ticket !== generation) return;
      access = granted;
      access.onstatechange = refresh;
      refresh();
      link.textContent = 'Disable MIDI OUT';
      link.disabled = false;
      const watch = await navigator.permissions?.query({name: 'midi', sysex: false}).catch(() => null);
      if (access !== granted || !watch) return;
      permission = watch;
      watch.onchange = () => {
        if (watch.state !== 'granted') disable('MIDI permission lost. Check site permissions and the receiver.');
      };
      watch.onchange();
    } catch {
      if (ticket === generation) disable('MIDI unavailable or denied. Check site permissions and retry. Local play still works.');
    }
  };

  function ready() {
    status('Connected · Output ' + (devices.indexOf(output) + 1) + ' · channel ' + (channel + 1) + '. Click the instrument to play.');
  }
  ports.onchange = async e => {
    if (!e.isTrusted || !access) return;
    const port = ports.value === '' ? null : devices[Number(ports.value)];
    release();
    if (!port) return refresh();
    selected = port;
    ports.value = String(devices.indexOf(port));
    const ticket = generation;
    status('Opening output…');
    try {
      await port.open();
      if (ticket !== generation) return;
      if (port.state !== 'connected') throw Error();
      silence();
      output = port;
      ready();
    } catch {
      if (ticket === generation) disable('Cannot open output. Check the port and enable again.');
    }
  };
  channels.onchange = e => {
    const next = Number(channels.value) - 1;
    if (!e.isTrusted || !Number.isInteger(next) || next < 0 || next > 15) return;
    silence();
    channel = next;
    if (output) ready();
  };
  addEventListener('pagehide', () => {
    if (navigator.requestMIDIAccess && isSecureContext) disable('MIDI off.');
  });

  function send(type, source, a, b, at) {
    if (!output) return;
    if (output.state !== 'connected' || permission && permission.state !== 'granted')
      return disable('Output unavailable. Check the receiver before reconnecting.');
    // The engine ledger already resolves overlaps within a channel. Fold
    // independent CHORD and JOY channels onto exactly one authorized channel.
    if (type === 0x90 || type === 0x80) {
      const mask = owners.get(a) || 0, bit = 1 << source;
      if (type === 0x90 && b) {
        owners.set(a, mask | bit);
        if (mask) return;
      } else {
        if (!(mask & bit)) return;
        if (mask & ~bit) { owners.set(a, mask & ~bit); return; }
        owners.delete(a);
      }
    } else {
      if (type === 0xb0 && (a === 120 || a === 123)) return panic();
      if (!(type === 0xe0 || type === 0xd0 || type === 0xb0 && [1,11,74].includes(a))) return;
      const key = type === 0xb0 ? a : type;
      const value = a + 128 * b;
      if (controls.get(key) === value || !controls.has(key) && type === 0xe0 && value === 8192) return;
      controls.set(key, value);
    }
    try {
      touched = true;
      output.send(type === 0xd0 ? [type | channel, a] : [type | channel, a, b], at);
    } catch { disable('MIDI send failed. Check the receiver and enable again.'); }
  }
  return {panic, send};
}
