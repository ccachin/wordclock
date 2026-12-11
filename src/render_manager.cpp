
#include "render_manager.h"

#include "theme_manager.h"
#include "automation_manager.h"
#include "weather_manager.h"
#include "weather_logic.h"
#include "weather_animation.h"
#include "time_manager.h"
#include "status_manager.h"
#include "animation_manager.h"
#include "wordclock.h"
#include "leds.h"
#include "config.h"
#include "transition_manager.h"
#include "night_manager.h"
#include "night_fade.h"
#include "preview_manager.h"
#include "firmware_update.h"
#include "web_update_manager.h"


namespace RenderManager
{

    // ==================================================
    // Rendering configuration
    // ==================================================

    constexpr uint32_t FRAME_INTERVAL = 25;

    // ==================================================
    // Render state
    // ==================================================

    static uint32_t lastFrameAt = 0;
    static DisplayState displayed;
    const DisplayState& displayState() { return displayed; }

    static uint32_t frontStartedAt = 0, rearStartedAt = 0;
    static AnimationManager::Animation previousFront, previousRear;

    static int lastHour = -1;

    static int lastMinute = -1;



    static bool lastTimeValid = false;
    static bool lastWaiting = false;
    static uint32_t waitingStartedAt = 0;
    static NightFade nightFade;
    static bool lastNightActive = false;
    static uint32_t lastNightRevision = 0;
    static uint32_t lastPreviewRevision = 0;
    static uint32_t lastFrontRevision = 0, lastRuleRevision = 0;
    static uint32_t lastWeatherRevision=0;
    static WeatherAnimation::Engine weatherEngine;
    static bool lastWeatherMotion=false;
    static int lastAppliedPalette=-1;
    static uint32_t flashId=0, flashTime=0;
    static uint8_t flashPeak=0;
    static CRGB flashFrame[Config::REAR_LED_COUNT];
    uint32_t weatherFlashId(){return flashPeak>=200?flashId:0;}
    uint32_t weatherFlashAge(){return millis()-flashTime;}
    uint8_t weatherFlashChannel(unsigned i,unsigned c){const CRGB p=flashFrame[i];return c==0?p.r:c==1?p.g:p.b;}
#ifdef WORDCLOCK_WEATHER_DIAG
    static int diagnosticPalette=-1;
    static bool forceLightning=false;
    static uint32_t diagnosticRevision=0;
    void testWeather(int p){diagnosticPalette=p;forceLightning=false;++diagnosticRevision;}
    void testLightning(){if(diagnosticPalette==3)forceLightning=true;}
#endif
    static bool lastFrontAllowed = false, lastMaintenance = false;
    static uint8_t lastEffectivePreset=255;

    static StatusManager::State lastStatus =

        StatusManager::State::Starting;

    // ==================================================
    // Initialization
    // ==================================================

    void begin()
    {

        TransitionManager::begin();
        NightManager::runDiagnostics();
        nightFade.reset();
        lastNightActive = false;
        lastHour = -1;

        lastMinute = -1;



        lastTimeValid = false;
        lastWaiting = false;
        waitingStartedAt = millis();

        lastFrameAt = millis();

        frontStartedAt = rearStartedAt = millis();

        lastStatus =
            StatusManager::getState();

    }

    // ==================================================
    // Rear rendering
    // ==================================================

    static void renderRear(
        const CRGB &baseColor,
        const AnimationManager::Animation &animation,
        uint32_t elapsed)
    {

        switch (animation.effect)
        {

            // Global effects:
            // calculate one color for all rear LEDs.

        case AnimationManager::Effect::Solid:

        case AnimationManager::Effect::Breathing:

        case AnimationManager::Effect::ColorCycle:
        {

            CRGB color =

                AnimationManager::getColor(

                    baseColor,

                    animation,

                    elapsed);

            Leds::fillRear(color);

            break;
        }

            // Spatial effects:
            // calculate the color of each LED.

        case AnimationManager::Effect::Rainbow:

        case AnimationManager::Effect::Chase:
        {

            for (
                uint16_t index = 0;

                index < Config::REAR_LED_COUNT;

                index++)
            {

                CRGB color =

                    AnimationManager::getColor(

                        baseColor,

                        animation,

                        elapsed,

                        index,

                        Config::REAR_LED_COUNT);

                Leds::setRearPixel(

                    index,

                    color);
            }

            break;
        }
        }
    }

