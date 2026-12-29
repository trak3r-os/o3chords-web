"""python tools/o3-player/parity.py /tmp/host.so from the web root."""
import ctypes as c
import json
import subprocess
import sys

d = c.CDLL(sys.argv[1])
d.stick.argtypes = [c.c_float, c.c_float]
d.events.restype = c.POINTER(c.c_uint32)
d.frame.restype = d.buffer.restype = c.c_void_p
d.summary.restype = c.c_char_p
trace = []
expected = []


def step(name, *args, wait=40):
    trace.append([name, args, wait])
    getattr(d, name)(*args)
    now = d.advance(wait)
    data = d.events()[:2*d.take()]
    text = d.summary().decode()
    screen = c.string_at(d.frame(), 1024).hex()
    config = c.string_at(d.buffer(), d.save()).hex()
    expected.append([now, data, text, screen, config])
    return data


def press(i, duration=60):
    data = step('pad', i, 1, wait=duration)
    step('pad', i, 0)
    return data


step('advance', 0)
chord = step('pad', 0, 1)
assert sorted(chord[1::2]) == [0x5a0000 + (n << 8) + 0x90 for n in [60, 64, 67]]
step('pad', 4, 1)
assert not step('pad', 0, 0)
assert 0x3c80 in step('pad', 4, 0)
for _ in range(3):
    step('confirm')
for style in ['Strum', 'Arp']:
    step('turn', 1)
    assert style.lower() in expected[-1][2].lower(), expected[-1][2]
    events = press(0, 1100)
    assert len(set(events[::2])) >= 3
step('turn', -2)
step('confirm')
for _ in range(22):
    press(0)
    step('turn', 1)
step('turn', -21)
step('confirm')
step('confirm')
for _ in range(8):
    press(0)
    step('turn', 1)
step('turn', -7)
for _ in range(5):
    step('back')
for trigger, amount in [('Shot', -1), ('Repeat', 2)]:
    step('turn', amount)
    assert trigger in expected[-1][2], expected[-1][2]
    notes = press(0, 1400)
    assert len(notes) >= 12
step('turn', -1)
press(14)
step('turn', 1)
step('confirm')
step('turn', 1)
step('back')
press(12)
press(14, 800)
press(12)
for i in range(16):
    press(i)
press(12, 800)
for i, name in enumerate('Lead Solo Harp Bass Morph Pulse Colors Discover Voicings Drone Bend Macro'.split()):
    step('pad', 13, 1, wait=750)
    press(i)
    step('pad', 13, 0)
    assert name in expected[-1][2], expected[-1][2]
    step('pad', 0, 1)
    for x, y in [(0, 1), (.7, .7), (1, 0), (-1, 0), (0, 0)]:
        step('stick', x, y, wait=310)
    step('pad', 0, 0)
    step('panic')
    assert not step('advance', 800)
assert d.restore(d.save())
assert not d.restore(1)
js = """
import fs from 'node:fs';
import {boot} from './o3chords/player/core.mjs';
const f=boot(new WebAssembly.Module(fs.readFileSync('o3chords/player/controller.wasm')));
const hex=(address,n)=>Buffer.from(f.memory.buffer,address,n).toString('hex');
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0)).map(([name,args,ms])=>{
  f[name](...args);
  const t=f.advance(ms);
  const bytes=[...new Uint32Array(f.memory.buffer,f.events(),2*f.take())];
  const text=Buffer.from(f.memory.buffer,f.summary(),256).toString().split('\\0')[0];
  return [t,bytes,text,hex(f.frame(),1024),hex(f.buffer(),f.save())];
})));
"""
actual = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', js],
                                           input=json.dumps(trace).encode()))
for i, (a, b) in enumerate(zip(expected, actual, strict=True)):
    for j, field in enumerate(['clock', 'MIDI', 'summary', 'OLED', 'config']):
        assert a[j] == b[j], (i, trace[i], a[2], field, str(a[j])[:160], str(b[j])[:160])
print(len(trace), 'host/WASM snapshots match,', sum(len(t[1])//2 for t in expected), 'timed MIDI messages')
