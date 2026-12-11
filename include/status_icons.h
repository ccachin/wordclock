#pragma once
#include <stdint.h>
#ifdef ARDUINO_ARCH_ESP8266
#include <pgmspace.h>
#define WC_ICON_STORAGE PROGMEM
#else
#define WC_ICON_STORAGE
#endif

namespace StatusIcons {
constexpr uint8_t Width = 11, Height = 10; // last row includes minute stars
constexpr uint16_t clockRows[Height] WC_ICON_STORAGE = {0x0f8, 0x104, 0x222, 0x421, 0x421, 0x4e1, 0x401, 0x202, 0x104, 0x0f8};
constexpr uint16_t checkRows[Height] WC_ICON_STORAGE = {0x000, 0x000, 0x600, 0x300, 0x180, 0x0c3, 0x066, 0x03c, 0x018, 0x000};
constexpr uint16_t wifi1[Height] WC_ICON_STORAGE = {0x000, 0x000, 0x000, 0x000, 0x000, 0x000, 0x000, 0x000, 0x020, 0x000};
constexpr uint16_t wifi2[Height] WC_ICON_STORAGE = {0x000, 0x000, 0x000, 0x000, 0x000, 0x070, 0x088, 0x000, 0x000, 0x000};
constexpr uint16_t wifi3[Height] WC_ICON_STORAGE = {0x000, 0x000, 0x000, 0x0f8, 0x104, 0x000, 0x000, 0x000, 0x000, 0x000};
constexpr uint16_t wifi4[Height] WC_ICON_STORAGE = {0x000, 0x1fc, 0x202, 0x401, 0x000, 0x000, 0x000, 0x000, 0x000, 0x000};
inline bool pixel(const uint16_t* rows, uint8_t x, uint8_t y) {
    if (x >= Width || y >= Height) return false;
#ifdef ARDUINO_ARCH_ESP8266
    return pgm_read_word(rows + y) & (uint16_t(1) << x);
#else
    return rows[y] & (uint16_t(1) << x);
#endif
}
inline uint8_t wifiBand(uint8_t x, uint8_t y) {
    return pixel(wifi1,x,y) ? 1 : pixel(wifi2,x,y) ? 2 : pixel(wifi3,x,y) ? 3 : pixel(wifi4,x,y) ? 4 : 0;
}
inline bool clockPixel(uint8_t x,uint8_t y) { return pixel(clockRows,x,y); }
inline bool checkPixel(uint8_t x,uint8_t y) { return pixel(checkRows,x,y); }
constexpr uint8_t searchStage(uint32_t elapsed) { return 1 + (elapsed % 1600UL) / 400UL; }
}

#undef WC_ICON_STORAGE
