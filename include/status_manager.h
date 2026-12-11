
#pragma once

#include <Arduino.h>
#include <FastLED.h>

namespace StatusManager
{

    enum class State
    {

        Starting,
        WifiConnecting,
        WifiSetupRequired,
        TimeSyncPending,
        Connected,
        Ready
    };

    constexpr uint8_t STATUS_LED_INDEX = 2;

    void begin();
    void update();

    void setState(State state);
    State getState();

    bool isActive();

    CRGB getColor();

    // Draw a system icon into the front buffer only. No show or allocation.
    void drawFrontIcon(State state, uint32_t elapsed);
    void drawFrontIcon();
    // Early portal: managers are not initialized yet.
    void showPortalReady();
    void showPortalSuccess();

}
