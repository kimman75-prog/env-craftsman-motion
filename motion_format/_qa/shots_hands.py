"""손 그림 교체 확인 캡처(downloads/env-craftsman-hands-preview/).

    python motion_format/_qa/shots_hands.py

⑦ 메스실린더를 쥔 손 · ⑧ 코크를 집는 손 · ⑧ 전분 점적병을 쥔 손이 실제 화면에서 기구에 맞게 붙는지 눈으로 보려고 찍는다.
단계마다 정답을 골라(시연과 같은 경로) 움직임이 한창인 순간을 잡는다. 1440×900.
"""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WS = ROOT.parents[1]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
OUT = WS / 'downloads' / 'env-craftsman-hands-preview'

# (장면, 단계, 단계 번호, 기다릴 시간 ms, 파일 이름)
PLAN = [
    ('sulfuric', 'P06', 6, 2400, '7-실린더-쥔손-기울임.png'),
    ('sulfuric', 'P06', 6, 3000, '7-실린더-쥔손-붓기.png'),
    ('titration', 'T03', 3, 3000, '8-코크-집은손.png'),
    ('titration', 'T05', 5, 3400, '8-전분병-쥔손.png'),
    ('titration', 'T05', 5, 5200, '8-전분-넣기-청색.png'),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        for sid, step, part, ms, name in PLAN:
            pg.goto(INDEX + '?scene=%s&step=%s' % (sid, step))
            pg.wait_for_function("(s) => { const x = window.__mg.state(); return x.id === s && x.busy === false; }",
                                 arg=step, timeout=25000)
            pg.wait_for_timeout(1200)
            ans = pg.evaluate('window.__mg.state().ans')[part - 1]
            pg.click('#choices .ch:nth-child(%d)' % ans)
            pg.wait_for_timeout(ms)
            pg.screenshot(path=str(OUT / name))
            print('shot', name)
        print('errs', errs[:4])
        b.close()


if __name__ == '__main__':
    main()
