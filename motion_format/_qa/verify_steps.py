"""독립 검사: ?step= 바로 가기 8개를 원본·새 판에서 열어 시작 상태·안내 자막·보기·콘솔 오류·스크롤을 대조."""
import json, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
ORIG = (ROOT / 'motion_sampling' / 'index.html').as_uri()
NEW = (ROOT / 'motion_format' / 'index.html').as_uri()
IDS = ['D1a', 'D1b', 'D1c', 'D1d', 'D1e', 'D1f', 'D1g', 'D1h']

def probe(page, url, sid, errs):
    errs.clear()
    page.goto(f'{url}?step={sid}')
    page.wait_for_timeout(1500)
    st = page.evaluate('window.__mg.state()')
    cap = page.evaluate("(document.querySelector('#cap, .cap, [id*=cap]')||{}).textContent||''")
    btns = page.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim())")
    sh = page.evaluate('document.documentElement.scrollHeight')
    return {'state': st, 'cap': cap.strip(), 'btns': btns, 'scroll': sh, 'errs': list(errs)}

def round_state(s):
    return {k: (round(v, 2) if isinstance(v, float) else v) for k, v in s.items()}

with sync_playwright() as p:
    try:
        b = p.chromium.launch()
    except Exception:
        import glob, os
        base = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ms-playwright')
        c = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True)
             if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe']
        b = p.chromium.launch(executable_path=c[0])
    pg = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    rows = []
    for sid in IDS:
        o = probe(pg, ORIG, sid, errs)
        n = probe(pg, NEW, sid, errs)
        os_, ns = round_state(o['state']), round_state(n['state'])
        diff = {k: (os_.get(k), ns.get(k)) for k in os_ if k not in ('busy',) and os_.get(k) != ns.get(k)}
        rows.append({'step': sid, 'id_ok': os_['id'] == ns['id'] == sid, 'cap_same': o['cap'] == n['cap'],
                     'btns_same': o['btns'] == n['btns'], 'state_diff': diff,
                     'scroll': (o['scroll'], n['scroll']), 'errs': (o['errs'], n['errs'])})
    b.close()

for r in rows:
    print(json.dumps(r, ensure_ascii=False))
