// The joystick of the demo. Classic script, loaded after demo.js, whose chords,
// clock and controls it shares. Directions are numbered clockwise from the top.
//
// What Morph makes of the seven chords of every scale, one letter per direction
// (a = the first outcome), and the hits of the Pulse rhythms in clock ticks:
// both printed by the firmware (app/morph.cpp, engine/pulse_player.cpp).
const outcomes = ['maj', 'maj7', 'maj9', 'sus4', 'sus2', 'min', 'dim', 'maj6', 'add9', 'min7', 'min9', 'min6', 'min11', 'dom7', 'dom9', 'half-dim7', 'dim7', 'aug', 'min-maj7', 'maj13', 'dom13'];
const morphs = [
  'bcdefghi jkdeaglm jkdeaglm bcdefghi nodefghi jkdeaglm pjddfqqr', // Major
  'jkdeaglm pjddfqqr bcdefghi jkdeaglm jkdeaglm bcdefghi nodefghi', // Natural Minor
  'skdeaglm pjddfqqf bcdeaghi jkdeaglm nodefghi bcdefghi qprrfqqr', // Harmonic Minor
  'jkdeaglm jkdeaglm bcdefghi nodefghi jkdeaglm pjddfqqr bcdefghi', // Dorian
  'nodefghi jkdeaglm pjddfqqr bcdefghi jkdeaglm jkdeaglm bcdefghi', // Mixolydian
  'bcdifghi jkdjaglm jkdjaglm bcdifghi nodifghi jkdjaglm pjddfqqr', // Sus2
  'ctdejqhi kmdenplf kmdenplf ctdejqhi oudejqhr kmdenplf qjddjqqr', // Sevenths
  'ctdejqhi oudejqhr oudejqhr kmdenplf kmdenplf oodejghr ccdejqhi', // Salsa
  'ctdejqhi kmdenplf oudejqhr ccdejghi ctdejqhi kmdenplf ccdejqhi', // Bossa Nova
  'bcdefghi jkdeaglm jkdeaglm oudejqhr nodefghi bcdefghi oodejqhr', // Bachata
  'jkdeaglm bcdefghi bcdefghi nodefghi jkdeaglm nodefghi oodejqhr', // Reggaeton
  'kmdenplf oudejqhr ctdejqhi kmdenplf kmdenplf oudejqhr btdekqhi', // Jazz
  'btdekqhi ctdejqhi jmdeoplf oudejqhr kmdenplf kmdenplf kmdenplf', // Neo Soul
  'ctdejqhi oudejqhr ctdejqhi kmdenplf ctdejqhi kmdenplf oodejqhr', // Gospel
  'jmdeoplf oudejqhr ctdejqhi kmdenplf jmdeoplf kmdenplf ccdejqhi', // Lofi
  'oudejqhr oudejghr oudejqhr oodejqhr oudejqhr oodejghr oodejqhr', // Blues
  'oudejqhr oudejqhr oudejghr oudejqhr oodejqhr oudejqhr oodejghr', // Funk
  'ctdejqhi kmdenplf kmdenplf ctdejqhi jmdeoplf oudejqhr ccdejqhi', // R&B
  'bcdefghi nodefghi jkdeaglm bcdefghi nodefghi nodefghi nodefghi', // Pop
  'jkdeaglm bcdefghi nodefghi jkdeaglm jkdeaglm bcdefghi bcdefghi', // Trap
  'bcdefghi bcdefghi jkdeaglm nodefghi nodefghi kmdenplf oodejqhr', // Motown
  'skdeaglm nodefghi bcdefghi oodejghr jkdeaglm nodefghi oodejghr', // Flamenco
];
const rhythms = [ // name, length, gate, [tick, accent in %]
  ['1/4', 24, 18, [[0, 100]]],
  ['1/8', 24, 9, [[0, 100], [12, 78]]],
  ['1/8T', 24, 6, [[0, 100], [8, 72], [16, 80]]],
  ['1/16', 24, 4, [[0, 100], [6, 66], [12, 82], [18, 66]]],
  ['Skank', 24, 6, [[12, 100]]],
  ['3-3-2', 48, 10, [[0, 100], [18, 88], [36, 94]]],
  ['1/8.', 72, 12, [[0, 100], [18, 84], [36, 92], [54, 84]]],
  ['Clave', 96, 9, [[0, 100], [18, 88], [36, 94], [60, 86], [72, 94]]],
];

