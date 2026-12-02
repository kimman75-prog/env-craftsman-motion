"""5 시약 넣기 끝 화면 문구만 빠르게 확인(?step=D2d 로 마지막 단계부터)."""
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
    pg.goto(INDEX + '?scene=reagent&step=D2d')
    pg.wait_for_function("() => { const s = window.__mg.state(); return s.id === 'D2d' && s.busy === false; }", timeout=25000)
    pg.wait_for_timeout(600)
    ans = pg.evaluate('window.__mg.state().ans')[16]
    pg.click('#choices .ch:nth-child(%d)' % ans)
    pg.wait_for_function("() => document.getElementById('stepName').textContent.indexOf('완료') >= 0", timeout=40000)
    pg.wait_for_timeout(2600)
    cap = pg.evaluate("document.getElementById('capT').textContent")
    nx = pg.evaluate("() => { const b = document.querySelector('#choices .ch-one'); return b ? b.textContent.trim() : null; }")
    print('cap:', repr(cap)); print('next:', repr(nx)); print('errs:', errs[:3])
    print('PASS' if ('6 실기 구성평가' in cap and '③' not in cap and not errs) else 'FAIL')
    pg.screenshot(path=str(pathlib.Path(__file__).parent / 'reagent_end.png'))
    b.close()
