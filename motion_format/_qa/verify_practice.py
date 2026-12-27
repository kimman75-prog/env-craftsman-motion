"""손 연습(피펫·뷰렛) 점검 — 창 없는 크롬에 실제 마우스·터치 이벤트를 보낸다.
  python3 -I _qa/verify_practice.py [pc|phone|tab] [저장폴더]
  ① 따라 하기로 처음부터 끝까지(실수 0) ② 실수마다 안내가 뜨는지 ③ 눈금 읽기 ④ 시작 화면 입구."""
import json, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from cdp import Chrome
APP = pathlib.Path(__file__).resolve().parents[1]
URL = (APP / 'index.html').as_uri()
MODE = sys.argv[1] if len(sys.argv) > 1 else 'pc'
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else APP / '_qa' / 'practice_shots'); OUT.mkdir(parents=True, exist_ok=True)
W, H, TOUCH = {'pc': (1280, 720, False), 'tab': (1194, 834, True), 'phone': (390, 844, True)}[MODE]
c = Chrome(W, H, TOUCH)
fails = []
READY = '!!window.__mg && !!window.__mg.scene() && document.readyState==="complete"'

def ok(cond, name):
    print(('  통과 ' if cond else '  실패 ') + name)
    if not cond:
        fails.append(name); c.shot(str(OUT / ('fail_%s_%d.png' % (MODE, len(fails)))))
def st(): return c.js('window.__mg.state()')
def msg(): return c.js('document.querySelector(".pr-msg").textContent')
def shot(n): time.sleep(.35); c.shot(str(OUT / ('%s_%s.png' % (MODE, n))))

def hold(sel, cond=None, timeout=20, sec=None):
    """단추를 누른 채 조건(파이썬 함수)이 될 때까지"""
    x, y = c.center(sel)[:2]
    c.down(x, y)
    try:
        if sec is not None:
            time.sleep(sec); return
        end = time.time() + timeout
        while not cond(st()):
            if time.time() > end: raise TimeoutError(sel + ' ' + json.dumps(st(), ensure_ascii=False))
            time.sleep(.01)
    finally:
        c.up(x, y); time.sleep(.08)

# ───── 피펫
def scale():
    return c.js('(function(){var m=document.querySelector(".pr-stage>svg").getScreenCTM();return m.a})()')
def move_tip(x, y):
    """무대를 끌어 피펫 끝을 (x,y)로"""
    for _ in range(3):
        t = st()['tip']
        if abs(t[0] - x) < 6 and abs(t[1] - y) < 6: break
        k = scale(); r = c.center('.pr-stage>svg')
        dx, dy = (x - t[0]) * k, (y - t[1]) * k
        x0 = min(max(r[0] - dx / 2, 2), W - 2); y0 = min(max(r[1] - dy / 2, 2), H - 2)
        c.drag(x0, y0, x0 + dx, y0 + dy, 16); time.sleep(.15)
def to_supply(): move_tip(260, -1150); move_tip(260, -300)
def lift(): move_tip(260, -1150)
def to_target(): move_tip(1500, -900); move_tip(1500, -740)
def to_rack(): move_tip(1500, -1000); move_tip(790, -1000); move_tip(790, -110)
def pip_new(tab='guide'):
    c.click('[data-tab="%s"]' % tab); time.sleep(.15)
def eye0(): c.click('[data-eye="0"]')
def squeeze(): hold('[data-k="a"]', lambda s: s['sq'] >= .99)
def down_to_mark():
    hold('[data-k="e"]', lambda s: s['level'] <= 1.006)

