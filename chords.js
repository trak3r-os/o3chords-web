// The keyboard of the front page: every project is a note, every row of the page is a chord. Nothing is made or loaded until somebody plays.
(() => {
  const SEMI = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const hertz = name => 440 * 2 ** ((SEMI[name.slice(0, -1)] + 12 * (+name.slice(-1) + 1) - 69) / 12);
  const notes = { o3: 'C4', rpi: 'E4', zero: 'G4', os: 'F4', acid: 'A4', voice: 'C5', kit: 'B4', tj: 'D5', kubo: 'G5' };
  const rows = { c: ['o3', 'rpi', 'zero'], f: ['os', 'acid', 'voice'], g: ['kit', 'tj', 'kubo'] };
  const roots = { c: 'C3', f: 'F2', g: 'G2' };
  let context, out, room, playing = 0;

  // ---- Sound: a small voice for each project, made with the parts every browser has.
  function open() {
    if (context) return context;
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
    context = new (window.AudioContext || window.webkitAudioContext)();
    const press = new DynamicsCompressorNode(context, { threshold: -14, ratio: 5, attack: .004, release: .2 });
    out = new GainNode(context, { gain: .8 }); room = new GainNode(context, { gain: .2 });
    const length = context.sampleRate * 1.7 | 0, tail = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: context.sampleRate });
    for (const side of [0, 1]) { const data = tail.getChannelData(side); for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3; }
    out.connect(press).connect(context.destination);
    room.connect(new ConvolverNode(context, { buffer: tail })).connect(out);
    return context;
  }
  // level: [[seconds, gain]…]; the last one is the end of the note
  function shape(param, at, points) {
    param.setValueAtTime(Math.max(points[0][1], .0001), at + points[0][0]);
    for (const [time, value] of points.slice(1)) param.exponentialRampToValueAtTime(Math.max(value, .0001), at + time);
  }
  function wave(type, frequency, at, end, to, detune = 0) {
    const o = new OscillatorNode(context, { type, frequency, detune });
    o.connect(to); o.start(at); o.stop(at + end); return o;
  }
  function amp(at, points) { const g = new GainNode(context, { gain: 0 }); shape(g.gain, at, points); g.connect(out); g.connect(room); return g; }
  function bend(carrier, at, ratio, depth, points, frequency, end) {     // one oscillator moving the pitch of another
    const g = new GainNode(context, { gain: 0 }); shape(g.gain, at, points.map(([t, v]) => [t, v * depth])); g.connect(carrier.frequency);
    wave('sine', frequency * ratio, at, end, g);
  }
  const voices = {
    o3(f, at) {                                                          // two saws and a filter that closes
      const g = amp(at, [[0, .001], [.012, .17], [.5, .1], [1.5, .001]]), low = new BiquadFilterNode(context, { type: 'lowpass', Q: 1.2 });
      shape(low.frequency, at, [[0, 3200], [.6, 1100], [1.5, 500]]); low.connect(g);
      for (const d of [-7, 7]) wave('sawtooth', f, at, 1.55, low, d);
    },
    rpi(f, at) {                                                         // drawbars
      for (const [n, level] of [[.5, .1], [1, .13], [2, .07], [3, .045], [4, .02]]) wave('sine', f * n, at, 1.5, amp(at, [[0, .001], [.015, level], [1, level * .8], [1.45, .001]]));
    },
    zero(f, at) {                                                        // a struck tine
      const o = wave('sine', f, at, 1.8, amp(at, [[0, .001], [.004, .3], [.4, .13], [1.75, .001]]));
      bend(o, at, 1, f * 1.6, [[0, 1], [.5, .2], [1.7, .01]], f, 1.8); bend(o, at, 14, f * .9, [[0, 1], [.09, .01]], f, .2);
    },
    os(f, at) {                                                          // a chip: the octave first, then the note
      const o = wave('square', f * 2, at, 1.2, amp(at, [[0, .17], [.25, .12], [1.15, .001]]));
      for (let i = 0; i < 6; i++) o.frequency.setValueAtTime(f * [2, 1.5, 1][i % 3], at + i * .035);
      o.frequency.setValueAtTime(f, at + .21);
    },
    acid(f, at) {                                                        // a saw through a filter that sings
      const g = amp(at, [[0, .001], [.004, .2], [.7, .12], [1.3, .001]]), low = new BiquadFilterNode(context, { type: 'lowpass', Q: 17 });
      shape(low.frequency, at, [[0, 380], [.05, 3600], [.9, 420]]); low.connect(g); wave('sawtooth', f / 2, at, 1.35, low);
    },
    voice(f, at) {                                                       // a throat and the vowel "ah"
      const g = amp(at, [[0, .001], [.09, 2], [.9, 1.4], [1.5, .001]]), throat = new GainNode(context, { gain: .5 });
      for (const [frequency, Q, level] of [[730, 9, 1], [1150, 8, .8], [2500, 13, .3]]) throat.connect(new BiquadFilterNode(context, { type: 'bandpass', frequency, Q })).connect(new GainNode(context, { gain: level })).connect(g);
      const o = wave('sawtooth', f, at, 1.55, throat); bend(o, at + .25, 1, f * .006, [[0, .1], [.4, 1], [1.2, 1]], 5.4, 1.3);
    },
    kit(f, at) { wave('triangle', f, at, 1.1, amp(at, [[0, .001], [.003, .3], [.25, .11], [1.05, .001]])); },
    tj(f, at) {                                                          // the note under a hand on the record
      const g = amp(at, [[0, .001], [.02, .24], [.13, .2], [.15, .002], [.19, .002], [.21, .24], [1.2, .001]]), o = wave('triangle', f * .4, at, 1.25, g);
      o.frequency.exponentialRampToValueAtTime(f * 1.7, at + .12); o.frequency.exponentialRampToValueAtTime(f * .5, at + .2); o.frequency.exponentialRampToValueAtTime(f, at + .3);
    },
    kubo(f, at) {                                                        // a bell of glass
      for (const [n, level, end] of [[1, .15, 2.2], [2.76, .06, 1.3], [5.4, .03, .7]]) wave('sine', f * n, at, end, amp(at, [[0, .001], [.003, level], [end - .05, .001]]));
    }
  };

  // ---- Who plays what
  const lit = (who, on) => { for (const e of document.querySelectorAll(`[data-play="${who}"]`)) { e.classList.toggle('on', on); e.closest('.unit')?.classList.toggle('on', on); } };
  function flash(who, wait, length) {
    setTimeout(() => { lit(who, true); setTimeout(lit, length, who, false); }, wait);
  }
  function chord(names, at) {
    const mine = ++playing;
    names.forEach((name, i) => {
      const from = i * .95, long = i === names.length - 1;
      rows[name].forEach((who, n) => voices[who](hertz(notes[who]), at + from + n * .028));
      wave('sine', hertz(roots[name]), at + from, 1.5, amp(at + from, [[0, .001], [.02, .2], [long ? 1.4 : .85, .001]]));
      setTimeout(() => { if (mine === playing) for (const who of rows[name]) flash(who, 0, 620); }, from * 1000);
    });
  }
  const heard = document.getElementById('heard');
  function tell(who) {
    const unit = document.querySelector(`.unit.${who}`), link = unit.querySelector('h3 a'), a = document.createElement('a');
    a.href = link.getAttribute('href'); a.textContent = link.textContent;
    heard.replaceChildren(`${notes[who][0]} is `, a, `. ${unit.querySelector('.does').textContent}`);
  }
  // Phones let the sound out when the finger is lifted: what was asked for waits until then.
  let waiting;
  function sound(play) {
    open();
    const go = () => { if (waiting === play) { waiting = undefined; play(context.currentTime + .02); } };
    waiting = play;
    if (context.state === 'running') return go();
    context.resume().then(go, () => {});
  }
  for (const end of ['pointerup', 'touchend', 'click', 'keyup']) addEventListener(end, () => { if (waiting) context.resume().then(() => waiting && sound(waiting), () => {}); });

  function touch(button) {
    const who = button.dataset.play;
    if (who) { sound(at => voices[who](hertz(notes[who]), at)); flash(who, 0, 420); tell(who); }
    else { sound(at => voices.o3(hertz(button.dataset.note), at)); button.classList.add('on'); setTimeout(() => button.classList.remove('on'), 300); }
  }
  for (const button of document.querySelectorAll('[data-play],[data-note]')) {
    button.addEventListener('pointerdown', event => { if (event.button) return; button.releasePointerCapture?.(event.pointerId); touch(button); });
    button.addEventListener('pointerenter', event => { if (event.buttons === 1 && event.pointerType === 'mouse' && button.closest('.keys')) touch(button); });
    button.addEventListener('click', event => { if (!event.detail) touch(button); });       // from the keyboard or an agent
  }
  for (const button of document.querySelectorAll('[data-chord]')) button.addEventListener('click', () => sound(at => chord(button.dataset.chord.split(' '), at)));
  window.chords = { get context() { return context; }, get out() { return out; } };
})();
