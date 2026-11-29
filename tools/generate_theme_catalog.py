#!/usr/bin/env python3
"""Generate the public website's factory ambience catalogue from firmware data."""
from __future__ import annotations
import argparse, ast, json, re
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
DEFAULT_SOURCE=ROOT.parent/'Wordclock-2.0-1'/'include'/'factory_theme_data.h'
DEFAULT_OUTPUT=ROOT/'data'/'themes.json'

def fields(payload: str) -> list[str]:
    out=[]; start=0; quoted=False; escaped=False
    for i,ch in enumerate(payload):
        if escaped: escaped=False; continue
        if ch=='\\' and quoted: escaped=True; continue
        if ch=='"': quoted=not quoted
        elif ch==',' and not quoted: out.append(payload[start:i].strip());start=i+1
    out.append(payload[start:].strip());return out

def parse(source: Path) -> list[dict]:
    text=source.read_text(encoding='utf-8')
    rows=[]
    for line in text.splitlines():
        match=re.match(r'\s*X\((.*)\)\s*\\?\s*$',line)
        if not match: continue
        f=fields(match.group(1))
        if len(f)!=19: raise ValueError(f"Expected 19 fields, found {len(f)}: {line}")
        symbol,ident,name,description,front,rear,fe,fs,rear_effect,rear_speed,transition,chime,spatial,spatial_speed,hourly,intensity,duration,fade,harmony=f
        unquote=ast.literal_eval
        rows.append({'id':unquote(ident),'name':unquote(name),'description':unquote(description),
          'front':'#'+front.lower(),'rear':'#'+rear.lower(),
          'frontEffect':int(fe),'frontSpeed':int(fs),'rearEffect':int(rear_effect),'rearSpeed':int(rear_speed),
          'transition':int(transition),'chime':int(chime),'spatial':int(spatial),
          'spatialSpeed':int(spatial_speed),'hourlyPalette':int(hourly),'intensity':int(intensity),
          'durationMs':int(duration),'fadeDurationMs':int(fade),'harmony':int(harmony)})
    if len(rows)!=14: raise ValueError(f'Expected 14 factory ambiances, found {len(rows)}')
    return rows

def main() -> None:
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source',type=Path,default=DEFAULT_SOURCE,help='Path to firmware include/factory_theme_data.h')
    p.add_argument('--output',type=Path,default=DEFAULT_OUTPUT,help='Generated JSON path (default: data/themes.json)')
    a=p.parse_args()
    data={'source':'include/factory_theme_data.h','firmwareBaseline':'3.9.0','count':14,'themes':parse(a.source)}
    a.output.parent.mkdir(parents=True,exist_ok=True)
    a.output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Generated {len(data["themes"])} themes: {a.output}')
if __name__=='__main__': main()
