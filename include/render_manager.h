#pragma once
#include "display_state.h"

namespace RenderManager
{

    const DisplayState& displayState();
    void begin();
    uint32_t weatherFlashId();
    uint32_t weatherFlashAge();
    uint8_t weatherFlashChannel(unsigned i, unsigned channel);
#ifdef WORDCLOCK_WEATHER_DIAG
    void testWeather(int palette);
    void testLightning();
#endif
    void update();

}