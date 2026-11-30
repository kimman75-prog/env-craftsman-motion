"""파트 1 준비물 검사: 시연 끝까지·단계 순서·오답 감점·?step=·목차 순서·콘솔 오류·스크롤."""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe); pg = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []; pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(NEW + '?scene=home&demo'); seen = []
    for _ in range(120):
        pg.wait_for_timeout(500); s = pg.evaluate('window.__mg.state()')
        if not seen or seen[-1] != s['id']: seen.append(s['id'])
        if s['id'] == 'end' and len(seen) > 1: break
    pg.wait_for_timeout(3000)
    print('시연 순서', seen, '| 끝', pg.evaluate('window.__mg.state()'))
    pg.screenshot(path=str(HERE / 'shot_home_end.png'))
    pg.goto(NEW + '?scene=home&step=H01c'); pg.wait_for_timeout(3000)
    print('H01c', pg.evaluate('window.__mg.state()'), pg.evaluate("document.getElementById('capT').textContent").replace('\n', ' '))
    pg.keyboard.press('2'); pg.wait_for_timeout(600)
    print('오답', pg.evaluate('window.__mg.state().miss'), pg.evaluate("document.getElementById('capT').textContent").replace('\n', ' '))
    pg.wait_for_timeout(3000); pg.keyboard.press('1'); pg.wait_for_timeout(2200)
    pg.screenshot(path=str(HERE / 'shot_home_H01c.png'))
    print('정답 뒤', pg.evaluate('window.__mg.state()'))
    pg.goto(NEW + '?step=D1d'); pg.wait_for_timeout(1500); print('기본 장면', pg.evaluate('window.__mg.scene()'), pg.evaluate('window.__mg.state().id'))
    print('스크롤', pg.evaluate('document.documentElement.scrollHeight'), '| 콘솔 오류', errs)
    b.close()
