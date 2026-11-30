#!/usr/bin/env python3
"""Generate illustrative website weather palettes from firmware sources."""
from __future__ import annotations
import argparse, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_INCLUDE = ROOT.parent / 'Wordclock-2.0-1' / 'include'
DEFAULT_SRC = ROOT.parent / 'Wordclock-2.0-1' / 'src'
DEFAULT_OUTPUT = ROOT / 'data' / 'weather-examples.json'

def macro_palette(header: Path):
    text = header.read_text(encoding='utf-8')
    match = re.search(r'inline\s+unsigned\s+palette\s*\(int\s+c\s*,\s*bool\s+day\)\s*\{([^}]*)\}', text)
    if not match: raise ValueError('WeatherLogic::palette not found')
    rules = re.findall(r'if\s*\((.*?)\)\s*return\s*(\d+)\s*;', match.group(1))
    fallback = re.search(r'return\s+day\s*\?\s*(\d+)\s*:\s*(\d+)\s*;', match.group(1))
    if len(rules) < 4 or not fallback: raise ValueError('Unrecognized weather palette rules')
    return rules, tuple(map(int, fallback.groups()))

def palette_index(code: int, day: bool, rules, fallback):
    for condition, result in rules:
        expression = condition.replace('&&', ' and ').replace('||', ' or ')
        if not re.fullmatch(r'[c0-9 <>=!().andor]+', expression):
            raise ValueError(f'Unsupported palette expression: {condition}')
        if eval(expression, {'__builtins__': {}}, {'c': code}): return int(result)
    return fallback[0] if day else fallback[1]

def colors(manager: Path, name: str):
    text = manager.read_text(encoding='utf-8')
    match = re.search(rf'static\s+const\s+uint32_t\s+{name}\s*\[\]\s*=\s*\{{([^}}]+)\}}\s*;', text)
    if not match: raise ValueError(f'WeatherManager {name} palette not found')
    values = re.findall(r'0x([0-9a-fA-F]{6})', match.group(1))
    if len(values) != 7: raise ValueError(f'Expected 7 {name} weather colors, got {len(values)}')
    return ['#' + value.lower() for value in values]

def effect_rules(manager: Path):
    text = manager.read_text(encoding='utf-8')
    front = re.search(r't\.frontAnimation\.effect\s*=\s*AnimationManager::Effect::(\w+)', text)
    rear = re.search(r't\.rearAnimation\.effect\s*=\s*\(p\s*>=(\d+)\s*&&\s*p\s*<=\s*(\d+)\s*\)\s*\?\s*AnimationManager::Effect::(\w+)\s*:\s*AnimationManager::Effect::(\w+)', text)
    speed = re.search(r't\.rearAnimation\.speed\s*=\s*(\d+)', text)
    if not front or not rear or not speed: raise ValueError('Weather animation overrides not found')
    return front.group(1).lower(), (int(rear.group(1)), int(rear.group(2)), rear.group(3).lower(), rear.group(4).lower()), int(speed.group(1))

def generate(weather_logic: Path, manager: Path):
    rules, fallback = macro_palette(weather_logic)
    front, rear = colors(manager, 'front'), colors(manager, 'rear')
    front_effect, rear_rule, rear_speed = effect_rules(manager)
    examples = [('sunny','Ensoleillé',0,True), ('cloudy','Nuageux',3,True), ('rain','Pluvieux',61,True), ('snow','Neige',71,True), ('storm','Orage',95,True), ('fog','Brouillard',45,True), ('clear-night','Nuit dégagée',0,False)]
    items=[]
    for ident, name, code, day in examples:
        p=palette_index(code,day,rules,fallback)
        lo,hi,animated,fixed=rear_rule
        items.append({'id':ident,'name':name,'weatherCode':code,'day':day,'paletteIndex':p,
                      'front':front[p],'rear':rear[p],'frontEffect':front_effect,
                      'rearEffect':animated if lo<=p<=hi else fixed,'rearSpeed':rear_speed, 'motion': {0:'sunny',1:'clouds',2:'rain',3:'lightning',4:'snow',5:'legacy',6:'legacy'}[p]})
    return {'source':['include/weather_logic.h','src/weather_manager.cpp'],'firmwareBaseline':'3.9.0 + animations météo (3.10.0 en préparation)','weatherAppliedTo':'front-and-rear','intensityPercent':100,'count':len(items),'examples':items}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--weather-logic',type=Path,default=DEFAULT_INCLUDE/'weather_logic.h')
    parser.add_argument('--weather-manager',type=Path,default=DEFAULT_SRC/'weather_manager.cpp')
    parser.add_argument('--output',type=Path,default=DEFAULT_OUTPUT)
    args=parser.parse_args()
    result=generate(args.weather_logic,args.weather_manager)
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f"Generated {len(result['examples'])} firmware weather examples: {args.output}")
if __name__=='__main__': main()
