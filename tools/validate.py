"""Check a packaged release and optionally stress-test its live HTTP interface (read only)."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import gzip
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import sys
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
import zipfile
from prepare_release import verify, ROOT, versions

class Assets(HTMLParser):
    def __init__(self): super().__init__(); self.paths=[]
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if tag=='script' and a.get('src','').startswith('/'): self.paths.append(a['src'])
        if tag=='link' and a.get('href','').startswith('/'): self.paths.append(a['href'])

def links(html):
    p=Assets(); p.feed(html.decode('utf-8')); return p.paths

def check_web(files):
    paths=links(files['index.html']); assert len(paths)==4,paths
    assert sum(urlsplit(x).path=='/app.js' for x in paths)==1
    for name,companion in [('app.js','community.js'),('style.css','night.js')]:
        assert gzip.decompress(files[companion])==files[name],name
    node=shutil.which('node')
    if node: subprocess.run([node,'--check'],input=files['app.js'],check=True)
    print('PASS linked web assets and gzip equivalents')
    return paths

def source_tests():
    node=shutil.which('node')
    if node:
        for f in (ROOT/'data/www').glob('*.js'): subprocess.run([node,'--check',str(f)],check=True)
        print('PASS JavaScript syntax')
        subprocess.run([node,str(ROOT/'tools/test_display_preview.cjs')],check=True)
        subprocess.run([node,str(ROOT/'tools/test_ambiences.cjs')],check=True)
        subprocess.run([node,str(ROOT/'tools/test_theme_samples.cjs')],check=True)
        subprocess.run([node,str(ROOT/'tools/test_weather_ui.cjs')],check=True)
    else: print('SKIP JavaScript syntax: Node.js absent')
    subprocess.run([sys.executable,str(ROOT/'tools/test_release_authorization.py')],check=True)
    compiler=shutil.which('g++') or shutil.which('clang++')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            exe=Path(tmp)/'effects-test.exe'
            subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(ROOT/'include'),str(ROOT/'test/effects_native/test.cpp'),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
    else: print('SKIP native effects tests: host C++ compiler absent')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            exe=Path(tmp)/'rules-test.exe'
            subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(ROOT/'include'),str(ROOT/'test/rules_native/test.cpp'),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
    else: print('SKIP native automation tests: host C++ compiler absent')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            exe=Path(tmp)/'weather-test.exe'
            subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(ROOT/'include'),str(ROOT/'test/weather_native/test.cpp'),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
            print('PASS native weather palette, expiry and daily forecast tests')
    else: print('SKIP native weather tests: host C++ compiler absent')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            exe=Path(tmp)/'factory-test.exe'
            subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(ROOT/'include'),str(ROOT/'test/factory_native/test.cpp'),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
    else: print('SKIP native factory tests: host C++ compiler absent')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            exe=Path(tmp)/'ambience-store-test.exe'
            mock=ROOT/'test/ambience_store_native'
            subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(mock),'-I',str(ROOT/'include'),str(mock/'test.cpp'),str(ROOT/'src/theme_library.cpp'),str(ROOT/'src/theme_manager.cpp'),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
    else: print('SKIP native ambience store tests: host C++ compiler absent')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            exe=Path(tmp)/'weather-http-test.exe'
            subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(ROOT/'include'),str(ROOT/'test/weather_http_native/test.cpp'),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
    else: print('SKIP native weather HTTP tests: host C++ compiler absent')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            exe=Path(tmp)/'display-test.exe'
            subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(ROOT/'include'),str(ROOT/'test/display_native/test.cpp'),'-o',str(exe)],check=True)
            subprocess.run([str(exe)],check=True)
    else: print('SKIP native display tests: host C++ compiler absent')
    if compiler:
        with tempfile.TemporaryDirectory() as tmp:
            for name,extras in [('http_static_transfer',[]),('release_version_policy',[]),('web_update_space',[str(ROOT/'src/web_update_space.cpp')])]:
                exe=Path(tmp)/(name+'.exe')
                subprocess.run([compiler,'-std=c++11','-Wall','-Wextra','-Werror','-I',str(ROOT/'include'),str(ROOT/f'tools/test_{name}.cpp'),*extras,'-o',str(exe)],check=True)
                subprocess.run([str(exe)],check=True)
    else: print('SKIP native HTTP transfer, release version and storage space tests: host C++ compiler absent')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source-only',action='store_true',help='Build and test unsigned web sources and run host tests; no device or signing key')
    p.add_argument('--release',type=Path,default=ROOT/'dist'/versions()['RELEASE_VERSION'])
    p.add_argument('--host',help='Local HTTP origin, e.g. http://192.168.1.87')
    p.add_argument('--repeat',type=int,default=20,choices=range(1,51),metavar='1-50')
    p.add_argument('--require-weather',action='store_true',help='Require enabled, valid weather with status ok at the end of the live test')
    a=p.parse_args()
    if a.require_weather and not a.host: p.error('--require-weather requires --host')
    if a.source_only:
        if a.host or a.require_weather: p.error('--source-only cannot be used with --host or --require-weather')
        if not shutil.which('node') or not (shutil.which('g++') or shutil.which('clang++')):
            p.error('--source-only requires Node.js and a host C++ compiler')
        from build_web import build
        from generate_web_manifest import generate
        v=versions()
        with tempfile.TemporaryDirectory() as tmp:
            target=Path(tmp)/'web'
            build(ROOT/'data/www',target,v['WEB_VERSION'])
            manifest,_=generate(target,v['WEB_VERSION'],int(v['WEB_API_VERSION']))
            check_web({item['path']:(target/item['path']).read_bytes() for item in manifest['files']})
        source_tests()
        return
    meta=verify(a.release)
    with zipfile.ZipFile(a.release/'web.zip') as z: files={n:z.read(n) for n in z.namelist()}
    paths=check_web(files)
    print('PASS release integrity and manifest')
    source_tests()
    if not a.host:return
    host=a.host.rstrip('/'); u=urlsplit(host)
    if u.scheme!='http' or not u.hostname or u.path or u.query or u.fragment or u.username: p.error('Use a local HTTP origin')
    def get(path, encoding='gzip'):
        req=Request(host+path,headers={'Accept-Encoding':encoding,'Cache-Control':'no-cache','Connection':'close'})
        with urlopen(req,timeout=15) as r:
            data=r.read(); compressed=r.headers.get('Content-Encoding')=='gzip'
            return (gzip.decompress(data) if compressed else data),compressed
    def api(path):return json.loads(get(path)[0])
    before=api('/api/system')
    match = re.fullmatch(r'(\d+)\.(\d+)\.(\d+)(?:-[A-Za-z0-9.-]+)?', before['firmware'])
    assert match, f"Invalid firmware version: {before['firmware']}"
    firmware_version = tuple(map(int, match.groups()))
    if before['webVersion']!=meta['webVersion'] or (meta['firmwareVersion'] and before['firmware']!=meta['firmwareVersion']):
        raise SystemExit(f"Install release first: device firmware={before['firmware']} web={before['webVersion']}; expected firmware={meta['firmwareVersion']} web={meta['webVersion']}")
    minheap=before['freeHeap']; minblock=before['maxFreeBlock']; prev=before['uptime']; failures=[]
    if firmware_version >= (3, 6, 0) or 'sampledMinHeap' in before:
        for k in ('sampledMinHeap','sampledMinBlock'):
            assert type(before.get(k)) is int and 0 <= before[k] <= 81920,(k,before)
        assert before['sampledMinHeap'] <= before['freeHeap'] and before['sampledMinBlock'] <= before['maxFreeBlock'],before
        full=api('/api/themes?version=3')
        factory=api('/api/themes?version=3&factoryOnly=1')
        if firmware_version >= (3, 7, 0):
            expected=['warm-white','ocean','sunset','forest','aurora','ocean-pulse','aurora-flow','rainbow','ember','porcelain','eclipse','neon','tempo','horology']
            assert factory==full and [t['id'] for t in factory]==expected,factory
            assert api('/api/themes/custom')==[], 'Legacy custom catalogue not retired'
            current=api('/api/theme')
            for i,t in enumerate(factory):
                assert t['index']==i and type(t['modified']) is bool and isinstance(t['description'],str),t
                assert re.fullmatch(r'#[0-9A-Fa-f]{6}',t['front']) and re.fullmatch(r'#[0-9A-Fa-f]{6}',t['rear']),t
                assert type(t['frontBehavior']) is int and 0<=t['frontBehavior']<2**30 and 0<=t['fadeDuration']<=5000,t
            assert 0<=current['preset']<len(factory),current
            for k in ('front','rear','harmony','frontEffect','rearEffect','frontSpeed','rearSpeed','frontBehavior','fadeDuration'):
                assert current[k]==factory[current['preset']][k],(k,current)
            print('PASS live 14 ambiences, selected preset and retired custom catalogue')
        else:
            assert len(factory)==9 and factory==[t for t in full if not t['id'].startswith('custom-')],factory
            print('PASS live factory catalogue and full API compatibility')
    endpoints=['/api/status','/api/theme','/api/themes?version=3','/api/device','/api/appearance','/api/night','/api/transitions','/api/clock','/api/wifi','/api/animations','/api/automations','/api/weather']
    if firmware_version >= (3, 6, 5): endpoints.append('/api/display')
    def asset(path):
        try: data,compressed=get(path)
        except Exception as e: raise RuntimeError(f'{path}: {e}') from e
        name=urlsplit(path).path[1:]; assert data==files[name],f'Asset mismatch: {name}'
        if name in ('app.js','style.css'): assert compressed,f'Gzip missing: {name}'
    for i in range(a.repeat):
        try:
            html,_=get('/'); assert html==files['index.html'],'HTML mismatch'
            with ThreadPoolExecutor(max_workers=4) as ex: list(ex.map(asset,paths))
            for ep in endpoints:
                try: result=api(ep)
                except Exception as e: raise RuntimeError(f'{ep}: {e}') from e
                if ep=='/api/display':
                    assert re.fullmatch(r'[0-9a-f]{846}',result['pixels']),result
                    for k,hi in [('mode',6),('weather',4),('zone',2),('animated',1),('capped',1),('brightness',255)]:
                        assert type(result[k]) is int and 0<=result[k]<=hi,(k,result)
                    assert result['temperature'] is None or type(result['temperature']) is int,result
                    assert result['weather']!=1 or result['mode']==1,result
                if ep=='/api/clock':
                    assert isinstance(result['valid'],bool) and result['source'] in ('unknown','manual','ntp'),result
                    assert (bool(re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}',result['local'])) if result['valid'] else result['local']==''),result
                if ep=='/api/wifi': assert isinstance(result['offlineAP'],bool),result
                if ep=='/api/automations':
                    assert result['version']==1 and re.fullmatch(r'[0-9a-f]{288}',result['rules']),result
                if ep=='/api/animations':
                    assert isinstance(result['enabled'],bool) and isinstance(result['hourlyColor'],bool),result
                    for key,lo,hi in [('transition',0,11),('chime',0,2),('spatial',0,2),('spatialSpeed',0,100),('intensity',0,100),('duration',1000,5000)]:
                        assert type(result[key]) is int and lo<=result[key]<=hi,result
                    assert result['duration']%100==0 and result['transition']!=6,result
            state=api('/api/system'); assert state['uptime']>=prev,'Unexpected restart'; assert state['buildId']==before['buildId'],'Build changed'; assert state['webSlotGeneration']==before['webSlotGeneration'],'Slot changed'
            prev=state['uptime'];minheap=min(minheap,state['freeHeap']);minblock=min(minblock,state['maxFreeBlock']);print(f'PASS {i+1}/{a.repeat} RAM={state["freeHeap"]} max={state["maxFreeBlock"]}')
        except Exception as e: failures.append((i+1,str(e)));print(f'FAIL {i+1}/{a.repeat}: {e}')
    for path in paths:
        name=urlsplit(path).path[1:]
        if name in ('app.js','style.css'):
            data,compressed=get(path,'identity'); assert not compressed and data==files[name],f'Plain fallback: {name}'
    print(f'HTTP: {a.repeat-len(failures)}/{a.repeat}; sampled minimum heap={minheap}, largest block={minblock}')
    if a.require_weather:
        weather=api('/api/weather')
        print('Weather:',json.dumps(weather,ensure_ascii=False))
        if weather.get('enabled')!=1 or weather.get('valid') is not True or weather.get('status')!='ok':
            print('FAIL live weather: enabled, valid and status ok required')
            failures.append(('weather',weather.get('status')))
        else: print('PASS live weather')
    if failures: raise SystemExit(1)

if __name__=='__main__': main()
