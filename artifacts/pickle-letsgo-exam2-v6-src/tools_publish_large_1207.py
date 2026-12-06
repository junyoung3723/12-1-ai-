#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""publish-large.mjs(정본)와 같은 절차를 파이썬 표준 라이브러리로 옮긴 것.

이 작업 환경에는 node가 없어 publish.sh의 4MB 초과 경로가 막힌다.
절차는 같다: 파일 해시 매니페스트 POST /v1/uploads → 빠진 blob만 PUT → finalize POST.
  · 토큰: $DEEDPAGE_TOKEN 또는 ~/.config/deed-page/token (새 토큰은 .new로 저장)
  · 마지막 줄에 라이브 URL
사용: python3 tools_publish_large_1206.py <폴더|파일> --slug exam2-1019-1201 --client pickle-letsgo
정본: https://deed.page/cli/publish-large.mjs (node 필요) — 이 파일은 같은 절차의 파이썬 구현이다.
"""
import hashlib
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid

TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
         '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
         '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
         '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
         '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
         '.pdf': 'application/pdf', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2'}


def args():
    out = {'input': '', 'origin': os.environ.get('DEEDPAGE_URL', 'https://deed.page'),
           'client': os.environ.get('DEEDPAGE_CLIENT', 'deed-page-skill'), 'ref': 'skill-script',
           'slug': '', 'token': ''}
    a = sys.argv[1:]
    i = 0
    while i < len(a):
        x = a[i]
        if x == '--slug':
            out['slug'] = a[i + 1]; i += 2
        elif x in ('--origin', '--base-url'):
            out['origin'] = a[i + 1]; i += 2
        elif x == '--client':
            out['client'] = a[i + 1]; i += 2
        elif x == '--ref':
            out['ref'] = a[i + 1]; i += 2
        elif x == '--token':
            out['token'] = a[i + 1]; i += 2
        elif not x.startswith('--') and not out['input']:
            out['input'] = x; i += 1
        else:
            i += 1
    out['origin'] = out['origin'].rstrip('/')
    return out


def token_read(path):
    try:
        return open(path, encoding='utf-8').read().strip()
    except OSError:
        return ''


def collect(root):
    root = os.path.abspath(root)
    files = []
    if os.path.isfile(root):
        rel = 'index.html' if os.path.splitext(root)[1].lower() in ('.html', '.htm') else os.path.basename(root)
        paths = [(rel, root)]
    else:
        paths = []
        for base, dirs, names in os.walk(root):
            dirs[:] = [d for d in dirs if d not in ('.git', 'node_modules')]
            for n in names:
                p = os.path.join(base, n)
                paths.append((os.path.relpath(p, root).replace(os.sep, '/'), p))
    for rel, p in paths:
        with open(p, 'rb') as fh:
            data = fh.read()
        files.append({'rel': rel, 'abs': p, 'size': len(data),
                      'sha256': hashlib.sha256(data).hexdigest(),
                      'type': TYPES.get(os.path.splitext(rel)[1].lower(), 'application/octet-stream')})
    return files


def call(url, method, body=None, headers=None, retry=True):
    data = None if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode('utf-8'))
    h = dict(headers or {})
    for attempt in range(2):
        req = urllib.request.Request(url, data=data, method=method, headers=h)
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            text = e.read()
            if retry and attempt == 0 and e.code in (502, 503):
                time.sleep(2); continue
            return e.code, text
        except (urllib.error.URLError, TimeoutError) as e:
            if retry and attempt == 0:
                print('request failed (%s); retrying once' % e, file=sys.stderr)
                time.sleep(2); continue
            raise


def main():
    o = args()
    if not o['input']:
        print(__doc__, file=sys.stderr)
        return 2
    files = collect(o['input'])
    print('%d files · %.1fMB' % (len(files), sum(f['size'] for f in files) / 1048576), file=sys.stderr)
    tok = o['token'] or os.environ.get('DEEDPAGE_TOKEN') or token_read(os.path.expanduser('~/.config/deed-page/token'))
    manifest = {'files': [{'path': f['rel'], 'sha256': f['sha256'], 'size': f['size'],
                           'content_type': f['type']} for f in files]}
    if o['slug']:
        manifest['slug'] = o['slug']
    headers = {'content-type': 'application/json'}
    if tok:
        headers['authorization'] = 'Bearer ' + tok
    headers['x-client'] = o['client']
    headers['idempotency-key'] = os.environ.get('DEEDPAGE_IDEMPOTENCY_KEY') or 'deedcli-%s' % uuid.uuid4()
    q = '?ref=' + urllib.parse.quote(o['ref']) if o['ref'] else ''
    st, body = call(o['origin'] + '/v1/uploads' + q, 'POST', manifest, headers)
    plan = json.loads(body.decode('utf-8') or '{}')
    if st // 100 != 2:
        print(json.dumps(plan, ensure_ascii=False, indent=1)[:2000], file=sys.stderr)
        print('publish failed (%d)' % st, file=sys.stderr)
        return 1
    by = {f['rel']: f for f in files}
    pending = [m for m in (plan.get('missing') or []) if not m.get('stored')]
    print('upload %d blobs' % len(pending), file=sys.stderr)
    for m in pending:
        sample = by.get((m.get('paths') or [''])[0])
        if not sample:
            print('plan asked for %s but no local path' % m.get('sha256'), file=sys.stderr)
            return 1
        with open(sample['abs'], 'rb') as fh:
            data = fh.read()
        up = m.get('upload') or {}
        st, text = call(up.get('url'), 'PUT', data, up.get('headers') or {}, retry=False)
        if st // 100 != 2:
            print('upload %s failed %d %s' % (m.get('sha256')[:12], st, text[:300]), file=sys.stderr)
            return 1
    fh = {}
    if tok:
        fh['authorization'] = 'Bearer ' + tok
    st, body = call(plan['finalize_url'], 'POST', None, fh)
    res = json.loads(body.decode('utf-8') or '{}')
    if st // 100 != 2:
        print(json.dumps(res, ensure_ascii=False, indent=1)[:2000], file=sys.stderr)
        print('publish failed (%d)' % st, file=sys.stderr)
        return 1
    minted = res.get('token') if isinstance(res.get('token'), str) else ''
    if minted:
        p = os.path.expanduser('~/.config/deed-page/token')
        os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p + '.new', 'w', encoding='utf-8').write(minted + '\n')
        os.chmod(p + '.new', 0o600)
        print('token minted → %s.new' % p, file=sys.stderr)
    print(json.dumps({k: v for k, v in res.items() if k != 'token'}, ensure_ascii=False)[:1200], file=sys.stderr)
    print(res.get('url', ''))
    return 0 if res.get('url') else 1


if __name__ == '__main__':
    sys.exit(main())
