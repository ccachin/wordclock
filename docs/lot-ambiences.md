# 3.7.0-dev — Ambiances lumineuses

Complete firmware + web update. Studio is not shipped. The catalogue contains 14 fixed identities, with at most one saved override per identity. Global and per-face brightness are independent. The separate animations settings are replaced by the selected ambience editor. Saving is explicit, cancel discards the draft. Restore one ambience or the entire catalogue; these operations do not reset network, time, weather or brightness.

## Migration

The first nine numeric rule IDs retain their original order: warm-white/Intemporel, ocean/Océan, sunset/Crépuscule, forest/Forêt, aurora/Aurore, ocean-pulse/Zen, aurora-flow/Cosmos, rainbow/Prisme, ember/Braise. New IDs 9–13 are Porcelaine, Éclipse, Néon, Tempo, Horlogerie. Existing rule schedules remain unchanged but their visual results are intentionally redesigned. Legacy active palettes matching the old factory presets select their nearest preset; otherwise Intemporel is selected. Old custom files in /themes/custom are removed at boot as requested. Old custom APIs return an empty list or reject mutation. Legacy sources are not deleted by this overlay patch. Older firmware cannot necessarily interpret new rule IDs/effects; do not treat a downgrade as a data restore. Back up any old custom themes before updating if needed.

## Storage and rendering

Factory records reside in PROGMEM. Override table /config/ambiences.dat has a version marker, validity mask, 14 fixed 17-byte records and checksum (248 bytes logical file size, excluding LittleFS overhead). A temporary file is verified before replacement; no catalogue write for brightness-only changes. Missing table means defaults; corrupt table falls back to defaults, and reset-all can recover it. Actual power interruption behavior still needs hardware testing. Scheduled themes resolve their own saved appearance and behavior. Weather/night/preview priority and the live home display remain in place. Theme editor preview is illustrative, not a second exact renderer.

## Validation

Run prepare_release.py (full), validate.py and memory_report.py. Native tests include fixed record encoding, all effect families, corruption/truncation, stable rule IDs and production theme library with mocked filesystem. JavaScript tests cover control mapping and home display. Device tests: select several presets; save, switch away/back, reboot, cancel, reset one and all; verify independent brightness, scheduled ambience and weather/night precedence, real display, HTTP and heap under load. Verify actual LittleFS replacement behavior and OTA. No ESP8266 compilation or hardware test was performed in the patch authoring environment.
