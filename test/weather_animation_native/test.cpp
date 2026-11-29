#include "weather_animation.h"
#include <cassert>
#include <cstdio>
using namespace WeatherAnimation;
int main(){
 Engine e; unsigned white=0, rain=0, snow=0, flashes=0;uint32_t prev=0,id=0;
 for(unsigned mode=0;mode<=6;++mode){e=Engine{};unsigned varying=0;
  for(uint32_t t=0;t<120000;t+=25){e.update(mode,t);
   uint8_t lo=255,hi=0;for(unsigned i=0;i<20;++i){auto v=e.rearLevel(i,t);if(v<lo)lo=v;if(v>hi)hi=v;if(mode==4&&v==255)++white;}
   if(hi>lo+50)++varying;
   if(mode==3&&e.serial!=id){if(id)assert(t-prev>=5000);prev=t;id=e.serial;++flashes;}
   if(mode==2&&hi>150)++rain;
   if(mode==4&&hi>150)++snow;
   if(mode==5||mode==6||mode==0)assert(hi==0);
  }
  if(customRear(mode))assert(varying>10);
 }
 assert(white>0&&rain>0&&snow>0&&flashes>=4);
 Engine x;x.update(3,0,true);assert(x.serial==1);x.update(1,100);x.update(3,200,true);assert(x.serial==1);x.update(3,5000,true);assert(x.serial==2);
 Engine wrap;wrap.update(3,0xfffffff0U);wrap.update(3,3000);assert(wrap.serial==1);
 // Verify both event types, varying spatial extent, and no rapid strobe.
 unsigned singles=0,doubles=0;bool broad=false,narrow=false;
 for(unsigned n=0;n<500;++n){Engine b;b.seed=n;b.update(3,100,true);assert(b.count==1||b.count==2);if(b.count==1)++singles;else {++doubles;assert(b.strokes[1].offset>=350);assert(b.strokes[1].offset>=b.strokes[0].width+b.strokes[0].radius*b.strokes[0].lag+100);}
 broad|=b.strokes[0].radius>=6;narrow|=b.strokes[0].radius==1;
 for(unsigned k=0;k<b.count;++k){const auto& s=b.strokes[k];assert(b.lightning(s.center,100+s.offset+6)==s.strength);}
 for(unsigned i=0;i<20;++i){unsigned peaks=0;bool on=false;for(unsigned t=0;t<=b.duration;++t){bool lit=b.lightning(i,100+t)>0;if(lit&&!on)++peaks;on=lit;}assert(peaks<=b.count);assert(b.lightning(i,100+b.duration)==0);}
 }
 assert(singles&&doubles&&broad&&narrow);
 printf("PASS weather motion, white snow cores=%u, rain frames=%u, snow frames=%u, lightning events=%u; single=%u double=%u\n",white,rain,snow,flashes,singles,doubles);
}
