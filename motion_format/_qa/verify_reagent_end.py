"""5 시약 넣기 끝 화면 문구 확인(2026-12-01 「다음은 6 구술평가」로 고친 뒤) — 시연을 끝까지 돌려 자막·다음 단추를 읽는다."""
import pathlib, sys
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.goto(INDEX + '?scene=reagent&demo=1')
    pg.wait_for_function("() => document.getElementById('stepName').textContent.indexOf('완료') >= 0", timeout=260000)
    pg.wait_for_timeout(2600)
    cap = pg.evaluate("document.getElementById('capT').textContent")
    nx = pg.evaluate("() => { const b = document.querySelector('#choices .ch-one'); return b ? b.textContent.trim() : null; }")
    sub = pg.evaluate("document.querySelector('#title .sv-tsub').textContent")
    miss = pg.evaluate("window.__mg.state().miss")
    print('cap:', repr(cap))
    print('next:', repr(nx))
    print('sub:', repr(sub), 'miss:', miss, 'errs:', errs[:3])
    ok = ('6 구술평가' in cap) and ('③' not in cap) and ('황산' not in cap) and not errs
    print('PASS' if ok else 'FAIL')
    pg.screenshot(path=str(ROOT / 'motion_format' / '_qa' / 'reagent_end.png'))
    b.close()
    sys.exit(0 if ok else 1)
