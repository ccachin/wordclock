#include "night_fade.h"
#include <cassert>
#include <cstdio>
using RenderManager::NightFade;
int main() {
    for (unsigned mode=0;mode<3;++mode) {
        for (unsigned base=0;base<256;++base) {
            NightFade f;
            auto d=f.update(100,false,mode,13,base);
            assert(d.global==base && d.rearGate==255);
            auto begin=f.update(200,true,mode,13,base);
            assert(begin.global==base && begin.rearGate==255 && f.active());
            auto last=begin;
            for (unsigned t=25;t<=5000;t+=25) {
                auto v=f.update(200+t,true,mode,13,base);
                assert(v.global<=last.global && v.rearGate<=last.rearGate);
                last=v;
            }
            assert(!f.active());
            assert(last.global==(mode==2?0:base<13?base:13));
            assert(last.rearGate==(mode==1?0:255));
            auto exit=f.update(6000,false,mode,13,base);
            assert(exit.global==last.global && exit.rearGate==last.rearGate);
            auto end=f.update(11000,false,mode,13,base);
            assert(end.global==base && end.rearGate==255 && !f.active());
        }
    }
    NightFade f;
    f.update(0,false,0,13,200); f.update(100,true,2,13,200);
    auto mid=f.update(2600,true,2,13,200); assert(mid.global==100);
    auto rev=f.update(2625,false,2,13,200); assert(rev.global==mid.global);
    assert(f.update(7625,false,2,13,200).global==200);
    f.update(8000,true,1,13,200); auto half=f.update(10500,true,1,13,200);
    auto changed=f.update(10525,true,0,13,200); assert(half.global==changed.global && half.rearGate==changed.rearGate);
    assert(f.update(15525,true,0,13,200).rearGate==255);
    assert(f.update(15526,true,0,13,5).global==5);
    f.reset(); f.update(0xfffffff0u,false,0,13,200); f.update(0xfffffff1u,true,0,13,200);
    assert(f.update(0xfffffff1u+5000u,true,0,13,200).global==13);
    f.update(6000,false,0,13,200); assert(f.update(7000,false,0,13,0).global==0);
    puts("PASS night fade: 768 mode/brightness combinations, reversal, settings, power-off and millis wrap");
}
