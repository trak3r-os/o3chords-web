// Pad assignments from esp-o3Chords a98d16e, progression_modes.cpp, after make_chords_distinct.
const maps = {
  "Major": [[0, "maj"], [2, "min"], [4, "min"], [5, "maj"], [7, "maj"], [9, "min"], [11, "dim"]],
  "Natural Minor": [[0, "min"], [2, "dim"], [3, "maj"], [5, "min"], [7, "min"], [8, "maj"], [10, "maj"]],
  "Harmonic Minor": [[0, "min"], [2, "dim"], [3, "aug"], [5, "min"], [7, "maj"], [8, "maj"], [11, "dim"]],
  "Dorian": [[0, "min"], [2, "min"], [3, "maj"], [5, "maj"], [7, "min"], [9, "dim"], [10, "maj"]],
  "Mixolydian": [[0, "maj"], [2, "min"], [4, "dim"], [5, "maj"], [7, "min"], [9, "min"], [10, "maj"]],
  "Sus2": [[0, "sus2"], [2, "sus2"], [4, "sus2"], [5, "sus2"], [7, "sus2"], [9, "sus2"], [11, "sus2"]],
  "Sevenths": [[0, "maj7"], [2, "min7"], [4, "min7"], [5, "maj7"], [7, "dom7"], [9, "min7"], [11, "half-dim7"]],
  "Salsa": [[0, "maj7"], [5, "dom7"], [7, "dom7"], [9, "min7"], [2, "min7"], [4, "dom7"], [11, "maj7"]],
  "Bossa Nova": [[0, "maj7"], [2, "min7"], [7, "dom7"], [4, "maj7"], [5, "maj7"], [9, "min7"], [11, "maj7"]],
  "Bachata": [[0, "maj"], [9, "min"], [2, "min"], [7, "dom7"], [4, "maj"], [5, "maj"], [11, "dom7"]],
  "Reggaeton": [[9, "min"], [5, "maj"], [0, "maj"], [7, "maj"], [2, "min"], [4, "maj"], [11, "dom7"]],
  "Jazz": [[2, "min7"], [7, "dom7"], [0, "maj7"], [9, "min7"], [4, "min7"], [5, "dom7"], [11, "maj9"]],
  "Neo Soul": [[0, "maj9"], [5, "maj7"], [2, "min9"], [7, "dom7"], [4, "min7"], [9, "min7"], [11, "min7"]],
  "Gospel": [[0, "maj7"], [2, "dom7"], [5, "maj7"], [4, "min7"], [7, "maj7"], [9, "min7"], [11, "dom7"]],
  "Lofi": [[2, "min9"], [7, "dom7"], [0, "maj7"], [9, "min7"], [4, "min9"], [5, "min7"], [11, "maj7"]],
  "Blues": [[0, "dom7"], [2, "dom7"], [5, "dom7"], [4, "dom7"], [7, "dom7"], [9, "dom7"], [11, "dom7"]],
  "Funk": [[0, "dom7"], [5, "dom7"], [2, "dom7"], [10, "dom7"], [4, "dom7"], [7, "dom7"], [9, "dom7"]],
  "R&B": [[0, "maj7"], [4, "min7"], [9, "min7"], [5, "maj7"], [2, "min9"], [7, "dom7"], [11, "maj7"]],
  "Pop": [[0, "maj"], [7, "maj"], [9, "min"], [5, "maj"], [2, "maj"], [4, "maj"], [11, "maj"]],
  "Trap": [[0, "min"], [8, "maj"], [10, "maj"], [2, "min"], [5, "min"], [-1, "maj"], [1, "maj"]],
  "Motown": [[0, "maj"], [5, "maj"], [9, "min"], [7, "maj"], [2, "maj"], [4, "min7"], [11, "dom7"]],
  "Flamenco": [[0, "min"], [10, "maj"], [8, "maj"], [7, "dom7"], [2, "min"], [-1, "maj"], [4, "dom7"]],
};
const es = document.documentElement.lang === 'es';
const $ = selector => document.querySelector(selector);
const menu = $('#menu');
function toggleMenu(open) {
  $('#navigation').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
$('#navigation').onclick = () => toggleMenu(false);

// Each row keeps the same index in the two language editions.
const parts = [...document.querySelectorAll('.bom-qty input')];
let saved = [];
try { saved = JSON.parse(localStorage.getItem('o3-parts-v1')) || []; } catch {}
function countParts() {
  const values = parts.map(box => box.checked);
  $('#count').textContent = values.filter(Boolean).length + ' / ' + values.length +
    (es ? ' reunidos' : ' collected');
  try { localStorage.setItem('o3-parts-v1', JSON.stringify(values)); } catch {}
}
parts.forEach((box, i) => {
  box.checked = Boolean(saved[i]);
  box.setAttribute('aria-label', box.closest('article').querySelector('h3').textContent);
  box.onchange = countParts;
});
$('#clear').onclick = () => {
  parts.forEach(box => box.checked = false);
  countParts();
};
countParts();

const root = $('#root'), scale = $('#scale'), mode = $('#mode'), inversion = $('#inv');
const keys = $('.keys'), display = $('.settings output');
const names = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const qualities = {
  maj:['',0,4,7], min:['m',0,3,7], dim:['°',0,3,6], aug:['+',0,4,8],
  maj7:['maj7',0,4,7,11], min7:['m7',0,3,7,10], dom7:['7',0,4,7,10],
  'half-dim7':['ø7',0,3,6,10], sus2:['sus2',0,2,7],
  maj9:['maj9',0,4,7,11,14], min9:['m9',0,3,7,10,14]
};
function pitch(n) {
  const pc = (n+120)%12;
  const sharps = [2,4,6,7,9,11].includes(+root.value);
  if (+root.value === 1 && pc === 6) return 'G♭';
  if (+root.value === 6 && pc === 5 && [0,6].includes(scale.selectedIndex)) return 'E♯';
  return sharps ? ({1:'C♯',3:'D♯',8:'G♯',10:'A♯'})[pc] || names[pc] : names[pc];
}
function chord(index) {
  const [offset,quality] = maps[scale.value][index];
  const base = 60 + Number(root.value) + offset;
  const [suffix, ...steps] = qualities[quality];
  const pitches = steps.map(n => base+n);
  for (let i=0; i<inversion.selectedIndex; i++) pitches.push(pitches.shift()+12);
  return {label:pitch(base)+suffix, pitches:pitches.sort((a,b)=>a-b)};
}

let context, bus, timer;
let sequenceTimer;
function stop() {
  clearTimeout(sequenceTimer);
  $('#score .hot')?.classList.remove('hot');
  silence();
}
function silence() {
  clearTimeout(timer);
  keys.querySelector('.active')?.classList.remove('active');
  display.textContent = '—';
  if (!bus) return;
  const previous = bus;
  previous.gain.setTargetAtTime(0, context.currentTime, .008);
  setTimeout(() => previous.disconnect(), 65);
  bus = null;
}
function play(i) {
  silence();
  audio.pause();
  if (!window.AudioContext) {
    display.textContent = es ? 'Audio no disponible' : 'Audio unavailable';
    return;
  }
  context ??= new AudioContext();
  context.resume().catch(() => { display.textContent = es ? 'Audio bloqueado' : 'Audio blocked'; });
  const {pitches} = chord(i);
  bus = context.createGain();
  bus.connect(context.destination);
  const start = context.currentTime + .015;
  const delay = +mode.value;
  const duration = delay > .1 ? .75 : 1.8;
  pitches.forEach((note, j) => {
    const t = start + j*delay;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(.14,t+.012);
    gain.gain.exponentialRampToValueAtTime(.045,t+.22);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    gain.connect(bus);
    const voice = context.createOscillator();
    voice.frequency.value = 440 * 2 ** ((note-69)/12);
    voice.type = 'triangle';
    voice.connect(gain);
    voice.start(t);
    voice.stop(t+duration);
  });
  keys.children[i].classList.add('active');
  display.textContent = pitches.map(pitch).join(' · ');
  timer = setTimeout(silence,1000*(duration+delay*(pitches.length-1)+.04));
}
function tune() {
  stop();
  keys.replaceChildren();
  maps[scale.value].forEach((_,i) => {
    const button = document.createElement('button');
    const key = document.createElement('small');
    key.textContent = i+1;
    button.append(key, chord(i).label);
    button.onclick = () => {stop(); play(i);};
    keys.append(button);
  });
  $('#score').replaceChildren(...phrase().pads.map(n => {
    const number = document.createElement('b');
    number.textContent = n;
    return number;
  }));
  $('#scaleInfo').textContent = tips[scale.selectedIndex][es ? 0 : 1];
}

// Fingerings refer to the hardware's physical keys, not harmonic degrees.
const tips = [
 ['Major · Escucha la tensión de V y el reposo al volver a I.', 'Major · Hear the tension on V resolve as you return to I.'],
 ['Natural Minor · Compara la quinta tecla menor con la de Harmonic Minor.', 'Natural Minor · Compare the minor chord on key 5 with Harmonic Minor.'],
 ['Harmonic Minor · La séptima elevada convierte V en mayor.', 'Harmonic Minor · A raised seventh gives you a major V.'],
 ['Dorian · Alterna i menor y IV mayor para oír la sexta natural.', 'Dorian · Alternate minor i and major IV to hear the natural sixth.'],
 ['Mixolydian · Ve de I a ♭VII y vuelve pasando por IV.', 'Mixolydian · Jump from I to ♭VII and return through IV.'],
 ['Sus2 · La segunda sustituye a la tercera en las siete teclas.', 'Sus2 · The second replaces the third on all seven keys.'],
 ['Sevenths · Escucha cómo la quinta tecla resuelve en la primera.', 'Sevenths · Hear the dominant on key 5 resolve to key 1.'],
 ['Salsa · Anticipa el segundo y el último ataque en los contratiempos.', 'Salsa · Anticipate the second and last attacks on the offbeats.'],
 ['Bossa Nova · Prueba Strum con las séptimas mayores de 1 y 5.', 'Bossa Nova · Try Strum on the major sevenths on keys 1 and 5.'],
 ['Bachata · Resalta el regreso de la dominante de 4 al acorde de 1.', 'Bachata · Accent the return from the dominant on 4 to key 1.'],
 ['Reggaeton · La primera tecla parte del relativo menor. Alterna ataques largos y cortos.', 'Reggaeton · Key 1 starts on the relative minor. Alternate long and short hits.'],
 ['Jazz · Las primeras tres teclas forman el II–V–I. Deja respirar la última.', 'Jazz · The first three keys give you a ii–V–I. Let the last one ring.'],
 ['Neo Soul · Escucha cómo las novenas de 1 y 3 abren el registro.', 'Neo Soul · Listen for the wider reach of the ninths on 1 and 3.'],
 ['Gospel · Alterna las séptimas mayores de 1 y 3 antes de la dominante.', 'Gospel · Alternate the major sevenths on keys 1 and 3 before the dominant.'],
 ['Lofi · Empieza con la novena menor en 1 y baja el tempo.', 'Lofi · Start on the minor ninth on 1 and bring the tempo down.'],
 ['Blues · Las siete teclas tienen séptima dominante. Prueba I, IV y V.', 'Blues · All seven keys use dominant sevenths. Try I, IV and V.'],
 ['Funk · Acentúa la séptima sobre el grado rebajado de la tecla 4.', 'Funk · Accent the seventh on the flattened degree on key 4.'],
 ['R&B · Termina con la novena menor de 5, dominante de 6 y vuelta a 1.', 'R&B · Close with a minor ninth on 5, the dominant on 6 and a return to 1.'],
 ['Pop · Toca I–V–vi–IV en las cuatro primeras teclas.', 'Pop · Play I–V–vi–IV on the first four keys.'],
 ['Trap · Contrasta la tónica menor con los grados ♭VI y ♭VII.', 'Trap · Contrast the minor tonic against ♭VI and ♭VII.'],
 ['Motown · Usa 1, 2, 3 y 4 para enlazar I–IV–vi–V.', 'Motown · Use 1, 2, 3 and 4 to connect I–IV–vi–V.'],
 ['Flamenco · Baja de i a ♭VII, ♭VI y V7 en cuatro pasos.', 'Flamenco · Descend from i to ♭VII, ♭VI and V7 in four steps.']
];
function phrase() {
  const pattern = ['1451','1451','1451','1414','1741','1451','2511','1232','1523','2341','1234',
    '123','1341','1371','1234','1351','1241','1561','1234','1231','1234','1234'][scale.selectedIndex];
  const beats = {Salsa:[1.5,.5,1,.5],Jazz:[2,2,4],'Bossa Nova':[1.5,2.5,1.5,2.5]}[scale.value];
  return {pads:[...pattern].map(Number), beats:beats || [2,2,2,2]};
}
$('#tempo').oninput = e => {$('#bpm').textContent = e.target.value+' BPM';};
$('#phrase').onclick = () => {
  stop();
  const {pads,beats} = phrase();
  function step(index) {
    $('#score .hot')?.classList.remove('hot');
    if (index === pads.length) return;
    $('#score').children[index].classList.add('hot');
    play(pads[index]-1);
    sequenceTimer = setTimeout(() => step(index+1), beats[index]*60000/$('#tempo').value);
  }
  step(0);
};
names.forEach((n,i)=>root.add(new Option(n,i)));
Object.keys(maps).forEach(n=>scale.add(new Option(n,n)));
for (const select of [root, scale, mode, inversion]) select.onchange=tune;
$('#stop').onclick = () => {stop();audio.pause();};
document.querySelectorAll('.load').forEach(link => link.onclick = () => {
  const [s,m] = link.dataset.preset.split(',').map(Number);
  root.selectedIndex = inversion.selectedIndex = 0;
  scale.selectedIndex = s;
  mode.selectedIndex = m;
  tune();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {stop();audio.pause();toggleMenu(false);}
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('select,input') || !/^[1-7]$/.test(e.key)) return;
  const rect = keys.getBoundingClientRect();
  if (rect.top < innerHeight && rect.bottom>0) {stop(); play(Number(e.key)-1);}
});
document.addEventListener('visibilitychange', () => {if (document.hidden) stop();});
tune();

