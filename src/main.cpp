#include <Arduino.h>

#include "leds.h"
#ifdef WORDCLOCK_OFFLINE_DIAG
#include "offline_diag.h"
#endif
#include "automation_manager.h"
#include "weather_manager.h"
#ifdef WORDCLOCK_WEATHER_DIAG
#include "weather_diag.h"
#endif
#include "time_manager.h"
#include "status_manager.h"
#include "wifi_manager.h"
#include "web_server.h"
#include "web_slot_manager.h"
#include "web_update_manager.h"
#include "storage.h"
#include "credentials_manager.h"
#include "theme_manager.h"
#include "theme_library.h"
#include "render_manager.h"
#include "settings_manager.h"
#include "color_manager.h"
#include "ota_manager.h"

using StatusManager::State;

static bool wasConnected = false;

void setup()
{

    Serial.begin(115200);

    Serial.println();

    Serial.println("Wordclock 3.0");

    Serial.println("Starting...");
#ifdef WORDCLOCK_OFFLINE_DIAG
    Serial.println(F("OFFLINE DIAG USB ONLY: H=sample D=disconnect R=reconnect T=toggle periodic"));
#endif
#if defined(WORDCLOCK_WEATHER_ANIM_DIAG)
    Serial.println(F("WEATHER ANIM: C=clouds R=rain L=thunder S=snow F=fog N=night U=sun Q=live !=lightning ?=help"));
#elif defined(WORDCLOCK_WEATHER_DIAG)
    Serial.println(F("WEATHER DIAG: B=budget, W=one, T=ten, X=cancel"));
#endif

    Serial.print("Reset reason: ");
    Serial.println(ESP.getResetReason());
    Serial.print("Reset details: ");
    Serial.println(ESP.getResetInfo());
    Serial.printf("Flash configured: %lu, actual: %lu bytes\n",
                  (unsigned long)ESP.getFlashChipSize(),
                  (unsigned long)ESP.getFlashChipRealSize());
    Serial.printf("Free heap at startup: %lu bytes\n", (unsigned long)ESP.getFreeHeap());

    Serial.println("Boot: LEDs");
    Leds::begin();

    Serial.println("Boot: storage");
    Storage::begin();

    // Complete an interrupted or requested reset before loading any user data.
    if (Storage::factoryResetPending()) {
        Serial.println("Factory reset: recovery started");
        while (!Storage::clearFactoryUserData() || !WifiManager::clearSavedNetwork() || !Storage::finishFactoryReset()) {
            Serial.println("Factory reset incomplete; retrying in 5 seconds");
            delay(5000);
        }
        Serial.println("Factory reset completed");
        ESP.restart();
        return;
    }

    // Factory-reset recovery is still handled first. No application managers
    // or web/OTA listeners have been initialized at this point.
    WifiManager::runEarlyPortal();

    Credentials::begin();

    Serial.println("Boot: managers");
    TimeManager::begin();

    StatusManager::begin();

    ThemeManager::begin();

    SettingsManager::begin();
    ThemeLibrary::begin();
    AutomationManager::begin();
    WeatherManager::begin();

    ColorManager::runDiagnostics();
    if(!Storage::clearLegacyThemes()) Serial.println(F("Legacy themes cleanup incomplete"));

    RenderManager::begin();

    Serial.println("Boot: Wi-Fi");
    WifiManager::begin();

    Serial.println("Boot: web server");
    WebSlotManager::begin();
    WebServer::begin();

    Serial.println("Boot: OTA");
    OTAManager::begin();

    StatusManager::setState(
        State::WifiConnecting);

    Serial.printf("Boot: setup complete; free heap: %lu bytes\n", (unsigned long)ESP.getFreeHeap());
}

void loop()
{

#ifdef WORDCLOCK_OFFLINE_DIAG
    OfflineDiag::poll();
    const uint32_t diagWifiBefore = ESP.getFreeHeap();
#endif
    WifiManager::update();
#ifdef WORDCLOCK_OFFLINE_DIAG
    OfflineDiag::phase("wifi", diagWifiBefore);
#endif

    WebUpdateManager::update();

    OTAManager::update();

    if (WebServer::firmwareSessionActive()) {
        WebServer::update();
        delay(5);
        return;
    }

    if (OTAManager::isUpdating())
    {

        delay(5);

        return;
    }

#ifdef WORDCLOCK_OFFLINE_DIAG
    const uint32_t diagWebBefore = ESP.getFreeHeap();
#endif
    WebServer::update();
#ifdef WORDCLOCK_OFFLINE_DIAG
    OfflineDiag::phase("web", diagWebBefore);
#endif

    bool connected =

        WifiManager::isConnected();

    bool timeValid =

        TimeManager::isValid();

    if (connected && !wasConnected)
    {

        Serial.println(
            "Starting NTP synchronization");

        TimeManager::startNtp();

        StatusManager::setState(
            State::Connected);
    }

    wasConnected = connected;

    if ((WifiManager::isPortalActive() || WifiManager::isOfflineAP()) && !connected && !timeValid)
    {

        StatusManager::setState(
            State::WifiSetupRequired);
    }
    else if (!connected)
    {

        StatusManager::setState(

            timeValid

                ? State::Ready

                : State::WifiConnecting);
    }
    else if (
        StatusManager::getState() !=
        State::Connected)
    {

        StatusManager::setState(

            timeValid

                ? State::Ready

                : State::TimeSyncPending);
    }

    StatusManager::update();

    RenderManager::update();

    SettingsManager::update();
#ifdef WORDCLOCK_WEATHER_DIAG
    // The isolated diagnostic must not compete with automatic weather traffic.
    WeatherDiag::update();
#endif
#if !defined(WORDCLOCK_WEATHER_DIAG) || defined(WORDCLOCK_WEATHER_ANIM_DIAG)
#ifdef WORDCLOCK_OFFLINE_DIAG
    const uint32_t diagWeatherBefore = ESP.getFreeHeap();
#endif
    WeatherManager::update(!WebUpdateManager::active() && !WebServer::maintenancePending() && !WebServer::firmwareSessionActive());
#ifdef WORDCLOCK_OFFLINE_DIAG
    OfflineDiag::phase("weather", diagWeatherBefore);
#endif
#endif

#ifdef WORDCLOCK_OFFLINE_DIAG
    OfflineDiag::sampleIfDue();
#endif
    delay(5);
}