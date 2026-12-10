# -*- coding: utf-8 -*-
"""구간별 프레임 캡처(30fps JPEG) + 단계 시간표(timeline.json).  Colab(CPU/T4)·로컬 공용.
사용: python render_all.py --root <motion_format 폴더> --out <출력 폴더> [--only home,sampling,...] [--clean home,sampling,reagent]
구간 이름: intro home sampling reagent oral sulfuric titration report tablet end
 - 장면(home~report)은 Playwright 가상 시계로 33.3ms 씩 진행 → 정확히 30fps, ?demo&mute 시연으로 자동 진행
 - 'clean' 구간은 위 띠·아래 단추 띠를 숨긴 순수 모션 캡처, 나머지는 실제 실습 화면(띠 포함). 앱 자막(#cap)은 항상 숨김(영상 자막은 따로 입힘)
출력: <out>/<이름>/f000000.jpg … · <out>/<이름>/timeline.json {fps, frames, steps:[[frame, stepId], …], end_frame}"""
import argparse, json, math, os, random, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

FPS = 30
T0 = 1700000000000
SPEED = {'home': .8, 'sampling': .8, 'reagent': .8, 'oral': .8, 'sulfuric': .8, 'titration': .8, 'report': .9}   # 서술이 더 느려서 시연을 천천히 찍는다(소리 기준으로 다시 맞춤)
TAIL = {'report': 15.0}          # 'end' 이후 더 찍을 초(보고서는 끝 훑기·a=4.60 카드까지)
TAIL_DEFAULT = 4.0
CAP_MAX = {'home': 120, 'sampling': 240, 'reagent': 420, 'oral': 240, 'sulfuric': 240, 'titration': 360, 'report': 300}
HIDE_CAP = '#cap,#capT{opacity:0!important;visibility:hidden!important}'
HIDE_CHROME = HIDE_CAP + '#top,#bar{display:none!important}'
INIT = "try{localStorage.setItem('lab2d_practice_done','1')}catch(e){}"


def style_init(css):
    return INIT + ";(function(){var s=document.createElement('style');s.textContent=%s;(document.head||document.documentElement).appendChild(s)})();" % json.dumps(css)


def tick(i):
    return 33 if i % 3 else 34   # 33.33ms 평균


def launch(p, w=1920, h=1080, css=HIDE_CAP):
    b = p.chromium.launch(channel='chrome' if os.name == 'nt' else None, headless=True, args=['--force-device-scale-factor=1', '--hide-scrollbars'])
    ctx = b.new_context(viewport={'width': w, 'height': h})
    pg = ctx.new_page()
    pg.add_init_script(style_init(css))
    return b, pg


def shot(pg, path):
    pg.screenshot(path=path, type='jpeg', quality=90)


def cap_scene(root, out, name, clean):
    d = Path(out) / name; d.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b, pg = launch(p, css=HIDE_CHROME if clean else HIDE_CAP)
        pg.clock.install(time=T0); pg.clock.pause_at(T0 + 1000)   # 시계를 멈춰 둔다(안 멈추면 실제 시간이 더해져 장면이 4~5배 빨라진다)
        pg.goto('%s/index.html?scene=%s&demo&mute&speed=%s&unlock' % (root, name, SPEED.get(name, 1.5)))
        steps, last, n, end_f = [], None, 0, None
        t0 = time.time()
        while n < CAP_MAX[name] * FPS:
            pg.clock.run_for(tick(n))
            shot(pg, str(d / ('f%06d.jpg' % n)))
            if n % 3 == 0:
                s = pg.evaluate("window.__mg?window.__mg.state():null")
                if s:
                    k = s['id']
                    if k != last:
                        steps.append([n, k]); last = k
                    if k == 'end' and end_f is None and any(x[1] != 'end' for x in steps):
                        end_f = n          # 단계를 하나라도 거친 뒤 'end' = 장면 끝(처음의 'end' 는 시작 전 상태)
            n += 1
            if end_f is not None and n - end_f > int(TAIL.get(name, TAIL_DEFAULT) * FPS):
                break
        # 'end' 로 처음 바뀐 프레임(끝 화면 시작)
        first_real = next((i for i, (f, k) in enumerate(steps) if k != 'end'), 0)
        endstart = next((f for f, k in steps[first_real:] if k == 'end'), n)
        json.dump({'fps': FPS, 'frames': n, 'steps': steps, 'end_frame': endstart, 'speed': SPEED.get(name, 1.5), 'clean': clean}, open(d / 'timeline.json', 'w'), ensure_ascii=False)
        b.close()
    print(name, 'frames', n, 'sec', round(n / FPS, 1), 'wall', round(time.time() - t0), 's', steps, flush=True)


