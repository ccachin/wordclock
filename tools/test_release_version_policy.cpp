#include "release_version_policy.h"
#include <cassert>
#include <cstdio>
using namespace ReleaseVersionPolicy;
int main() {
    Version v{};
    const char* invalid[] = {nullptr,"","3","3.8","3.8.0-","3.8.0-d","3.8.0-de","3.8.0-dev.","3.8.0-dev.01","03.8.0","3.08.0","3.8.00","3.8.0 ","3.8.0-beta","3.8.0-dev.4294967296","4294967296.0.0","1.1.1-dev.1x","+3.8.0","3..0"};
    for (auto s:invalid) assert(!parse(s,v));
    assert(parse("3.8.0-dev",v) && v.development);
    assert(parse("3.8.0-dev.10",v) && v.iteration == 10);
    assert(parse("3.8.0",v) && !v.development);
    assert(!parse("3.8.0-dev",v,true));
    assert(allows("3.7.2-dev","3.8.0-dev",true,false));
    assert(!allows("3.7.2-dev","3.8.0-dev",false,false));
    assert(!allows("3.8.0","3.8.0-dev",true,false));
    assert(allows("3.8.0-dev.10","3.8.0",false,false));
    assert(allows("3.8.0-dev.9","3.8.0-dev.10",true,false));
    assert(!allows("3.8.0-dev.10","3.8.0-dev.9",true,false));
    assert(!allows("3.8.0-dev","3.8.0-dev.0",true,false));
    assert(!allows("3.8.0","3.8.0",false,false));
    assert(allows("3.8.0","3.8.0",false,false,true));
    assert(allows("3.9.0","3.10.0",false,true));
    assert(!allows("3.10.0","3.9.0",false,true));
    assert(!allows("unknown","3.8.0",false,true));
    puts("PASS release version policy: 36 assertions");
}
