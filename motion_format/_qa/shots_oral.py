"""6 구술평가 확인 캡처 — downloads/env-craftsman-part6-preview/ 에 저장한다.

    python motion_format/_qa/shots_oral.py
"""
import pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WS = ROOT.parents[1]   # /workspace
OUT = WS / 'downloads' / 'env-craftsman-part6-preview'
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
STEPS = ['O01', 'O02', 'O03', 'O04', 'O05', 'O06', 'O07']
NAMES = ['채수-기포', '산소-고정', '아지드-역할', '황산-역할', '전분-시점', '종말점', '계산']


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1440, 'height': 900})

        # 박스 메뉴 — 6번 활성
        pg.goto(INDEX + '?unlock')
        pg.wait_for_timeout(900)
        pg.click('[data-act="pick"]')
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / '00-박스-메뉴-6번.png'))

        # 첫 질문(면접 장면)
        pg.goto(INDEX + '?scene=oral')
        pg.wait_for_function("() => { const s = window.__mg.state(); return s.step === 0 && s.busy === false; }", timeout=20000)
        pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / '01-면접-질문.png'))

        # 오답 — 빨간 자막·실수 1
        ans = pg.evaluate('window.__mg.state().ans')[0]
        wrong = 1 if ans != 1 else 2
        pg.click(f'#choices .ch:nth-child({wrong})')
        pg.wait_for_timeout(600)
        pg.screenshot(path=str(OUT / '02-오답-감점.png'))

        # 문항별 카드(정답을 고른 뒤 도식이 완성된 순간)
        for i, sid in enumerate(STEPS):
            pg.goto(INDEX + '?scene=oral&step=' + sid)
            pg.wait_for_function("(s) => { const t = window.__mg.state(); return t.id === s && t.busy === false; }", arg=sid, timeout=20000)
            pg.wait_for_timeout(400)
            a = pg.evaluate('window.__mg.state().ans')[i]
            pg.click(f'#choices .ch:nth-child({a})')
            pg.wait_for_timeout(3100 if sid == 'O01' else 1900)
            pg.screenshot(path=str(OUT / f'03-카드{i + 1}-{NAMES[i]}.png'))

        # 끝 화면
        pg.goto(INDEX + '?scene=oral&demo=1')
        pg.wait_for_function("() => { const s = window.__mg.state(); return s.step >= window.__mg.steps().length; }", timeout=120000)
        pg.wait_for_timeout(3600)   # 끝 화면은 마무리 카메라(1.6초) 뒤에 제목이 뜬다
        pg.screenshot(path=str(OUT / '09-끝-화면-1440x900.png'))

        # 세로 화면
        pg2 = b.new_page(viewport={'width': 390, 'height': 844})
        pg2.goto(INDEX + '?scene=oral&step=O05')
        pg2.wait_for_function("() => { const s = window.__mg.state(); return s.id === 'O05' && s.busy === false; }", timeout=20000)
        pg2.wait_for_timeout(400)
        pg2.screenshot(path=str(OUT / '10-세로-390x844.png'))
        b.close()
    for f in sorted(OUT.glob('*.png')):
        print(f.name, round(f.stat().st_size / 1024), 'KB')


if __name__ == '__main__':
    main()
