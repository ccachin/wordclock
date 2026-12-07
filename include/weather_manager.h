#pragma once
#include <stddef.h>
#include "theme_manager.h"
namespace WeatherManager {
constexpr size_t PlaceCapacity = 121;
constexpr uint8_t ForecastDays = 4;
struct Daily { uint32_t date=0; int16_t minimum=0, maximum=0; uint8_t code=0; };
struct Config { int32_t lat=0, lon=0; uint8_t enabled=0, forecast=0, zone=0, intensity=30, show=0, configured=0; char place[PlaceCapacity]={}; };
void begin(); bool save(const Config&); bool reset(); const Config& config();
void update(bool allowed); void refresh(); uint32_t revision();
void applyPalette(ThemeManager::Theme&, unsigned palette, uint8_t intensity, uint8_t zone);
void apply(ThemeManager::Theme&, bool allowed); bool valid(); int code(); int day(); int temperature(); int currentCode(); int currentDay(); uint8_t dailyCount(); const Daily& daily(uint8_t index); uint32_t age(); const char* status();
}
