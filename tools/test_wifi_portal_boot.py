"""Source-level regression checks; does not simulate the ESP8266 or SDK."""
from pathlib import Path
import re
root = Path(__file__).resolve().parent.parent
w = (root / "src/wifi_manager.cpp").read_text()
m = (root / "src/main.cpp").read_text()
h = (root / "include/wifi_manager.h").read_text()
web = (root / "src/web_server.cpp").read_text()
assert "WORDCLOCK_OFFLINE_DIAG" not in w
assert "void runEarlyPortal();" in h
assert m.index("Storage::factoryResetPending()") < m.index("WifiManager::runEarlyPortal();") < m.index("Credentials::begin();") < m.index("WifiManager::begin();")
assert w.count("manager.startConfigPortal(") == 1
boot = w.split("void runEarlyPortal()", 1)[1].split("void startConfigPortal()", 1)[0]
assert boot.index("rtcUserMemoryRead") < boot.index("marker[0] = marker[1] = 0") < boot.index("rtcUserMemoryWrite") < boot.index("manager.startConfigPortal(") < boot.index("ESP.restart()")
assert "setConfigPortalBlocking(true)" in boot and "setConfigPortalTimeout(120)" in boot
assert "wifi_station_disconnect()" in boot and "resetSettings()" not in boot
assert "setAutoReconnect(true)" in w and "startOfflineAP();" in w
assert "SettingsManager::save()" in web.split("static void handleWifiAction()",1)[1].split("// ==================================================",1)[0]
assert "X-Wordclock-Action" in web and "authorizeWebUpdate()" in web.split("static void handleWifiAction()",1)[1].split("// ==================================================",1)[0]
print("PASS isolated portal source checks (not an ESP8266 integration test)")
