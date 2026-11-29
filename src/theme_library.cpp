#include "theme_library.h"
#include <FastLED.h>
#include <pgmspace.h>
#include <LittleFS.h>
#include "factory_theme_data.h"
#include "settings_manager.h"
#include "storage.h"
#include "transition_manager.h"
namespace ThemeLibrary {
namespace {
struct FactoryRecord { const char *id,*name,*description; uint32_t front,rear; uint16_t duration,fade; uint8_t frontEffect,frontSpeed,rearEffect,rearSpeed,transition,chime,spatial,spatialSpeed,hourly,intensity,harmony; };
#define DECL(symbol,id,name,desc,front,rear,fe,fs,re,rs,tr,ch,sp,ss,hour,intensity,dur,fade,harmony) \
 static const char symbol##_id[] PROGMEM=id; static const char symbol##_name[] PROGMEM=name; static const char symbol##_desc[] PROGMEM=desc;
WC_FACTORY_THEME_ROWS(DECL)
#undef DECL
#define ROW(symbol,id,name,desc,front,rear,fe,fs,re,rs,tr,ch,sp,ss,hour,intensity,dur,fade,harmony) \
 {symbol##_id,symbol##_name,symbol##_desc,WC_FACTORY_THEME_RGB(front),WC_FACTORY_THEME_RGB(rear),dur,fade,fe,fs,re,rs,tr,ch,sp,ss,hour,intensity,harmony},
static const FactoryRecord factory[] PROGMEM={ WC_FACTORY_THEME_ROWS(ROW) };
#undef ROW
static_assert(sizeof(factory)/sizeof(factory[0])==Ambience::Count,"Catalogue count");
static const char path[]="/config/ambiences.dat",tmp[]="/config/ambiences.tmp";
uint32_t rev=0;
FactoryRecord factoryAt(size_t i){FactoryRecord r;memcpy_P(&r,&factory[i],sizeof(r));return r;}
uint32_t rgb(CRGB c){return uint32_t(c.r)<<16|uint32_t(c.g)<<8|c.b;}
Ambience::Record defaults(const FactoryRecord& f){
    Ambience::Record r;r.front=f.front;r.rear=f.rear;r.fade=f.fade;r.frontEffect=f.frontEffect;r.rearEffect=f.rearEffect;r.frontSpeed=f.frontSpeed;r.rearSpeed=f.rearSpeed;r.harmony=f.harmony;
    FrontEffects::Settings b;b.enabled=true;b.transition=f.transition;b.chime=f.chime;b.spatial=f.spatial;b.spatialSpeed=f.spatialSpeed;b.hourlyColor=f.hourly;b.intensity=f.intensity;b.duration=f.duration;r.behavior=FrontEffects::pack(b);return r;
}
Ambience::Record record(const ThemeManager::Theme& t){Ambience::Record r;r.front=rgb(t.frontColor);r.rear=rgb(t.rearColor);r.frontEffect=uint8_t(t.frontAnimation.effect);r.rearEffect=uint8_t(t.rearAnimation.effect);r.frontSpeed=t.frontAnimation.speed;r.rearSpeed=t.rearAnimation.speed;r.harmony=uint8_t(t.harmony);r.behavior=FrontEffects::pack(t.behavior);r.fade=t.fadeDuration;return r;}
Ambience::Record resolved(uint8_t i,const Ambience::Table& table){return table.mask&(1u<<i)?table.records[i]:defaults(factoryAt(i));}
void assign(uint8_t i,const Ambience::Record& r,ThemeManager::Theme& t){
    t.preset=i;t.frontColor=CRGB(r.front);t.rearColor=CRGB(r.rear);t.frontAnimation.effect=static_cast<AnimationManager::Effect>(r.frontEffect);t.rearAnimation.effect=static_cast<AnimationManager::Effect>(r.rearEffect);t.frontAnimation.speed=r.frontSpeed;t.rearAnimation.speed=r.rearSpeed;t.harmony=static_cast<ColorManager::Harmony>(r.harmony);FrontEffects::unpack(r.behavior,t.behavior);t.fadeDuration=r.fade;
}
bool read(const char* name,Ambience::Table& t){File f=LittleFS.open(name,"r");if(!f||f.size()!=Ambience::WireBytes)return false;uint8_t raw[Ambience::WireBytes];return f.read(raw,sizeof(raw))==int(sizeof(raw))&&Ambience::decode(raw,sizeof(raw),t);}
bool store(const Ambience::Table& t){
    if(!Storage::isReady())return false;
    if(!LittleFS.exists("/config")&&!LittleFS.mkdir("/config"))return false;
    uint8_t raw[Ambience::WireBytes];if(!Ambience::encode(t,raw))return false;
    File f=LittleFS.open(tmp,"w");if(!f)return false;bool ok=f.write(raw,sizeof(raw))==sizeof(raw);f.flush();f.close();
    // Verify exact bytes before atomic rename. Keep the current file on any failure.
    File check=LittleFS.open(tmp,"r");uint8_t bytes[Ambience::WireBytes];ok=ok&&check&&check.size()==sizeof(bytes)&&check.read(bytes,sizeof(bytes))==int(sizeof(bytes))&&!memcmp(bytes,raw,sizeof(bytes));check.close();
    if(!ok||!LittleFS.rename(tmp,path)){LittleFS.remove(tmp);return false;}return true;
}
bool applyRecord(uint8_t i,const Ambience::Record& r){auto t=ThemeManager::getTheme();bool different=!Ambience::equal(record(t),r);assign(i,r,t);ThemeManager::setTheme(t);if(different&&t.behavior.enabled)TransitionManager::request(t.fadeDuration);return true;}
}
size_t factoryCount(){return Ambience::Count;}
uint32_t revision(){return rev;}
bool sameAmbience(const ThemeManager::Theme& a,const ThemeManager::Theme& b){return Ambience::equal(record(a),record(b));}
bool loadPersonalizations(Ambience::Table& table){table.mask=0;if(!Storage::isReady())return false;if(!LittleFS.exists(path))return true;return read(path,table);}
int indexOf(const String& id){for(unsigned i=0;i<Ambience::Count;++i){char name[32];strcpy_P(name,factoryAt(i).id);if(id==name)return i;}return -1;}
bool resolveFactory(size_t i,ThemeManager::Theme& theme){if(i>=Ambience::Count)return false;Ambience::Table table;if(!loadPersonalizations(table))table.mask=0;assign(i,resolved(i,table),theme);return true;}
bool applyIndex(uint8_t i){if(i>=Ambience::Count)return false;Ambience::Table table;if(!loadPersonalizations(table))table.mask=0;return applyRecord(i,resolved(i,table));}
bool applyTheme(const String& id){const int i=indexOf(id);return i>=0&&applyIndex(i);}
void begin(){auto t=ThemeManager::getTheme();uint8_t i=t.preset<Ambience::Count?t.preset:Ambience::legacySelection(rgb(t.frontColor),rgb(t.rearColor),uint8_t(t.rearAnimation.effect));applyIndex(i);}
bool customize(uint8_t i,const ThemeManager::Theme& theme){
    if(i>=Ambience::Count||!FrontEffects::valid(theme.behavior))return false;
    const auto r=record(theme);if(!Ambience::valid(r))return false;
    Ambience::Table table;if(!loadPersonalizations(table))return false;
    if(!Ambience::equal(resolved(i,table),r)){
        if(Ambience::equal(defaults(factoryAt(i)),r))table.mask&=~(1u<<i);else{table.mask|=1u<<i;table.records[i]=r;}
        if(!store(table))return false;
        ++rev;
    }
    if(ThemeManager::getTheme().preset==i)applyRecord(i,r);
    return true;
}
bool reset(uint8_t i){if(i>=Ambience::Count)return false;auto t=ThemeManager::getTheme();assign(i,defaults(factoryAt(i)),t);return customize(i,t);}
bool resetAll(){Ambience::Table table;if(!store(table))return false;++rev;return applyIndex(ThemeManager::getTheme().preset<Ambience::Count?ThemeManager::getTheme().preset:0);}
bool factoryEntry(size_t i,char* out,size_t cap,uint8_t version,const Ambience::Table& table){
    if(i>=Ambience::Count||!out||!cap)return false;
    const auto f=factoryAt(i);const auto r=resolved(i,table);
    char id[32],name[40],description[150];strcpy_P(id,f.id);strcpy_P(name,f.name);strcpy_P(description,f.description);
    const int n=snprintf_P(out,cap,PSTR("{\"version\":%u,\"id\":\"%s\",\"index\":%u,\"name\":\"%s\",\"author\":\"Wordclock\",\"description\":\"%s\",\"front\":\"#%06lX\",\"rear\":\"#%06lX\",\"frontEffect\":\"%s\",\"rearEffect\":\"%s\",\"frontSpeed\":%u,\"rearSpeed\":%u,\"harmony\":\"%s\",\"frontBrightness\":100,\"rearBrightness\":100,\"frontBehavior\":%lu,\"fadeDuration\":%u,\"modified\":%s}"),unsigned(version),id,unsigned(i),name,description,(unsigned long)r.front,(unsigned long)r.rear,AnimationManager::effectToString(static_cast<AnimationManager::Effect>(r.frontEffect)),AnimationManager::effectToString(static_cast<AnimationManager::Effect>(r.rearEffect)),unsigned(r.frontSpeed),unsigned(r.rearSpeed),ColorManager::harmonyToString(static_cast<ColorManager::Harmony>(r.harmony)),(unsigned long)r.behavior,unsigned(r.fade),(table.mask&(1u<<i))?"true":"false");
    return n>=0&&size_t(n)<cap;
}
}
