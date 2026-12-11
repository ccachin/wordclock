"""Source-level and translation idempotence checks; not device simulation."""
from pathlib import Path
import json, tempfile, runpy
root=Path(__file__).resolve().parent.parent
main=(root/'src/main.cpp').read_text()
render=(root/'src/render_manager.cpp').read_text()
wifi=(root/'src/wifi_manager.cpp').read_text()
assert 'WifiManager::isOfflineAP()) && !connected && !timeValid' in main
assert 'timeValid\n\n                ? State::Ready' in main
assert 'waiting || systemIcon' in render and '!nightActive && !previewActive && !maintenance' in render
assert 'StatusManager::drawFrontIcon();' in render
assert wifi.index('manager.setAPCallback') < wifi.index('manager.startConfigPortal(') < wifi.index('if (connected && isConnected())') < wifi.index('StatusManager::showPortalSuccess()') < wifi.index('ESP.restart()')
with tempfile.TemporaryDirectory() as d:
    path=Path(d)/'d1'/'WiFiManager'; path.mkdir(parents=True)
    (path/'library.json').write_text(json.dumps({'version':'2.0.17'}))
    header=path/'wm_strings_en.h'
    header.write_bytes(b'>Configure WiFi</button>\n>Save</button>\n>Refresh</button>\nSaving Credentials<br/>Trying to connect ESP to network.<br />If it fails reconnect to AP to try again')
    class Env:
        def subst(self,s): return d if s=='$PROJECT_LIBDEPS_DIR' else 'd1'
    for _ in range(2):
        runpy.run_path(str(root/'tools/translate_wifi.py'),init_globals={'Import':lambda _:None,'env':Env()})
    text=header.read_text(encoding='utf-8')
    assert text.count('Configuration envoyée')==1 and 'coche verte' in text and 'Si la connexion échoue' in text
    assert 'Configuration terminée' not in text
print('PASS source integration and translation fixture (not ESP8266 integration)')
