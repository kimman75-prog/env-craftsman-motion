"""손 관절 층(rHR) 확인 — K04 자리에서 손에 든 채 자세를 바꿔 가며 필러 둘레만 찍어 한 장에 나란히(헤드리스).
  python shot_rig.py → shot_rig.png (rest · S · E · 덮기 · 당기기)"""
import pathlib, glob, os, io
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'index.html').as_uri()
READY = "() => window.__mg && !window.__mg.state().busy && document.querySelectorAll('#choices .ch').length === 3"
POSES = [('rest', '', 0, 0), ('S', 's', 0, 0), ('E', 'e', 0, 0), ('plug', '', 1, 0), ('puff', '', 1, 1)]
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower()][0]
    b = p.chromium.launch(executable_path=exe); errs = []
    pg = b.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=2)
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL + '?scene=reagent&step=K04'); pg.wait_for_function(READY, timeout=20000); pg.wait_for_timeout(600)
    pg.evaluate("() => { const S = MGReagent.state(); S.lens = 0; S.eyeOn = 0; S.sight = 0; }")
    BOX = """(() => { const sv = document.getElementById('sv'), m = sv.getScreenCTM(), T = MGReagent.state().T[0];
            const P = (x, y) => { const p = new DOMPoint(T.x + x, T.y + y).matrixTransform(m); return [p.x, p.y]; };
            const a = P(-75, -100), c = P(115, 200); return { x: a[0], y: a[1], width: c[0] - a[0], height: c[1] - a[1] }; })()"""
    pg.wait_for_timeout(700); box = pg.evaluate(BOX)      # 같은 자리에서 찍는다(도구는 움직이지 않음)
    tiles, mids = [], []
    for name, press, plug, puff in POSES:
        pg.evaluate("([pr, pl, pf]) => { const T = MGReagent.state().T[0]; T.press = pr; T.plug = pl; T.puff = pf; }", [press, plug, puff])
        pg.wait_for_timeout(110); mids.append(Image.open(io.BytesIO(pg.screenshot(clip=box))).convert('RGB'))   # 바뀌는 도중
        pg.wait_for_timeout(700); tiles.append(Image.open(io.BytesIO(pg.screenshot(clip=box))).convert('RGB'))  # 다 바뀐 뒤
    w = max(t.width for t in tiles); h = max(t.height for t in tiles)
    sheet = Image.new('RGB', (w * len(tiles), h * 2), '#ffffff')
    for i, t in enumerate(tiles): sheet.paste(t, (i * w, 0))
    for i, t in enumerate(mids): sheet.paste(t, (i * w, h))
    sheet.save(str(HERE / 'shot_rig.png')); b.close()
    print('rig', sheet.size, 'errors', errs)
