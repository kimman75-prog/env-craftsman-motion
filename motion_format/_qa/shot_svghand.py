"""SVG 관절 손 확인용 사진(헤드리스 · 브라우저 한 번). 쓰는 법:
  python shot_svghand.py grip           → shot_svghand_grip.png  (K02 자리에서 두 손으로 든 정지 파지 — 손 자세 S·A·E·P 를 한 장에 나란히)
  python shot_svghand.py final          → shot_svghand_K02.png · _K04.png · _K06a.png (시연 중 핵심 3장, 1280x800)
"""
import pathlib, glob, os, sys, io
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
MODE = sys.argv[1] if len(sys.argv) > 1 else 'grip'
ST = 'window.__mg.state()'
READY = "() => window.__mg && !window.__mg.state().busy && document.querySelectorAll('#choices .ch').length === 3"
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe)
    try:
        errs = []
        if MODE == 'grip':
            from PIL import Image
            pg = b.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=2)
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(NEW + '?scene=reagent&step=K07'); pg.wait_for_function(READY, timeout=20000)
            tiles = []
            for pose, q in (('S', 0), ('Aon', 0), ('Aon', 1), ('Son', .45), ('Eon', .45), ('P', .45), ('Pon', .45)):
                pg.evaluate("""([pose, q]) => { const S = MGReagent.state(); MGReagent.setPose('R', pose); S.T[0].q = q; S.T[0].press = /on$/.test(pose) ? pose[0].toLowerCase() : ''; S.T[0].puff = pose === 'Pon' ? 1 : 0; S.T[0].plug = pose[0] === 'P' ? 1 : 0; }""", [pose, q])
                pg.wait_for_timeout(350)
                box = pg.evaluate("""(() => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), S = MGReagent.state().T[0];
                    const P = (x, y) => { const p = new DOMPoint(S.x + x, S.y + y).matrixTransform(m); return [p.x, p.y]; };
                    const a = P(-250, -100), c = P(330, 262); return { x: a[0], y: a[1], width: c[0] - a[0], height: c[1] - a[1] }; })()""")
                im = Image.open(io.BytesIO(pg.screenshot(clip=box))).convert('RGB')
                tiles.append(im)
            w = max(t.width for t in tiles); h = max(t.height for t in tiles); cols = 3; rows = (len(tiles) + cols - 1) // cols
            sheet = Image.new('RGB', (w * cols, h * rows), '#ffffff')
            for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * w, (i // cols) * h))
            sheet.save(str(HERE / 'shot_svghand_grip.png'))
            print('grip', sheet.size, errs)
        else:
            pg = b.new_page(viewport={'width': 1280, 'height': 800})
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(NEW + '?scene=reagent&demo'); shot = []
            for _ in range(900):
                pg.wait_for_timeout(200); s = pg.evaluate(ST)
                if s['id'] == 'K02' and 'K02' not in shot and s['press'] == 'a' and s['q1'] > .5:
                    pg.screenshot(path=str(HERE / 'shot_svghand_K02.png')); shot.append('K02')
                if s['id'] == 'K04' and 'K04' not in shot and s['press'] == 'e' and s['lv1'] > 33.5:
                    pg.screenshot(path=str(HERE / 'shot_svghand_K04.png')); shot.append('K04')
                if s['id'] == 'K06a' and 'K06a' not in shot and s['plug'] == 1:
                    pg.wait_for_timeout(500); pg.screenshot(path=str(HERE / 'shot_svghand_K06a.png')); shot.append('K06a')
                if len(shot) == 3: break
            print(shot, errs, 'scroll', pg.evaluate('[document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, innerWidth]'))
    finally:
        b.close()
