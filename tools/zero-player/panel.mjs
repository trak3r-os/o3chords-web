// Walks through every screen of the panel in node and checks what it does.
//   node panel.mjs [folder]    also writes the screens as folder/NN-name.pgm
import {writeFileSync} from "node:fs";
import {Core, bank, wasm} from "./core.mjs";

const folder = process.argv[2], core = await Core.start(wasm(), bank(), 44100, text => { if (!/screen /.test(text)) console.log(text.trim()); });
const left = new Float32Array(128), right = new Float32Array(128);
let failures = 0, shots = 0, frames = 0;
const run = seconds => {
  let peak = 0;
  for (let i = 0; i < seconds * 44100 / 128; ++i) {
    core.render(left, right);
    if (core.x.frameChanged()) ++frames;
    for (const v of left) peak = Math.max(peak, Math.abs(v));
  }
  return peak;
};
const state = () => JSON.parse(core.state()), lines = () => core.string(core.x.lines());
const check = (what, ok) => { if (!ok) ++failures; console.log(ok ? "ok  " : "FAIL", what); };
const shot = name => {
  if (!folder) return;
  const f = core.frame(), pixels = Buffer.alloc(8192);
  for (let i = 0; i < 8192; ++i) pixels[i] = f[(i >> 10) * 128 + (i & 127)] >> (i >> 7 & 7) & 1 ? 255 : 0;
  writeFileSync(`${folder}/${String(++shots).padStart(2, "0")}-${name}.pgm`, Buffer.concat([Buffer.from("P5\n128 64\n255\n"), pixels]));
};
const turn = n => { for (let i = 0; i < Math.abs(n); ++i) { core.x.turn(Math.sign(n)); run(0.09); } run(0.2); };
const push = () => { core.x.push(); run(0.45); }, hold = () => { core.x.hold(); run(0.45); }, home = () => { core.x.home(); run(0.4); };
const chord = on => { for (const n of [48, 55, 60, 64]) core.x.note(n, on ? 100 : 0); };
// Home's menu: turn to the entry `n` places after ENGINE and enter it.
let menu = 0;
const enter = n => { home(); turn(n - menu); menu = n; push(); };

run(0.5);
check("the boot picture comes first", state().screen === "splash");
shot("splash");
run(1.2);
check("then Home", state().screen === "home");
core.load("chorus_poly", 0);
run(0.6);
chord(true);
check("a chord sounds", run(0.8) > 0.05 && state().voices >= 1);
shot("home");
for (const mode of ["mirror", "spectrum", "xy", "line", "fill"]) { hold(); run(1.8); shot("scope-" + mode); }
frames = 0;
run(1);
check(`the scope moves (${frames} frames a second)`, frames >= 10 && frames <= 26);
chord(false);
run(4);
frames = 0;
run(2);
check(`a silent Home is still (${frames} frames in 2 s)`, frames <= 1);

core.x.control(21, 90);
run(0.2);
check("CC 21 moves the first macro", Math.abs(state().macros[0].value - 90 / 127) < 0.01 && state().edited);
shot("macro");
run(1.5);

enter(0);
check("ENGINE opens", state().screen === "engine");
shot("engine");
const before = state().engine;
turn(3);
shot("engine-turned");
push();
run(0.5);
check(`the knob chooses another engine (${before} to ${state().engine})`, state().engine !== before && state().screen === "home");

enter(1);
check("PRESET opens", state().screen === "preset");
turn(4);
check(`turning plays the highlighted preset (${state().preset})`, state().preset !== "(factory)");
shot("preset");
push();
check("push keeps it", state().screen === "home" && state().presetIndex >= 0);

enter(3);
check("SOUND opens", state().screen === "sound");
shot("sound");
push(); push(); turn(6);
shot("sound-edit");
push();
hold();
core.x.push(); run(0.03); core.x.push(); run(0.5);
check("a double push rolls the page", state().edited);
hold();

enter(4);
check("MACROS opens", state().screen === "macros");
push(); turn(5);
shot("macros");
push();

enter(5);
check("SAVE opens", state().screen === "save");
shot("save");
push();
check("SAVE stores a user preset", state().preset === "USER 01" && state().presetIndex >= 0);
const saved = state();
core.load(saved.engine, 0);
run(0.5);
core.load(saved.engine, saved.presetIndex);
run(0.5);
check("and it loads again", state().preset === "USER 01");
enter(5); turn(2); push();
check("DELETE asks first", state().preset === "USER 01" && /NO|YES|SURE/i.test(lines()));
turn(1); push(); run(0.3);
core.load(saved.engine, 0);
run(0.4);
check("and deletes it", !core.files.list("user/" + saved.engine).length);

enter(6);
check("PERFORMANCE opens", state().screen === "performance");
chord(true); run(1);
shot("performance");
chord(false);

enter(7);
check("SETTINGS opens", state().screen === "settings");
shot("settings");
const row = name => { for (let i = 0; i < 12 && !new RegExp("^>" + name, "m").test(lines()); ++i) turn(1); return new RegExp("^>" + name, "m").test(lines()); };
const upright = core.frame();
check("FLIP", row("FLIP")); push(); run(0.5); shot("flipped");
check("turns the picture", core.frame().some((v, i) => v !== upright[i])); push();
for (const [name, steps] of [["PERIOD", 2], ["USB", 1], ["SAVER", 1], ["SLEEP", -1], ["ENCODER", 0]]) {
  if (!row(name)) { check(name + " is there", false); continue; }
  push();
  if (steps) { turn(steps); push(); }
  if (name === "ENCODER") push(); // toggles: back to normal
  chord(true);
  check(`sound after changing ${name} (${/^[>*].*/m.exec(lines())?.[0].replace(/\s+/g, " ")})`, run(0.8) > 0.02);
  chord(false);
}
home();

for (let i = 0; i < 3; ++i) {
  core.x.roll();
  run(0.15);
  if (!i) shot("random-rolling");
  let seconds = 0.15;
  while (state().rolling && seconds < 12) { run(0.1); seconds += 0.1; }
  run(0.7);
  chord(true);
  check(`random sound ${i + 1}: ${state().preset}, ${seconds.toFixed(1)} s`, state().screen === "random" && run(1) > 0.02);
  chord(false);
}
shot("random");
home();
check("home() goes back", state().screen === "home");

run(125);
check(`untouched for two minutes the screen dims (brightness ${state().brightness})`, state().brightness < 0.3);
chord(true); run(1.5); shot("saver"); chord(false);
core.load("viper", 0);
run(0.5);
check("load() wakes it", state().brightness > 0.7 && state().engine === "viper" && state().preset === "Acid Reptile" && state().screen === "home");
check("every sample was a number", core.x.badSamples() === 0);
console.log(failures ? failures + " failures" : "all fine");
process.exitCode = failures ? 1 : 0;
