// SPDX-License-Identifier: GPL-3.0-or-later
//
// An o3sdk app in the browser: the simulator's core (o3-sdk/sim, sim::Harness) and the app linked with it, as one WebAssembly
// reactor. This file stands in for sim_main.cpp: it gives the page what a scenario gives the simulator (buttons, pads, the encoder,
// a looped input) and hands back what the simulator writes to files (the screen, the pads' LEDs, the audio).
// Time moves only when the page asks for audio (or calls run), 1 ms at a time, exactly as in the simulator.
#include <o3sdk/app/app.h>
#include <o3sdk/app/panel.h>
#include <o3sdk/platform/host/fake_capture.h>
#include <o3sdk/sim/harness.h>

#include "lazy_raster.h"

#include <algorithm>
#include <cstddef>
#include <cstdint>
#include <cstring>
#include <memory>
#include <vector>

#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

namespace {

using o3sdk::sim::EveRaster;
using o3sdk::sim::Harness;

constexpr std::size_t kPixels = EveRaster::kFramebufferBytes;
constexpr unsigned kMaxPull = 4096;  // frames a pull() hands over at most
constexpr unsigned kBlock = 64;      // the engine's block (hal::audio::kBlock)

struct Player {
  o3sdk::platform::host::FakeCapture capture;
  std::unique_ptr<Harness> h;
  // Audio rendered and not yet pulled: interleaved L R.
  std::vector<std::int16_t> pending;
  std::size_t read = 0;
  float out_l[kMaxPull];
  float out_r[kMaxPull];

  // What the page has been told of the LEDs.
  std::uint8_t leds[48] = {};
  bool fresh = true;  // nothing handed over yet

  // Brings raster().rgba() up to date (shim/raster_display.cpp). true: it changed.
  bool rasterise() { return o3sdk::sim::lazy_raster(const_cast<EveRaster&>(h->raster()), h->display()); }

  std::vector<std::uint8_t> panel;  // panel_image(), for test.mjs

  // The line input: a looped buffer (input), or a live stream (mic) that is fed to the codec one block at a time.
  std::vector<float> loop_buf;
  std::vector<float> mic_in;
  std::vector<std::int16_t> mic;  // a ring of mono samples
  std::size_t mic_head = 0;
  std::size_t mic_size = 0;
  bool mic_on = false;
  bool mic_primed = false;
  bool mic_block_loaded = false;

  void load_mic_block() {
    std::vector<std::int16_t> lr(2 * kBlock, 0);
    if (!mic_primed && mic_size >= 1024) {
      mic_primed = true;  // a little in hand before it starts, so the two clocks' jitter is not heard
    }
    if (mic_primed) {
      if (mic_size < kBlock) {
        mic_primed = false;
      } else {
        for (unsigned i = 0; i < kBlock; ++i) {
          lr[2 * i] = lr[2 * i + 1] = mic[mic_head];
          mic_head = (mic_head + 1) % mic.size();
        }
        mic_size -= kBlock;
      }
    }
    capture.input_wav(std::move(lr));
    mic_block_loaded = true;
  }

  void step_ms() {
    if (mic_on && !mic_block_loaded) {
      load_mic_block();
    }
    h->run_ms(1);
    const std::vector<std::int16_t>& a = h->audio();
    if (!a.empty()) {
      pending.insert(pending.end(), a.begin(), a.end());
      // audio() keeps the whole run; the page has taken it, so it is emptied (the member is not const, the accessor is).
      const_cast<std::vector<std::int16_t>&>(a).clear();
      mic_block_loaded = false;
    }
  }

  unsigned available() const { return static_cast<unsigned>((pending.size() - read) / 2); }

  void compact() {
    if (read > 0 && read >= pending.size() / 2) {
      pending.erase(pending.begin(), pending.begin() + static_cast<std::ptrdiff_t>(read));
      read = 0;
    }
  }
};

std::unique_ptr<Player> player;
char text[64];  // a button's name from the page

}  // namespace

// The vocoder is the one app here that listens: it gets the codec's fake input (the simulator's --audio-in).
EXPORT(hasInput) int has_input() { return std::strcmp(o3sdk_app_id(), "o3_voc03er") == 0 ? 1 : 0; }

// 0: the app's setup was refused.
EXPORT(create) int create() {
  player = std::make_unique<Player>();
  player->h = std::make_unique<Harness>(o3sdk_app(), nullptr, nullptr, nullptr, nullptr, has_input() != 0 ? &player->capture : nullptr, nullptr);
  const bool ok = player->h->start();
  player->h->record(true);
  return ok ? 1 : 0;
}

EXPORT(textBuffer) char* text_buffer() { return text; }
// The button whose name (the scenario language's) is in the text buffer, -1: none.
EXPORT(findButton) int find_button() {
  text[sizeof text - 1] = 0;
  o3sdk::app::Button b{};
  return o3sdk::app::find_button(text, b) ? static_cast<int>(b) : -1;
}
EXPORT(buttonName) const char* button_name(int id) { return o3sdk::app::button_name(static_cast<o3sdk::app::Button>(id)); }
EXPORT(buttonCount) int button_count() { return static_cast<int>(o3sdk::app::kButtonCount); }

