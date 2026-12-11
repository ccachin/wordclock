
#include "status_manager.h"
#include "leds.h"
#include "status_icons.h"

namespace StatusManager
{

    constexpr uint32_t PULSE_PERIOD = 2400;
    constexpr uint32_t CONFIRM_DURATION = 2000;

    static State currentState = State::Starting;

    static uint32_t stateStartedAt = 0;

    // ==================================================
    // Initialization
    // ==================================================

    void begin()
    {

        currentState = State::Starting;

        stateStartedAt = millis();
    }

    // ==================================================
    // State management
    // ==================================================

    void setState(State state)
    {

        if (currentState == state)
        {

            return;
        }

        currentState = state;

        stateStartedAt = millis();
    }

    State getState()
    {

        return currentState;
    }

    bool isActive()
    {

        return currentState != State::Ready;
    }

    // ==================================================
    // State update
    // ==================================================

    void update()
    {

        if (currentState == State::Connected)
        {

            if (millis() - stateStartedAt >=
                CONFIRM_DURATION)
            {

                setState(State::Ready);
            }
        }
    }

    // ==================================================
    // Pulse animation
    // ==================================================

    static CRGB getPulseColor(CRGB color)
    {

        uint32_t elapsed =
            millis() - stateStartedAt;

        uint8_t phase =
            static_cast<uint8_t>(
                (elapsed % PULSE_PERIOD) *
                256UL / PULSE_PERIOD);

        uint8_t intensity =
            sin8(static_cast<uint8_t>(phase - 64));

        color.nscale8_video(intensity);

        return color;
    }

    // ==================================================
    // Status color
    // ==================================================

    CRGB getColor()
    {

        switch (currentState)
        {

        case State::Starting:

            return getPulseColor(CRGB::White);

        case State::WifiConnecting:

            return getPulseColor(CRGB::Blue);

        case State::WifiSetupRequired:

            return getPulseColor(CRGB::Orange);

        case State::TimeSyncPending:

            return getPulseColor(CRGB::Purple);

        case State::Connected:

            return CRGB::Green;

        case State::Ready:

        default:

            return CRGB::Black;
        }
    }

    void drawFrontIcon(State state, uint32_t elapsed)
    {
        using namespace StatusIcons;
        Leds::clearFront();
        // The icons use a bounded, independent brightness like the old dots.
        // Never light the four minute stars as part of a bitmap.
        for (uint8_t y = 0; y < Height; ++y) {
            for (uint8_t x = 0; x < Width; ++x) {
                const uint8_t band = wifiBand(x, y);
                CRGB color = CRGB::Black;
                switch (state) {
                case State::WifiConnecting:
                    if (band && band <= searchStage(elapsed)) color = CRGB(12, 55, 102);
                    break;
                case State::WifiSetupRequired:
                    if (band) {
                        color = CRGB(12, 55, 102);
                        color.nscale8_video(96 + (uint16_t(sin8((elapsed % 3000UL) * 256UL / 3000UL)) * 159U / 255U));
                    }
                    break;
                case State::TimeSyncPending:
                    if (clockPixel(x, y)) color = CRGB(102, 51, 5);
                    break;
                case State::Connected:
                    if (checkPixel(x, y)) color = CRGB(8, 102, 30);
                    break;
                default: break;
                }
                if (color != CRGB::Black) Leds::setFrontPixel(x, y, color);
            }
        }
    }

    void drawFrontIcon()
    {
        drawFrontIcon(currentState, millis() - stateStartedAt);
    }

    void showPortalReady()
    {
        // A steady icon during the native blocking portal is deliberate:
        // no new timer, event loop or radio/LED concurrency is introduced.
        Leds::clear();
        drawFrontIcon(State::WifiSetupRequired, 750);
        Leds::setBrightness(255);
        Leds::show();
    }

    void showPortalSuccess()
    {
        Leds::clear();
        drawFrontIcon(State::Connected, 0);
        Leds::setBrightness(255);
        Leds::show();
    }

}
