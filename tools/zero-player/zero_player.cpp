// ZERO-OS in the browser: the firmware's engines and its panel in one
// WebAssembly module that runs inside an AudioWorklet. This file stands in for
// src/app/daemon_main.cpp of zero-synth: it owns the engine that plays, hands
// it notes and controllers, and lets the panel worker take a step between two
// audio blocks. Everything else is the firmware, compiled as it is.
// build.sh makes ../../zero-synth/player/zero.wasm from it.
#include "app/panel_channel.h"
#include "app/telemetry_bridge.h"
#include "audio/audio_telemetry.h"
#include "audio/scope_tap.h"
#include "core/engine_registry.h"
#include "ui/panel_input.h"
#include "ui/panel_model.h"
#include "ui/panel_worker.h"
#include "ui/preset_list.h"
#include "ui/ssd1306.h"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <memory>
#include <string>
#include <vector>

#define EXPORT(name) extern "C" __attribute__((export_name(#name)))

// Seconds on any steady scale; only differences are used, for the load figure.
extern "C" __attribute__((import_module("env"), import_name("seconds"))) double hostSeconds();

using namespace zero;
using namespace zero::ui;

namespace {

constexpr double kRate = 44100.0; // fm6, plaits and the felucca engines have tables for this rate only
constexpr unsigned kMaxBlock = 512, kDefaultBlock = 128, kMaxOut = 2048;
const char* const kPresets = "/presets";
const char* const kUserPresets = "/user";

const char* screenName(PanelScreen s) {
    static const char* const kNames[] = {"home", "engine", "preset", "macros", "performance",
                                         "settings", "sound", "save", "random"};
    return kNames[static_cast<unsigned>(s)];
}

// 44.1 kHz to whatever the sound card runs at: a windowed sinc, 32 taps.
class Resampler {
public:
    void configure(double outRate) {
        step_ = kRate / outRate;
        const double cut = std::min(1.0, 1.0 / step_) * 0.94, half = kTaps / 2;
        for (int p = 0; p <= kPhases; ++p) {
            double sum = 0.0;
            for (int t = 0; t < kTaps; ++t) {
                const double x = t - (half - 1) - static_cast<double>(p) / kPhases, w = x / half;
                const double window = w <= -1.0 || w >= 1.0 ? 0.0 : 0.42 + 0.5 * std::cos(M_PI * w) + 0.08 * std::cos(2 * M_PI * w);
                const double a = M_PI * x * cut;
                table_[p][t] = static_cast<float>((std::fabs(a) < 1e-9 ? 1.0 : std::sin(a) / a) * window);
                sum += table_[p][t];
            }
            for (float& v : table_[p]) v = static_cast<float>(v / sum);
        }
    }
    bool needed() const { return step_ != 1.0; }
    // More input is wanted before the next output sample can be made.
    bool hungry() const { return fill_ < kTaps + static_cast<int>(at_); }
    void push(float l, float r) {
        if (fill_ == kSize) drop();
        left_[fill_] = l;
        right_[fill_++] = r;
    }
    void pull(float& l, float& r) {
        const int first = static_cast<int>(at_);
        const float f = static_cast<float>(at_ - first) * kPhases;
        const int p = std::min(kPhases - 1, static_cast<int>(f));
        const float mix = f - static_cast<float>(p);
        l = r = 0.0f;
        for (int t = 0; t < kTaps; ++t) {
            const float c = table_[p][t] + mix * (table_[p + 1][t] - table_[p][t]);
            l += c * left_[first + t];
            r += c * right_[first + t];
        }
        at_ += step_;
        if (at_ > kSize / 2) drop();
    }

private:
    static constexpr int kTaps = 32, kPhases = 128, kSize = 4096;
    void drop() {
        const int gone = std::min(fill_, static_cast<int>(at_));
        std::memmove(left_.data(), left_.data() + gone, sizeof(float) * static_cast<std::size_t>(fill_ - gone));
        std::memmove(right_.data(), right_.data() + gone, sizeof(float) * static_cast<std::size_t>(fill_ - gone));
        fill_ -= gone;
        at_ -= gone;
    }
    double step_ = 1.0, at_ = 0.0;
    int fill_ = 0;
    std::array<float, kSize> left_{}, right_{};
    std::array<std::array<float, kTaps>, kPhases + 1> table_{};
};

class Player final : public PanelInputSource {
public:
    explicit Player(double outRate)
        : registry_(EngineRegistry::instance()), panel_(registry_, kPresets, kRate, kMaxBlock), worker_(panel_, *this, oled_) {
        resampler_.configure(outRate);
        engine_ = registry_.create("chorus_poly");
        engine_->initialize(kRate, kMaxBlock);
        findVolume();
        channel_.serviceStopped(*engine_);
        panel_.adoptExternalEngine(engine_.get());
        channel_.attach(panel_, [this](const std::string& id) { wanted_ = id; });
        channel_.setScopeTap(&scope_);
        scope_.configure(static_cast<std::uint32_t>(kRate));
        meter_.configure(kRate, block_);
        panel_.setUserPresetRoot(kUserPresets);
        panel_.setActiveBlock(block_);
        worker_.setClock([this] { return static_cast<std::uint64_t>(static_cast<double>(frames_) * 1000.0 / kRate); });
        worker_.setSettingsListener([this](const PanelSettings& s) { if (s.blockFrames) nextBlock_ = s.blockFrames; });
        worker_.setLiveSource(&channel_);
        worker_.setTelemetrySource([this, bridge = TelemetryBridge{}](PanelTelemetry& t, std::uint64_t now) mutable {
            t = bridge.convert(telemetry_.read(), now, false);
            return true;
        });
        panel_.startSplash("version " ZERO_OS_VERSION, 1300);
        worker_.step();
        look();
    }