def cap_card(root, out, name):
    d = Path(out) / name; d.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b, pg = launch(p, css='')
        pg.clock.install(time=T0); pg.clock.pause_at(T0 + 1000)   # 시계를 멈춰 둔다(안 멈추면 실제 시간이 더해져 장면이 4~5배 빨라진다)
        pg.goto('%s/video_do/cards.html?card=%s' % (root, name))
        n = 0
        while n < 10 * FPS:
            pg.clock.run_for(tick(n)); shot(pg, str(d / ('f%06d.jpg' % n))); n += 1
        json.dump({'fps': FPS, 'frames': n, 'steps': [[0, 'card']], 'end_frame': n, 'clean': True}, open(d / 'timeline.json', 'w'))
        b.close()
    print(name, 'frames', n, flush=True)


# ───────────── 태블릿 빈칸 쓰기(구간 11): 한 획 글꼴로 마우스를 움직여 paper.html 에 쓴다
def arc(cx, cy, rx, ry, a0, a1, n=14):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


G = {   # 단위 상자: 가로 0~.5, 세로 0(밑줄)~.75(위). y 는 위쪽이 +
    '0': [arc(.25, .375, .22, .375, 90, 450, 22)],
    '1': [[(.08, .55), (.28, .75), (.28, 0)]],
    '2': [arc(.25, .52, .22, .2, 160, -40, 12) + [(.02, 0), (.5, 0)]],
    '3': [arc(.24, .56, .2, .19, 150, -80, 12) + arc(.24, .2, .23, .2, 80, -150, 14)],
    '4': [[(.38, 0), (.38, .75), (0, .22), (.5, .22)]],
    '5': [[(.45, .75), (.1, .75), (.06, .4)] + arc(.25, .25, .23, .25, 120, -150, 14)],
    '6': [[(.42, .72), (.2, .6), (.06, .3)] + arc(.25, .25, .22, .24, 180, -180, 20)],
    '7': [[(.02, .75), (.48, .75), (.18, 0)]],
    '8': [arc(.25, .56, .19, .19, -90, 270, 18), arc(.25, .2, .23, .2, 90, -270, 20)],
    '9': [arc(.25, .52, .2, .22, 0, 360, 18) + [(.45, .5), (.42, .2), (.2, 0)]],
    '.': [arc(.06, .05, .04, .04, 0, 360, 6)],
    '×': [[(.05, .1), (.45, .55)], [(.05, .55), (.45, .1)]],
    '=': [[(.02, .22), (.48, .22)], [(.02, .46), (.48, .46)]],
    '(': [arc(.42, .35, .22, .45, 120, 240, 8)],
    ')': [arc(.08, .35, .22, .45, 60, -60, 8)],
    '/': [[(.04, -.05), (.42, .8)]],
    '-': [[(.05, .35), (.45, .35)]],
}
ADV = {' ': .32, '.': .26, '×': .62, '=': .62, '(': .38, ')': .38, '/': .4, '-': .56}


def text_strokes(txt, x, y, z, anchor, rnd):
    """txt 를 (x,y 밑줄, z 크기)에 쓰는 획 목록 [[(px,py),…],…] (종이 좌표)."""
    h = z * .78
    adv = lambda ch: ADV.get(ch, .62) * z
    w = sum(adv(c) for c in txt)
    cx = x - (w / 2 if anchor == 'middle' else 0)
    out = []
    for ch in txt:
        for st in G.get(ch, []):
            out.append([(cx + (px / .5) * (adv(ch) * .78) + rnd.uniform(-.6, .6), y - py / .75 * h + rnd.uniform(-.6, .6)) for px, py in st])
        cx += adv(ch)
    return out