EXPORT(button) void button(int id, int down) {
  if (id < 0 || id >= static_cast<int>(o3sdk::app::kButtonCount)) {
    return;
  }
  const auto b = static_cast<o3sdk::app::Button>(id);
  down != 0 ? player->h->press(b) : player->h->release(b);
}
EXPORT(pad) void pad(int n, int down) {
  if (n < 0 || n >= static_cast<int>(o3sdk::app::kPadCount)) {
    return;
  }
  down != 0 ? player->h->pad_down(static_cast<unsigned>(n)) : player->h->pad_up(static_cast<unsigned>(n));
}
EXPORT(turn) void turn(int detents) { player->h->turn(std::clamp(detents, -100, 100)); }

// Lets `ms` milliseconds pass.
EXPORT(run) void run(int ms) {
  for (int i = 0; i < ms; ++i) {
    player->step_ms();
  }
}
EXPORT(available) int available() { return static_cast<int>(player->available()); }
// Takes `frames` frames of audio into left() / right(), letting time pass until there are that many.
EXPORT(pull) void pull(int frames) {
  Player& p = *player;
  const auto n = static_cast<unsigned>(std::clamp(frames, 0, static_cast<int>(kMaxPull)));
  while (p.available() < n) {
    p.step_ms();
  }
  for (unsigned i = 0; i < n; ++i) {
    p.out_l[i] = static_cast<float>(p.pending[p.read + 2 * i]) * (1.0f / 32768.0f);
    p.out_r[i] = static_cast<float>(p.pending[p.read + 2 * i + 1]) * (1.0f / 32768.0f);
  }
  p.read += 2 * static_cast<std::size_t>(n);
  p.compact();
}
EXPORT(left) const float* left() { return player->out_l; }
EXPORT(right) const float* right() { return player->out_r; }

// Looks for something new to show: bit 0 the picture (rasterised now), bit 1 the LEDs.
EXPORT(update) int update() {
  Player& p = *player;
  int changed = p.rasterise() ? 1 : 0;
  for (unsigned i = 0; i < 48; ++i) {
    const std::uint8_t level = p.h->leds().level(i);
    if (level != p.leds[i]) {
      p.leds[i] = level;
      changed |= 2;
    }
  }
  if (p.fresh) {
    p.fresh = false;
    changed = 3;
  }
  return changed;
}
EXPORT(pixels) const std::uint8_t* pixels() { return player->h->raster().rgba(); }
EXPORT(leds) const std::uint8_t* leds() { return player->leds; }
EXPORT(framesDrawn) int frames_drawn() { return static_cast<int>(player->h->display().frames()); }
EXPORT(frameFailures) int frame_failures() {
  return static_cast<int>(player->h->runtime().frame_failures() + o3sdk::sim::lazy_raster_failures());
}

// For test.mjs, as the simulator's `snap` does it: the picture as of now, not as of the last frame tick, and the digest of its words.
EXPORT(draw) void draw() {
  (void)player->h->runtime().draw();
  (void)player->rasterise();
}
EXPORT(digest) unsigned digest() { return player->h->raster().last_frame_digest(); }

// What the simulator's `snap` writes (the screen above a drawing of the pads), 800 pixels wide: for test.mjs.
EXPORT(panelImage) const std::uint8_t* panel_image() {
  int w = 0;
  int h = 0;
  (void)player->rasterise();
  player->panel = player->h->panel_image(w, h);
  return player->panel.data();
}
EXPORT(panelHeight) int panel_height() { return static_cast<int>(player->panel.size() / (EveRaster::kWidth * 4)); }

// ---- The line input (only with create(1)) -------------------------------------------------------------------------------------

EXPORT(inputBuffer) float* input_buffer(int frames) {
  player->loop_buf.assign(static_cast<std::size_t>(std::max(0, frames)), 0.0f);
  return player->loop_buf.data();
}
// The buffer's mono samples become what the codec hears, looped. An empty buffer is silence.
EXPORT(inputCommit) void input_commit() {
  Player& p = *player;
  p.mic_on = false;
  if (p.loop_buf.empty()) {
    p.capture.input_off();
    return;
  }
  std::vector<std::int16_t> lr(2 * p.loop_buf.size());
  for (std::size_t i = 0; i < p.loop_buf.size(); ++i) {
    const float v = std::clamp(p.loop_buf[i] * 32768.0f, -32768.0f, 32767.0f);
    lr[2 * i] = lr[2 * i + 1] = static_cast<std::int16_t>(v);
  }
  p.capture.input_wav(std::move(lr));
  p.loop_buf = std::vector<float>();
}
// A live input: write up to `frames` mono samples at 44100 Hz into micBuffer, then micCommit.
EXPORT(micBuffer) float* mic_buffer(int frames) {
  player->mic_in.resize(static_cast<std::size_t>(std::max(0, frames)));
  return player->mic_in.data();
}
EXPORT(micCommit) void mic_commit() {
  Player& p = *player;
  if (!p.mic_on) {
    p.mic.assign(8192, 0);
    p.mic_head = p.mic_size = 0;
    p.mic_primed = false;
    p.mic_block_loaded = false;
    p.mic_on = true;
  }
  for (const float s : p.mic_in) {
    if (p.mic_size == p.mic.size()) {  // the newest sound matters: the oldest goes
      p.mic_head = (p.mic_head + 1) % p.mic.size();
      --p.mic_size;
    }
    p.mic[(p.mic_head + p.mic_size++) % p.mic.size()] = static_cast<std::int16_t>(std::clamp(s * 32768.0f, -32768.0f, 32767.0f));
  }
}
EXPORT(micStop) void mic_stop() {
  player->mic_on = false;
  player->capture.input_off();
}
