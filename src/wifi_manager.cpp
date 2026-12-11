#include "wifi_manager.h"
#include "web_server.h"
#include "status_manager.h"
#include <ESP8266WiFi.h>
#include <WiFiManager.h>
extern "C" {
#include <user_interface.h>
}

namespace WifiManager
{
    static WiFiManager manager;
    constexpr char AP_NAME[] = "Wordclock-Setup";
    constexpr char AP_PASSWORD[] = "Wordclock123";
    constexpr uint32_t STARTUP_TIMEOUT = 30000;
    constexpr uint32_t RECONNECT_TIMEOUT = 30000;
    constexpr uint32_t PORTAL_RETRY = 15000;

    static bool wasConnected = false;
    static bool everConnected = false;
    static bool needsSetup = false;
    static bool portalAttempted = false;
    static uint32_t disconnectedSince = 0;
    static uint32_t lastPortalAttempt = 0;

    static bool offlineAP = false;
    bool isOfflineAP() { return offlineAP; }
    static void stopOfflineAP() {
        if (!offlineAP) return;
        WiFi.softAPdisconnect(true);
        offlineAP = false;
    }
    static bool startOfflineAP() {
        if (offlineAP) return true;
        char name[24];
        snprintf(name, sizeof(name), "Wordclock-%06X", static_cast<unsigned>(ESP.getChipId()));
        WiFi.mode(WIFI_AP_STA);
        offlineAP = WiFi.softAP(name, AP_PASSWORD);
        if (!offlineAP) WiFi.mode(WIFI_STA);
        else Serial.println("Offline access: http://192.168.4.1");
        return offlineAP;
    }

    bool isConnected() { return WiFi.status() == WL_CONNECTED; }
    bool isPortalActive() { return manager.getConfigPortalActive(); }
    String getIPAddress() { return (isConnected() ? WiFi.localIP() : WiFi.softAPIP()).toString(); }

    void begin()
    {
        WiFi.mode(WIFI_STA);
        WiFi.hostname("wordclock");
        WiFi.setAutoReconnect(true);
        needsSetup = !manager.getWiFiIsSaved();
        disconnectedSince = millis();
        if (!needsSetup) WiFi.begin();
        // Direct offline access is started by update(); setup uses an isolated reboot.
    }

    // One-shot configuration request. RTC user memory words 96-97 are outside
    // the first 32 words reserved by the Arduino OTA mechanism.
    static constexpr uint32_t PORTAL_RTC_OFFSET = 96;
    static constexpr uint32_t PORTAL_MAGIC = 0x57435034;

    void runEarlyPortal() {
        uint32_t marker[2] = {};
        if (!ESP.rtcUserMemoryRead(PORTAL_RTC_OFFSET, marker, sizeof(marker)) ||
            marker[0] != PORTAL_MAGIC || marker[1] != ~PORTAL_MAGIC) return;
        // Consume before starting: a crash must return to ordinary boot.
        marker[0] = marker[1] = 0;
        if (!ESP.rtcUserMemoryWrite(PORTAL_RTC_OFFSET, marker, sizeof(marker))) {
            Serial.println(F("[WIFI-SETUP] cannot consume boot marker; normal boot"));
            return;
        }
        WiFi.mode(WIFI_STA);
        WiFi.setAutoReconnect(false);
        wifi_station_disconnect(); // do not erase credentials
        delay(500);
        manager.setConfigPortalBlocking(true);
        manager.setConfigPortalTimeout(120);
        manager.setConnectTimeout(20);
        manager.setSaveConnectTimeout(20);
        manager.setConnectRetries(1);
        manager.setTitle("Wordclock");
        manager.setShowPassword(false);
        const char* menu[] = {"wifi", "wifinoscan", "exit"};
        manager.setMenu(menu, 3);
        Serial.printf("[WIFI-SETUP] early boot heap=%lu block=%lu\n",
                      (unsigned long)ESP.getFreeHeap(), (unsigned long)ESP.getMaxFreeBlockSize());
        manager.setAPCallback([](WiFiManager*) { StatusManager::showPortalReady(); });
        const bool connected = manager.startConfigPortal(AP_NAME, AP_PASSWORD);
        Serial.printf("[WIFI-SETUP] returned connected=%u heap=%lu block=%lu\n",
                      (unsigned)connected, (unsigned long)ESP.getFreeHeap(),
                      (unsigned long)ESP.getMaxFreeBlockSize());
        // Native /wifisave is sent before association. Confirm on the physical
        // clock only after the library reports success AND STA is connected.
        if (connected && isConnected()) {
            StatusManager::showPortalSuccess();
            delay(2000); // isolated portal has returned; no app loop is blocked
        } else {
            delay(300);
        }
        ESP.restart();
        // Do not initialize the application in this configuration session.
        for (;;) delay(100);
    }

    void startConfigPortal()
    {
        uint32_t marker[2] = {PORTAL_MAGIC, ~PORTAL_MAGIC};
        if (!ESP.rtcUserMemoryWrite(PORTAL_RTC_OFFSET, marker, sizeof(marker))) {
            Serial.println(F("[WIFI-SETUP] cannot write boot marker; request aborted"));
            return;
        }
        Serial.println(F("[WIFI-SETUP] deliberate restart into isolated portal"));
        Serial.flush();
        ESP.restart();
    }

    bool clearSavedNetwork()
    {
        manager.resetSettings();
        return !manager.getWiFiIsSaved();
    }

    void forgetNetwork()
    {
        manager.resetSettings();
        ESP.restart();
    }

    void update()
    {
        const bool connected = isConnected();
        if (connected)
        {
            if (offlineAP && WiFi.softAPgetStationNum() == 0 && !WebServer::firmwareSessionActive()) stopOfflineAP();
            if (!wasConnected)
            {
                Serial.println("Wi-Fi connected");
                Serial.println(getIPAddress());
                everConnected = true;
                needsSetup = false;
            }
            portalAttempted = false;
        }
        else
        {
            if (wasConnected)
            {
                disconnectedSince = millis();
                portalAttempted = false;
                Serial.println("Wi-Fi disconnected");
            }
            const uint32_t now = millis();
            const uint32_t timeout = everConnected ? RECONNECT_TIMEOUT : STARTUP_TIMEOUT;
            if (!isPortalActive() && !offlineAP &&
                (needsSetup || now - disconnectedSince >= timeout) &&
                (!portalAttempted || now - lastPortalAttempt >= PORTAL_RETRY))
            {
                portalAttempted = true;
                lastPortalAttempt = now;
                startOfflineAP();
            }
        }
        wasConnected = connected;
    }
}
