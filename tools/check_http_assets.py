"""Read-only HTTP integrity check against the locally generated web manifest."""
import argparse
import hashlib
import http.client
import json
from pathlib import Path
import time
from urllib.parse import urlsplit


def check_asset(host, item, timeout):
    conn = http.client.HTTPConnection(host.hostname, host.port or 80, timeout=timeout)
    started = time.monotonic()
    path = '/' if item['path'] == 'index.html' else '/' + item['path']
    try:
        conn.request('GET', path, headers={'Accept-Encoding': 'identity', 'Connection': 'close', 'Cache-Control': 'no-cache'})
        with conn.getresponse() as response:
            if response.status != 200:
                raise ValueError(f'HTTP {response.status}')
            if response.getheader('Content-Encoding', 'identity') != 'identity':
                raise ValueError('Unexpected content encoding')
            body = response.read(item['size'] + 1)
            if len(body) != item['size']:
                raise ValueError(f'length {len(body)}/{item["size"]}')
            if hashlib.sha256(body).hexdigest() != item['sha256']:
                raise ValueError('SHA-256 mismatch')
        return True, f'{len(body)} bytes, {time.monotonic()-started:.2f}s'
    except (OSError, http.client.HTTPException, ValueError) as exc:
        return False, f'{exc} ({time.monotonic()-started:.2f}s)'
    finally:
        conn.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='http://192.168.1.87')
    parser.add_argument('--manifest', type=Path, default=Path('dist/web-manifest.json'))
    parser.add_argument('--rounds', type=int, default=3)
    parser.add_argument('--timeout', type=float, default=15)
    args = parser.parse_args()
    host = urlsplit(args.host)
    if host.scheme != 'http' or not host.hostname or host.path not in ('', '/') or host.query or host.fragment or host.username:
        parser.error('Use an HTTP origin without path or credentials')
    if args.rounds < 1 or args.timeout <= 0:
        parser.error('Positive rounds and timeout required')
    manifest = json.loads(args.manifest.read_text(encoding='utf-8'))
    files = manifest['files']
    if not files:
        parser.error('Empty manifest')
    errors = 0
    for n in range(1, args.rounds + 1):
        for item in files:
            ok, detail = check_asset(host, item, args.timeout)
            errors += not ok
            print(f'{n}/{args.rounds} {"OK" if ok else "FAIL"} {item["path"]}: {detail}', flush=True)
            time.sleep(.25)
    total = len(files) * args.rounds
    print(f'SUMMARY: {total-errors}/{total} passed; {errors} failed')
    return int(bool(errors))


if __name__ == '__main__':
    raise SystemExit(main())
