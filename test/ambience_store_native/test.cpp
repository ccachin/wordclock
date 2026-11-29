#include <cassert>
#include <iostream>
#include "LittleFS.h"
#include "theme_library.h"
#include "settings_manager.h"
#include "transition_manager.h"
MockFS LittleFS;
namespace Storage {bool isReady(){return true;}}
namespace SettingsManager {void markChanged(){}}
namespace TransitionManager {void request(uint16_t){} void cancel(){}}
namespace ColorManager {CRGB resolveRearColor(const CRGB&,const CRGB& r,Harmony){return r;} const char* harmonyToString(Harmony h){const char* a[]={"manual","identical","complementary","analogous+","analogous-","triadic"};return a[unsigned(h)];}}
namespace AnimationManager {const char* effectToString(Effect e){const char* a[]={"solid","breathing","color-cycle","rainbow","chase"};return a[unsigned(e)];}}
int main(){
 ThemeManager::begin();ThemeLibrary::begin();auto t=ThemeManager::getTheme();assert(t.preset==0);t.brightness=17;t.frontBrightness=42;t.rearBrightness=33;ThemeManager::setTheme(t);
 for(unsigned i=0;i<Ambience::Count;++i){assert(ThemeLibrary::applyIndex(i));const auto& a=ThemeManager::getTheme();assert(a.preset==i&&a.brightness==17&&a.frontBrightness==42&&a.rearBrightness==33);}
 assert(ThemeLibrary::applyIndex(2));auto original=ThemeManager::getTheme();t=original;t.frontColor=CRGB(0x123456);assert(ThemeLibrary::customize(2,t));assert(ThemeManager::getTheme().frontColor==t.frontColor);auto saved=LittleFS.files["/config/ambiences.dat"];assert(saved.size()==Ambience::WireBytes);
 assert(ThemeLibrary::applyIndex(3));assert(ThemeLibrary::applyIndex(2));assert(ThemeManager::getTheme().frontColor==t.frontColor);
 auto changed=t;changed.frontColor=CRGB(0xabcdef);LittleFS.failRename=true;assert(!ThemeLibrary::customize(2,changed));assert(LittleFS.files["/config/ambiences.dat"]==saved);LittleFS.failRename=false;LittleFS.failWrite=true;assert(!ThemeLibrary::customize(2,changed));LittleFS.failWrite=false;assert(ThemeManager::getTheme().frontColor==t.frontColor);
 ThemeManager::begin();auto boot=ThemeManager::getTheme();boot.preset=2;ThemeManager::setTheme(boot);ThemeLibrary::begin();assert(ThemeManager::getTheme().frontColor==t.frontColor);
 assert(ThemeLibrary::reset(2));assert(ThemeManager::getTheme().frontColor==original.frontColor);assert(ThemeLibrary::customize(2,t));assert(ThemeLibrary::resetAll());assert(ThemeManager::getTheme().frontColor==original.frontColor);
 LittleFS.files["/config/ambiences.dat"][0]^=1;assert(ThemeLibrary::applyIndex(2));assert(ThemeManager::getTheme().frontColor==original.frontColor);assert(!ThemeLibrary::customize(2,t));assert(ThemeLibrary::resetAll());
 Ambience::Table table;assert(ThemeLibrary::loadPersonalizations(table));for(unsigned i=0;i<Ambience::Count;++i){char buf[ThemeLibrary::FactoryEntryCapacity];assert(ThemeLibrary::factoryEntry(i,buf,sizeof(buf),3,table));assert(ThemeLibrary::indexOf(String(i==0?"warm-white":"invalid"))==(i==0?0:-1));}
 std::cout<<"PASS real theme store with mocked LittleFS: selection, brightness, persistence, reset, write/rename failure and corruption recovery\n";
}