// Lines played by the stick follow the scale; these styles have their own.
const melodies = {
  'Natural Minor': [0,2,3,5,7,8,10], Trap: [0,2,3,5,7,8,10],
  'Harmonic Minor': [0,2,3,5,7,8,11], Flamenco: [0,2,3,5,7,8,11],
  Dorian: [0,2,3,5,7,9,10],
  Mixolydian: [0,2,4,5,7,9,10], Funk: [0,2,4,5,7,9,10],
  Blues: [0,3,5,6,7,10]
};
const majorScale = [0,2,4,5,7,9,11];

const stick = (() => {
  const area = $('#pad'), knob = $('#knob'), scope = $('#scope'), now = $('#stickNow');
  const ways = [...area.querySelectorAll('button')];
  const presets = [...document.querySelectorAll('.presets button')];
  const latchButton = $('#latch'), style = $('#soloStyle');
  const help = {
    solo: 'Push and hold: the firmware’s own improviser plays over your chord. Left is calm, right is busy, up climbs, down falls. Change chords with 1–7 while it plays.',
    morph: 'Push to change the chord while it sounds. Notes that both chords share keep ringing. Let go and the written chord comes back.',
    pulse: 'Push to play the chord in rhythm. Clockwise from the top it gets faster, then syncopated. Change chords with 1–7 at any time.',
    harp: 'Drag up and down to strum across the strings. All of them are notes of your chord, over three octaves. Change it with 1–7 and they retune.'
  };
  let preset = 'solo', latch = false;
  let x = 0, y = 0, force = 0;
  let way = -1;             // the direction pushed right now
  let active = -1;          // the direction in force: pushed or latched
  let ignoring = false;     // a push that ended a latch does nothing more
  let pushed = false, pushedAt = 0, wasLatched = false;
  let soloing = false;
  let finger = null;        // the pointer on the stick
  const down = new Set();   // the keys that push it
  const touched = () => finger !== null || down.size > 0;

  // --- Sound ---------------------------------------------------------------
  // A held chord, note by note, so that shared notes ring on when it changes.
  const held = new Map();
  let level = 0, resting;
  function hold(pitches, at, volume) {
    clearTimeout(resting);
    level = volume;
    for (const [note, voice] of held) if (!pitches.includes(note)) {
      fade(voice, at);
      held.delete(note);
    }
    for (const note of pitches) if (!held.has(note)) {
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(context.destination);
      const tone = context.createOscillator();
      tone.type = 'triangle';
      tone.frequency.value = frequency(note);
      tone.connect(gain);
      tone.start(at);
      held.set(note, {gain, tone});
      swell(held.get(note), at);
    }
    draw();
  }
  function swell({gain}, at) {
    gain.gain.setTargetAtTime(level, at, .012);
    gain.gain.setTargetAtTime(level*.55, at+.09, .5);
  }
  function fade({gain, tone}, at, slope=.03) {
    gain.gain.cancelScheduledValues(at);
    gain.gain.setTargetAtTime(0, at, slope);
    tone.stop(at+slope*8);
    tone.onended = () => gain.disconnect();
  }
  function letGo(at, slope) {
    clearTimeout(resting);
    for (const voice of held.values()) fade(voice, at, slope);
    held.clear();
  }
  const struck = new Set();
  function strike(pitches, at, length, volume, keep=.45, slope=.12) {
    for (const note of pitches) {
      const gain = context.createGain();
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at+.006);
      gain.gain.setTargetAtTime(volume*keep, at+.01, slope);
      gain.connect(context.destination);
      const tone = context.createOscillator();
      tone.type = 'triangle';
      tone.frequency.value = frequency(note);
      tone.connect(gain);
      tone.start(at);
      const voice = {gain, tone};
      gain.gain.setTargetAtTime(0, at+length, .018);
      tone.stop(at+length+.15);
      tone.onended = () => {gain.disconnect(); struck.delete(voice);};
      struck.add(voice);
    }
  }
  let singer;
  function sing(note, at, length, velocity) {
    if (singer) fade(singer, at+.012, .01);  // one voice
    const gain = context.createGain();
    gain.gain.value = 0;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(.17*(velocity/127)**1.4, at+.01);
    gain.gain.setTargetAtTime(.1*(velocity/127)**1.4, at+.03, .2);
    const filter = context.createBiquadFilter();
    filter.frequency.value = 900+velocity*22;
    filter.connect(gain);
    gain.connect(context.destination);
    const tone = context.createOscillator();
    tone.type = 'sawtooth';
    tone.frequency.value = frequency(note);
    tone.connect(filter);
    tone.start(at);
    singer = {gain, tone};
    const own = singer;
    setTimeout(() => {if (singer === own) {fade(own, at+length, .02); singer = null;}},
      Math.max(0, (at+length-context.currentTime)*1000-30));
  }
  function hush() {
    if (!context) return;
    const at = context.currentTime;
    letGo(at);
    if (singer) fade(singer, at, .01);
    singer = null;
    for (const voice of struck) fade(voice, at, .01);
    struck.clear();
  }

  // --- Solo: src/engine/solo_player.cpp, compiled to WebAssembly --------------
  let player, missing = false, wait = 0, ending = false;
  if (window.WebAssembly) fetch('../art/solo.wasm')
    .then(reply => reply.ok ? reply.arrayBuffer() : Promise.reject(reply.status))
    .then(code => WebAssembly.instantiate(code))
    .then(({instance}) => {instance.exports._initialize(); player = instance.exports;})
    .catch(() => {missing = true;});
  else missing = true;
  function setHarmony() {
    const [offset, quality] = maps[scale.value][current];
    const base = Number(root.value)+offset;
    const chordNotes = [...new Set(qualities[quality].slice(1).map(n => (base+n+120)%12))];
    const scaleNotes = (melodies[scale.value] || majorScale).map(n => (n+Number(root.value))%12);
    new Uint8Array(player.memory.buffer, player.chordNotes(), 8).set(chordNotes);
    new Uint8Array(player.memory.buffer, player.scaleNotes(), 12).set(scaleNotes);
    player.setHarmony(chordNotes.length, scaleNotes.length);
  }
  const trail = [];         // the melody in sixteenths, 0 where it rests
  let ringing = 0, rest = 0;  // the last note and the ticks it has left
  function solo(tick, time) {
    if (tick%96 === 0) for (const voice of held.values()) swell(voice, time);
    if (wait-- > 0) return;
    const step = ending ? player.finish : player.next;
    const result = step(x, y, force, style.selectedIndex, tick%96);
    const [ticks, note, velocity, gate] = new Uint16Array(player.memory.buffer, result, 4);
    wait = ticks-1;
    const length = ticks*clock.length();
    if (note) sing(note, time, length*gate/100, velocity);
    clock.at(time, () => {
      if (note) now.textContent = chord(current).label+' · '+pitch(note)+(Math.floor(note/12)-1);
      if (note) [ringing, rest] = [note, ticks*gate/100];
      for (let i=0; i<ticks; i+=6, rest-=6) trail.push(rest > 0 ? ringing : 0);
      trail.splice(0, trail.length-40);
      draw();
    });
    if (ending) {
      clock.leave(solo);
      ending = false;
      letGo(time+(note ? length : 0), .12);
    }
  }
  function startSolo() {
    if (!player) {
      now.textContent = missing ? 'The soloist did not load. Try Morph or Pulse.' : 'Loading the soloist…';
      return;
    }
    soloing = true;
    if (ending) {ending = false; return;}   // pushed again before the last note
    trail.length = rest = 0;
    player.start(Math.random()*2**32>>>0);
    setHarmony();
    wait = clock.parts.size ? (6-clock.tick%6)%6 : 0;
    hold(chord(current).pitches, context.currentTime+.02, .055);
    clock.join(solo);
  }
  function stopSolo() {
    if (soloing) ending = true;
    soloing = false;
  }

  // --- Morph and Pulse --------------------------------------------------------
  const morphed = direction => outcomes[morphs[scale.selectedIndex].split(' ')[current].charCodeAt(direction)-97];
  function pulse(tick, time) {
    const [, length, gate, hits] = rhythms[active];
    const hit = hits.find(([at]) => at === tick%length);
    if (hit) strike(chord(current).pitches, time, gate*clock.length(), .13*(.5+.5*force)*hit[1]/100);
  }
  function apply(direction, at=context.currentTime+.01) {
    const before = active;
    active = direction;
    if (preset === 'pulse') {
      if (active < 0) clock.leave(pulse);
      else if (before < 0) {clock.join(pulse); animate();}
    } else if (active >= 0) {
      cut(at);
      hold(chord(current, morphed(active)).pitches, at, .1);
    } else if (before >= 0) {
      hold(chord(current).pitches, at, .1);
      resting = setTimeout(() => letGo(context.currentTime, .25), 700);
    }
    describe();
  }

  // --- Harp: harp_strings() and move_hand() of src/app/joy_live.cpp ------------
  let hand = -1, handAt = 0, plucked = 0;   // string under the stick, last move, next pluck
  const rings = new Map();                  // note -> when it was plucked
  function strings() {
    const [offset, quality] = maps[scale.value][current];
    const key = Number(root.value);
    const tones = new Set(qualities[quality].slice(1).map(n => (key+offset+n+120)%12));
    tones.add((key+offset+120)%12);
    const low = 60+Math.floor(key/2)+(tones.size >= 5 ? 12 : 0);
    const notes = [];
    for (let note=low; note<=120 && notes.length<12 && (note<=low+36 || notes.length<10); note++)
      if (tones.has(note%12)) notes.push(note);
    return notes;
  }
  function under(count) {
    const spot = Math.min(count-.001, Math.max(0, (y/.94*.5+.5)*count));
    const index = Math.floor(spot);
    if (hand >= 0 && index > hand && spot < hand+1.2) return hand;
    if (hand >= 0 && index < hand && spot > hand-.2) return hand;
    return index;
  }
  function sweep() {
    const notes = strings(), target = under(notes.length);
    const at = context.currentTime, elapsed = at-handAt;
    handAt = at;
    if (target === hand) return;
    // The hand comes down in the middle, where the stick rests.
    const from = hand >= 0 ? hand+Math.sign(target-hand)
      : target >= notes.length>>1 ? notes.length>>1 : notes.length-1>>1;
    const step = target >= from ? 1 : -1, crossed = Math.abs(target-from)+1;
    const gap = hand < 0 ? .009 : Math.min(.014, Math.max(.004, elapsed/crossed));
    const volume = .04+.03*Math.min(1, crossed/Math.max(.01, elapsed)/60);
    plucked = Math.max(plucked, at+.005);
    for (let i=from; ; i+=step) {
      strike([notes[i]], plucked, .9, volume, 0, .28);
      rings.set(notes[i], plucked);
      plucked += gap;
      if (i === target) break;
    }
    hand = target;
    const note = notes[target];
    now.textContent = chord(current).label+' · '+pitch(note)+(Math.floor(note/12)-1);
    animate();
  }

  // --- The stick --------------------------------------------------------------
  // Up is positive y. The knob stays inside its ring, the push reaches 1 there.
  function move(nx, ny) {
    const distance = Math.hypot(nx, ny);
    const reach = Math.max(1, distance);
    x = nx/reach;
    y = ny/reach;
    knob.style.transform = `translate(${x*100}%, ${-y*100}%)`;
    const push = Math.min(1, distance);
    // The hand stays on the strings until it is lifted, across the middle too.
    const [from, to] = preset === 'solo' ? [.3, .2] : preset === 'harp' ? [.2, touched() ? -1 : .2] : [.55, .42];
    const was = pushed;
    pushed = push > (was ? to : from);
    if (pushed) force = Math.min(1, Math.max(0, (push-.5)/.45));
    if (pushed && !was) {
      if (!ready()) {pushed = false; return;}
      film.pause();
      audio.pause();
      pushedAt = performance.now();
      wasLatched = preset === 'solo' ? soloing : active >= 0;
    }
    if (preset === 'harp') {
      if (pushed) sweep();
      else hand = -1;
      draw();
      return;
    }
    if (preset === 'solo') {
      if (pushed && !was && !soloing) {cut(context.currentTime); startSolo();}
      if (!pushed && was) {
        const flick = performance.now()-pushedAt < 250;
        if (!latch || (wasLatched && flick)) stopSolo();
      }
      if (!pushed) x = y = 0;
      light(pushed ? Math.round(Math.atan2(x, y)/(Math.PI/2)+4)%4*2 : -1);
      return;
    }
    const last = way;
    way = pushed ? Math.round(Math.atan2(x, y)/(Math.PI/4)+8)%8 : -1;
    if (way === last) return;
    if (way < 0) {
      ignoring = false;
      if (!latch && active >= 0) apply(-1);
    } else if (ignoring) {
      return;
    } else if (latch && last < 0 && way === active) {
      ignoring = true;      // the same direction again ends it
      apply(-1);
    } else if (preset === 'pulse' && active < 0) {
      cut(context.currentTime);
      apply(way);
    } else apply(way);
    light(active);
  }
  function light(direction) {
    ways.forEach((button, i) => button.classList.toggle('lit', i === direction));
  }

  function describe() {
    ways.forEach((button, i) => {
      button.hidden = preset === 'solo' && i%2 === 1 || preset === 'harp' && i%4 > 0;
      const words = preset === 'solo' ? ['High','','Busy','','Low','','Calm',''][i]
        : preset === 'harp' ? ['High','','','','Low','','',''][i]
        : preset === 'pulse' ? rhythms[i][0]
        : qualities[morphed(i)][0].replace('°', 'dim') || 'maj';
      if (button.textContent !== words) button.textContent = words;
    });
    if (preset === 'morph') {
      const to = chord(current, active >= 0 ? morphed(active) : undefined);
      now.textContent = (active >= 0 ? chord(current).label+' → ' : '')+to.label+' · '+to.pitches.map(pitch).join(' ');
    } else if (preset === 'pulse') {
      now.textContent = chord(current).label+(active >= 0 ? ' · '+rhythms[active][0] : '');
    } else if (!soloing) now.textContent = chord(current).label;
    draw();
  }

  // --- The little screen, 128 dots wide like the real one -----------------------
  const ink = scope.getContext('2d');
  function draw() {
    ink.clearRect(0, 0, 128, 40);
    ink.fillStyle = '#d2ebff';
    if (preset === 'solo') {
      let last = 0;
      trail.forEach((note, i) => {
        const height = Math.round(38-(Math.min(100, Math.max(58, note))-58)*.86);
        if (note) ink.fillRect(i*3, height, 3, 1);
        if (note && last && last !== height) ink.fillRect(i*3, Math.min(last, height), 1, Math.abs(last-height)+1);
        last = note ? height : 0;
      });
      if (last) ink.fillRect(trail.length*3-1, last-1, 3, 3);
      if (!trail.length) for (let i=2; i<128; i+=4) ink.fillRect(i, 20, 1, 1);
    } else if (preset === 'pulse') {
      for (let i=0; i<128; i+=4) ink.fillRect(i, 37, i%32 ? 1 : 3, 1);
      if (active < 0) return;
      const [, length, gate, hits] = rhythms[active];
      for (let bar=0; bar<96; bar+=length) for (const [tick, accent] of hits) {
        if (bar+tick >= 96) continue;
        const height = Math.round(accent*.28);
        ink.fillRect(Math.round((bar+tick)*4/3), 34-height, Math.max(3, Math.round(gate*4/3)-1), height);
      }
      ink.fillRect(Math.round(clock.position()%96*4/3), 0, 1, 40);
    } else if (preset === 'harp') {
      const time = context?.currentTime ?? 0;
      strings().forEach((note, i) => {
        const line = 37-i*3, since = time-(rings.get(note) ?? -9), rung = since >= 0 && since < .9;
        for (let dot=10; dot<128; dot+=rung ? 1 : 2) {
          const sway = rung ? Math.round(Math.sin(dot*.55+since*40)*(1-since/.9)*1.4) : 0;
          ink.fillRect(dot, line+sway, 1, 1);
        }
        if (i === hand) ink.fillRect(1, line-1, 5, 3);
      });
    } else {
      // Two bars of a keyboard from A3 up; the notes that sound are marked.
      const lit = active >= 0 ? chord(current, morphed(active)).pitches : chord(current).pitches;
      const white = [0,2,4,5,7,9,11];
      for (let note=57, spot=0; spot<25; note++) {
        const black = !white.includes(note%12);
        const left = spot*5+1;
        if (!black) {
          ink.fillRect(left, 12, 4, 28);
          spot++;
        }
        if (lit.includes(note)) ink.fillRect(black ? left-2 : left, black ? 4 : 6, 4, 4);
      }
      for (let note=57, spot=0; spot<25; note++) {
        if (white.includes(note%12)) spot++;
        else ink.clearRect(spot*5-1, 12, 3, 16);
      }
    }
  }
  let frame = 0;
  function animate() {      // the marker of Pulse, the strings of Harp
    cancelAnimationFrame(frame);
    draw();
    const moving = preset === 'pulse' ? active >= 0
      : preset === 'harp' && [...rings.values()].some(at => context.currentTime-at < .95);
    if (moving) frame = requestAnimationFrame(animate);
  }

  // --- Hands ------------------------------------------------------------------
  function point(event) {
    const ring = $('#ring').getBoundingClientRect();
    move((event.clientX-ring.left-ring.width/2)/(ring.width/2),
      -(event.clientY-ring.top-ring.height/2)/(ring.height/2));
  }
  area.addEventListener('pointerdown', event => {
    if (finger !== null || event.button) return;
    finger = event.pointerId;
    area.setPointerCapture(finger);
    point(event);
  });
  area.addEventListener('pointermove', event => {if (event.pointerId === finger) point(event);});
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(type, event => {
    if (event.pointerId !== finger) return;
    finger = null;
    move(0, 0);
  });
  // Arrow keys push the stick, two together make a diagonal. Enter and Space
  // push towards the focused direction.
  const arrows = {ArrowUp:[0,1], ArrowDown:[0,-1], ArrowLeft:[-1,0], ArrowRight:[1,0]};
  function steer() {
    let dx = 0, dy = 0;
    for (const key of down) {
      const [ax, ay] = arrows[key] || key;
      dx += ax;
      dy += ay;
    }
    const size = Math.hypot(dx, dy) || 1;
    move(dx/size, dy/size);
  }
  let aimed = null;
  area.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const index = ways.indexOf(event.target);
    const push = (event.key === 'Enter' || event.key === ' ') && index >= 0;
    if (!push && !arrows[event.key]) return;
    event.preventDefault();
    if (event.repeat) return;
    if (push) {
      down.delete(aimed);
      aimed = [Math.sin(index*Math.PI/4), Math.cos(index*Math.PI/4)];
      down.add(aimed);
    } else down.add(event.key);
    steer();
  });
  area.addEventListener('keyup', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      down.delete(aimed);
    } else if (!down.delete(event.key)) return;
    steer();
  });
  function drop() {
    finger = null;
    down.clear();
    move(0, 0);
  }
  area.addEventListener('focusout', event => {
    if (down.size && !area.contains(event.relatedTarget)) drop();
  });
  addEventListener('blur', drop);

  function stop() {
    clock.leave(solo);
    clock.leave(pulse);
    soloing = ending = false;
    active = hand = -1;
    plucked = 0;
    rings.clear();
    ignoring = way >= 0;
    hush();
    light(-1);
    describe();
  }
  function setLatch(on) {
    latch = on;
    latchButton.setAttribute('aria-pressed', on);
    if (!on && !pushed) {
      if (soloing) stopSolo();
      if (active >= 0) {apply(-1); light(-1);}
    }
  }
  function choose(name, manner) {
    stop();
    preset = name;
    for (const button of presets) button.setAttribute('aria-pressed', button.dataset.stick === name);
    if (manner !== undefined) style.selectedIndex = manner;
    $('.solo-style').hidden = name !== 'solo';
    latchButton.hidden = name === 'harp';
    $('#stickHelp').textContent = help[name];
    area.dataset.preset = name;
    setLatch(false);
    describe();
  }
  for (const button of presets) button.onclick = () => choose(button.dataset.stick);
  latchButton.onclick = () => setLatch(!latch);

  return {
    choose, stop, describe,
    engaged: () => soloing || active >= 0,
    touched, strings,
    // A chord key was pressed at audio time `at` while the stick is at work.
    follow(at) {
      if (preset === 'solo') {
        setHarmony();
        hold(chord(current).pitches, at, .055);
      } else if (preset === 'morph') hold(chord(current, morphed(active)).pitches, at, .1);
    }
  };
})();
tune();
stick.choose('solo');
