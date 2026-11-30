"""파트 2 이동 검사: 시연 끝까지·?step=T02·오답 감점·준비물→이동 다음 버튼·목차·콘솔 오류·스크롤."""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe); pg = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []; pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(NEW + '?scene=travel&demo'); seen = []; shot = False
    for _ in range(80):
        pg.wait_for_timeout(500); s = pg.evaluate('window.__mg.state()')
        if not seen or seen[-1] != s['id']: seen.append(s['id'])
        if s['id'] == 'T01' and not shot and s['bx'] > 500:
            pg.screenshot(path=str(HERE / 'shot_travel_T01.png')); shot = True
        if s['id'] == 'end' and len(seen) > 1: break
    pg.wait_for_timeout(3000)
    print('시연 순서', seen, '| 끝', pg.evaluate('window.__mg.state()'))
    pg.screenshot(path=str(HERE / 'shot_travel_end.png'))
    pg.goto(NEW + '?scene=travel&step=T02'); pg.wait_for_timeout(5000)
    print('T02', pg.evaluate('window.__mg.state()'), pg.evaluate("document.getElementById('capT').textContent").replace('\n', ' '))
    pg.keyboard.press('1'); pg.wait_for_timeout(900)
    print('오답', pg.evaluate('window.__mg.state().miss'), pg.evaluate("document.getElementById('capT').textContent").replace('\n', ' '))
    pg.screenshot(path=str(HERE / 'shot_travel_T02_bad.png'))
    pg.goto(NEW + '?scene=home&step=H01e&demo'); pg.wait_for_timeout(16000)
    nb = pg.evaluate("[...document.querySelectorAll('#choices button')].map(b=>[b.textContent.trim(), b.disabled])")
    print('준비물 끝 다음 버튼', nb)
    print('스크롤', pg.evaluate('document.documentElement.scrollHeight'), '| 콘솔 오류', errs)
    b.close()
