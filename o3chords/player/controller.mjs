import {boot} from './core.mjs';
import {connectMidi} from './midi.mjs';
import {monitor} from './monitor.mjs';

const panel = document.querySelector('#controller');
const find = selector => panel.querySelector(selector);
const start = find('#fw-start'), state = find('#fw-state'), text = find('#fw-text');
const screen = find('canvas').getContext('2d'), image = screen.createImageData(128, 64);
const audio = monitor(find('#fw-audio'));
const storageKey = 'o3.instrument.config.v5';
const decoder = new TextDecoder();
let fw, midi, last, drawn, saved, dirtyAt, timer, playing = false, measured = false;

function save() {
  if (!fw || fw.revision() === saved) return;
  try {
    const n = fw.save();
    if (!n) throw Error();
    localStorage.setItem(storageKey, btoa(String.fromCharCode(...new Uint8Array(fw.memory.buffer, fw.buffer(), n))));
  } catch { state.textContent = 'Settings unavailable. Changes last for this session.'; }
  saved = fw.revision();
}

function draw() {
  const pixels = new Uint8Array(fw.memory.buffer, fw.frame(), 1024);
  const foreground = [175,255,236,255], background = [20,22,27,255];
  for (let i = 0; i < 8192; i++) {
    const lit = pixels[(i & 127) + (i >> 10) * 128] & (1 << ((i >> 7) & 7));
    image.data.set(lit ? foreground : background, i * 4);
  }
  screen.putImageData(image, 0, 0);
  const summary = decoder.decode(new Uint8Array(fw.memory.buffer, fw.summary(), 256)).split('\0')[0];
  if (text.textContent !== summary) text.textContent = summary;
  if (fw.revision() !== saved) {
    dirtyAt ??= last;
    if (last - dirtyAt > 900) { save(); dirtyAt = null; }
  }
  updateLabels();
  drawn = last;
}

// The production scheduler emits timestamped messages, including events
// between two browser ticks. Both sinks follow the same firmware clock.
function tick() {
  if (!fw || document.hidden) return;
  const now = performance.now(), delta = Math.floor(now - last);
  if (delta > 250) { silence(); return; }
  last += delta;
  const clock = fw.advance(delta), n = fw.take();
  if (n > 4096) { silence(); return; }
  if (playing && n) {
    const events = new Uint32Array(fw.memory.buffer, fw.events(), n * 2);
    for (let i = 0; i < events.length && playing; i += 2) {
      const at = last + 6 + ((events[i] - clock) | 0);
      const word = events[i+1], type = word & 240, source = word & 15;
      const a = word >> 8 & 127, b = word >> 16 & 127;
      audio.send(type, source, a, b, at);
      midi.send(type, source, a, b, at);
      if (!measured && type === 144 && b) {
        measured = true;
        document.dispatchEvent(new Event('o3-demo-used'));
      }
    }
  }
  if (last - drawn >= 50) draw();
}

const held = new Map(), arrows = new Set();
const stick = find('#fw-stick'), knob = find('#fw-knob');
let stickId, dial;
function move(x, y) {
  const length = Math.max(1, Math.hypot(x, y));
  x /= length;
  y /= length;
  stick.firstElementChild.style.transform = 'translate(' + x*75 + '%, ' + -y*75 + '%)';
  fw.stick(x, y);
}
function silence() {
  if (!fw) return;
  playing = false;
  for (const i of new Set(held.values())) {
    pads[i].classList.remove('down');
    if (i !== 12 && i !== 13 && i !== 14) fw.pad(i, 0);
  }
  held.clear();
  arrows.clear();
  stickId = dial = null;
  move(0, 0);
  fw.panic();
  fw.take();
  audio.panic();
  midi?.panic();
  last = performance.now();
  save();
}
function gesture(e) {
  if (!fw || !e.isTrusted || document.hidden) return false;
  tick();
  playing = true;
  return true;
}

start.onclick = async e => {
  if (!e.isTrusted || start.disabled) return;
  start.disabled = true;
  audio.unlock();
  state.textContent = 'Loading o3Chords…';
  try {
    const response = await fetch(new URL('controller.wasm', import.meta.url));
    if (!response.ok) throw Error();
    fw = boot(await WebAssembly.compile(await response.arrayBuffer()));
    state.textContent = 'Hold 1–7 and move the stick with the arrows. Hold 0 to choose a preset.';
    try {
      const blob = localStorage.getItem(storageKey);
      if (blob) {
        const data = atob(blob);
        if (data.length > 1024) throw Error();
        new Uint8Array(fw.memory.buffer, fw.buffer(), data.length).set(Uint8Array.from(data, c => c.charCodeAt(0)));
        if (!fw.restore(data.length)) throw Error();
      }
    } catch { state.textContent = 'Saved settings unavailable. Using firmware defaults.'; }
    saved = fw.revision();
    fw.take();
    midi = connectMidi(find, silence);
    start.hidden = true;
    find('#fw-panic').disabled = false;
    find('.fw-body').hidden = find('#fw-midi').hidden = false;
    last = performance.now();
    draw();
    if (!document.hidden) timer = setInterval(tick, 4);
    panel.focus({preventScroll:true});
  } catch {
    fw = null;
    start.disabled = false;
    state.textContent = 'Could not load WebAssembly. Retry or use Quick practice below.';
  }
};

