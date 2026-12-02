"""1~6번 장면이 다 열리고, 앞선 파트(1~5)가 그대로인지 확인한다(회귀 검사).

    python motion_format/_qa/verify_all_parts.py

각 장면을 1280×800 으로 열어
  · 콘솔 오류·페이지 오류 0
  · 문서가 넘치지 않는다(스크롤 없음)
  · 첫 단계가 뜨고 안내 자막·보기 3개가 있다
를 보고, 짧은 장면(1·2·3·4·6)은 시연 보기로 끝까지 완주해 실수 0 을 확인한다.
5번(시약 넣기)은 문항이 17개라 시연은 `?run=5,6` 이어짐 검사(_qa/verify_oral.py --section=flow)에서 확인한다.
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
SCENES = [('intro', 0), ('home', 1), ('travel', 2), ('waiting', 3), ('sampling', 4), ('reagent', 5), ('oral', 6)]
DEMO = ['home', 'travel', 'waiting', 'sampling', 'oral']
rows = []


def rec(name, ok, detail):
    rows.append((name, bool(ok), detail))
    print(('PASS ' if ok else 'FAIL ') + name + ' :: ' + str(detail))


def main(demo_only=False):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1280, 'height': 800})
        errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        for sid, part in ([] if demo_only else SCENES):
            errs.clear()
            pg.goto(INDEX + ('?unlock' if sid == 'intro' else '?scene=' + sid))
            pg.wait_for_timeout(4600)
            if sid != 'intro':   # 첫 단계가 서서 보기를 기다릴 때까지(여는 화면 3.4초 + 카메라 이동)
                try:
                    pg.wait_for_function("() => { const s = window.__mg.state(); return s.step === 0 && s.busy === false; }", timeout=15000)
                    pg.wait_for_timeout(300)
                except Exception:
                    pass
            sc = pg.evaluate("({sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight,"
                             " sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth})")
            st = pg.evaluate('window.__mg.state()')
            cap = pg.evaluate("document.getElementById('capT').textContent").strip()
            ch = pg.evaluate("document.querySelectorAll('#choices .ch').length")
            chips = pg.evaluate("document.querySelectorAll('#choices .o-chip').length")   # 6번 끌어놓기 단계는 보기 대신 아래 판의 칩
            if sid == 'intro':
                rec(f'{part} 시작 화면 · 콘솔 0', not errs, errs[:2])
                rec(f'{part} 시작 화면 · 단추 있음', pg.evaluate("document.querySelectorAll('#mstart .m-start').length") == 3, '')
                continue
            rec(f'{part} {sid} · 콘솔 오류 0', not errs, errs[:2])
            rec(f'{part} {sid} · 무스크롤', sc['sh'] <= sc['ch'] and sc['sw'] <= sc['cw'], sc)
            rec(f'{part} {sid} · 첫 단계·자막·보기', st['step'] == 0 and cap != '' and (ch == 3 or chips >= 3),
                {'step': st['step'], 'cap': cap[:16], 'ch': ch, 'chips': chips})
        for sid in ([] if SHOTS_ONLY else [d for d in DEMO if not ONLY or d in ONLY]):
            errs.clear()
            pg.goto(INDEX + '?scene=' + sid + '&demo=1')
            try:
                pg.wait_for_function("() => { const s = window.__mg.state(); return s.step >= window.__mg.steps().length; }", timeout=90000)
                st = pg.evaluate('window.__mg.state()')
                rec(f'{sid} 시연 완주 · 실수 0 · 콘솔 0', st['miss'] == 0 and not errs, {'miss': st['miss'], 'errs': errs[:2]})
            except Exception as e:
                rec(f'{sid} 시연 완주', False, str(e)[:120])
        b.close()
    bad = [r for r in rows if not r[1]]
    print('\n통과 %d / %d' % (len(rows) - len(bad), len(rows)))
    for n, _, d in bad:
        print(' - 실패:', n, d)
    return 0 if not bad else 1


SHOTS_ONLY = False
ONLY = []

if __name__ == '__main__':
    SHOTS_ONLY = '--no-demo' in sys.argv
    for a in sys.argv[1:]:
        if a.startswith('--only='):
            ONLY = a.split('=', 1)[1].split(',')
    sys.exit(main('--demo-only' in sys.argv))
