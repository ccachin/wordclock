"""Negative, non-installing live tests for the passwordless release authorization.
Run after the 3.8.0 migration, with other Wordclock browser tabs closed.
Never stages or activates an image; does not use the private key or password.
"""
import argparse
import copy
import json
import time
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit
from urllib.request import Request, urlopen
from pathlib import Path
from prepare_release import ROOT, versions, verify
from release_authorization import payload


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--host', required=True, help='Local HTTP origin, e.g. http://192.168.1.87')
    p.add_argument('--release', type=Path, default=ROOT/'dist'/versions()['RELEASE_VERSION'])
    a = p.parse_args()
    host = a.host.rstrip('/')
    u = urlsplit(host)
    if u.scheme != 'http' or not u.hostname or u.port not in (None, 80) or u.path or u.query or u.fragment or u.username:
        p.error('Use a local HTTP origin on port 80')
    meta = verify(a.release)
    if not meta.get('releaseAuthorization') or not meta.get('firmwareVersion'):
        p.error('Use the full signed release currently installed on the clock')
    def req(path, method='POST', data=None, action=None):
        headers = {'Cache-Control':'no-cache','Connection':'close'}
        if action: headers['X-Wordclock-Action'] = action
        if data is not None: headers['Content-Type']='text/plain'
        r = Request(host+'/api/system/'+path, data=data, method=method, headers=headers)
        try:
            with urlopen(r,timeout=30) as f: code, raw = f.status, f.read()
        except HTTPError as e: code, raw = e.code, e.read()
        try: body=json.loads(raw)
        except (ValueError, UnicodeDecodeError): body={}
        return code, body
    def expect(label, result, codes, error=None):
        code, body = result
        if code not in codes or (error and body.get('error') != error):
            raise RuntimeError(f'{label}: HTTP {code}: {body}')
        print(f'PASS {label}: HTTP {code}',flush=True)
    def system():
        with urlopen(Request(host+'/api/system',headers={'Connection':'close'}),timeout=15) as r:
            return json.load(r)
    before = system()
    if before.get('officialUpdates') is not True or before.get('firmware') != meta['firmwareVersion'] or before.get('webVersion') != meta['webVersion']:
        raise SystemExit('Install the complete release first; device versions do not match.')
    if before.get('savePending') or before.get('saveFailed') or before.get('restartPending'):
        raise SystemExit('Wait for settings to finish saving; close other tabs and retry.')
    signed = payload(meta) + meta['releaseAuthorization'].encode('ascii')
    def auth(kind, body, experimental=True, action='official-update'):
        return req('official/authorize?'+urlencode({'kind':kind,'experimental':int(experimental)}),data=body,action=action)
    expect('missing action header',auth('firmware',signed,action=None),{403})
    expect('malformed release',auth('firmware',b'bad'),{400})
    if meta['channel']=='development':
        expect('experimental release without opt-in',auth('firmware',signed,False),{403})
    for kind in ('firmware','web'):
        expect('replay of installed '+kind,auth(kind,signed),{409},'Version not newer or firmware required first')
    # Re-use the existing signature on a different claim. No new signature is generated.
    # A forged higher version must reach RSA verification rather than the replay check.
    fake=copy.deepcopy(meta)
    base=list(map(int,meta['webVersion'].split('.')))
    base[0]+=1; base[1:]=[0,0]
    higher='.'.join(map(str,base))
    fake['version']=higher+('-dev' if meta['channel']=='development' else '')
    fake['firmwareVersion']=fake['version']; fake['webVersion']=higher
    def bad_signature(kind,m):
        body=payload(m)+meta['releaseAuthorization'].encode('ascii')
        for _ in range(12):
            result=auth(kind,body)
            if result[0] not in (429,503): break
            time.sleep(5)
        expect('forged higher '+kind+' release',result,{422},'Invalid release signature')
    bad_signature('firmware',fake)
    fake['firmwareVersion']=None
    fake['artifacts'].pop('firmware');fake['artifacts'].pop('firmwareSignature')
    time.sleep(2.1)
    bad_signature('web',fake)
    expect('firmware start without ticket',req('firmware/start?token='+'0'*32+'&confirm=INSTALL',action='firmware-update'),{403})
    expect('manual firmware authorization without password',req('firmware/authorize',action='firmware-update'),{401,403})
    expect('web start without ticket or password',req('web-update/start',action='web-update'),{401,403})
    expect('web rollback without password',req('web-update/rollback?confirm=NO',action='web-update'),{401,403})
    after=system()
    for key in ('firmware','buildId','webVersion','webSlot','webSlotGeneration'):
        if before[key]!=after[key]: raise RuntimeError('Unexpected device change: '+key)
    if after['uptime']<before['uptime']: raise RuntimeError('Unexpected reboot')
    print('PASS device unchanged; no firmware or web transfer performed.')

if __name__=='__main__': main()