const layout = '123A456B789C*0#D';
const captions = ['I','II','III','Key +','IV','V','VI','Key −','VII','Inv −','Inv +','Oct +','Z · Back','Layer','X · Menu','Oct −'];
const presets = 'Lead Solo Harp Bass Morph Pulse Colors Discover Voicings Drone Bend Macro'.split(' ');
const pads = [...layout].map((key, i) => {
  const button = document.createElement('button');
  button.append(key, document.createElement('small'));
  button.lastElementChild.textContent = captions[i];
  find('.fw-grid').append(button);
  button.onpointerdown = e => {
    if (e.button || !gesture(e)) return;
    e.preventDefault();
    button.focus({preventScroll:true});
    button.setPointerCapture(e.pointerId);
    down(e.pointerId, i);
  };
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = e => {
    if (e.isTrusted) up(e.pointerId);
  };
  return button;
});
const compass = ['NW','Up','NE','Left','Center','Right','SW','Down','SE'];
function updateLabels() {
  const data = new Uint8Array(fw.memory.buffer, fw.pad_labels(), 58);
  const names = [...captions];
  if (data[56]) {
    names.splice(0, 12, ...presets);
    names[15] = 'Tap';
  } else {
    for (let i = 0; i < 9; ++i) {
      const slot = i + Math.floor(i / 3);
      if (data[57]) names[slot] = compass[i];
      else if (i < 7) names[slot] = decoder.decode(data.subarray(i*8, i*8+8)).split('\0')[0] || '–';
    }
  }
  names.forEach((name,i) => {
    const label = pads[i].lastElementChild;
    if (label.textContent !== name) label.textContent = name;
  });
}
function down(id, i) {
  if (held.has(id)) return;
  const first = ![...held.values()].includes(i);
  held.set(id, i);
  if (!first) return;
  pads[i].classList.add('down');
  fw.pad(i, 1);
  tick();
}
function up(id) {
  if (!held.has(id)) return;
  const i = held.get(id);
  held.delete(id);
  if ([...held.values()].includes(i)) return;
  tick();
  pads[i].classList.remove('down');
  fw.pad(i, 0);
  tick();
}
function direction() {
  if (stickId != null) return;
  move(arrows.has('ArrowRight') - arrows.has('ArrowLeft'), arrows.has('ArrowUp') - arrows.has('ArrowDown'));
}

panel.addEventListener('keydown', e => {
  if (!fw || !e.isTrusted || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'Escape') return silence();
  if (e.target.closest('select,input,textarea,[contenteditable]')) return;
  let key = e.key.toUpperCase();
  if (key === 'Z') key = '*';
  if (key === 'X') key = '#';
  let index = key.length === 1 ? layout.indexOf(key) : -1;
  if (['Enter',' '].includes(e.key)) {
    if (e.target.closest('button,summary,a') && !pads.includes(e.target)) return;
    index = pads.indexOf(e.target);
    if (index < 0 && e.key === ' ') return;
  }
  const arrow = e.key.startsWith('Arrow');
  if (!arrow && index < 0 && !['[',']','Enter','Backspace'].includes(e.key)) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.repeat && !['[',']'].includes(e.key) || !gesture(e)) return;
  if (index >= 0) down(e.code, index);
  else if (arrow) { arrows.add(e.key); direction(); }
  else if (e.key === 'Enter') fw.confirm();
  else if (e.key === 'Backspace') fw.back();
  else fw.turn(e.key === ']' ? 1 : -1);
});
addEventListener('keyup', e => {
  if (!e.isTrusted || !fw) return;
  up(e.code);
  if (arrows.delete(e.key)) { tick(); direction(); }
});

function drag(e) {
  const box = stick.getBoundingClientRect();
  move((e.clientX - box.left)*2/box.width - 1, 1 - (e.clientY - box.top)*2/box.height);
}
stick.onpointerdown = e => {
  if (e.button || stickId != null || !gesture(e)) return;
  stick.focus({preventScroll:true});
  stick.setPointerCapture(stickId = e.pointerId);
  drag(e);
};
stick.onpointermove = e => { if (e.isTrusted && stickId === e.pointerId) drag(e); };
stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = e => {
  if (e.isTrusted && stickId === e.pointerId) { tick(); stickId = null; direction(); }
};

knob.onpointerdown = e => {
  if (e.button || dial || !gesture(e)) return;
  knob.setPointerCapture(e.pointerId);
  dial = {id:e.pointerId, y:e.clientY, turned:false};
};
knob.onpointermove = e => {
  if (!e.isTrusted || dial?.id !== e.pointerId) return;
  const delta = Math.trunc((dial.y - e.clientY)/12);
  if (delta) {
    dial.y -= delta * 12;
    dial.turned = true;
    fw.turn(Math.sign(delta) * Math.min(10, Math.abs(delta)));
  }
};
knob.onpointerup = e => {
  if (!e.isTrusted || dial?.id !== e.pointerId) return;
  if (!dial.turned) fw.confirm();
  dial = null;
};
knob.onpointercancel = knob.onlostpointercapture = e => { if (dial?.id === e.pointerId) dial = null; };
knob.onclick = e => { if (!e.detail && gesture(e)) fw.confirm(); };
knob.onwheel = e => {
  if (e.ctrlKey || !e.deltaY || !panel.contains(document.activeElement) || !gesture(e)) return;
  e.preventDefault();
  fw.turn(-Math.sign(e.deltaY));
};
for (const button of panel.querySelectorAll('[data-action]')) button.onclick = e => {
  if (!gesture(e)) return;
  const action = button.dataset.action;
  if (action === 'confirm' || action === 'back') fw[action]();
  else fw.turn(action === 'more' ? 1 : -1);
};
find('#fw-panic').onclick = e => { if (e.isTrusted) silence(); };
panel.addEventListener('focusout', e => {
  if (!panel.contains(e.relatedTarget)) silence();
});
addEventListener('blur', silence);
addEventListener('pagehide', silence);
document.addEventListener('visibilitychange', () => {
  if (!fw) return;
  if (document.hidden) { clearInterval(timer); silence(); }
  else { clearInterval(timer); last = performance.now(); timer = setInterval(tick, 4); }
});
