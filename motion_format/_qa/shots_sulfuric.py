"""7 황산 넣기 — 미리보기 캡처(downloads/env-craftsman-part7-preview/).

    python motion_format/_qa/shots_sulfuric.py

단계마다 정답을 골라 움직임이 한창인 순간을 찍는다(시연과 같은 경로). 1440×900.
"""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WS = ROOT.parents[1]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
OUT = WS / 'downloads' / 'env-craftsman-part7-preview'
STEPS = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06']
# (단계, 기다릴 시간 ms, 파일 이름)
PLAN = [
    ('P03', 5200, '02-황산-빨아올리기.png'),
    ('P03', 13000, '03-병목으로-넣기.png'),
    ('P04', 9000, '04-회전-혼화.png'),
    ('P04', 15800, '05-침전-용해-황갈색.png'),
    ('P05', 4200, '06-메스실린더-200mL.png'),
    ('P06', 2600, '07-삼각플라스크로.png'),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        for sid, ms, name in PLAN:
            pg.goto(INDEX + '?scene=sulfuric&step=' + sid)
            pg.wait_for_function("(s) => { const x = window.__mg.state(); return x.id === s && x.busy === false; }", arg=sid, timeout=25000)
            pg.wait_for_timeout(1200)
            ans = pg.evaluate('window.__mg.state().ans')[STEPS.index(sid)]
            pg.click('#choices .ch:nth-child(%d)' % ans)
            pg.wait_for_timeout(ms)
            pg.screenshot(path=str(OUT / name))
            print('shot', name)
        pg.goto(INDEX + '?unlock')
        pg.wait_for_timeout(900)
        pg.click('[data-act="pick"]')
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(OUT / '00-박스-메뉴-7번.png'))
        print('errs', errs[:4])
        b.close()


if __name__ == '__main__':
    main()
