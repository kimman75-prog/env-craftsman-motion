"""그림 grip2(제미나이 손) 붙인 뒤 확인 사진 — 단계 시작 상태를 바로 찍는다(헤드리스, 1280x800).
  python shot_grip2.py K02 K03b K04 K06a  → shot_grip2_<단계>.png"""
import pathlib, glob, os, sys
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'index.html').as_uri()
READY = "() => window.__mg && !window.__mg.state().busy && document.querySelectorAll('#choices .ch').length === 3"
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe)
    errs = []
    for st in sys.argv[1:]:
        pg = b.new_page(viewport={'width': 1280, 'height': 800})
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL + '?scene=reagent&step=' + st); pg.wait_for_function(READY, timeout=20000); pg.wait_for_timeout(900)
        pg.screenshot(path=str(HERE / ('shot_grip2_' + st + '.png'))); pg.close()
    b.close()
    print('errors', errs)