def cap_tablet(root, out, a='4.60'):
    d = Path(out) / 'tablet'; d.mkdir(parents=True, exist_ok=True)
    rnd = random.Random(7)
    with sync_playwright() as p:
        b, pg = launch(p, 810, 1080, css='')
        pg.goto('%s/paper.html?mode=blank&a=%s' % (root, a)); pg.wait_for_timeout(2500)
        pg.evaluate("""(function(){var c=document.createElement('div');c.id='pcur';c.style.cssText='position:fixed;left:0;top:0;width:60px;height:60px;pointer-events:none;z-index:99999;transform:translate(-9999px,-9999px)';
          c.innerHTML='<svg viewBox="0 0 60 60" width="60" height="60"><g transform="translate(4 56) rotate(34)"><rect x="-6" y="-46" width="12" height="40" rx="6" fill="#4f57a8"/><path d="M-6 -6 L6 -6 L1.4 6 L-1.4 6 Z" fill="#23263a"/></g></svg>';document.body.appendChild(c)})()""")
        ink = pg.evaluate("(function(){var r=document.getElementById('ink').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
        sc = ink[2] / 1000.0
        P = lambda q: (ink[0] + q[0] * sc, ink[1] + q[1] * sc)
        # 모범답안 좌표(sheet.js ans)와 같은 자리에 숫자만 쓴다
        v = pg.evaluate("window.__paper.state().v")
        d4 = v['a'] * v['f'] * (v['V1'] / v['V2']) * (1000 / (v['V1'] - v['R'])) * .2
        a_ = '%.2f' % v['a']
        lines = [('0.00', 218, 236, 40, 'middle'), (a_, 460, 236, 40, 'middle'), (a_, 722, 236, 42, 'middle'),
                 ('= %s × 1.00 × (300/200) × 1000/(300 - 2) × 0.2' % a_, 64, 816, 38, 'start'),
                 ('= %s × 1.00 × 1.5 × 3.3557 × 0.2' % a_, 64, 866, 38, 'start'),
                 ('= %.4f' % d4, 64, 916, 38, 'start'), ('%.2f' % d4, 360, 984, 46, 'middle')]
        strokes = []
        for (t, x, y, z, an) in lines:
            strokes += text_strokes(t, x, y, z, an, rnd)
        # 프레임 계획: 시작 1.0초 대기 · 쓰기 약 14초 · 모범답안 겹치기 2.5초 · 마무리 2.5초
        n = 0
        def snap(pos=None):
            nonlocal n
            if pos: pg.evaluate("(p)=>{document.getElementById('pcur').style.transform='translate('+(p[0]-4)+'px,'+(p[1]-56)+'px)'}", list(pos))
            shot(pg, str(d / ('f%06d.jpg' % n))); n += 1
        for _ in range(int(1.0 * FPS)): snap()
        total_len = sum(math.dist(s[i], s[i + 1]) for s in strokes for i in range(len(s) - 1)) * sc
        trav = sum(math.dist(P(s[-1]), P(nxt[0])) for s, nxt in zip(strokes, strokes[1:]))
        write_sec = 13.5
        px_per_frame = (total_len + trav) / (write_sec * FPS)
        for s in strokes:
            pts = [P(q) for q in s]
            pg.mouse.move(*pts[0]); snap(pts[0]); pg.mouse.down()
            acc = 0.0
            for i in range(len(pts) - 1):
                seg = math.dist(pts[i], pts[i + 1]); k = max(1, int(seg / 3))
                for j in range(1, k + 1):
                    q = (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * j / k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * j / k)
                    pg.mouse.move(*q); acc += seg / k
                    if acc >= px_per_frame:
                        acc -= px_per_frame; snap(q)
            pg.mouse.up()
            snap(pts[-1])
        # 모범답안 겹치기
        pg.evaluate("document.getElementById('pcur').style.transform='translate(-9999px,-9999px)'")
        for _ in range(int(.8 * FPS)): snap()
        pg.click('#bAns'); pg.wait_for_timeout(300)
        for _ in range(int(4.0 * FPS)): snap()
        json.dump({'fps': FPS, 'frames': n, 'steps': [[0, 'paper']], 'end_frame': n, 'clean': True, 'tablet': True}, open(d / 'timeline.json', 'w'))
        b.close()
    print('tablet frames', n, flush=True)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--only', default='intro,home,sampling,reagent,oral,sulfuric,titration,report,tablet,end')
    ap.add_argument('--clean', default='home,sampling,reagent')
    a = ap.parse_args()
    clean = set(a.clean.split(','))
    root = a.root if a.root.startswith('http') or a.root.startswith('file:') else Path(a.root).resolve().as_uri()
    for nm in a.only.split(','):
        if nm in ('intro', 'end'): cap_card(root, a.out, nm)
        elif nm == 'tablet': cap_tablet(root, a.out)
        else: cap_scene(root, a.out, nm, nm in clean)
