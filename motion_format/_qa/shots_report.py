"""9 보고서 장면 미리보기 캡처 — `downloads/env-craftsman-part9-preview/`

    python motion_format/_qa/shots_report.py            # 1440×900 기본 세트
    python motion_format/_qa/shots_report.py --extra    # 1024·768·390 도 함께

단계마다 `?scene=report&step=<단계>` 를 열어 **정답을 누르고 2.4초 뒤**를 담는다(그 단계의 채우는 중).
08(도장)은 R06 을 끝까지 돌린 뒤, 09(끝 화면)는 시연이 끝난 뒤.
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WS = ROOT.parents[1]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
OUT = WS / 'downloads' / 'env-craftsman-part9-preview'
STEPS = [('R01', '01-적정량-적기'), ('R02', '02-조건-적기'), ('R03', '03-시약-보정'),
         ('R04', '04-식-대입'), ('R05', '05-결과-적기'), ('R06', '06-현장-기록')]


def shot(pg, name):
    pg.screenshot(path=str(OUT / (name + '.png')))


def main(extra):
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))

        # 빈 기록지
        pg.goto(INDEX + '?scene=report')
        pg.wait_for_function("() => { const s = window.__mg.state(); return s.id === 'R01' && s.busy === false; }", timeout=20000)
        pg.wait_for_timeout(700)
        shot(pg, '00-기록지-빈칸')

        for sid, name in STEPS:
            pg.goto(INDEX + '?scene=report&step=' + sid)
            pg.wait_for_function("(s) => { const st = window.__mg.state(); return st.id === s && st.busy === false; }", arg=sid, timeout=20000)
            pg.wait_for_timeout(500)
            ans = pg.evaluate('window.__mg.state().ans')[int(sid[1:]) - 1]
            pg.click('#choices .ch:nth-child(%d)' % ans)
            pg.wait_for_timeout(2400)
            shot(pg, name)

        # 오답 감점
        pg.goto(INDEX + '?scene=report&step=R04')
        pg.wait_for_function("() => { const s = window.__mg.state(); return s.id === 'R04' && s.busy === false; }", timeout=20000)
        pg.wait_for_timeout(500)
        pg.click('#choices .ch:nth-child(2)')
        pg.wait_for_timeout(500)
        shot(pg, '07-오답-감점')

        # 도장까지
        pg.goto(INDEX + '?scene=report&step=R06')
        pg.wait_for_function("() => { const s = window.__mg.state(); return s.id === 'R06' && s.busy === false; }", timeout=20000)
        pg.wait_for_timeout(400)
        pg.click('#choices .ch:nth-child(1)')
        pg.wait_for_function("() => window.__mg.state().stamp >= 0.99", timeout=30000)
        pg.wait_for_timeout(1200)
        shot(pg, '08-도장-확인')

        # 끝 화면(완료 배지)
        pg.goto(INDEX + '?scene=report&demo=1')
        pg.wait_for_function("() => document.getElementById('stepName').textContent.indexOf('완료') >= 0", timeout=180000)
        pg.wait_for_timeout(2800)
        shot(pg, '09-끝-화면')

        # 박스 메뉴 9번
        pg.goto(INDEX + '?unlock')
        pg.wait_for_timeout(1000)
        pg.click('[data-act="pick"]')
        pg.wait_for_timeout(600)
        shot(pg, '10-박스-메뉴-9번')
        pg.close()

        if extra:
            for w, h, tag in [(1024, 768, '1024x768'), (768, 1024, '768x1024'), (390, 844, '390x844')]:
                q = b.new_page(viewport={'width': w, 'height': h})
                q.goto(INDEX + '?scene=report&step=R06')
                q.wait_for_function("() => { const s = window.__mg.state(); return s.id === 'R06' && s.busy === false; }", timeout=20000)
                q.wait_for_timeout(600)
                q.click('#choices .ch:nth-child(1)')
                q.wait_for_function("() => window.__mg.state().stamp >= 0.99", timeout=30000)
                q.wait_for_timeout(1000)
                q.screenshot(path=str(OUT / ('11-도장-%s.png' % tag)))
                q.close()
            q = b.new_page(viewport={'width': 390, 'height': 844})
            q.goto(INDEX + '?scene=report&demo=1')
            q.wait_for_function("() => document.getElementById('stepName').textContent.indexOf('완료') >= 0", timeout=180000)
            q.wait_for_timeout(2600)
            q.screenshot(path=str(OUT / '12-끝-화면-390x844.png'))
            q.close()
        print('errors:', errs[:5])
        b.close()
    print('저장:', OUT)


if __name__ == '__main__':
    main('--extra' in sys.argv)
