"""8 적정 — 미리보기 캡처(downloads/env-craftsman-part8-preview/).

    python motion_format/_qa/shots_titration.py

단계마다 정답을 골라 움직임이 한창인 순간을 찍는다(시연과 같은 경로). 1440×900.
"""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WS = ROOT.parents[1]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
OUT = WS / 'downloads' / 'env-craftsman-part8-preview'
STEPS = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08']
# (단계, 기다릴 시간 ms, 파일 이름)
PLAN = [
    ('T01', 2600, '01b-세척-붓기.png'),
    ('T01', 9000, '01c-세척-버리기.png'),
    ('T02', 9000, '01d-깔때기-채우기.png'),
    ('T03', 13000, '01e-메니스커스-0점.png'),
    ('T04', 1400, '02-1차-적정-줄기.png'),
    ('T04', 8000, '03-담황색.png'),
    ('T05', 4200, '04-전분-투입-청색.png'),
    ('T06', 6200, '05-한방울씩.png'),
    ('T06', 16500, '06-종말점-무색.png'),
    ('T07', 2600, '07-눈금-읽기.png'),
    ('T08', 3000, '08-적정-결과.png'),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        # 01 · 첫 단계(뷰렛 점검)와 전체 모습
        pg.goto(INDEX + '?scene=titration')
        pg.wait_for_function("() => { const s = window.__mg.state(); return s.id === 'T01' && s.busy === false; }", timeout=25000)
        pg.wait_for_timeout(700)
        pg.screenshot(path=str(OUT / '01-뷰렛-세척.png'))
        print('shot 01')
        for sid, ms, name in PLAN:
            pg.goto(INDEX + '?scene=titration&step=' + sid)
            pg.wait_for_function("(s) => { const x = window.__mg.state(); return x.id === s && x.busy === false; }", arg=sid, timeout=25000)
            pg.wait_for_timeout(1200)
            ans = pg.evaluate('window.__mg.state().ans')[STEPS.index(sid)]
            pg.click('#choices .ch:nth-child(%d)' % ans)
            pg.wait_for_timeout(ms)
            pg.screenshot(path=str(OUT / name))
            print('shot', name)
        # 00 · 박스 메뉴 8번
        pg.goto(INDEX + '?unlock')
        pg.wait_for_timeout(900)
        pg.click('[data-act="pick"]')
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(OUT / '00-박스-메뉴-8번.png'))
        print('errs', errs[:4])
        b.close()


if __name__ == '__main__':
    main()
