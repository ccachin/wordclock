#pragma once
#include <Arduino.h>
#include "theme_manager.h"
#include "ambience_record.h"
namespace ThemeLibrary {
    void begin();
    size_t factoryCount();
    constexpr size_t FactoryEntryCapacity = 600;
    bool loadPersonalizations(Ambience::Table& table);
    bool factoryEntry(size_t index, char* output, size_t capacity, uint8_t version, const Ambience::Table& table);
    bool resolveFactory(size_t index, ThemeManager::Theme& theme);
    bool applyTheme(const String& id);
    bool applyIndex(uint8_t index);
    int indexOf(const String& id);
    bool customize(uint8_t index,const ThemeManager::Theme& theme);
    bool reset(uint8_t index);
    bool resetAll();
    uint32_t revision();
    bool sameAmbience(const ThemeManager::Theme& a,const ThemeManager::Theme& b);
}
