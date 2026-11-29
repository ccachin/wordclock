#include "web_update_space.h"
#include <cassert>
#include <cstring>
#include <cstdio>
int main() {
    using namespace WebUpdateSpace;
    auto a = estimate(1024000,311296,149606);
    assert(a.sufficient && a.freeBytes == 712704 && a.requiredBytes == 354406 && !a.error);
    assert(estimate(a.requiredBytes,0,149606).sufficient);
    assert(!estimate(a.requiredBytes-1,0,149606).sufficient);
    assert(!estimate(0,0,149606).sufficient);
    assert(!estimate(10,11,149606).sufficient);
    assert(!estimate(1024000,0,0).sufficient);
    assert(!estimate(1024000,0,393217).sufficient);
    assert(estimate(1024000,311296,393216).sufficient);
    assert(!estimate(1024000,1024000,1).sufficient);
    assert(!estimate(1024000,0,0xffffffffu).sufficient);
    auto b = estimate(1024000,622592,199325,8192);
    assert(b.sufficient && b.freeBytes == 401408 && b.requiredBytes == 404125);
    assert(b.reclaimableBytes == 8192 && !b.error);
    assert(!estimate(1024000,622592,199325,2716).sufficient);
    assert(estimate(1024000,622592,199325,2717).sufficient);
    assert(!estimate(1024000,622592,199325).sufficient);
    assert(estimate(1024000,100,199325,0xffffffffu).reclaimableBytes == 100);
    assert(!estimate(0,0,199325,0xffffffffu).sufficient);
    assert(!estimate(1024000,622592,0,0xffffffffu).sufficient);
    puts("18 assertions passed");
}
