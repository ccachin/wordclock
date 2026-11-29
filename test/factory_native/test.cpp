#include <cassert>
#include <cstring>
#include <cstdio>
#include "factory_theme_data.h"
#include "ambience_record.h"
#include "automation_rules.h"
using namespace Ambience;
struct Preset {const char* id; const char* name; const char* desc; uint32_t f,r; unsigned fe,fs,re,rs,tr,ch,sp,ss,hour,intensity,dur,fade,harmony;};
#define ROW(symbol,id,name,desc,front,rear,fe,fs,re,rs,tr,ch,sp,ss,hour,intensity,dur,fade,harmony) {id,name,desc,WC_FACTORY_THEME_RGB(front),WC_FACTORY_THEME_RGB(rear),fe,fs,re,rs,tr,ch,sp,ss,hour,intensity,dur,fade,harmony},
static const Preset presets[]={WC_FACTORY_THEME_ROWS(ROW)};
#undef ROW
Record record(const Preset& p){Record r;r.front=p.f;r.rear=p.r;r.frontEffect=p.fe;r.rearEffect=p.re;r.frontSpeed=p.fs;r.rearSpeed=p.rs;r.harmony=p.harmony;r.fade=p.fade;FrontEffects::Settings b;b.enabled=true;b.transition=p.tr;b.chime=p.ch;b.spatial=p.sp;b.spatialSpeed=p.ss;b.hourlyColor=p.hour;b.intensity=p.intensity;b.duration=p.dur;r.behavior=FrontEffects::pack(b);return r;}
int main(){
 static_assert(sizeof(presets)/sizeof(presets[0])==Count,"count");
 const char* legacy[]={"warm-white","ocean","sunset","forest","aurora","ocean-pulse","aurora-flow","rainbow","ember"};
 unsigned front=0,rear=0,transitions=0,chimes=0,spatial=0,hourly=0;
 Table t; t.mask=(1u<<Count)-1;
 for(unsigned i=0;i<Count;++i){const auto& p=presets[i];assert(strlen(p.id)<32&&strlen(p.name)<40&&strlen(p.desc)<150);for(unsigned j=0;j<i;++j)assert(strcmp(p.id,presets[j].id)!=0);if(i<9)assert(!strcmp(p.id,legacy[i]));t.records[i]=record(p);assert(valid(t.records[i]));front|=1u<<p.fe;rear|=1u<<p.re;transitions|=1u<<p.tr;chimes|=1u<<p.ch;spatial|=1u<<p.sp;hourly|=1u<<p.hour;}
 assert(front==7&&rear==31&&transitions==(4095u&~(1u<<6))&&chimes==7&&spatial==7&&hourly==3);
 uint8_t raw[WireBytes],copy[WireBytes];Table decoded;
 assert(encode(t,raw));assert(decode(raw,sizeof(raw),decoded));assert(decoded.mask==t.mask);
 for(unsigned i=0;i<Count;++i)assert(equal(t.records[i],decoded.records[i]));
 for(unsigned i=0;i<WireBytes;++i){memcpy(copy,raw,sizeof(raw));copy[i]^=1;assert(!decode(copy,sizeof(copy),decoded));}
 for(unsigned n=0;n<WireBytes;++n)assert(!decode(raw,n,decoded));
 for(unsigned i=0;i<Count;++i){t.mask=1u<<i;assert(encode(t,raw));assert(decode(raw,sizeof(raw),decoded));assert(decoded.mask==t.mask);assert(equal(t.records[i],decoded.records[i]));}
 t.mask=0;assert(encode(t,raw)&&decode(raw,sizeof(raw),decoded)&&!decoded.mask);
 t.mask=1;t.records[0].frontEffect=4;assert(!encode(t,raw));
 t.records[0]=record(presets[0]);t.records[0].behavior=0xffffffff;assert(!encode(t,raw));
 assert(legacySelection(0xA9EBFF,0x267DD9,0)==1&&legacySelection(0xA9EBFF,0x267DD9,1)==5);
 assert(legacySelection(0x79F2D0,0x7848D8,0)==4&&legacySelection(0x79F2D0,0x7848D8,2)==6);
 assert(legacySelection(0xFFB568,0xA63372,0)==2&&legacySelection(0xC9E8A5,0x296B48,0)==3);
 assert(legacySelection(0xFFE1B4,0xFFFFFF,3)==7&&legacySelection(0xFFB568,0xC53D10,4)==8&&legacySelection(0,0,0)==0);
 AutomationRules::Rule rule;rule.action=1;rule.start=1;rule.end=2;for(unsigned i=0;i<Count;++i){rule.value=i;assert(AutomationRules::valid(rule));}rule.value=Count;assert(!AutomationRules::valid(rule));
 rule.action=3;rule.start=rule.end=0;for(unsigned i=1;i<=FrontEffects::Circle;++i){rule.value=i;assert(AutomationRules::valid(rule));}rule.value=12;assert(!AutomationRules::valid(rule));
 printf("PASS %u ambiences, all animation families, %zu-byte wire format, %zu corruption and truncation positions, stable legacy rule IDs\n",Count,WireBytes,WireBytes*2);
}
