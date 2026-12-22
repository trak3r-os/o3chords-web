const spanish = document.documentElement.lang === 'es';
const root = document.querySelector('#root');
const mode = document.querySelector('#mode');
const keys = document.querySelector('.keys');
const display = document.querySelector('output');
const notes = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
const intervals = [0, 2, 4, 5, 7, 9, 11];
const suffix = ['', 'm', 'm', '', '', 'm', '°'];
let context, bus, timer;

function pitch(degree) {
  return Number(root.value) + intervals[degree % 7] + 12 * Math.floor(degree / 7);
}

// Spell each degree with the appropriate letter for its major scale.
function noteName(note) {
  const pitchClass = note % 12;
  const tonic = Number(root.value);
  if (tonic === 6 && pitchClass === 5) return 'E♯';
  if ([2, 4, 6, 7, 9, 11].includes(tonic)) {
    return ({1:'C♯', 3:'D♯', 8:'G♯', 10:'A♯'})[pitchClass] ?? notes[pitchClass];
  }
  if (tonic === 1 && pitchClass === 6) return 'G♭';
  return notes[pitchClass];
}

function stop() {
  clearTimeout(timer);
  keys.querySelector('.active')?.classList.remove('active');
  display.textContent = '—';
  if (!bus) return;
  const previous = bus;
  previous.gain.setTargetAtTime(0, context.currentTime, 0.008);
  setTimeout(() => previous.disconnect(), 60);
  bus = null;
}

function play(degree) {
  stop();
  if (!window.AudioContext) {
    display.textContent = spanish ? 'Audio no disponible' : 'Audio unavailable';
    return;
  }
  context ??= new AudioContext();
  context.resume().catch(() => { display.textContent = spanish ? 'Audio bloqueado' : 'Audio blocked'; });
  bus = context.createGain();
  bus.connect(context.destination);
  const chord = [0, 2, 4].map(step => pitch(degree + step));
  const delay = Number(mode.value);
  const duration = delay > 0.1 ? 0.65 : 1.65;
  const start = context.currentTime + 0.01;
  chord.forEach((note, i) => {
    const t = start + i * delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    gain.connect(bus);
    const voice = context.createOscillator();
    voice.type = 'triangle';
    voice.frequency.value = 440 * 2 ** ((note - 21) / 12);
    voice.connect(gain);
    voice.start(t);
    voice.stop(t + duration);
  });
  const button = keys.children[degree];
  button.classList.add('active');
  display.textContent = chord.map(noteName).join(' · ');
  timer = setTimeout(stop, 1000 * (duration + 2 * delay + 0.02));
}

function tune() {
  stop();
  keys.replaceChildren();
  intervals.forEach((_, i) => {
    const button = document.createElement('button');
    const shortcut = document.createElement('small');
    shortcut.textContent = i + 1;
    button.append(shortcut, noteName(pitch(i)) + suffix[i]);
    button.onclick = () => play(i);
    keys.append(button);
  });
}
notes.forEach((name, i) => root.add(new Option(name + (spanish ? ' mayor' : ' major'), i)));
root.onchange = tune;
mode.onchange = stop;
document.querySelector('#stop').onclick = stop;
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') stop();
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
      event.target.matches('select') || !/^[1-7]$/.test(event.key)) return;
  const rect = keys.getBoundingClientRect();
  if (rect.top < innerHeight && rect.bottom > 0) play(Number(event.key) - 1);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
tune();
