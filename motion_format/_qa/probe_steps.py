"""단계별 자막(#cap) ↔ 기구 교차 + 피펫 끝 y 만 빠르게 보는 점검. 사용: probe_steps.py K02,K03b,... [1600|1280]  (verify_reagent.py 는 전체 시연으로 같은 표를 낸다)"""
import pathlib, glob, os, sys, json
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
PROBE = (HERE / 'cap_probe.js').read_text(encoding='utf-8')
ids = sys.argv[1].split(','); vps = [(1600, 900), (1280, 800)] if len(sys.argv) < 3 else [(int(sys.argv[2]), int(sys.argv[2]) * 9 // 16 if sys.argv[2] == '1600' else 800)]
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe)
    try:
        for vw, vh in vps:
            for sid in ids:
                pg = b.new_page(viewport={'width': vw, 'height': vh}); pg.add_init_script(PROBE)
                pg.goto(NEW + '?scene=reagent&demo&step=' + sid)
                for _ in range(400):
                    pg.wait_for_timeout(250)
                    if pg.evaluate('window.__mg.state().id') != sid and pg.evaluate('window.__ov')[sid]['n'] > 0: break
                o = pg.evaluate('window.__ov')[sid]
                print('%dx%d %-5s n=%3d 교차 %3d %s tip=%s 작은구 잘림 %d 밖 %d' % (vw, vh, sid, o['n'], o['max'], json.dumps(o['who'], ensure_ascii=False), round(o['tip'], 1) if o['tip'] > -1e8 else '-', o.get('smCut', 0), o.get('smOff', 0)), flush=True)
                if o.get('at'): print('   at', o['at'])
                pg.close()
    finally:
        b.close()