    // ---- sound -------------------------------------------------------------------

    void render(unsigned frames) {
        frames = std::min(frames, kMaxOut);
        for (unsigned i = 0; i < frames; ++i) {
            if (!resampler_.needed()) {
                if (at_ >= made_) renderBlock();
                outL[i] = left_[at_];
                outR[i] = right_[at_++];
                continue;
            }
            while (resampler_.hungry()) {
                if (at_ >= made_) renderBlock();
                for (; at_ < made_; ++at_) resampler_.push(left_[at_], right_[at_]);
            }
            resampler_.pull(outL[i], outR[i]);
        }
    }

    void midi(MidiEventType type, int data1, int data2, int bend) {
        MidiEvent ev;
        ev.type = type;
        ev.data1 = static_cast<std::uint8_t>(data1);
        ev.data2 = static_cast<std::uint8_t>(data2);
        ev.pitchBend = bend;
        channel_.noteMidi(); // the panel's MIDI lamp
        if (type == MidiEventType::ControlChange && data1 == 7 && volume_) engine_->setParameter(volume_, static_cast<float>(data2) / 127.0f);
        else engine_->handleEvent(ev);
    }
    void panic() {
        MidiEvent ev;
        ev.type = MidiEventType::ControlChange;
        ev.data1 = 120;
        engine_->handleEvent(ev);
        engine_->reset();
    }

    // ---- the knob ----------------------------------------------------------------

    void act(PanelAction a) {
        if (queued_ < queue_.size()) queue_[queued_++] = a;
    }
    void goHome() { goal_ = Goal::Home; patience_ = 12; }
    void rollDice() { goal_ = Goal::Random; patience_ = 60; }
    void load(const std::string& id, int preset) {
        goal_ = Goal::Load;
        patience_ = 12;
        goalEngine_ = id;
        goalPreset_ = preset;
    }

