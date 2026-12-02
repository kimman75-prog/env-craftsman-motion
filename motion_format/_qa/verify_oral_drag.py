"""6 구성평가 끌어놓기 검사 — O01(장치 8칸) · O06 · O07(액 4칸): 끌어 놓기 · 틀린 항목(실수 +1) · 엉뚱한 칸(실수 아님) · 짧게 누르기 · 끝까지 · 콘솔 오류.
  python verify_oral_drag.py   → 결과 출력 + shot_oral_drag_<화면>_<상태>.png"""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'index.html').as_uri()
TRAY = "() => window.__mg && !window.__mg.state().busy && document.querySelector('#choices .o-tray')"
ORDER1 = ['채취관', '여과재', '삼방콕', '바이패스병', '흡수병', '가스건조탑', '흡인펌프', '가스미터']
def st(pg): return pg.evaluate('window.__mg.state()')
def chip(pg, name): return pg.locator('#choices .o-chip:visible', has_text=name).first
def center(pg, key):
    return pg.evaluate("k => { const r = document.getElementById('oHt_' + k).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", key)
def drag(pg, name, key):
    b = chip(pg, name).bounding_box(); tx, ty = center(pg, key)
    pg.mouse.move(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2); pg.mouse.down()
    pg.mouse.move(b['x'] + b['width'] / 2 + 30, b['y'] - 30, steps=4); pg.mouse.move(tx, ty, steps=10); pg.mouse.up(); pg.wait_for_timeout(700)
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower()][0]
    b = p.chromium.launch(executable_path=exe)
    for name, w, h in (('desk', 1280, 800), ('phone', 390, 844)):
        pg = b.new_page(viewport={'width': w, 'height': h}); errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL + '?scene=oral&step=O01'); pg.wait_for_function(TRAY, timeout=30000); pg.wait_for_timeout(1500)
        out = ['[%s]' % name, '칩 %d개 · 칸 활성 %s' % (pg.locator('#choices .o-chip').count(), st(pg)['act'])]
        chip(pg, '가스미터').click(); pg.wait_for_timeout(300)
        out.append('틀린 항목 → 실수 %d · 놓인 %d' % (st(pg)['miss'], st(pg)['placed']))
        drag(pg, '채취관', 'a1'); out.append('끌어 1번 칸 → 놓인 %d · 활성 %s' % (st(pg)['placed'], st(pg)['act']))
        drag(pg, '흡수병', 'a6'); out.append('엉뚱한 칸 → 실수 %d(그대로) · 놓인 %d' % (st(pg)['miss'], st(pg)['placed']))
        drag(pg, '여과재', 'a2'); chip(pg, '삼방콕').click(); pg.wait_for_timeout(400); drag(pg, '바이패스병', 'a4')
        out.append('2·3(누름)·4 → 놓인 %d · 활성 %s' % (st(pg)['placed'], st(pg)['act']))
        pg.wait_for_timeout(600); pg.screenshot(path=str(HERE / ('shot_oral_drag_%s_mid.png' % name)))
        for nm in ORDER1[4:]: chip(pg, nm).click(); pg.wait_for_timeout(450)
        out.append('모두 놓음 → 놓인 %d' % st(pg)['placed'])
        pg.wait_for_timeout(1500); pg.screenshot(path=str(HERE / ('shot_oral_drag_%s_full.png' % name)))
        pg.wait_for_function("() => window.__mg.state().id === 'O02'", timeout=15000); out.append('다음 단계 → ' + st(pg)['id'])
        for sid, nxt in (('O06', 'O07'), ('O07', 'end')):
            pg.goto(URL + '?scene=oral&step=' + sid); pg.wait_for_function(TRAY, timeout=30000); pg.wait_for_timeout(1600)
            names = [c.inner_text() for c in pg.locator('#choices .o-chip').all()]
            ans = {'O06': ['붕산용액 0.5%', '황산용액 10%', '수산화나트륨 0.1N', '수산화나트륨 20%'], 'O07': ['과산화수소수 1+9', '과산화수소수 1+9', '아연아민착염용액', '수산화나트륨 20%']}[sid]
            chip(pg, ans[2]).click(); pg.wait_for_timeout(300); m0 = st(pg)['miss']
            for i, a in enumerate(ans[:2] if sid == 'O07' else ans):
                drag(pg, a, ('b' if sid == 'O06' else 'c') + str(i))
            if sid == 'O07':
                for i in (2, 3): chip(pg, ans[i]).click(); pg.wait_for_timeout(450)
            out.append('%s 칩 %s → 틀린 항목 실수 %d · 놓인 %d' % (sid, names, m0, st(pg)['placed']))
            if sid == 'O06': pg.screenshot(path=str(HERE / ('shot_oral_drag_%s_O06.png' % name)))
            pg.wait_for_function("(n) => window.__mg.state().id === n", arg=nxt, timeout=15000); out.append('  → ' + st(pg)['id'])
        out.append('콘솔 오류 %d %s · 넘침 %s' % (len(errs), errs[:2], pg.evaluate('[document.documentElement.scrollHeight - innerHeight, document.documentElement.scrollWidth - innerWidth]')))
        print('\n'.join(out)); pg.close()
    b.close()