def pipette_full():
    print('피펫: 따라 하기 처음부터 끝까지')
    c.goto(URL + '?scene=prac_pipette', READY); time.sleep(.6)
    ok('A를 길게' in msg(), '첫 안내')
    x, y = c.center('[data-k="a"]')[:2]; c.down(x, y); time.sleep(.5); shot('p_A')
    end = time.time() + 5
    while st()['sq'] < .99 and time.time() < end: time.sleep(.02)
    c.up(x, y); ok(st()['sq'] >= .99, 'A 길게 → 고무구 납작')
    to_supply(); ok(st()['where'] == 'supply', '끌어서 시약 속에 담금')
    x, y = c.center('[data-k="s"]')[:2]; c.down(x, y)
    end = time.time() + 15; took = False
    while st()['level'] < 1.05 and time.time() < end:
        if not took and st()['level'] > .5: c.shot(str(OUT / ('%s_p_S.png' % MODE))); took = True
        time.sleep(.01)
    c.up(x, y); time.sleep(.1)
    ok(1.02 < st()['level'] < 1.3, 'S 길게 → 표선 위 (%.3f)' % st()['level'])
    ok('수평' in msg(), '눈높이 안내')
    eye0(); time.sleep(.1); down_to_mark()
    ok(abs(st()['level'] - 1) <= .02, 'E 로 표선 맞춤 (%.3f)' % st()['level']); shot('p_mark')
    lift(); to_target(); ok(st()['where'] == 'target', 'BOD병 입구 위')
    x, y = c.center('[data-k="e"]')[:2]; c.down(x, y); time.sleep(.5); shot('p_E')
    end = time.time() + 15
    while st()['level'] > 0 and time.time() < end: time.sleep(.03)
    c.up(x, y); time.sleep(.1)
    ok(st()['level'] == 0 and st()['drop'], '다 내려가고 끝방울 남음')
    ok('끝방울' in msg() or '작은 공' in msg(), '끝방울 안내')
    x, y = c.center('[data-k="blow"]')[:2]; c.down(x, y); time.sleep(.35); shot('p_drop'); c.up(x, y)
    ok(not st()['drop'], '끝방울 내보냄')
    to_rack(); time.sleep(.4)
    s = st(); ok(s['done'] and not s['errs'], '꽂이에 꽂고 끝 · 실수 0 %s' % s['errs'])
    ok(abs(s['delivered'] - 1.03) < .05 or abs(s['delivered'] - 1.0) < .05, '넣은 양 %.3f' % s['delivered'])
    shot('p_summary')
    ok(c.js('!document.querySelector(".pr-sum").hidden && document.querySelectorAll(".pr-card tbody tr").length===7'), '정리 표 7줄')

def expect(code, word, name):
    ok(code in st()['errs'] and word in msg(), '%s → 안내 「%s」 [%s]' % (name, word, msg().replace('\n', ' ')))
    time.sleep(.4); ok(word in msg(), '%s → 0.4초 뒤에도 안내가 남아 있음 [%s]' % (name, msg().replace('\n', ' ')))

def pipette_mistakes():
    print('피펫: 실수별 안내(혼자 해 보기)')
    c.goto(URL + '?scene=prac_pipette', READY); time.sleep(.5)
    pip_new('alone'); to_supply(); hold('[data-k="s"]', sec=.3); expect('noAir', '공기를 먼저', '공기 안 빼고 S') if 'noAir' in st()['errs'] else expect('noAirDry', '공기를 먼저', '공기 안 빼고 S')
    pip_new('alone'); squeeze(); hold('[data-k="s"]', sec=.3); expect('dryS', '액 밖', '끝이 액 밖인데 S')
    pip_new('alone'); squeeze(); to_supply(); hold('[data-k="s"]', lambda s: s['level'] >= 1.299); expect('overflow', '필러 안', '너무 빨아 필러까지')
    pip_new('alone'); squeeze(); to_supply(); hold('[data-k="s"]', lambda s: s['level'] >= 1.1); eye0(); lift(); move_tip(900, -1150); expect('markOff', '표선에 맞지', '표선 안 맞춤')
    pip_new('alone'); squeeze(); to_supply(); hold('[data-k="s"]', lambda s: s['level'] >= 1.04)
    if st()['eye'] == 0: c.click('[data-eye="1"]')
    down_to_mark(); lift(); move_tip(900, -1150); expect('eyeOff', '눈높이', '눈높이 안 맞춤')
    to_target(); move_tip(1500, -560); expect('inside', '입구 안으로', 'BOD병 입구 안에 넣음')
    move_tip(1500, -900); move_tip(1100, -1000); hold('[data-k="e"]', sec=.3); expect('spill', '흘렸', '병 밖에서 E')
    to_target(); hold('[data-k="blow"]', sec=.1); expect('blowEarly', '아직 액', '액이 남았는데 끝방울')
    hold('[data-k="e"]', lambda s: s['level'] == 0); to_rack(); expect('dropLeft', '방울이 남', '끝방울 남기고 꽂이')
    ok(not st()['done'], '방울이 남으면 끝나지 않음')
    to_target(); hold('[data-k="blow"]', sec=.1); to_rack(); time.sleep(.3)
    ok(st()['done'] and c.js('document.querySelectorAll(".pr-card tr.fix").length>=3'), '혼자 해 보기 끝 표에 고칠 점')
    shot('p_summary_fix')

# ───── 뷰렛
def set_cock(a):
    """다이얼을 돌려 각도 a"""
    import math
    for _ in range(4):
        cur = st()['cock']
        if abs(cur - a) < 2.5 or (a == 0 and cur < 12): return
        r = c.center('.pr-dial svg'); cx, cy, rad = r[0], r[1], r[2] * .3
        a0, a1 = math.radians(cur), math.radians(a)
        pts = [(cx + rad * math.cos(a0 + (a1 - a0) * i / 10), cy + rad * math.sin(a0 + (a1 - a0) * i / 10)) for i in range(11)]
        c.down(*pts[0])
        for p in pts[1:]: c.move(*p)
        c.up(*pts[-1]); time.sleep(.05)
