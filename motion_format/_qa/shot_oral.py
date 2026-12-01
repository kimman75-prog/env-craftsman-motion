"""6 구술평가 확인 사진 — 화면 크기별로 문항마다 한 장(사람 눈으로 읽히는지 보려고).
  python shot_oral.py phone O01 O03 O06   → shot_oral_phone_<단계>.png (390x844, 2배 선명)
  python shot_oral.py desk  O02 O06       → shot_oral_desk_<단계>.png (1280x800)"""
import pathlib, glob, os, sys
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'index.html').as_uri()
READY = "() => window.__mg && !window.__mg.state().busy && document.querySelectorAll('#choices .ch').length === 3"
VIEW = {'phone': (390, 844, 2), 'desk': (1280, 800, 1), 'land': (844, 390, 2)}
kind = sys.argv[1]; w, h, dpr = VIEW[kind]
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower()][0]
    b = p.chromium.launch(executable_path=exe); errs = []
    for sid in sys.argv[2:]:
        pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=dpr)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL + '?scene=oral&step=' + sid); pg.wait_for_function(READY, timeout=30000); pg.wait_for_timeout(1800)
        if sid == 'O01':
            pg.locator('#choices .ch').nth(1).click(); pg.wait_for_timeout(3600)
        pg.screenshot(path=str(HERE / ('shot_oral_%s_%s.png' % (kind, sid)))); pg.close()
    b.close(); print('errors', errs)
