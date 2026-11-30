"""파트 3 번호표·대기 검사: 시연 끝까지(핵심 장면 사진)·?step=W02b·오답 감점·이동→대기 다음 버튼·콘솔 오류·스크롤."""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe); pg = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []; pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(NEW + '?scene=waiting&demo'); seen = []; shot = set()
    for _ in range(120):
        pg.wait_for_timeout(400); s = pg.evaluate('window.__mg.state()')
        if not seen or seen[-1] != s['id']: seen.append(s['id'])
        if s['id'] == 'W01' and 'slip' not in shot and pg.evaluate("document.getElementById('wSlipN').textContent"):
            pg.screenshot(path=str(HERE / 'shot_wait_W01.png')); shot.add('slip')
        if s['id'] == 'W02b' and 'bib' not in shot and s['bib'] > .95:
            pg.screenshot(path=str(HERE / 'shot_wait_W02b.png')); shot.add('bib')
        if s['id'] == 'end' and len(seen) > 1: break
    pg.wait_for_timeout(3000)
    print('시연 순서', seen, '| 사진', shot, '| 끝', pg.evaluate('window.__mg.state()'))
    pg.screenshot(path=str(HERE / 'shot_wait_end.png'))
    pg.goto(NEW + '?scene=waiting&step=W02b'); pg.wait_for_timeout(5000)
    print('W02b', pg.evaluate('window.__mg.state()'), pg.evaluate("document.getElementById('capT').textContent").replace('\n', ' '))
    pg.keyboard.press('3'); pg.wait_for_timeout(900)
    print('오답', pg.evaluate('window.__mg.state().miss'), pg.evaluate("document.getElementById('capT').textContent").replace('\n', ' '))
    pg.goto(NEW + '?scene=travel&step=T02&demo'); pg.wait_for_timeout(14000)
    print('이동 끝 다음 버튼', pg.evaluate("[...document.querySelectorAll('#choices button')].map(b=>[b.textContent.trim(), b.disabled])"))
    print('스크롤', pg.evaluate('document.documentElement.scrollHeight'), '| 콘솔 오류', errs)
    b.close()
