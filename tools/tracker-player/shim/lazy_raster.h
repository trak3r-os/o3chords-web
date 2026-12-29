// SPDX-License-Identifier: GPL-3.0-or-later
#pragma once
#include <o3sdk/sim/raster_display.h>

namespace o3sdk::sim {
// Rasterises the latest committed frame if it would change the picture. true: raster.rgba() is a new one.
bool lazy_raster(EveRaster& raster, const RasterDisplay& display);
unsigned lazy_raster_failures();
}  // namespace o3sdk::sim
