"""손 그림 확인용 사진 2장(1280x800): K02(손으로 든 순간) · K04(E 누름). shot_reagent_K02.png · K04.png 를 덮어쓴다."""
import pathlib, glob, os, sys
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe)
    try:
        pg = b.new_page(viewport={'width': 1280, 'height': 800})
        errs = []; pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(NEW + '?scene=reagent&demo'); shot = []
        for _ in range(1100):
            pg.wait_for_timeout(250); s = pg.evaluate('window.__mg.state()')
            if s['id'] == 'K02' and 'K02' not in shot and s['hand'] > .99 and s['handL'] > .99 and not s['busy'] is None:
                pg.wait_for_timeout(300); pg.screenshot(path=str(HERE / 'shot_reagent_K02.png')); shot.append('K02')
            if s['id'] == 'K04' and 'K04' not in shot and s['press'] == 'e' and s['lv1'] > 18.4:
                pg.screenshot(path=str(HERE / 'shot_reagent_K04.png')); shot.append('K04')
            if len(shot) == 2: break
        print(shot, errs)
    finally:
        b.close()
