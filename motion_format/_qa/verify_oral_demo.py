"""6 구술평가 시연 보기 끝까지 — 화면 크기별로 7문항 도달 · 콘솔 오류 · 문서 넘침.  python verify_oral_demo.py"""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'index.html').as_uri()
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower()][0]
    b = p.chromium.launch(executable_path=exe)
    for name, w, h in (('모니터 1280x800', 1280, 800), ('폰 세로 390x844', 390, 844)):
        pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL + '?scene=oral&demo'); seen = []
        for _ in range(900):
            pg.wait_for_timeout(250); s = pg.evaluate('window.__mg.state()')
            if not seen or seen[-1] != s['id']: seen.append(s['id'])
            if s['id'] == 'end' and len(seen) > 1: break   # 처음 상태도 'end' 라서, 문항을 거친 뒤의 end 만 센다
        over = pg.evaluate('[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]')
        print(name, '단계', seen, '| 실수', s['miss'], '| 넘침', over, '| 콘솔 오류', len(errs), errs[:2]); pg.close()
    b.close()
