"""Domain-separated release authorization; no private key is stored in the tree."""
import re
from pathlib import Path
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.exceptions import InvalidSignature
import firmware_signing

VERSION = re.compile(r'(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-dev(?:\.(?:0|[1-9][0-9]*))?)?')

def version(value, web=False):
    if not isinstance(value, str) or len(value) > 32 or not VERSION.fullmatch(value) or (web and '-' in value):
        raise ValueError('Invalid authorization version')
    if any(int(n) > 0xffffffff for n in re.findall(r'\d+',value)):
        raise ValueError('Version component exceeds uint32')
    return value

def required(meta):
    v = version(meta['version'])
    return tuple(map(int, v.split('-')[0].split('.'))) >= (3, 8, 0)

def payload(meta):
    release = version(meta['version'])
    web = version(meta['webVersion'], True)
    firmware = meta['firmwareVersion']
    if firmware is not None:
        firmware = version(firmware)
    channel = meta['channel']
    if channel not in ('stable', 'development') or (channel == 'development') != ('-dev' in release):
        raise ValueError('Invalid authorization channel')
    if firmware and (channel == 'development') != ('-dev' in firmware):
        raise ValueError('Firmware channel mismatch')
    if meta['compatibility'] != {'board':'d1', 'webApiVersion':1} or meta['format'] != 'wordclock-release' or meta['manifestVersion'] != 1:
        raise ValueError('Invalid authorization compatibility')
    lines = ['WORDCLOCK-RELEASE-AUTH-V1', 'd1', '1', release, channel, firmware or '-', web]
    names = [('firmware', 'firmware.bin', 1044464), ('firmwareSignature', 'firmware.sig', 256), ('webManifest','web-manifest.json',4096), ('web','web.zip',393216), ('notes','CHANGELOG.md',32768)]
    expected = {k for k, _, _ in names if firmware or not k.startswith('firmware')}
    if set(meta['artifacts']) != expected:
        raise ValueError('Invalid authorization artifacts')
    for k, name, limit in names:
        if k not in expected:
            lines.append(k + ':-')
            continue
        a = meta['artifacts'][k]
        size, digest = a['size'], a['sha256']
        if a['path'] != name or type(size) is not int or not 0 < size <= limit or not isinstance(digest,str) or not re.fullmatch('[0-9a-f]{64}',digest):
            raise ValueError('Invalid authorization descriptor')
        if k == 'firmwareSignature' and size != 256:
            raise ValueError('Invalid firmware signature length')
        lines.append(f'{k}:{size}:{digest}')
    return ('\n'.join(lines)+'\n').encode('ascii')

def sign(meta, key_path=None):
    path = Path(key_path or Path.home()/'.wordclock-signing'/'private.pem').resolve()
    if path == firmware_signing.ROOT or firmware_signing.ROOT in path.parents:
        raise ValueError('Keep private key outside repository')
    key = serialization.load_pem_private_key(path.read_bytes(), None)
    signature = key.sign(payload(meta), padding.PKCS1v15(), hashes.SHA256())
    firmware_signing.verify(payload(meta), signature)
    return signature.hex()

def verify(meta):
    signature = meta.get('releaseAuthorization')
    if signature is None and not required(meta):
        return
    if not isinstance(signature,str) or not re.fullmatch('[0-9a-f]{512}',signature):
        raise ValueError('Missing or malformed release authorization')
    try:
        firmware_signing.verify(payload(meta), bytes.fromhex(signature))
    except InvalidSignature as exc:
        raise ValueError('Invalid release authorization') from exc
