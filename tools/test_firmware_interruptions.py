"""Physical interruption tests, campaign 21.B. Never calls activate."""
import argparse
import base64
import getpass
import hashlib
import json
import secrets
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

p = argparse.ArgumentParser(description=__doc__)
p.add_argument('--base', default='http://192.168.1.87')
p.add_argument('--image', required=True, type=Path)
p.add_argument('--case', choices=['wifi','power-partial','power-verified'], required=True)
a = p.parse_args()
image = a.image.read_bytes()
sig = a.image.with_suffix('.sig').read_bytes()
if len(sig) != 256 or not image or image[0] != 0xe9:
    p.error('Invalid image or signature format')
def basic(password):
    return 'Basic ' + base64.b64encode(('admin:' + password).encode()).decode()
auth = basic(getpass.getpass('Mot de passe administrateur : '))
wrong = basic(secrets.token_hex(24))
params = dict(size=len(image), sha256=hashlib.sha256(image).hexdigest(), confirm='INSTALL', signature=sig.hex())
base = a.base.rstrip('/') + '/api/'

def req(path, query=None, method='POST', body=None, expected=200, credential=auth, action='firmware-update'):
    headers = {'Content-Type': 'text/plain'}
    if credential is not None: headers['Authorization'] = credential
    if action is not None: headers['X-Wordclock-Action'] = action
    url = base + path + ('?' + urlencode(query) if query else '')
    try:
        with urlopen(Request(url, data=body, method=method, headers=headers), timeout=30) as f:
            code, raw = f.status, f.read()
    except HTTPError as e:
        code, raw = e.code, e.read()
    try: result = json.loads(raw)
    except (ValueError, UnicodeError): result = {}
    if code != expected:
        raise RuntimeError(f'{path}: HTTP {code}, expected {expected}; error={result.get("error", result.get("reason", "non-JSON or unspecified"))}')
    return result

def fw(path='', *args, **kwargs):
    return req('system/firmware' + ('/' + path if path else ''), *args, **kwargs)

def check(condition, message):
    if not condition: raise RuntimeError(message)

def authorize():
    for attempt in range(12):
        try: return fw('authorize', params)
        except RuntimeError as exc:
            if 'HTTP 503' not in str(exc) or 'Insufficient verification memory' not in str(exc) or attempt == 11: raise
            print('Memory recovery: retry in 5 seconds', flush=True)
            time.sleep(5)

def start(ticket):
    s = fw('start', dict(token=ticket, confirm='INSTALL'))
    check(s['offset'] == 0 and s['chunkSize'] == 512, 'Unexpected session parameters')
    return s['token'], s['chunkSize']

def status(t, expected=200): return fw('status', dict(token=t), method='GET', expected=expected)
def cancel(t): return fw('cancel', dict(token=t))
def block(t, offset, data, expected=200): return fw('chunk', dict(token=t, offset=offset), method='PUT', body=data, expected=expected)

def snapshot():
    return {k: req(k, method='GET', credential=None, action=None) for k in ('device','appearance','themes','night','transitions')}

def system(): return req('system', method='GET', credential=None, action=None)

before = system()
settings = snapshot()
print('Initial:', before['buildId'], before['uptime'], flush=True)
active = None

def wait_ready():
    for attempt in range(36):
        try:
            state = system()
            if fw(method='GET')['ready']:
                return state
        except Exception:
            pass
        time.sleep(5)
    raise RuntimeError('Device or updater not ready after interruption')

try:
    check(fw(method='GET')['protocol'] == 2, 'Wrong protocol')
    active, chunk = start(authorize()['token'])
    target = len(image) if a.case == 'power-verified' else (len(image)//4//chunk)*chunk
    for off in range(0,target,chunk):
        part=image[off:min(off+chunk,target)]
        check(block(active,off,part)['offset']==off+len(part), 'Offset mismatch')
        if off % 65536 == 0: print(f'{off+len(part)}/{target}',flush=True)
    state=status(active)
    check(state['offset']==target and not state['verified'], 'Unexpected staging state')
    if a.case == 'power-verified':
        check(fw('verify',dict(token=active))['verified'] is True,'Verification failed')
        check(status(active)['verified'] is True,'Session not verified')
    print('STAGED: interruption now; no activation requested.',flush=True)
    pre_cut = system()
    if a.case == 'wifi':
        input('Coupe le Wi-Fi du point acces de la Wordclock (pas seulement celui du PC), puis Entree. ')
        time.sleep(15)
        input('Retablis le Wi-Fi, puis Entree. ')
    else:
        input('Coupe TOUTES les alimentations de la Wordclock, USB compris, puis Entree. ')
        time.sleep(10)
        input('Rebranche la Wordclock, puis Entree. ')
    # Check stale token BEFORE waiting for updater timeout, where possible.
    for attempt in range(36):
        try:
            after=system()
            break
        except Exception:
            time.sleep(5)
    else: raise RuntimeError('Device unreachable')
    status(active, expected=403)
    active=None
    after=wait_ready()
    for k in ('buildId','sketchBytes','webSlot','webSlotGeneration','storageUsed'):
        check(after[k]==before[k], 'Unexpected change: '+k)
    if a.case != 'wifi':
        check(after['uptime'] < pre_cut['uptime'], 'Reboot not demonstrated; inspect uptime and power connections')
    else:
        check(after['uptime'] >= pre_cut['uptime'], 'Unexpected reboot during Wi-Fi interruption')
    check(snapshot()==settings,'Configuration changed')
    active,chunk=start(authorize()['token'])
    check(block(active,0,image[:chunk])['offset']==chunk,'Recovery block failed')
    cancel(active)
    active=None
    print('System:',after['buildId'],after['uptime'],after['resetReason'],flush=True)
    print('PASS:',a.case,'old firmware and settings retained; new session accepted; no activation requested',flush=True)
finally:
    if active is not None:
        try: cancel(active)
        except Exception as exc: print('Cleanup:',exc,flush=True)