    // Called by the panel worker until it returns false. After the moves of the
    // visitor come the ones needed to do what the page asked for: they go
    // through the same door as a hand on the knob.
    bool pollAction(PanelAction& a) override {
        if (queued_ > 0) {
            a = queue_[0];
            std::copy(queue_.begin() + 1, queue_.begin() + queued_, queue_.begin());
            --queued_;
            return true;
        }
        if (goal_ == Goal::None) return false;
        const bool home = panel_.screen() == PanelScreen::Home && !panel_.splashActive();
        if (goal_ == Goal::Random && panel_.screen() == PanelScreen::Random) {
            if (panel_.rolling()) { goal_ = Goal::None; return false; }
            a = panel_.randomChoice(panel_.cursor()) == RandomChoice::New ? PanelAction::Select : PanelAction::Up;
        } else if (!home) {
            a = PanelAction::Back;
        } else if (goal_ == Goal::Random) {
            a = panel_.menuIndex() == static_cast<int>(HomeItem::Random) ? PanelAction::Select : PanelAction::Down;
        } else if (goal_ == Goal::Load) {
            if (panel_.currentEngineId() != goalEngine_ || engine_->info().id != goalEngine_) {
                if (wanted_.empty() && engine_->info().id != goalEngine_) wanted_ = goalEngine_;
                return false; // switched at the next block, adopted at the next step
            }
            if (goalPreset_ >= 0) {
                if (!panel_.presetsReady()) return false; // read a few files at a time
                panel_.loadPreset(static_cast<unsigned>(goalPreset_));
            }
            wake();
            return pollAction(a);
        } else {
            wake();
            return pollAction(a);
        }
        if (patience_-- <= 0) { goal_ = Goal::None; return false; }
        return true;
    }

    // ---- what the page shows -----------------------------------------------------

    // The picture as the glass shows it. True when it changed since the last call.
    bool look() {
        const std::uint8_t* f = oled_.frame();
        std::array<std::uint8_t, 1024> now;
        if (!oled_.flipped()) {
            std::memcpy(now.data(), f, now.size());
        } else {
            for (std::size_t i = 0; i < now.size(); ++i) {
                std::uint8_t b = f[now.size() - 1 - i], r = 0;
                for (int k = 0; k < 8; ++k) r = static_cast<std::uint8_t>(r | ((b >> k & 1) << (7 - k)));
                now[i] = r;
            }
        }
        if (now == shown) return false;
        shown = now;
        return true;
    }
    bool frameChanged() {
        const bool c = fresh_;
        fresh_ = false;
        return c;
    }

    const std::string& state() {
        char b[96];
        std::string& s = json_;
        const PanelTelemetry& t = panel_.telemetry();
        s = "{\"engine\":";
        quote(s, panel_.currentEngineId());
        s += ",\"engineName\":";
        quote(s, panel_.engineInfo().name);
        s += ",\"preset\":";
        quote(s, panel_.currentPresetName());
        const int index = panel_.presetsReady() ? panel_.presetList().find(panel_.currentPresetPath()) : -1;
        std::snprintf(b, sizeof(b), ",\"presetIndex\":%d,\"edited\":%s,\"screen\":\"%s\",\"rolling\":%s,\"macros\":[", index,
                      panel_.edited() ? "true" : "false", panel_.splashActive() ? "splash" : screenName(panel_.screen()),
                      panel_.rolling() ? "true" : "false");
        s += b;
        for (unsigned i = 0; i < panel_.macroCount(); ++i) {
            s += i ? ",{\"name\":" : "{\"name\":";
            quote(s, panel_.macroName(i));
            std::snprintf(b, sizeof(b), ",\"value\":%.4f,\"text\":", static_cast<double>(panel_.macroValue(i)));
            s += b;
            quote(s, panel_.macroRealText(i));
            s += '}';
        }
        std::snprintf(b, sizeof(b), "],\"voices\":%u,\"maxVoices\":%u,\"load\":%u,\"brightness\":%.2f}", t.voicesActive,
                      t.voicesCap, t.valid ? t.renderLoadPercent : 0u, oled_.contrast() / 255.0);
        s += b;
        return s;
    }

    // The screen in words, 8 lines of 16 characters, for test.mjs.
    const std::string& lines() {
        json_.clear();
        for (const std::string& line : panel_.renderLines()) json_ += line + "\n";
        return json_;
    }

