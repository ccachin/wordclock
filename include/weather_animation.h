#pragma once
#include <stdint.h>
// Pure integer engine: independent of Arduino, fixed storage, no heap.
namespace WeatherAnimation {
struct Point { int16_t x,y; };
// Rear view, PCB references 122..141. Coordinates normalized 0..100.
constexpr Point rear[20] = {{10,100},{30,100},{50,100},{70,100},{90,100},
 {100,90},{100,70},{100,50},{100,30},{100,10},
 {90,0},{70,0},{50,0},{30,0},{10,0},
 {0,10},{0,30},{0,50},{0,70},{0,90}};
inline uint32_t hash(uint32_t x){ x^=x>>16; x*=0x7feb352dU; x^=x>>15; x*=0x846ca68bU; return x^(x>>16); }
inline int absval(int x){return x<0?-x:x;}
inline uint8_t smooth(unsigned n){if(n>=255)return 255;return uint8_t(n*n*(765-2*n)/65025);}
inline uint8_t peak(int d,int radius){return d>=radius?0:smooth(unsigned(radius-d)*255/radius);}
inline uint8_t wave(uint32_t t,uint32_t period){const uint32_t p=t%period;return smooth(unsigned(p<period/2?p:period-p)*510/period);}
inline uint8_t mul(uint8_t a,uint8_t b){return uint16_t(a)*b/255;}
inline uint8_t max8(uint8_t a,uint8_t b){return a>b?a:b;}
struct Tuning {
 static constexpr uint32_t CloudPeriod=26000, RainPeriod=1600, SnowPeriod=4800;
 static constexpr uint32_t LightningMin=5000, LightningRange=20000;
};
struct Engine {
 uint8_t mode=255; uint32_t started=0, seed=1, next=0, flashAt=0, serial=0;
 struct Stroke {uint16_t offset, width; uint8_t center, radius, strength, lag; bool forward;};
 Stroke strokes[2]{};
 uint16_t duration=0; uint8_t count=0; bool flashing=false;
 void reset(uint8_t p,uint32_t now){mode=p;started=now;seed=hash(now^seed);next=now+3000;flashing=false;}
 void update(uint8_t p,uint32_t now,bool force=false){
  if(p!=mode)reset(p,now);
  if(p!=3)return;
  if(flashing && now-flashAt>=duration)flashing=false;
  if(!flashing && (serial==0 || now-flashAt>=Tuning::LightningMin) && (int32_t(now-next)>=0 || force)){
   seed=hash(seed+1); const uint32_t h=hash(seed^0x91b35U);
   count=(h%100<30)?2:1;
   const unsigned kind=(h>>8)%100;
   strokes[0]={0,uint16_t(75+(h>>16)%145),uint8_t(seed%20),uint8_t(kind<45?1:kind<85?3:6),uint8_t(205+(seed>>16)%51),uint8_t(5+(h>>24)%10),bool(seed&1)};
   duration=strokes[0].width+strokes[0].radius*strokes[0].lag;
   if(count==2){
    const uint32_t r=hash(h);const Stroke& first=strokes[0];
    // An irregular, weaker return stroke, never a periodic strobe.
    // At least 350 ms between onsets and a dark gap after the first stroke.
    const uint16_t offset=uint16_t(duration+100+r%180);
    strokes[1]={uint16_t(offset<350?350:offset),uint16_t(65+(r>>8)%75),uint8_t((first.center+19+(r>>16)%3)%20),uint8_t(1+(r>>20)%3),uint8_t(130+(r>>24)%75),uint8_t(4+(r>>12)%8),first.forward};
    duration=strokes[1].offset+strokes[1].width+strokes[1].radius*strokes[1].lag;
   }
   flashAt=now;flashing=true;++serial;
   next=now+Tuning::LightningMin+(seed>>12)%(Tuning::LightningRange+1);
  }
 }
 static uint8_t envelope(const Stroke& s,uint32_t age){
  if(age>=s.width)return 0;
  const unsigned attack=6,hold=12;
  if(age<attack)return mul(s.strength,uint8_t(age*255/attack));
  if(age<attack+hold)return s.strength;
  return mul(s.strength,smooth((s.width-age)*255/(s.width-attack-hold)));
 }
 uint8_t lightning(unsigned i,uint32_t now)const{
  if(!flashing)return 0;
  const uint32_t t=now-flashAt;
  if(t>=duration)return 0;
  uint8_t out=0;
  for(unsigned k=0;k<count;++k){const Stroke& s=strokes[k];
   const unsigned d=s.forward?(i+20-s.center)%20:(s.center+20-i)%20;
   if(d>s.radius)continue;
   const uint32_t start=s.offset+d*s.lag;if(t<start)continue;
   const uint8_t core=uint8_t(255-d*100/(s.radius+1));
   out=max8(out,mul(envelope(s,t-start),core));
  }return out;
 }
 uint8_t flash(uint32_t now)const{
  if(!flashing)return 0;
  const uint32_t t=now-flashAt;
  if(t>=duration)return 0;
  // Keep preview peak detection aligned with the actual leading LED.
  uint8_t out=0;for(unsigned k=0;k<count;++k){const Stroke& s=strokes[k];if(t>=s.offset)out=max8(out,envelope(s,t-s.offset));}return out;
 }
 uint8_t clouds(Point p,uint32_t t)const{
  // Two independently drifting broad bands, not a global breathing effect.
  int a=int(wave(t,Tuning::CloudPeriod))*160/255-30;
  int b=int(wave(t+17000,37000))*160/255-30;
  unsigned v=peak(absval(p.x-a)+absval(p.y-25)/4,62)*3/4+peak(absval(p.x-b)+absval(p.y-75)/4,58)/2;
  return v>255?255:uint8_t(v);
 }
 uint8_t particles(Point p,uint32_t t,bool snow)const{
  // Four independent falling particles confined to the actual LED columns.
  uint8_t out=0;
  for(unsigned k=0;k<4;k++){
   const uint32_t period=(snow?Tuning::SnowPeriod:Tuning::RainPeriod)+k*(snow?430:170);
   const uint32_t shifted=t+k*period/4;const uint32_t cycle=shifted/period;
   const uint32_t h=hash(cycle+seed+k*137U);const int x=(k&1)?100:0;
   const int y=int(shifted%period)*140/int(period)-20;
   const int drift=snow?int(wave(shifted,period))*8/255:0;
   const int distance=absval(p.x-x)+(snow?absval(p.y-y):absval(p.y-y)*2)+drift;
   const uint8_t shape=peak(snow && distance<=9?0:snow?distance-9:distance,snow?24:42);
   out=max8(out,snow&&shape==255?255:mul(shape,uint8_t(205+h%51)));
  }
  return out;
 }
 uint8_t rearLevel(unsigned i,uint32_t now)const{const uint32_t t=now-started;return mode==1?clouds(rear[i],t):mode==2||mode==4?particles(rear[i],t,mode==4):mode==3?lightning(i,now):0;}
 uint8_t frontLevel(unsigned i,uint32_t now)const{const uint32_t t=now-started;Point p={int16_t((i%11)*10),int16_t((i/11)*10)};if(mode==0)return wave(t,35000);if(mode==1)return clouds(p,t);if(mode==2||mode==4)return wave(t+hash(i)%7000,mode==2?3400:6800);if(mode==3)return flash(now);return 0;}
};
inline bool customRear(unsigned p){return p>=1&&p<=4;}
inline bool customFront(unsigned p){return p<=4;}
}
