"""손 연습을 넣은 뒤에도 기존 장면이 도는지(playwright 없이).
  python3 -I _qa/verify_old_scenes.py          모든 장면의 모든 단계를 ?step= 으로 열어 콘솔 오류를 본다
  python3 -I _qa/verify_old_scenes.py demo ID  그 장면을 시연 보기로 끝까지"""
import pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from cdp import Chrome
URL = (pathlib.Path(__file__).resolve().parents[1] / 'index.html').as_uri()
IDS = ['sampling', 'home', 'travel', 'waiting', 'reagent', 'oral', 'sulfuric', 'titration', 'report']
READY = '!!window.__mg && !!window.__mg.scene() && document.readyState==="complete"'
c = Chrome(1280, 720)
bad = 0
if len(sys.argv) > 2 and sys.argv[1] == 'demo':
    sid = sys.argv[2]
    c.goto(URL + '?scene=%s&demo&mute' % sid, READY)
    try:
        c.wait('window.__mg.state().id==="end"', 420)
        print(sid, '시연 끝까지', '오류 %s' % (c.errors[:3] or 0))
    except TimeoutError:
        bad = 1; print(sid, '시연 못 끝냄', c.js('JSON.stringify(window.__mg.state()).slice(0,200)'), c.errors[:3])
    bad += len(c.errors)
else:
    for sid in IDS:
        c.goto(URL + '?scene=%s&mute' % sid, READY)
        assert c.js('window.__mg.scene()') == sid, sid
        steps = c.js('window.__mg.steps()'); n0 = len(c.errors)
        for st in steps:
            c.goto(URL + '?scene=%s&step=%s&mute' % (sid, st), READY); time.sleep(.5)
        print(sid, '단계', len(steps), '오류', c.errors[n0:][:3] or 0)
    bad = len(c.errors)
c.close()
sys.exit(1 if bad else 0)
