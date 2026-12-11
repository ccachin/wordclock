#include "status_icons.h"
#include <cassert>
#include <cstdio>
int main() {
    using namespace StatusIcons;
    unsigned bands[5]={}, clock=0, check=0;
    for (unsigned y=0;y<11;++y) for(unsigned x=0;x<11;++x) {
        auto b=wifiBand(x,y); assert(b<=4); ++bands[b];
        clock+=clockPixel(x,y); check+=checkPixel(x,y);
        if(y==10) assert(!b && !clockPixel(x,y) && !checkPixel(x,y));
        assert(b==wifiBand(10-x,y));
    }
    assert(bands[1]==1 && bands[2]==5 && bands[3]==7 && bands[4]==11);
    assert(clock>20 && check>10);
    assert(!clockPixel(11,0) && !checkPixel(0,255) && wifiBand(255,0)==0);
    assert(searchStage(0)==1 && searchStage(399)==1 && searchStage(400)==2 && searchStage(800)==3 && searchStage(1200)==4 && searchStage(1600)==1);
    std::puts("PASS bitmap bounds, minute stars, symmetry, search stages");
}