// The player uses original short arrangements, distinct from the dry pads.
// Each column represents the average amplitude of a slice of the track.
const waves = [[126, 118, 81, 60, 19, 82, 112, 86, 37, 77, 58, 116, 115, 56, 86, 90, 82, 66, 53, 58, 118, 110, 41, 66, 32, 103, 94, 79, 67, 107, 93, 67, 39, 16, 122, 103, 71, 52, 60, 83, 93, 89, 42, 125, 100, 75, 61, 36, 94, 104, 47, 31, 80, 55, 103, 107, 65, 107, 125, 87, 81, 23, 62, 122, 99, 42, 77, 50, 117, 117, 75, 69, 92, 89, 76, 64, 47, 117, 118, 57, 56, 51, 89, 94, 94, 50, 120, 95, 80, 50, 16, 102, 110, 89, 42, 78, 77, 95, 94, 42, 115, 107, 83, 71, 54, 72, 116, 62, 23, 80, 49, 104, 107, 93, 76, 77, 60, 47, 33, 24, 17, 4, 1, 0], [117, 95, 57, 28, 16, 36, 58, 96, 99, 83, 56, 42, 49, 75, 81, 112, 94, 46, 46, 15, 70, 69, 100, 90, 61, 33, 8, 73, 70, 118, 111, 73, 31, 43, 44, 55, 77, 101, 91, 52, 36, 31, 95, 98, 111, 81, 42, 39, 14, 59, 64, 117, 105, 73, 42, 25, 71, 104, 119, 99, 77, 33, 24, 24, 62, 84, 106, 91, 72, 55, 40, 84, 63, 122, 99, 61, 62, 23, 65, 73, 105, 89, 81, 44, 13, 48, 83, 100, 118, 90, 41, 55, 41, 66, 62, 103, 97, 62, 45, 31, 86, 88, 123, 91, 50, 54, 26, 51, 75, 105, 111, 92, 53, 33, 50, 106, 102, 76, 56, 36, 24, 15, 6, 1], [123, 104, 82, 111, 91, 91, 98, 49, 22, 117, 109, 46, 59, 118, 118, 121, 108, 91, 85, 82, 113, 100, 47, 86, 118, 91, 26, 94, 70, 111, 97, 100, 116, 80, 107, 115, 74, 42, 99, 94, 35, 83, 83, 114, 95, 91, 88, 70, 70, 107, 86, 25, 103, 102, 68, 45, 113, 114, 117, 86, 103, 107, 75, 117, 74, 30, 74, 121, 89, 25, 113, 113, 125, 120, 102, 89, 87, 99, 109, 80, 42, 121, 117, 58, 60, 70, 104, 98, 88, 129, 107, 79, 124, 106, 41, 79, 101, 70, 30, 115, 87, 112, 98, 90, 82, 60, 101, 106, 57, 59, 109, 96, 38, 89, 101, 106, 65, 56, 38, 27, 19, 9, 1, 0]];
const tracks = ['Malecón 84', 'Luz de Ipanema', 'Calle del Sol'];
const audio = $('#audio'), seek = $('#seek'), listen = $('#listen');
let track = 0;
const time = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function progress() {
  const duration = audio.duration || 0;
  const ratio = duration ? audio.currentTime/duration : 0;
  seek.value = ratio*1000;
  $('#clock').textContent = time(audio.currentTime)+' / '+time(duration);
  [...$('#peaks').children].forEach((bar,i) => bar.classList.toggle('lit', i < ratio*waves[track].length));
}
function state() {
  const on = !audio.paused;
  $('.deck').classList.toggle('playing', on);
  $('#listen use').setAttribute('href',on ? '#pauseIcon' : '#playIcon');
  listen.setAttribute('aria-label', on ? (es?'Pausa':'Pause') : (es?'Reproducir':'Play track'));
}
function start() {
  stop();
  audio.play().catch(error => {
    if (error.name !== 'AbortError') $('#clock').textContent = es ? 'Error de audio' : 'Audio error';
  });
}
function loadTrack(n) {
  const resume = !audio.paused;
  track = (n+tracks.length)%tracks.length;
  audio.src = 'art/track'+track+'.mp3';
  $('#trackTitle').textContent = tracks[track];
  $('#counter').textContent = '0'+(track+1)+' — 03';
  $('#peaks').replaceChildren(...waves[track].map(value=>{
    const bar = document.createElement('i');
    bar.style.height = Math.min(100,Math.max(6,value))+'%';
    return bar;
  }));
  if (resume) start();
}
listen.onclick = () => audio.paused ? start() : audio.pause();
$('#prev').onclick = () => loadTrack(track-1);
$('#next').onclick = () => loadTrack(track+1);
audio.onplay = audio.onpause = state;
audio.onloadedmetadata = audio.ontimeupdate = progress;
audio.volume = .7;
$('#volume').oninput = e => audio.volume = e.target.value/100;
seek.oninput = () => { if (audio.duration) audio.currentTime = audio.duration*seek.value/1000; };
loadTrack(0);
