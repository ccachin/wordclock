#pragma once
#include <cstdint>
struct CRGB { uint8_t r=0,g=0,b=0; CRGB()=default; CRGB(uint8_t x,uint8_t y,uint8_t z):r(x),g(y),b(z){} explicit CRGB(uint32_t x):r(x>>16),g(x>>8),b(x){} bool operator==(const CRGB& x)const{return r==x.r&&g==x.g&&b==x.b;} };
