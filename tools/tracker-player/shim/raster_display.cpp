// SPDX-License-Identifier: GPL-3.0-or-later
//
// Stands in for o3-sdk/sim/src/raster_display.cpp in the browser, for speed. Same class, same header; the difference: a committed
// display list is kept, and rasterised only when the page takes a picture (lazy_raster()), and not at all when neither the list nor
// RAM_G changed since the last one. The simulator rasterises all 30 frames a second, which is most of the work there is.
#include <o3sdk/sim/raster_display.h>

#include <o3sdk/ui/assets.h>

#include <algorithm>

#include "lazy_raster.h"

namespace o3sdk::sim {

namespace {
std::vector<std::uint32_t> g_latest, g_drawn;
bool g_pending = false;
std::size_t g_uploads = 0;
unsigned g_failures = 0;
}  // namespace

hal::UploadResult upload_chunked(hal::Display& display, std::uint32_t addr, const std::uint8_t* bytes,
                                 std::size_t count) {
  static_assert(hal::kMaxUploadBytes % hal::kUploadAlign == 0, "a chunk keeps the word alignment");
  hal::UploadResult result = hal::UploadResult::Ok;
  for (std::size_t offset = 0; offset < count && result == hal::UploadResult::Ok; offset += hal::kMaxUploadBytes) {
    result = display.upload(addr + static_cast<std::uint32_t>(offset), bytes + offset,
                            std::min<std::size_t>(hal::kMaxUploadBytes, count - offset));
  }
  return result;
}

hal::UploadResult load_assets(hal::Display& display) { return ui::upload_assets(display); }

void RasterDisplay::end_frame() noexcept {
  const std::size_t before = sink_.frames();
  sink_.end_frame();
  if (sink_.frames() == before) {
    return;  // no frame was open
  }
  const std::vector<std::uint32_t>& words = sink_.last_frame();
  peak_words_ = std::max(peak_words_, words.size());
  g_latest = words;
  g_pending = true;
  ++frames_;
}

bool lazy_raster(EveRaster& raster, const RasterDisplay& display) {
  const std::size_t uploads = display.accepted_uploads();
  if (!g_pending) {
    return false;
  }
  g_pending = false;
  if (uploads == g_uploads && g_latest == g_drawn) {
    return false;
  }
  g_uploads = uploads;
  g_drawn = g_latest;
  if (!raster.render(g_latest.data(), g_latest.size())) {
    ++g_failures;
    return false;
  }
  return true;
}

unsigned lazy_raster_failures() { return g_failures; }

}  // namespace o3sdk::sim
