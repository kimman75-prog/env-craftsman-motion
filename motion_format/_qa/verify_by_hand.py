"""기존 장면을 사람이 하듯 끝까지: 시연 보기를 켜지 않고, 실제 마우스·터치로 보기를 누르고 이름표를 끌어 놓는다.
  python3 -I _qa/verify_by_hand.py <장면> pc|tab|phone [저장폴더]
정답을 미리 알지 못한 채 하나씩 해 본다: 틀리면 실수가 1 늘고 단계는 그대로여야 하고, 맞으면 다음 단계로 가야 한다.
pc 는 첫 보기부터, tab·phone 은 끝 보기부터 눌러 틀린 보기도 두루 거친다. 끝나면 「다음」 단추까지 누른다."""
import json, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from cdp import Chrome
SID, MODE = sys.argv[1], sys.argv[2]
OUT = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else None
W, H, T = {'pc': (1280, 720, False), 'tab': (1194, 834, True), 'phone': (390, 844, True)}[MODE]
URL = (pathlib.Path(__file__).resolve().parents[1] / 'index.html').as_uri()
c = Chrome(W, H, T); bad = []; log = []
st = lambda: c.js('window.__mg.state()')
CAP = 'document.getElementById("capT").textContent'
def until(f, sec, what):
    end = time.time() + sec
    while time.time() < end:
        if f(): return True
        time.sleep(.1)
    bad.append(what); return False
def ready(s): return s['id'] == 'end' or (not s['busy'] and c.js('document.querySelectorAll("#choices button").length') > 0)
def rect(js):
    return c.js('(function(){var e=%s;if(!e)return null;var r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,t=document.elementFromPoint(x,y);return [x,y,r.width,r.height,!!t&&(t===e||e.contains(t)),r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1]})()' % js)
def tap(js, name):
    c.js('(function(){var e=%s;if(e)e.scrollIntoView({block:"nearest",inline:"nearest"})})()' % js); time.sleep(.15); r = rect(js)
    if not r: bad.append('없음 ' + name); return
    if not r[4]: bad.append('가려짐 ' + name)
    c.down(r[0], r[1]); time.sleep(.08); c.up(r[0], r[1]); time.sleep(.45)
def shot(n):
    if OUT: OUT.mkdir(parents=True, exist_ok=True); c.shot(str(OUT / ('%s_%s_%s.png' % (SID, MODE, n))))
def tray(sid):
    chips = c.js('Array.prototype.map.call(document.querySelectorAll("#choices .o-chip"),function(b){return b.textContent})'); wrong = 0; end = time.time() + 180
    while time.time() < end:
        s = st()
        if s['busy'] or s['id'] != sid: break
        n0, act = s['placed'], s['act']
        if not act: time.sleep(.2); continue
        order = list(range(len(chips))); order = order if MODE == 'pc' else order[::-1]
        for i in order:
            js = 'document.querySelectorAll("#choices .o-chip")[%d]' % i
            if c.js(js + '.classList.contains("gone")'): continue
            c.js(js + '.scrollIntoView({block:"nearest",inline:"nearest"})'); time.sleep(.1)
            a, b = rect(js), rect('document.getElementById("oHt_%s")' % act)
            if not a[4]: bad.append('%s 이름표 가려짐 %s' % (sid, chips[i]))
            m0 = st()['miss']; c.down(a[0], a[1]); time.sleep(.05)
            for k in range(1, 13): c.move(a[0] + (b[0] - a[0]) * k / 12, a[1] + (b[1] - a[1]) * k / 12); time.sleep(.016)
            c.up(b[0], b[1]); time.sleep(.35); s = st()
            if s['placed'] == n0 + 1: break
            if s['miss'] == m0 + 1: wrong += 1
            else: bad.append('%s 끌어도 반응 없음 %s' % (sid, chips[i]))
        else:
            bad.append('%s 맞는 이름표 없음 %s' % (sid, act)); return wrong
    return wrong
t0 = time.time()
c.goto(URL + '?scene=%s&mute' % SID, '!!window.__mg && !!window.__mg.scene() && document.readyState==="complete"')
steps = c.js('window.__mg.steps()'); done = 0
for sid in steps:
    if not until(lambda: st()['id'] == sid and ready(st()), 120, sid + ' 단계가 열리지 않음 ' + json.dumps(st(), ensure_ascii=False)[:160]): break
    time.sleep(.6); shot(sid); wrong = 0
    if c.js('!!document.querySelector("#choices .o-tray")'): wrong = tray(sid)
    else:
        n = c.js('document.querySelectorAll("#choices .ch").length'); order = list(range(n)); order = order if MODE == 'pc' else order[::-1]
        for i in order:
            for again in range(12):
                m0 = st()['miss']; js = 'document.querySelectorAll("#choices .ch")[%d]' % i; tap(js, '%s 보기 %d' % (sid, i + 1)); s = st()
                if s['busy'] or s['id'] != sid or s['miss'] > m0: break
                time.sleep(1.5)                                   # 「잠깐 기다려요」 안내(실수 아님)면 사람처럼 기다렸다 다시
            if s['busy'] or s['id'] != sid: break
            if s['miss'] == m0 + 1:
                wrong += 1
                if s['id'] != sid or not c.js(CAP): bad.append('%s 틀렸는데 안내 없음' % sid)
            else: bad.append('%s 보기 %d 반응 없음' % (sid, i + 1))
    if not until(lambda: st()['busy'] or st()['id'] != sid, 5, sid + ' 맞는 답을 못 찾음'): break
    done += 1; log.append('%s(틀림 %d)' % (sid, wrong))
miss = st()['miss'] if done else -1; nxt = None
if done == len(steps) and until(lambda: st()['id'] == 'end' and c.js('document.querySelectorAll("#choices .ch-one").length') > 0, 120, '끝 화면 안 나옴'):
    time.sleep(1); shot('end'); b = 'Array.prototype.slice.call(document.querySelectorAll("#choices .ch-one")).pop()'
    if c.js(b + '.disabled'): nxt = '다음 단추 꺼짐'; bad.append(nxt)
    else:
        before = c.js('location.search'); tap(b, '다음'); until(lambda: c.js('location.search') != before, 10, '다음 단추 반응 없음'); time.sleep(1.5); nxt = c.js('location.search')
bad += ['콘솔 ' + str(e)[:160] for e in c.errors]
print('%s %s 단계 %d/%d 실수 %d 다음 %s %.0f초 문제 %d' % (SID, MODE, done, len(steps), miss, nxt, time.time() - t0, len(bad)), '|', ' '.join(log))
for b in bad: print('   !', b)
c.close(); sys.exit(1 if bad else 0)