def close(): c.click('[data-k="close"]'); time.sleep(.05)
def until(cond, timeout=40):
    end = time.time() + timeout
    while True:
        s = st()
        if cond(s): return s
        if time.time() > end: raise TimeoutError(json.dumps(s, ensure_ascii=False))
        time.sleep(.01)
def rinse():
    close(); hold('[data-k="pour"]', lambda s: s['v'] <= 48); set_cock(80); until(lambda s: s['v'] >= 52); close()
def fill(to=-2.2):
    c.click('[data-k="funnel"]'); time.sleep(.05); hold('[data-k="pour"]', lambda s: s['v'] <= to); c.click('[data-k="funnel"]')
def debubble():
    set_cock(85); until(lambda s: not s['bubble']); close()
def zero():
    if st()['v'] < -.35:
        set_cock(50); until(lambda s: s['v'] >= -.3); close()
    set_cock(20); until(lambda s: s['v'] >= -.03); close()

def burette_full():
    print('뷰렛: 따라 하기 처음부터 끝까지')
    c.goto(URL + '?scene=prac_burette', READY); time.sleep(.6)
    ok('잠가요' in msg(), '첫 안내(코크 잠금)')
    set_cock(0); ok(st()['cock'] < 12, '다이얼을 돌려 잠금')
    hold('[data-k="pour"]', lambda s: s['v'] <= 48); ok(st()['v'] <= 48, '씻는 용액 붓기')
    x, y = c.center('.pr-dial svg')[:2]; set_cock(75); ok(abs(st()['cock'] - 75) < 5, '놓아도 각도 유지 (%.0f)' % st()['cock']); shot('b_rinse')
    until(lambda s: s['v'] >= 52); close(); ok(st()['flags']['rinsed'], '씻기 완료')
    c.click('[data-k="funnel"]'); x, y = c.center('[data-k="pour"]')[:2]; c.down(x, y); until(lambda s: s['v'] <= 12); shot('b_fill'); until(lambda s: s['v'] <= -2.2); c.up(x, y)
    ok(-4 < st()['v'] <= -2, '0 위까지 채움 (%.2f)' % st()['v'])
    c.click('[data-k="funnel"]'); time.sleep(.3); ok('공기' in msg(), '기포 안내')
    debubble(); ok(not st()['bubble'], '활짝 열어 기포 뺌')
    zero(); ok(abs(st()['v']) <= .05, '0.00 맞춤 (%.3f)' % st()['v'])
    eye0(); c.click('[data-k="ok"]'); ok(st()['flags']['zeroed'], '0.00 확인')
    c.click('[data-k="shake"]'); end = st()['end']; ok(4 <= end <= 8, '종말점 4~8 (%.2f)' % end)
    set_cock(55); until(lambda s: s['added'] >= s['end'] * .8); close()
    ok('담황색' in msg(), '담황색 안내'); shot('b_pale')
    c.click('[data-k="starch"]'); time.sleep(.2); ok(st()['color'] == 'blue', '전분 → 청색')
    set_cock(46); until(lambda s: s['added'] >= s['end'] - .5); set_cock(25); time.sleep(.8); shot('b_blue')
    until(lambda s: s['color'] == 'clear', 90); close()
    ok(st()['added'] - end <= .1, '한 방울씩 무색에서 잠금 (넘친 양 %.2f)' % (st()['added'] - end)); shot('b_end')
    c.click('[data-k="ok"]'); ok(st()['flags']['ended'], '종말점 확인')
    eye0(); v = st()['v']
    c.click('.pr-read input'); c.cmd('Input.insertText', text='%.2f' % v); shot('b_read'); c.click('[data-k="read"]'); time.sleep(.4)
    s = st(); ok(s['flags']['done'] and not s['errs'], '끝 · 실수 0 %s' % s['errs']); shot('b_summary')
    ok(c.js('document.querySelectorAll(".pr-card tbody tr").length===10 && !document.querySelector(".pr-card tr.fix")'), '정리 표 10줄 모두 잘함')

def b_new(): c.click('[data-tab="alone"]'); time.sleep(.15)