    // The engines and their presets in the panel's order, for pack.mjs.
    const std::string& catalog() {
        json_ = "[";
        for (const EngineCard& c : panel_.engineCards()) {
            if (json_.size() > 1) json_ += ',';
            json_ += "{\"id\":";
            quote(json_, c.id);
            json_ += ",\"name\":";
            quote(json_, c.name);
            json_ += ",\"family\":";
            quote(json_, familyName(c.category));
            json_ += ",\"tagline\":";
            quote(json_, c.tagline);
            json_ += ",\"voices\":" + std::to_string(c.voices) + ",\"files\":[";
            PresetList list;
            list.begin(c.id, kPresets, "");
            while (!list.step(1000)) {}
            for (std::size_t i = 0; i < list.entries().size(); ++i) {
                if (i) json_ += ',';
                quote(json_, list.entries()[i].file);
            }
            json_ += "]}";
        }
        return json_ += ']';
    }

    std::array<std::uint8_t, 1024> shown{};
    std::array<float, kMaxOut> outL{}, outR{};

private:
    enum class Goal : std::uint8_t { None, Home, Random, Load };

    static void quote(std::string& s, const std::string& text) {
        s += '"';
        for (char c : text) {
            if (c == '"' || c == '\\') s += '\\';
            if (static_cast<unsigned char>(c) >= 32) s += c;
        }
        s += '"';
    }

    // A move there and back on the menu: a dimmed screen lights up again and
    // the picture is drawn anew.
    void wake() {
        goal_ = Goal::None;
        act(PanelAction::Next);
        act(PanelAction::Prev);
    }

    void findVolume() {
        volume_ = 0;
        for (const auto& d : engine_->parameterDescriptors())
            if (d.name == "VOLUME") { volume_ = d.id; return; }
    }

    // One audio period, as AlsaAudioBackend::run() and the daemon's block hook do it.
    void renderBlock() {
        if (nextBlock_ != block_ && isValidBlock(nextBlock_)) { // Settings > PERIOD
            block_ = nextBlock_;
            meter_.configure(kRate, block_);
            panel_.setActiveBlock(block_);
        }
        const double t0 = hostSeconds();
        channel_.serviceBlock(*engine_, block_);
        if (channel_.consumeCounterReset()) { clips_ = 0; meter_.clearCounters(); }
        std::fill_n(left_.begin(), block_, 0.0f);
        std::fill_n(right_.begin(), block_, 0.0f);
        if (!wanted_.empty()) switchEngine();
        engine_->process(left_.data(), right_.data(), block_);

        float peak = 0.0f;
        for (unsigned i = 0; i < block_; ++i) {
            for (float* v : {&left_[i], &right_[i]}) {
                if (!std::isfinite(*v)) { *v = 0.0f; ++bad; }
                peak = std::max(peak, std::fabs(*v));
                if (*v > 1.0f || *v < -1.0f) { *v = *v > 0.0f ? 1.0f : -1.0f; ++clips_; }
            }
            pcm_[2 * i] = static_cast<std::int16_t>(left_[i] * 32767.0f);
            pcm_[2 * i + 1] = static_cast<std::int16_t>(right_[i] * 32767.0f);
        }
        scope_.push(pcm_.data(), block_, peak);
        if (meter_.addBlock(hostSeconds() - t0, peak))
            telemetry_.publish(makeTelemetrySnapshot(meter_, engine_->activeVoiceCount(), engine_->info().maxVoices, clips_, 0,
                                                     static_cast<std::uint32_t>(kRate), block_));
        made_ = block_;
        at_ = 0;
        frames_ += block_;

        // The panel's turn: every 20 ms, or after every block while it has a slow job in slices.
        sinceStep_ += block_;
        if (sinceStep_ >= static_cast<unsigned>(kRate * 0.02) || panel_.working()) {
            sinceStep_ = 0;
            worker_.step();
            if (!retired_.empty() && panel_.adoptedEngine() == engine_.get()) retired_.clear();
            if (look()) fresh_ = true;
        }
    }

