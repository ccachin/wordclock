#pragma once

#include <Arduino.h>

namespace WifiManager
{

    // Consumes a one-shot RTC request before the application managers start.
    void runEarlyPortal();
    void begin();
    void update();

    bool isConnected();
    bool isPortalActive();
    bool isOfflineAP();

    void startConfigPortal();
    void forgetNetwork();
    bool clearSavedNetwork();

    String getIPAddress();

}