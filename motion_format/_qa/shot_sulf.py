"""7 황산 넣기 장면 빠른 확인 — 단계별 시작 화면 + 정답을 고른 뒤 움직이는 화면을 찍는다.

    python motion_format/_qa/shot_sulf.py [--step=P03] [--size=1440x900] [--run]

찍은 그림은 _qa/sulf_<step>[_<ms>].png 로 남긴다(검사용 임시).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
OUT = pathlib.Path(__file__).parent
STEPS = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06']
FRAMES = [1400, 3000, 4600, 6200]


def main(only, size, run):
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': size[0], 'height': size[1]})
        errs = []
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        for sid in (STEPS if not only else [only]):
            pg.goto(INDEX + '?scene=sulfuric&step=' + sid)
            try:
                pg.wait_for_function("(s) => { const x = window.__mg.state(); return x.id === s && x.busy === false; }", arg=sid, timeout=25000)
            except Exception as e:
                print('wait fail', sid, str(e)[:120])
            pg.wait_for_timeout(1600)
            if not run:
                pg.screenshot(path=str(OUT / ('sulf_%s.png' % sid)))
            else:
                ans = pg.evaluate('window.__mg.state().ans')[STEPS.index(sid)]
                pg.click('#choices .ch:nth-child(%d)' % ans)
                n = 0
                for ms in FRAMES:
                    pg.wait_for_timeout(ms - n)
                    n = ms
                    pg.screenshot(path=str(OUT / ('sulf_%s_%d.png' % (sid, ms))))
                print(sid, 'after', pg.evaluate('window.__mg.state()'))
        pg.goto(INDEX + '?scene=sulfuric')
        pg.wait_for_timeout(2000)
        pg.screenshot(path=str(OUT / 'sulf_title.png'))
        print('errs', errs[:6])
        b.close()


if __name__ == '__main__':
    only, size, run = None, (1440, 900), False
    for a in sys.argv[1:]:
        if a.startswith('--step='):
            only = a.split('=', 1)[1]
        if a.startswith('--size='):
            size = tuple(int(v) for v in a.split('=', 1)[1].split('x'))
        if a == '--run':
            run = True
    main(only, size, run)
