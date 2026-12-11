#pragma once
#ifdef WORDCLOCK_OFFLINE_DIAG
#include <Arduino.h>
namespace OfflineDiag {
void poll();
void sampleIfDue();
void phase(const char* name, uint32_t before);
void httpError(int code, const char* uri);
}
#endif