    // ==================================================
    // Main render loop
    // ==================================================

    void update()
    {

        if (FirmwareUpdate::active()) return;

        uint32_t currentMillis = millis();

        if (

            currentMillis - lastFrameAt <

            FRAME_INTERVAL

        )
        {

            return;
        }

        lastFrameAt = currentMillis;

        TimeManager::ClockTime now{};

        bool timeValid =

            TimeManager::getTime(now);

        const bool nightActive = NightManager::isActive(timeValid, now.hour, now.minute);
        const uint32_t nightRevision = NightManager::getRevision();
        const bool nightChanged = nightActive != lastNightActive || nightRevision != lastNightRevision;

        bool timeChanged =

            timeValid &&

            (now.hour != lastHour ||

             now.minute != lastMinute);

        bool timeValidityChanged =

            timeValid != lastTimeValid;

        StatusManager::State status =

            StatusManager::getState();

        bool statusChanged =

            status != lastStatus;

        bool statusActive =

            StatusManager::isActive();

        const bool previewActive = PreviewManager::active();
        const uint32_t previewRevision = PreviewManager::revision();
        const bool previewChanged = previewRevision != lastPreviewRevision;
        if (previewActive || previewChanged) TransitionManager::cancel();
        auto theme = PreviewManager::renderTheme();
        const bool maintenance = WebUpdateManager::active();
        // Night limits the final light output, not the selected ambience.
        const bool rulesAllowed = timeValid && !previewActive && !maintenance;
        AutomationManager::update(currentMillis,rulesAllowed && !nightActive && !nightFade.active() && theme.brightness && theme.frontBrightness);
        const bool weatherAllowed=rulesAllowed && !AutomationManager::hasTheme();
        const auto& weatherConfig=WeatherManager::config();
        bool weatherValid=WeatherManager::valid(), weatherEnabled=weatherConfig.enabled;
        uint8_t weatherZone=weatherConfig.zone, weatherIntensity=weatherConfig.intensity;
        unsigned palette=WeatherLogic::palette(WeatherManager::code(),WeatherManager::day());
#ifdef WORDCLOCK_WEATHER_DIAG
        const bool diagnostic=diagnosticPalette>=0;
        if(diagnostic){weatherValid=weatherEnabled=true;weatherZone=2;weatherIntensity=100;palette=unsigned(diagnosticPalette);}
#endif
        const bool weatherApplied=weatherAllowed && weatherEnabled && weatherValid && weatherIntensity;
        const bool weatherFront=weatherApplied && weatherZone!=0;
        const bool programTheme=rulesAllowed && AutomationManager::hasTheme() && theme.brightness;
        if(weatherApplied) WeatherManager::applyPalette(theme,palette,weatherIntensity,weatherZone);
        const uint8_t beforeCap=theme.brightness;
        AutomationManager::apply(theme,rulesAllowed);
        const bool capped=theme.brightness<beforeCap;
        const auto& effects=theme.behavior;
        AnimationManager::setRenderSettings(effects);
        if(theme.preset!=lastEffectivePreset){
            AnimationManager::cancelFrontEffect();
            if(lastEffectivePreset!=255&&rulesAllowed&&effects.enabled)TransitionManager::request(theme.fadeDuration);
            lastEffectivePreset=theme.preset;
        }
        uint32_t weatherRevision=WeatherManager::revision();
#ifdef WORDCLOCK_WEATHER_DIAG
        weatherRevision+=diagnosticRevision;
#endif
        const uint32_t ruleRevision=AutomationManager::revision();
        const bool continuousAllowed = effects.enabled && timeValid && !previewActive &&
            theme.brightness && theme.frontBrightness && !maintenance;
        // Keep punctual decorative events suppressed at night.
        const bool allowed = continuousAllowed && !nightActive && !nightFade.active();
        if (!allowed) AnimationManager::cancelFrontEffect();
        const uint8_t scheduledEffect=AutomationManager::takeEvent();
        if(allowed&&scheduledEffect)AnimationManager::startFrontEffect(static_cast<FrontEffects::Kind>(scheduledEffect),currentMillis);
        if (allowed && lastTimeValid && timeChanged && !nightChanged && !previewChanged) {
            if (!AnimationManager::frontEffectActive(currentMillis) && FrontEffects::chimeDue(effects.chime,lastHour,lastMinute,now.hour,now.minute,now.second))
                AnimationManager::startFrontEffect(FrontEffects::Cuckoo,currentMillis);
            else if (!AnimationManager::frontEffectActive(currentMillis) &&
                (now.hour!=lastHour || now.minute/5!=lastMinute/5))
                AnimationManager::startFrontEffect(static_cast<FrontEffects::Kind>(effects.transition),currentMillis);
        }
        auto frontAnimation = theme.frontAnimation;
        auto rearAnimation = theme.rearAnimation;
        if (!effects.enabled || maintenance) {
            frontAnimation.effect=rearAnimation.effect=AnimationManager::Effect::Solid;
            TransitionManager::cancel();
        } else if (continuousAllowed && !weatherFront && effects.spatial) {
            frontAnimation.effect=effects.spatial==1 ? AnimationManager::Effect::Rainbow : AnimationManager::Effect::Chase;
            frontAnimation.speed=effects.spatialSpeed;
        }
        // Use the existing transition engine only for a change between valid weather palettes.
        const int appliedPalette=weatherApplied?int(palette):-1;
        if(lastAppliedPalette>=0 && appliedPalette>=0 && appliedPalette!=lastAppliedPalette && effects.enabled && theme.fadeDuration)
            TransitionManager::request(theme.fadeDuration);
        if(lastAppliedPalette>=0 && appliedPalette<0) TransitionManager::cancel();
        lastAppliedPalette=appliedPalette;
        const bool rearWeatherMotion=weatherApplied && weatherZone!=1 && effects.enabled && theme.brightness && theme.rearBrightness && WeatherAnimation::customRear(palette);
        const bool frontWeatherMotion=weatherFront && continuousAllowed && WeatherAnimation::customFront(palette);
        const bool weatherMotion=rearWeatherMotion||frontWeatherMotion;
        bool manualFlash=false;
#ifdef WORDCLOCK_WEATHER_DIAG
        manualFlash=forceLightning;forceLightning=false;
#endif
        weatherEngine.update(weatherMotion?uint8_t(palette):255,currentMillis,manualFlash);
        if(!rearWeatherMotion||palette!=3){flashId=0;flashPeak=0;}
        const bool overlayActive=AnimationManager::frontEffectActive(currentMillis);
        const uint32_t frontRevision=AnimationManager::frontRevision();

        if (frontAnimation.effect != previousFront.effect || frontAnimation.speed != previousFront.speed)
            frontStartedAt = currentMillis;
        if (rearAnimation.effect != previousRear.effect || rearAnimation.speed != previousRear.speed)
            rearStartedAt = currentMillis;
        previousFront = frontAnimation;
        previousRear = rearAnimation;
        bool animationActive = AnimationManager::isAnimated(frontAnimation) ||
                               AnimationManager::isAnimated(rearAnimation) || weatherMotion;

        const bool waiting = !timeValid;
        const bool systemIcon = status == StatusManager::State::Connected ||
            (waiting && status != StatusManager::State::Starting && status != StatusManager::State::Ready);
        if (waiting && !lastWaiting) waitingStartedAt = currentMillis;
        // Do not blend a theme transition into the waiting indicator.
        if (!timeValid) TransitionManager::cancel();
        const bool fadeInTime = effects.enabled && !maintenance && timeValid && lastWaiting && !previewActive && !nightActive;
        if (fadeInTime) TransitionManager::request(theme.fadeDuration);

        // Render only when necessary.

        bool needsRender =

            weatherMotion != lastWeatherMotion || weatherRevision != lastWeatherRevision || ruleRevision != lastRuleRevision || overlayActive || frontRevision != lastFrontRevision || allowed != lastFrontAllowed || maintenance != lastMaintenance ||
            waiting ||
            waiting != lastWaiting ||
            previewChanged ||
            nightChanged ||
            nightFade.active() ||
            timeChanged ||

            timeValidityChanged ||

            statusChanged ||

            statusActive ||

            animationActive ||
            TransitionManager::isActive() ||

            ThemeManager::hasChanged();

        if (!needsRender)
        {

            return;
        }



        // ==============================================
        // Front
        // ==============================================
        const CRGB frontBase=continuousAllowed && !weatherFront ? AnimationManager::hourlyPalette(theme.frontColor,now.hour) : theme.frontColor;

        if (timeValid)
        {

            Wordclock::displayTime(

                now.hour,

                now.minute,

                AnimationManager::getColor(frontBase, frontAnimation, currentMillis - frontStartedAt));
            if (frontAnimation.effect == AnimationManager::Effect::Rainbow || frontAnimation.effect == AnimationManager::Effect::Chase) {
                for (uint16_t i=0;i<Config::FRONT_LED_COUNT-4;++i) {
                    if (Leds::getPixel(i)!=CRGB::Black)
                        Leds::setPixel(i,AnimationManager::getColor(frontBase,frontAnimation,currentMillis-frontStartedAt,i,Config::FRONT_LED_COUNT-4));
                }
            }

            if(frontWeatherMotion && !overlayActive){
                for(uint16_t i=0;i<Config::FRONT_LED_COUNT-4;++i){
                    CRGB c=Leds::getPixel(i);if(c==CRGB::Black)continue;
                    uint8_t a=WeatherAnimation::mul(weatherEngine.frontLevel(i,currentMillis),uint8_t(weatherIntensity*25/100));
                    if(palette==0||palette==3||palette==4) c=blend(c,CRGB::White,a);
                    else if(palette==2)c=blend(c,CRGB(165,220,255),a);
                    else c.nscale8_video(255-a);
                    Leds::setPixel(i,c);
                }
            }
            lastHour = now.hour;

            lastMinute = now.minute;
        }
        else
        {

            Leds::clearFront();
            if (waiting) {
                // Crossfade between adjacent minute dots, one cycle per 1600 ms.
                const uint32_t phase = (currentMillis - waitingStartedAt) % 1600UL;
                const uint8_t dot = phase / 400UL;
                const uint8_t fraction = (phase % 400UL) * 255UL / 400UL;
                const uint8_t nextLevel = ease8InOutQuad(fraction);
                CRGB a = CRGB(255, 225, 180);
                CRGB b = CRGB(255, 225, 180);
                a.nscale8_video((uint8_t)((255U - nextLevel) * 102U / 255U));
                b.nscale8_video((uint8_t)(nextLevel * 102U / 255U));
                Leds::setPixel(Config::MINUTE_LEDS[dot], a);
                Leds::setPixel(Config::MINUTE_LEDS[(dot + 1) % 4], b);
            }
        }

        // ==============================================
        // Rear
        // ==============================================

        const CRGB rearBase=ColorManager::resolveRearColor(frontBase,theme.rearColor,theme.harmony);
        if(rearWeatherMotion){
            for(unsigned i=0;i<Config::REAR_LED_COUNT;++i){
                const uint8_t level=weatherEngine.rearLevel(i,currentMillis);
                CRGB c=rearBase;
                const uint8_t strength=uint8_t(weatherIntensity*255/100);
                if(palette==1){c.nscale8_video(255-WeatherAnimation::mul(190,strength));c=blend(c,CRGB::White,WeatherAnimation::mul(level,uint8_t(120+strength/2)));}
                if(palette==2||palette==4){
                    c.nscale8_video(255-WeatherAnimation::mul(175,strength));
                    CRGB particle=palette==2?CRGB(85,170,255):CRGB::White;
                    particle.nscale8_video(uint8_t(160+strength*95/255));
                    c=blend(c,particle,level);
                }
                if(palette==3){c.nscale8_video(220+WeatherAnimation::wave(currentMillis-weatherEngine.started,15000)/8);c=blend(c,CRGB::White,WeatherAnimation::mul(level,uint8_t(160+strength*95/255)));}
                Leds::setRearPixel(i,blend(rearBase,c,strength));
            }
        }else renderRear(rearBase,rearAnimation,currentMillis-rearStartedAt);

        // ==============================================
        // Status overlay
        // ==============================================

        uint8_t brightness = theme.brightness;
        uint8_t frontBrightness = theme.frontBrightness;
        uint8_t rearBrightness = theme.rearBrightness;
        if (!previewActive && !previewChanged) TransitionManager::apply(currentMillis, timeChanged, brightness, frontBrightness, rearBrightness);
        TransitionManager::remember(brightness, frontBrightness, rearBrightness);
        if (overlayActive && allowed) AnimationManager::applyFrontEffect(currentMillis,frontBase);

        const auto& night = NightManager::getSettings();
        const auto nightLevels = nightFade.update(currentMillis, nightActive,
            static_cast<uint8_t>(night.mode), night.brightness, brightness);
        brightness = nightLevels.global;
        rearBrightness = uint8_t((uint16_t(rearBrightness) * nightLevels.rearGate + 127) / 255);
        // Keep system overlays suppressed until the nocturnal fade has ended.
        const bool nightGuard = nightActive || nightFade.active();

        if (statusActive && !nightGuard)
        {

            Leds::setRearPixel(

                StatusManager::STATUS_LED_INDEX,

                StatusManager::getColor());
        }

        // ==============================================
        // Global brightness
        // ==============================================

        // Scale after transition snapshots and night/status processing.
        // Keep snapshots unscaled to avoid cumulative attenuation.
        for (uint16_t i = 0; i < Config::TOTAL_LED_COUNT; ++i) {
            const uint8_t percent = i < Config::FRONT_LED_COUNT ? frontBrightness : rearBrightness;
            if (percent == 100) continue;
            CRGB c = Leds::getPixel(i);
            c.r = (uint16_t(c.r) * percent + 50) / 100;
            c.g = (uint16_t(c.g) * percent + 50) / 100;
            c.b = (uint16_t(c.b) * percent + 50) / 100;
            Leds::setPixel(i, c);
        }
        // Use full controller brightness only for the system indicator frame.
        // Preserve the normal rear output by applying its global scale in software.
        // A zero global brightness (off) or zero front brightness still hides the dots.
        if ((waiting || systemIcon) && brightness > 0 && frontBrightness > 0 && !nightGuard && !previewActive && !maintenance) {
            for (uint16_t i = Config::REAR_LED_START; i < Config::TOTAL_LED_COUNT; ++i) {
                CRGB c = Leds::getPixel(i);
                c.nscale8(brightness);
                Leds::setPixel(i, c);
            }
            // Rebuild the indicator after ordinary theme scaling.
            if (systemIcon) {
                StatusManager::drawFrontIcon();
            } else {
                const uint32_t phase = (currentMillis - waitingStartedAt) % 1600UL;
                const uint8_t dot = phase / 400UL;
                const uint8_t level = ease8InOutQuad((phase % 400UL) * 255UL / 400UL);
                CRGB a(255, 225, 180), b(255, 225, 180);
                a.nscale8_video((255U - level) * 102U / 255U);
                b.nscale8_video(level * 102U / 255U);
                Leds::clearFront();
                Leds::setPixel(Config::MINUTE_LEDS[dot], a);
                Leds::setPixel(Config::MINUTE_LEDS[(dot + 1) % 4], b);
            }
            Leds::setBrightness(255);
        } else {
            Leds::setBrightness(brightness);
        }

        Leds::show();
        // Record the actual scaled rear frame at the lightning peak, so a slow
        // browser poll can replay a missed short flash once, not generate one.
        if(rearWeatherMotion&&palette==3&&weatherEngine.flashing){
            if(flashId!=weatherEngine.serial){flashId=weatherEngine.serial;flashTime=currentMillis;flashPeak=0;}
            const uint8_t peak=weatherEngine.flash(currentMillis);
            if(peak>=flashPeak){flashPeak=peak;for(unsigned i=0;i<Config::REAR_LED_COUNT;++i){
                const CRGB c=Leds::getPixel(Config::REAR_LED_START+i);const uint8_t b=FastLED.getBrightness();
                flashFrame[i]=CRGB(previewChannel(c.r,b),previewChannel(c.g,b),previewChannel(c.b,b));
            }}
        }
        const bool nightRearVisible = nightLevels.rearGate != 0;
        const bool visibleWeather = weatherApplied && (!nightActive || nightWeatherVisible(weatherZone, brightness,
            frontBrightness, rearBrightness, nightRearVisible));
        displayed=describeFrame(theme.brightness!=0,nightActive,timeValid,previewActive,
            programTheme,visibleWeather,capped,weatherEnabled,weatherValid,
            weatherIntensity!=0,weatherZone,maintenance,
            animationActive || overlayActive || waiting || TransitionManager::isActive() || nightFade.active() || statusActive);

        lastStatus = status;

        lastTimeValid = timeValid;
        lastWaiting = waiting;
        lastNightActive = nightActive;
        lastNightRevision = nightRevision;
        lastPreviewRevision = previewRevision;
        lastFrontRevision = frontRevision;
        lastRuleRevision = ruleRevision;
        lastWeatherRevision = weatherRevision;
        lastWeatherMotion = weatherMotion;
        lastFrontAllowed = allowed;
        lastMaintenance = maintenance;

        ThemeManager::markRendered();
    }

}
