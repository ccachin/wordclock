#pragma once
#include <stdint.h>
#include <stddef.h>
namespace ReleaseVersionPolicy {
struct Version { uint32_t major, minor, patch, iteration; bool development; };
inline bool number(const char*& p, uint32_t& value) {
    if (*p < '0' || *p > '9') return false;
    if (*p == '0' && p[1] >= '0' && p[1] <= '9') return false;
    value = 0;
    do {
        const uint32_t digit = *p++ - '0';
        if (value > (UINT32_MAX - digit) / 10) return false;
        value = value * 10 + digit;
    } while (*p >= '0' && *p <= '9');
    return true;
}
inline bool parse(const char* p, Version& v, bool web = false) {
    v = {};
    if (!p) return false;
    size_t n = 0; while (n <= 32 && p[n]) ++n;
    if (n > 32 || !number(p,v.major) || *p != '.') return false;
    ++p; if (!number(p,v.minor) || *p != '.') return false;
    ++p; if (!number(p,v.patch)) return false;
    if (!*p) return true;
    if (web || *p++ != '-' || *p++ != 'd' || *p++ != 'e' || *p++ != 'v') return false;
    v.development = true;
    if (!*p) return true;
    if (*p++ != '.') return false;
    return number(p,v.iteration) && !*p;
}
inline int compare(const Version& a, const Version& b) {
    if (a.major != b.major) return a.major > b.major ? 1 : -1;
    if (a.minor != b.minor) return a.minor > b.minor ? 1 : -1;
    if (a.patch != b.patch) return a.patch > b.patch ? 1 : -1;
    if (a.development != b.development) return a.development ? -1 : 1;
    if (a.iteration != b.iteration) return a.iteration > b.iteration ? 1 : -1;
    return 0;
}
// Equal firmware is permitted for a web-only update, not for a new firmware upload.
inline bool allows(const char* current, const char* proposed, bool experimental, bool web, bool allowEqual = false) {
    Version a{}, b{};
    if (!parse(current,a,web) || !parse(proposed,b,web)) return false;
    if (b.development && !experimental) return false;
    const int order = compare(b,a);
    return order > 0 || (allowEqual && order == 0);
}
}