    // The old engine fades out over one block while the new one starts.
    void switchEngine() {
        const std::string id = std::move(wanted_);
        wanted_.clear();
        auto next = registry_.create(id);
        if (!next || !next->initialize(kRate, kMaxBlock)) {
            panel_.postEngineRequestFailed();
            return;
        }
        engine_->process(left_.data(), right_.data(), block_);
        for (unsigned i = 0; i < block_; ++i) {
            const float gain = 1.0f - static_cast<float>(i + 1) / static_cast<float>(block_);
            left_[i] *= gain;
            right_[i] *= gain;
        }
        retired_.push_back(std::move(engine_)); // until the panel let go of it
        engine_ = std::move(next);
        findVolume();
        panel_.postEngine(engine_.get());
    }

    EngineRegistry& registry_;
    std::unique_ptr<SynthEngine> engine_;
    std::vector<std::unique_ptr<SynthEngine>> retired_;
    std::string wanted_; // engine to switch to at the next block
    ParameterId volume_ = 0;

    PanelChannel channel_;
    ScopeTap scope_;
    LoadMeter meter_;
    AudioTelemetryChannel telemetry_;
    std::uint32_t clips_ = 0;

    PanelModel panel_;
    Ssd1306Display oled_;
    PanelWorker worker_;
    unsigned sinceStep_ = 0;
    std::uint64_t frames_ = 0;
    bool fresh_ = true;

    std::array<PanelAction, 64> queue_{};
    std::size_t queued_ = 0;
    Goal goal_ = Goal::None;
    std::string goalEngine_;
    int goalPreset_ = -1, patience_ = 0;

    unsigned block_ = kDefaultBlock, nextBlock_ = kDefaultBlock, made_ = 0, at_ = 0;
    std::array<float, kMaxBlock> left_{}, right_{};
    std::array<std::int16_t, 2 * kMaxBlock> pcm_{};
    Resampler resampler_;
    std::string json_;

public:
    std::uint32_t bad = 0; // samples that were not a number
};

std::unique_ptr<Player> player;
char text[256]; // engine ids from the page

} // namespace

EXPORT(create) void create(double rate) {
    EngineRegistry::instance().registerBuiltinEngines();
    // WAVESCAN draws its tables when it is built for the first time, which takes
    // as long as dozens of blocks. Done here, choosing it later is no pause.
    if (auto tables = EngineRegistry::instance().create("wavescan")) tables->initialize(kRate, kMaxBlock);
    player = std::make_unique<Player>(rate);
}
EXPORT(render) void render(int frames) { player->render(static_cast<unsigned>(std::max(0, frames))); }
EXPORT(left) const float* left() { return player->outL.data(); }
EXPORT(right) const float* right() { return player->outR.data(); }
EXPORT(note) void note(int n, int velocity) {
    player->midi(velocity > 0 ? MidiEventType::NoteOn : MidiEventType::NoteOff, n & 127, std::clamp(velocity, 0, 127), 0);
}
EXPORT(control) void control(int number, int value) {
    player->midi(MidiEventType::ControlChange, number & 127, std::clamp(value, 0, 127), 0);
}
EXPORT(bend) void bend(int value) { player->midi(MidiEventType::PitchBend, 0, 0, std::clamp(value, -8192, 8191)); }
EXPORT(panic) void panic() { player->panic(); }
EXPORT(turn) void turn(int detents) {
    for (int i = std::min(std::abs(detents), 48); i > 0; --i) player->act(detents > 0 ? PanelAction::Next : PanelAction::Prev);
}
EXPORT(push) void push() { player->act(PanelAction::Select); }
EXPORT(hold) void hold() { player->act(PanelAction::Back); }
EXPORT(home) void home() { player->goHome(); }
EXPORT(roll) void roll() { player->rollDice(); }
EXPORT(textBuffer) char* text_buffer() { return text; }
EXPORT(load) void load(int length, int preset) {
    player->load(std::string(text, static_cast<std::size_t>(std::clamp(length, 0, 255))), preset);
}
EXPORT(frame) const std::uint8_t* frame() { return player->shown.data(); }
EXPORT(frameChanged) int frame_changed() { return player->frameChanged(); }
EXPORT(state) const char* state() { return player->state().c_str(); }
EXPORT(lines) const char* lines() { return player->lines().c_str(); }
EXPORT(catalog) const char* catalog() { return player->catalog().c_str(); }
EXPORT(badSamples) int bad_samples() { return static_cast<int>(player->bad); }
