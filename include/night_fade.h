#pragma once
#include <stdint.h>

namespace RenderManager {
// Independent final-output fade. No allocation, no LED snapshots.
class NightFade {
public:
    static constexpr uint32_t Duration = 5000;
    struct Levels { uint8_t global; uint8_t rearGate; };
    void reset() { *this = NightFade(); }
    bool active() const { return fading; }
    Levels update(uint32_t now, bool night, uint8_t mode, uint8_t limit, uint8_t base) {
        const Levels target = {uint8_t(!night ? base : mode == 2 ? 0 : base < limit ? base : limit),
                               uint8_t(night && mode == 1 ? 0 : 255)};
        if (!ready) {
            ready = true;
            current = target;
        } else if (night != previousNight || (night && (mode != previousMode || limit != previousLimit))) {
            // Start from the last displayed levels, including on reversal.
            from = current;
            started = now;
            fading = true;
        }
        previousNight = night;
        previousMode = mode;
        previousLimit = limit;
        if (fading) {
            const uint32_t elapsed = now - started;
            if (elapsed >= Duration) fading = false;
            else {
                // Smoothstep, fixed point (0..1024); safe on ESP8266.
                const uint32_t t = elapsed * 1024 / Duration;
                const uint32_t eased = t * t * (3072 - 2 * t) / 1048576;
                current = {mix(from.global, target.global, eased), mix(from.rearGate, target.rearGate, eased)};
                // Explicit power-off must remain immediate, even during a fade.
                if (!base) current.global = 0;
                return current;
            }
        }
        current = target;
        return current;
    }
private:
    static uint8_t mix(uint8_t a, uint8_t b, uint32_t t) {
        return uint8_t((uint32_t(a) * (1024 - t) + uint32_t(b) * t + 512) / 1024);
    }
    bool ready = false, fading = false, previousNight = false;
    uint8_t previousMode = 0, previousLimit = 0;
    uint32_t started = 0;
    Levels current = {0,255}, from = {0,255};
};
}
