# Copies the published MUZHILI site into this folder, ready for GitHub Pages.
# It starts from the home pages and follows every link and asset the pages use.
import os, re, shutil, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

SITE = 'https://muzhili.toolstudio-global.workers.dev'
OLD = 'https://muzhili-guides.pages.dev'
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
SKIP = ('/assets/downloads/', '/wall/', '/zh-CN/wall/', '/sitemap.xml', '/api/')
EXT = r'(?:webp|svg|jpe?g|png|gif|ico|js|mjs|css|json|woff2|mp4|webm|txt|py|html)'
VIDEO = [f'/assets/video/opening{a}{b}.mp4' for a in ('', '-480') for b in ('', '-av1')] + ['/assets/video/opening-poster.webp']


def get(path):
    req = urllib.request.Request(SITE + urllib.parse.quote(path), headers={'User-Agent': 'Mozilla/5.0', 'Cache-Control': 'no-cache'})
    for i in range(3):
        try:
            return urllib.request.urlopen(req, timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            if i == 2: raise
        except OSError:
            if i == 2: raise


def links(path, text):
    text = text.replace(SITE, '').replace(OLD, '').replace('\\/', '/')
    found = set(re.findall(r'/assets/[\w./@%-]+\.' + EXT + r'\b', text))
    if path.endswith('.html'):
        found |= set(re.findall(r'href="(/[\w./-]*/)(?:[?#][^"]*)?"', text))
    if path.endswith(('.js', '.css')):
        rel = re.findall(r'''['"(](\.{1,2}/[\w./-]+\.''' + EXT + ')', text) + (re.findall(r'''url\(['"]?([\w-][\w./-]*\.''' + EXT + ')', text) if path.endswith('.css') else [])
        found |= {urllib.parse.urljoin(path, r) for r in rel}
    return {f for f in found if not f.startswith(SKIP)}


def adapt(path, text):
    if path.endswith('.html'):
        text = text.replace(OLD, SITE)                                  # search engines: the main site is the original
        text = re.sub(r'(["(])/assets/downloads/', lambda m: m[1] + SITE + '/assets/downloads/', text)
        text = re.sub(r'href="((?:/zh-CN)?/wall/)', lambda m: f'href="{SITE}{m[1]}', text)
    if path.endswith('/wall-book.js'):                                   # messages are written on the main site
        text = text.replace("PRE + '/wall/'", f"'{SITE}' + PRE + '/wall/'")
        for name, hash_ in (('openCompose', ''), ('openPm', '#contact')):
            head = f'function {name}() {{'
            assert text.count(head) == 1, name
            text = text.replace(head, f"{head} location.href = '{SITE}' + PRE + '/wall/{hash_}'; return;")
        head = 'function api(method, path, body) {'
        assert text.count(head) == 1
        text = text.replace(head, head + " return Promise.reject(new Error('main site only'));")
    return text


files, todo = {}, {'/', '/zh-CN/', *VIDEO}
while todo:
    batch = sorted(todo)
    with ThreadPoolExecutor(12) as pool:
        got = list(pool.map(get, batch))
    todo = set()
    for p, data in zip(batch, got):
        name = p + 'index.html' if p.endswith('/') else p
        files[name] = data
        if data and name.endswith(('.html', '.js', '.css', '.json')):
            text = data.decode('utf-8')
            todo |= links(name, text)
            files[name] = adapt(name, text).encode('utf-8')
    todo = {t for t in todo if (t + 'index.html' if t.endswith('/') else t) not in files}

absent = sorted(n for n, d in files.items() if d is None)
files = {n: d for n, d in files.items() if d is not None}
pages = [n for n in files if n.endswith('index.html')]
if len(pages) < 50: sys.exit(f'only {len(pages)} pages found: nothing changed')
for w in ('/wall/', '/zh-CN/wall/'):
    files[w + 'index.html'] = (f'<!doctype html><meta charset="utf-8"><title>MUZHILI</title><link rel="canonical" href="{SITE}{w}">'
        f'<script>location.replace("{SITE}{w}"+location.hash)</script><meta http-equiv="refresh" content="1;url={SITE}{w}"><a href="{SITE}{w}">{SITE}{w}</a>').encode()
files['/.nojekyll'] = b''
for d in ('assets', 'guides', 'skills', 'wall', 'zh-CN'):
    shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
for n, d in files.items():
    f = os.path.join(OUT, n.lstrip('/')); os.makedirs(os.path.dirname(f) or '.', exist_ok=True)
    with open(f, 'wb') as h: h.write(d)
print(len(files), 'files,', len(pages), 'pages,', round(sum(map(len, files.values())) / 1e6, 1), 'MB')
print('linked but not on the site:', absent)
