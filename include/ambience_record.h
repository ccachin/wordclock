#pragma once
#include <stdint.h>
#include <stddef.h>
#include <string.h>
#include "front_effects.h"

// Fixed, versioned wire format. No ABI padding or strings on disk.
namespace Ambience {
constexpr uint8_t Count=14, Unselected=255;
struct Record {
    uint32_t front=0, rear=0, behavior=0;
    uint16_t fade=1500;
    uint8_t frontEffect=0,rearEffect=0,frontSpeed=50,rearSpeed=50,harmony=0;
};
inline bool valid(const Record& r) {
    FrontEffects::Settings effects;
    return r.front<=0xffffff && r.rear<=0xffffff && r.fade<=5000 && r.frontEffect<=2 && r.rearEffect<=4 &&
        r.frontSpeed<=100 && r.rearSpeed<=100 && r.harmony<=5 && FrontEffects::unpack(r.behavior,effects);
}
inline bool equal(const Record& a,const Record& b) {
    return a.front==b.front && a.rear==b.rear && a.behavior==b.behavior && a.fade==b.fade &&
        a.frontEffect==b.frontEffect && a.rearEffect==b.rearEffect && a.frontSpeed==b.frontSpeed && a.rearSpeed==b.rearSpeed && a.harmony==b.harmony;
}
struct Table { uint16_t mask=0; Record records[Count]; };
constexpr size_t RecordBytes=17, WireBytes=6+Count*RecordBytes+4;
inline void put(uint8_t* p,uint32_t value,unsigned n){for(unsigned i=0;i<n;++i)p[i]=uint8_t(value>>(8*i));}
inline uint32_t get(const uint8_t* p,unsigned n){uint32_t x=0;for(unsigned i=0;i<n;++i)x|=uint32_t(p[i])<<(8*i);return x;}
inline uint32_t checksum(const uint8_t* p,size_t n){uint32_t h=2166136261u;while(n--){h^=*p++;h*=16777619u;}return h;}
inline void encodeRecord(const Record& r,uint8_t* p){put(p,r.front,3);put(p+3,r.rear,3);p[6]=r.frontEffect;p[7]=r.rearEffect;p[8]=r.frontSpeed;p[9]=r.rearSpeed;p[10]=r.harmony;put(p+11,r.behavior,4);put(p+15,r.fade,2);}
inline Record decodeRecord(const uint8_t* p){Record r;r.front=get(p,3);r.rear=get(p+3,3);r.frontEffect=p[6];r.rearEffect=p[7];r.frontSpeed=p[8];r.rearSpeed=p[9];r.harmony=p[10];r.behavior=get(p+11,4);r.fade=get(p+15,2);return r;}
inline bool encode(const Table& t,uint8_t* p){
    if(t.mask>>Count)return false;
    memcpy(p,"AMB1",4);put(p+4,t.mask,2);
    for(unsigned i=0;i<Count;++i){uint8_t* dest=p+6+i*RecordBytes;if(t.mask&(1u<<i)){if(!valid(t.records[i]))return false;encodeRecord(t.records[i],dest);}else memset(dest,0,RecordBytes);}
    put(p+WireBytes-4,checksum(p,WireBytes-4),4);return true;
}
inline bool decode(const uint8_t* p,size_t n,Table& t){
    if(n!=WireBytes||memcmp(p,"AMB1",4)||get(p+WireBytes-4,4)!=checksum(p,WireBytes-4))return false;
    const uint16_t mask=get(p+4,2);if(mask>>Count)return false;
    for(unsigned i=0;i<Count;++i)if(mask&(1u<<i))if(!valid(decodeRecord(p+6+i*RecordBytes)))return false;
    t.mask=mask;for(unsigned i=0;i<Count;++i)t.records[i]=decodeRecord(p+6+i*RecordBytes);return true;
}
// Preserve the meaning of legacy numeric rules: first 9 entries keep their IDs/order.
inline uint8_t legacySelection(uint32_t f,uint32_t r,uint8_t rearEffect){
    if(f==0xA9EBFF&&r==0x267DD9)return rearEffect==1?5:1;
    if(f==0x79F2D0&&r==0x7848D8)return rearEffect==2?6:4;
    if(f==0xFFB568&&r==0xA63372)return 2;
    if(f==0xC9E8A5&&r==0x296B48)return 3;
    if(f==0xFFE1B4&&r==0xFFFFFF&&rearEffect==3)return 7;
    if(f==0xFFB568&&r==0xC53D10)return 8;
    return 0;
}
}
