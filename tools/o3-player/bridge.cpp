// Browser HAL for esp-o3Chords by no3z. CC BY-NC-SA 4.0. See player/LICENSE.txt.
#include "device.h"

#ifdef __wasm__
#define API(name) extern "C" __attribute__((export_name(#name)))
#else
#define API(name) extern "C"
#endif

static screens::Rig& rig() { static screens::Rig device; return device; }
static uint32_t messages[4096][2], count;
static uint8_t settings[1024];

unsigned int host_random() {
  static uint32_t state = 1;
  return state = 1664525u * state + 1013904223u;
}

bool captureMessage(const uint8_t* p, size_t n) {
  if (!n || n > 3 || p[0] >= 0xf0) return true;
  if (count >= 4096) { count = 4097; return false; }
  uint32_t packed = p[0];
  for (size_t i = 1; i < n; ++i) packed |= uint32_t(p[i]) << (8 * i);
  messages[count][0] = uint32_t(g_test_time_us / 1000);
  messages[count++][1] = packed;
  return true;
}

API(events) const uint32_t* events() { return &messages[0][0]; }
API(take) uint32_t take() { auto n = count; count = 0; return n; }
API(advance) uint32_t advance(uint32_t ms) { rig().run(ms); return rig().input.t; }
API(pad) void pad(int key, int down) { if (key >= 0 && key < 16) rig().key(key, down); }
API(stick) void stick(float x, float y) { rig().x = x; rig().y = y; }
API(turn) void turn(int d) { rig().turn(d); }
API(confirm) void confirm() { rig().click(); }
API(back) void back() { auto& r = rig(); app::prod::button_bak(r.input, r.ui); }
API(panic) void panic() {
  auto& r = rig();
  r.x = r.y = 0;
  r.ui.star_down = r.ui.hash_down = r.ui.zero_down = r.ui.preset_layer = false;
  r.ui.layer_keys = 0;
  app::prod::panic(r.input);
  r.read_stick();
  app::prod::panic(r.input);
}
API(frame) const uint8_t* frame() { rig().draw(); return rig().oled.framebuffer(); }
// Firmware-projected chord names (including genre slots), then layer flags.
static char labels[58];
API(pad_labels) const char* pad_labels() { return labels; }
API(summary) const char* summary() {
  static char buf[256];
  const auto m = rig().model();
  memcpy(labels, m.pad_symbols, 56);
  labels[56] = m.preset_layer;
  labels[57] = m.config.joystick.keypad_as_joy;
  char param[32] = {}, setting[32] = {};
  if (app::parameters::find(m.navigation.parameter))
    app::parameters::format(m.config, m.navigation.parameter, param, sizeof(param), setting, sizeof(setting));
  const char *label = param, *value = setting;
  for (const auto& row : m.rows) if (row.selected) { label = row.label; value = row.value; }
  if (rig().ui.calibration_open || rig().ui.reboot_pending || rig().ui.dfu_reboot_pending) {
    label = "Board operation unavailable";
    value = "Use BAK or reload";
    rig().ui.reboot_pending = rig().ui.dfu_reboot_pending = false;
  }
  snprintf(buf, sizeof(buf), "%s · %s · %u BPM · %s %s · %s %s %s",
           m.preset_layer ? "Presets" : m.joystick_mode ? "JOY" : "CHORD",
           app::kPresets[static_cast<size_t>(m.config.active_preset)].name, unsigned(m.tempo),
           m.active_chord_symbol, m.active_chord_notes, m.joystick_status, label, value);
  return buf;
}
API(revision) uint32_t revision() { return rig().nav.settings_revision; }
API(buffer) uint8_t* buffer() { return settings; }
API(save) uint32_t save() {
  size_t n = 0;
  return app::config::encode(rig().state.config(), settings, sizeof(settings), n) ? n : 0;
}
API(restore) int restore(uint32_t n) {
  app::contract::Config config;
  return n <= sizeof(settings) &&
    app::config::decode(settings, n, config).status == app::config::DecodeStatus::Valid &&
    app::commit_config(rig().input, config);
}
