// The firmware's soloist for the browser demo: a thin wrapper around
// src/engine/solo_player.cpp of esp-o3Chords. tools/build-solo.sh compiles it
// to art/solo.wasm.
#include "engine/solo_player.h"

namespace {
engine::SoloPlayer player;
uint8_t chord[8], scale[12];  // pitch classes, root and tonic first
uint16_t step[4];             // ticks, note (0: rest), velocity, gate in %

engine::SoloControl control(float x, float y, float force, int style) {
  // As app/joy_live.cpp does it: a light push is still heard over the chord,
  // and the line climbs less far than it falls.
  engine::SoloControl c;
  c.active = true;
  c.x = x;
  c.y = y > 0 ? y * 0.7f : y;
  c.intensity = 0.4f + 0.6f * force;
  c.style = static_cast<app::SoloStyle>(style);
  c.center = 79;
  return c;
}

const uint16_t* report(uint16_t ticks, const engine::SoloStep& s) {
  step[0] = ticks;
  step[1] = s.rest ? 0 : s.note;
  step[2] = s.velocity;
  step[3] = s.gate_percent;
  return step;
}
}  // namespace

#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

EXPORT(chordNotes) uint8_t* chord_notes() { return chord; }
EXPORT(scaleNotes) uint8_t* scale_notes() { return scale; }

// Call after filling chordNotes and scaleNotes.
EXPORT(setHarmony) void set_harmony(int chord_count, int scale_count) {
  engine::SoloHarmony h;
  h.chord_count = static_cast<uint8_t>(chord_count);
  h.scale_count = static_cast<uint8_t>(scale_count);
  for (int i = 0; i < chord_count; ++i) h.chord[i] = chord[i];
  for (int i = 0; i < scale_count; ++i) h.scale[i] = scale[i];
  player.set_harmony(h);
}

EXPORT(start) void start(uint32_t seed) { player.reset(seed); }

// The step at `tick` of the bar (24 ticks per beat, four beats).
EXPORT(next) const uint16_t* next(float x, float y, float force, int style, int tick) {
  const auto c = control(x, y, force, style);
  const uint16_t ticks = player.step_ticks(c, static_cast<uint16_t>(tick));
  return report(ticks, player.next(c, static_cast<uint16_t>(tick)));
}

// The closing note of a solo that is let go in the middle of a line.
EXPORT(finish) const uint16_t* finish(float x, float y, float force, int style, int tick) {
  const auto c = control(x, y, force, style);
  const uint16_t ticks = player.step_ticks(c, static_cast<uint16_t>(tick));
  return report(ticks, player.finish(c));
}
