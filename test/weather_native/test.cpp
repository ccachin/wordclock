#include "weather_logic.h"
#include <cassert>
int main(){for(int i=-1;i<256;i++){if(WeatherLogic::codeValid(i)){assert(WeatherLogic::palette(i,true)<7);assert(WeatherLogic::palette(i,false)<7);}}assert(!WeatherLogic::codeValid(54));assert(WeatherLogic::codeValid(56));assert(WeatherLogic::codeValid(66));assert(WeatherLogic::palette(95,true)==3);assert(WeatherLogic::palette(85,false)==4);assert(WeatherLogic::palette(0,false)==6);assert(WeatherLogic::fresh(10,0xfffffff0));assert(!WeatherLogic::fresh(7200000,0));
 uint32_t date=0;const uint32_t midnight=86400u*20000u;
 assert(WeatherLogic::dailyDate(midnight-3600,3600,0,date)&&date==midnight);
 assert(WeatherLogic::dailyDate(midnight+86400-3600,3600,midnight,date)&&date==midnight+86400);
 assert(WeatherLogic::dailyDate(midnight+18000,-18000,0,date)&&date==midnight);
 assert(!WeatherLogic::dailyDate(midnight,3600,0,date));
 assert(!WeatherLogic::dailyDate(midnight+2*86400,0,midnight,date));
 assert(!WeatherLogic::dailyDate(midnight,86400,0,date));
 assert(WeatherLogic::dailyTemperatures(-12.3f,8.5f));
 assert(!WeatherLogic::dailyTemperatures(10,9));
 assert(!WeatherLogic::dailyTemperatures(-101,8));
 assert(!WeatherLogic::dailyTemperatures(1,71));
 assert(!WeatherLogic::dailyTemperatures(NAN,8));
}