def burette_mistakes():
    print('뷰렛: 실수별 안내(혼자 해 보기)')
    c.goto(URL + '?scene=prac_burette', READY); time.sleep(.5)
    b_new(); hold('[data-k="pour"]', sec=.2); expect('cockOpenPour', '코크가 열려', '코크 연 채 붓기')
    b_new(); c.click('[data-k="funnel"]'); expect('noRinse', '먼저 씻어', '씻기 전에 깔때기')
    b_new(); rinse(); hold('[data-k="pour"]', sec=.2); expect('noFunnel', '깔때기를 꽂고', '깔때기 없이 붓기')
    b_new(); rinse(); c.click('[data-k="funnel"]'); hold('[data-k="pour"]', lambda s: s['v'] <= -3.99); hold('[data-k="pour"]', sec=.2); expect('overflow', '넘쳤', '넘치게 붓기')
    set_cock(0); c.click('[data-k="ok"]'); expect('funnelOn', '깔때기를 둔', '깔때기 둔 채 확인')
    c.click('[data-k="funnel"]'); set_cock(80); until(lambda s: s['v'] >= .5); close(); expect('belowZero', '0보다', '0 아래로 내려감')
    b_new(); rinse(); fill(); zero()
    c.click('[data-eye="1"]'); c.click('[data-k="ok"]')
    s = st(); ok('bubble' in s['errs'] and 'eyeOff' in s['errs'], '기포·눈높이 둔 채 0 확인 → 둘 다 기록 %s' % s['errs'])
    set_cock(50); until(lambda s: s['added'] > .8); close(); expect_any = st()['errs']; ok('noShake' in expect_any, '안 흔들기 안내')
    c.click('[data-k="starch"]'); expect('starchEarly', '너무 일러', '전분 일찍')
    c.click('[data-k="shake"]'); set_cock(60); until(lambda s: s['added'] > s['end'] * .75); set_cock(85); time.sleep(.15); expect('gush', '가까워요', '끝 무렵 콸콸')
    until(lambda s: s['added'] > s['end'] + .4); close(); time.sleep(3.4); c.click('[data-k="ok"]'); expect('over', '지나쳤', '종말점 넘김')
    c.click('[data-eye="0"]'); c.click('.pr-read input'); c.cmd('Input.insertText', text='1.00'); c.click('[data-k="read"]'); expect('readErr', '눈금이 달라', '눈금 잘못 읽기')
    c.click('[data-k="read"]'); time.sleep(.3); ok(st()['flags']['done'] and c.js('document.querySelectorAll(".pr-card tr.fix").length>=6'), '끝 표에 고칠 점'); shot('b_summary_fix')
    print('뷰렛: 전분 없이 종말점')
    b_new(); rinse(); fill(); debubble(); zero(); eye0(); c.click('[data-k="ok"]'); c.click('[data-k="shake"]'); set_cock(60); until(lambda s: s['added'] > s['end']); close()
    time.sleep(.5); c.click('[data-k="ok"]'); ok('noStarch' in st()['errs'], '전분 없이 끝냄 → 기록')

def burette_read():
    print('뷰렛: 눈금 읽기')
    c.goto(URL + '?scene=prac_burette', READY); time.sleep(.5)
    c.click('[data-tab="read"]'); time.sleep(.3)
    v = st()['v']; ok(0 <= v <= 25, '무작위 액면 %.2f' % v)
    c.click('[data-eye="1"]'); time.sleep(.1); shot('b_readmode')
    c.click('.pr-read input'); c.cmd('Input.insertText', text='%.2f' % (v + 1)); c.click('[data-k="read"]'); time.sleep(.2)
    ok('정답은' in msg() and '위에서 보면' in msg(), '틀리면 정답과 시차 설명')
    c.click('[data-k="newq"]'); time.sleep(.2); v2 = st()['v']; ok(v2 != v, '새 문제')
    eye0(); c.click('.pr-read input'); c.cmd('Input.insertText', text='%.2f' % (v2 + .03)); c.click('[data-k="read"]'); time.sleep(.2)
    ok('맞았어요' in msg(), '±0.05 안이면 맞음')

def entry():
    print('시작 화면 입구')
    for sid in ('prac_pipette', 'prac_burette'):
        c.goto(URL, READY); time.sleep(.4)
        c.click('.m-handb[data-scene="%s"]' % sid); time.sleep(.8); c.wait(READY)
        ok(c.js('window.__mg.scene()') == sid, '손 연습 단추 → ' + sid)
    c.click('.pr-link[data-act="home"]'); time.sleep(.8); c.wait(READY)
    ok(c.js('window.__mg.scene()') == 'intro', '처음으로')

for fn in (entry, pipette_full, pipette_mistakes, burette_full, burette_mistakes, burette_read):
    try:
        fn()
    except Exception as e:
        ok(False, '%s 중단: %r' % (fn.__name__, e))
ok(not c.errors, '콘솔 오류 0 %s' % c.errors[:5])
c.close()
print(MODE, '실패', len(fails), fails)
sys.exit(1 if fails else 0)
