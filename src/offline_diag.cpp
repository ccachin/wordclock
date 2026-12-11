#ifdef WORDCLOCK_OFFLINE_DIAG
#include "offline_diag.h"
#include <ESP8266WiFi.h>
extern "C" {
#include <user_interface.h>
}
#include "wifi_manager.h"
#include "weather_manager.h"
#include "web_server.h"
#include "web_update_manager.h"
#include "ota_manager.h"

namespace OfflineDiag {
namespace {
bool periodic = true, forced = false, previousPolicy = true;
uint32_t lastSample = 0, lastDrop = 0;
int previousState = -1;
void sample(const char* reason) {
    const bool ap = WifiManager::isOfflineAP();
    Serial.printf("[OFFLINE] ms=%lu reason=%s heap=%lu block=%lu frag=%u sta=%d ap=%u clients=%u portal=%u forced=%u weather=%s valid=%u\n",
        (unsigned long)millis(), reason, (unsigned long)ESP.getFreeHeap(),
        (unsigned long)ESP.getMaxFreeBlockSize(), (unsigned)ESP.getHeapFragmentation(),
        (int)WiFi.status(), (unsigned)ap, (unsigned)(ap ? WiFi.softAPgetStationNum() : 0),
        (unsigned)WifiManager::isPortalActive(), (unsigned)forced,
        WeatherManager::status(), (unsigned)WeatherManager::valid());
}
bool safe() {
    return !WifiManager::isPortalActive() && !WebServer::maintenancePending() &&
        !WebServer::firmwareSessionActive() && !WebUpdateManager::active() && !OTAManager::isUpdating();
}
}
void poll() {
    // Commands are diagnostic-only; no credential setters, reset or flash writes.
    if (!Serial.available()) return;
    const int c = Serial.read();
    switch(c) {
    case 'H': case 'h': sample("manual"); break;
    case 'T': case 't': periodic = !periodic; sample(periodic ? "periodic-on" : "periodic-off"); break;
    case 'D': case 'd':
        if (forced || !safe() || !WifiManager::isConnected()) { Serial.println(F("[OFFLINE] D refused")); break; }
        previousPolicy = WiFi.getAutoReconnect();
        if (!WiFi.setAutoReconnect(false)) { Serial.println(F("[OFFLINE] D policy failed")); break; }
        if (!wifi_station_disconnect()) {
            WiFi.setAutoReconnect(previousPolicy);
            Serial.println(F("[OFFLINE] D disconnect failed")); break;
        }
        forced = true; sample("disconnect"); break;
    case 'R': case 'r':
        if (!forced || !safe()) { Serial.println(F("[OFFLINE] R refused; reboot if needed")); break; }
        if (!WiFi.setAutoReconnect(previousPolicy)) { Serial.println(F("[OFFLINE] R policy failed; reboot if needed")); break; }
        if (!wifi_station_connect()) { Serial.println(F("[OFFLINE] R connect failed; reboot if needed")); break; }
        forced = false; sample("reconnect"); break;
    default: break;
    }
}
void sampleIfDue() {
    const int state = (int)WiFi.status() | (WifiManager::isOfflineAP() ? 256 : 0) | (WifiManager::isPortalActive() ? 512 : 0);
    const uint32_t now = millis();
    if (state != previousState || (periodic && now-lastSample >= 5000)) {
        const bool changed = state != previousState;
        previousState = state; lastSample = now;
        sample(changed ? "state" : "periodic");
    }
}
void phase(const char* name, uint32_t before) {
    const uint32_t after = ESP.getFreeHeap(), now = millis();
    if (before > after && before-after >= 1024 && now-lastDrop >= 1000) {
        lastDrop = now;
        Serial.printf("[OFFLINE] ms=%lu phase=%s heap=%lu->%lu block=%lu\n", (unsigned long)now, name,
            (unsigned long)before, (unsigned long)after, (unsigned long)ESP.getMaxFreeBlockSize());
    }
}
void httpError(int code, const char* uri) {
    Serial.printf("[OFFLINE] ms=%lu http=%d route=%.100s heap=%lu block=%lu\n", (unsigned long)millis(), code, uri,
        (unsigned long)ESP.getFreeHeap(), (unsigned long)ESP.getMaxFreeBlockSize());
}
}
#endif
