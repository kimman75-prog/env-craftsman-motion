"""파트 5 ② 시약 넣기 검사: 시작 상태(도구가 피펫꽂이에)·정답 자리 배치·맑은 층 100 mL 선 높이·시연 끝까지(단계 순서·핵심 장면 사진 5장)·?step= 바로 가기·오답 감점(빨강 이유)·
진행 순서(?run=4,5)·채수 → 시약 다음 버튼·BOD 글자표·시약 이름(라벨)·보기 넘침·스크롤·콘솔 오류. 사진은 1600x900 한 크기."""
import pathlib, glob, os, json, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from pick_positions import check as pos_check
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
ST = 'window.__mg.state()'
CAP = "(() => { const c = document.getElementById('capT'); return [c.className, c.textContent.replace('\\n', ' / ')]; })()"
READY = "() => window.__mg && !window.__mg.state().busy && document.querySelectorAll('#choices .ch').length === 3"
OVER = """(() => { const bar = document.getElementById('bar').getBoundingClientRect();
  return [...document.querySelectorAll('#choices .ch')].map(b => { const r = b.getBoundingClientRect(), t = b.querySelector('.ch-t');
    return { t: t.textContent, lines: Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)), inBar: r.top >= bar.top - .5 && r.bottom <= bar.bottom + .5, clip: b.scrollHeight > b.clientHeight + 1 }; }); })()"""
out = []
QUICK = 'quick' in sys.argv   # 시연 두 번은 건너뛰고 나머지 항목만(결과는 last_run_reagent_quick.txt)
def say(*a):
    line = ' '.join(str(x) for x in a); out.append(line); print(line, flush=True)
def find_exe():
    """윈도우(LOCALAPPDATA)에서 돌던 검사를 리눅스에서도 돌린다 — 설정돼 있지 않으면 기본 설치본을 쓴다"""
    base = os.environ.get('LOCALAPPDATA')
    if not base:
        return None
    hits = [x for x in glob.glob(os.path.join(base, 'ms-playwright', '**', '*.exe'), recursive=True)
            if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe']
    return hits[0] if hits else None

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=find_exe())
    try:
        pg = b.new_page(viewport={'width': 1600, 'height': 900})
        errs = []; pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))

        # 0) 시작 상태(도구 둘 다 피펫꽂이) · 정답 자리 배치 · 맑은 층 100 mL 선
        pg.goto(NEW + '?scene=reagent&step=K02'); pg.wait_for_function(READY, timeout=20000); s0 = pg.evaluate(ST)
        say('시작 상태: 도구 원점', [s0['t1x'], s0['t1y']], [s0['t2x'], s0['t2y']], '| 피펫꽂이 x', s0['rack'], '→ 둘 다 꽂이에', s0['t1x'] == s0['rack'][0] and s0['t2x'] == s0['rack'][1] and s0['t1y'] == s0['toolY'] and s0['t2y'] == s0['toolY'])
        RK = s0['rack']; TY = s0['toolY']
        ans = s0['ans']; ids = pg.evaluate('window.__mg.steps()')
        say('정답 자리', ' '.join('%s=%d' % (i, a) for i, a in zip(ids, ans)))
        say('정답 자리 개수(1·2·3)', [ans.count(v) for v in (1, 2, 3)], '| 같은 자리 2연속', sum(ans[i] == ans[i + 1] for i in range(len(ans) - 1)), '곳 | 배치 검사(3연속·순환·번갈아·대칭·되풀이)', pos_check(ans) or '통과')
        pg.goto(NEW + '?scene=reagent&step=D2d'); pg.wait_for_function(READY, timeout=20000); s0 = pg.evaluate(ST)
        say('맑은 층 100 mL 선 y(브라우저 계산)', s0['y100'], '| 고르기 전 선 보임', s0['line'], '(0 이어야 — 답을 미리 보이지 않음)')

        # 1) 시연 보기로 끝까지 — 두 화면 크기(1600x900 · 1280x800). 사진 6장(K02·K04·K06b·D2a·D2d·end)은 1280x800. 단계마다 자막(#cap) ↔ 기구 교차 표본(cap_probe.js)
        PROBE = (HERE / 'cap_probe.js').read_text(encoding='utf-8')
        want = None; allbad = []
        for vw, vh in (() if QUICK else ((1600, 900), (1280, 800))):
            pg.close(); pg = b.new_page(viewport={'width': vw, 'height': vh})
            pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.add_init_script(PROBE)
            pg.goto(NEW + '?scene=reagent&demo'); seen = []; shot = []
            want = pg.evaluate('window.__mg.steps()')
            for _ in range(1100):
                pg.wait_for_timeout(250); s = pg.evaluate(ST)
                if not seen or seen[-1] != s['id']: seen.append(s['id'])
                if vw == 1280:
                    cap = pg.evaluate(CAP)
                    if s['id'] == 'K02' and 'K02' not in shot and not s['busy'] and s['t1x'] == RK[0] and s['hand'] < .01:
                        pg.wait_for_timeout(700); pg.screenshot(path=str(HERE / 'shot_reagent_K02.png')); shot.append('K02')
                    if s['id'] == 'K04' and 'K04' not in shot and s['press'] == 'e' and s['lv1'] > 18.4:
                        pg.screenshot(path=str(HERE / 'shot_reagent_K04.png')); shot.append('K04')
                    if s['id'] == 'K06b' and 'K06b' not in shot and s['puff'] > .97:
                        pg.screenshot(path=str(HERE / 'shot_reagent_K06b.png')); shot.append('K06b')
                    if s['id'] == 'D2a' and 'D2a' not in shot and abs(s['t1x'] - RK[0]) < 2 and abs(s['t1y'] - TY) < 2 and s['hand'] < .05 and cap[0].endswith('ok'):
                        pg.wait_for_timeout(1200); pg.screenshot(path=str(HERE / 'shot_reagent_D2a.png')); shot.append('D2a')
                    if s['id'] == 'D2d' and 'D2d' not in shot and s['settle'] > .499 and cap[0].endswith('ok'):
                        pg.wait_for_timeout(500); pg.screenshot(path=str(HERE / 'shot_reagent_D2d.png')); shot.append('D2d')
                        s = pg.evaluate(ST); say('D2d 끝: 침전층 위 y', round(s['yTop'], 1), '· 흐린 경계 띠 위 끝', round(s['yTop'] - 14, 1), '· 100 mL 선', s['y100'], '→ 맑은 층 100 mL 이상', s['yTop'] - 14 >= s['y100'] - .05)
                if s['id'] == 'end' and len(seen) > 1: break
            pg.wait_for_timeout(3200)
            end = pg.evaluate(ST)
            if vw == 1280: pg.screenshot(path=str(HERE / 'shot_reagent_end.png')); shot.append('end')
            if seen and seen[0] == 'end': seen = seen[1:]
            say('[%dx%d] 시연 순서 일치' % (vw, vh), seen == want + ['end'], '|', len(want), '단계 |', seen)
            say('사진', shot, '| 끝 상태', {k: end[k] for k in ('id', 'miss', 'turb', 'settle', 'seat', 'lv1', 'lv2', 't1x', 't2x')})
            say('단계별 성공 조건(표의 goal) 불합격', [k for k in want if not end['goals'].get(k)] or '없음', '|', sum(1 for k in want if end['goals'].get(k)), '/', len(want))
            say('끝 화면', pg.evaluate(CAP), pg.evaluate("[...document.querySelectorAll('#choices button')].map(b => [b.textContent.trim(), b.disabled])"))
            ov = pg.evaluate('window.__ov')
            say('[%dx%d] 단계별 자막↔기구 교차(px, 0 이어야 함) · 피펫 끝 y(입구 테 479 보다 작아야)' % (vw, vh))
            for sid in want:
                o = ov.get(sid, {'n': 0, 'max': 0, 'who': {}, 'tip': -1e9})
                tip = '' if o.get('tip', -1e9) < -1e8 else ' tip=%.1f%s' % (o['tip'], '' if o['tip'] < 479 else ' ★입구 테 아래')
                sm = ' 작은구 잘림 %d 화면밖 %d' % (o.get('smCut', 0), o.get('smOff', 0))
                say('  %-5s 표본 %3d 교차 %3d %s%s%s' % (sid, o['n'], o['max'], json.dumps(o['who'], ensure_ascii=False) if o['max'] else '', tip, sm))
                for L in (o.get('log') or [])[:6]: say('      교차 순간', json.dumps(L, ensure_ascii=False))
                if o['max'] > 0 or o['n'] == 0 or o.get('tip', -1e9) >= 479 or o.get('smCut', 0) or o.get('smOff', 0): allbad.append((vw, sid, o['max'], o.get('tip'), o.get('smCut', 0), o.get('smOff', 0)))
        if not QUICK: say('교차·피펫 끝 불합격', allbad if allbad else '없음')
        pg.close(); pg = b.new_page(viewport={'width': 1600, 'height': 900})
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))

        # 2) ?step= 바로 가기 + 오답(빨강 이유·감점·안내 복귀)
        for sid in ('K02', 'K03b', 'K05b', 'K06b', 'D2a', 'D2bb', 'D2d'):
            pg.goto(NEW + '?scene=reagent&step=' + sid); pg.wait_for_function(READY, timeout=20000); pg.wait_for_timeout(450); s = pg.evaluate(ST)
            say('step', sid, '→', s['id'], '| lv1', round(s['lv1'], 1), 'lv2', round(s['lv2'], 1), 'wl', s['wl'], 'mn', s['mn'], 'turb', s['turb'], '|', pg.evaluate(CAP)[1])
        pg.goto(NEW + '?scene=reagent&step=K05a'); pg.wait_for_function(READY, timeout=20000)
        pg.keyboard.press('2'); pg.wait_for_timeout(700)
        say('오답(K05a 2번 = 시료 속까지 넣기)', 'miss', pg.evaluate(ST)['miss'], pg.evaluate(CAP), '| 단계 그대로', pg.evaluate(ST)['id'])
        pg.wait_for_timeout(3300); say('안내 복귀', pg.evaluate(CAP))
        pg.keyboard.press('1'); pg.wait_for_function("() => Math.abs(window.__mg.state().t1y + 34) < .01 && /ok/.test(document.getElementById('capT').className)", timeout=30000); pg.wait_for_timeout(400); s = pg.evaluate(ST)
        say('정답(1번) 뒤 피펫 끝 y', round(s['t1y'] + 506, 1), '· 입구 테 y 479 → 끝이 테보다 위', s['t1y'] + 506 < 479, '|', pg.evaluate(CAP))
        # 꽂이 → 시약병 → (복귀) 꽂이: K02 정답 뒤 도구가 시약병 위로, D2a 정답 뒤 다시 꽂이로
        pg.goto(NEW + '?scene=reagent&step=K02'); pg.wait_for_function(READY, timeout=20000); a = pg.evaluate(ST)
        pg.keyboard.press('1'); pg.wait_for_function("() => window.__mg.state().q1 > .99", timeout=30000); c = pg.evaluate(ST)   # 고무구를 다 짠 때(공기 빼기 끝)
        say('K02: 꽂이', [a['t1x'], a['t1y']], '→ 정답 뒤 시약병 위', [round(c['t1x'], 1), round(c['t1y'], 1)], '(시약병 x', c['bot'][0], '· 끝 y', round(c['t1y'] + 506, 1), '< 액면', c['liq'], '= 공중', c['t1y'] + 506 < c['liq'], ')')
        pg.goto(NEW + '?scene=reagent&step=D2a'); pg.wait_for_function(READY, timeout=20000); a = pg.evaluate(ST)
        pg.keyboard.press('3'); pg.wait_for_function("() => { const s = window.__mg.state(); return s.hand < .05 && Math.abs(s.t1x - s.rack[0]) < 1 && /ok/.test(document.getElementById('capT').className); }", timeout=30000); c = pg.evaluate(ST)
        say('D2a: 병 입구 위', [a['t1x'], a['t1y']], '→ 정답 뒤 꽂이', [round(c['t1x'], 1), round(c['t1y'], 1)], '| 손 놓음', c['hand'] < .05, '|', pg.evaluate(CAP))

        # 2-1) 직접 해 보기 준비: 히트 영역(48px 이상 — 가장 멀리 보는 화면 wide 기준이 아니라 장면 단위) · 원자 동작 · 단계 표
        pg.goto(NEW + '?scene=reagent&step=K02'); pg.wait_for_function(READY, timeout=20000)
        say('히트 영역(장면 단위 폭x높이)', json.dumps(pg.evaluate("""(() => { const o = {}; document.querySelectorAll('#scene [data-hit]').forEach(e => { const b = e.getBBox(); o[e.getAttribute('data-hit')] = [Math.round(b.width), Math.round(b.height)]; }); return o; })()"""), ensure_ascii=False))
        say('원자 동작', pg.evaluate("Object.keys(MGReagent.act)"), '| 단계 표', pg.evaluate("MGReagent.rules.length"), '행 · 함정', pg.evaluate("MGReagent.rules.reduce((n, r) => n + r.traps.length, 0)"), '개 | 손 자세', pg.evaluate("[Object.keys(MGReagent.hand.R.pose), Object.keys(MGReagent.hand.L.pose)]"))

        # 3) 이름·글자표
        say('시약병 라벨', pg.evaluate("[...document.querySelectorAll('#scene text')].map(t => t.textContent).filter(t => /용액|MnSO|알칼리/.test(t))"))
        say('BOD 글자표(시약)', pg.evaluate("[...document.querySelectorAll('.bod-label text')].map(t => t.textContent)"))
        # 4) 진행 순서(시작 화면 메뉴의 큐): ?run=4,5 에서 5 차례로 열면 시약 장면 · 채수 끝의 다음이 시약
        pg.goto(NEW + '?run=4,5&at=5'); pg.wait_for_timeout(1200)
        say('?run=4,5&at=5 →', pg.evaluate('window.__mg.scene()'), '| 등록된 파트', pg.evaluate("document.getElementById('brandT').textContent"))
        pg.goto(NEW + '?run=4,5&step=D1h&demo')
        pg.wait_for_function("() => window.__mg.state().id === 'end' && !!document.querySelector('#choices .ch-one')", timeout=40000)
        say('채수 끝(?run=4,5) 다음 버튼', pg.evaluate("[...document.querySelectorAll('#choices button')].map(b => [b.textContent.trim(), b.disabled])"))

        # 5) 채수: 글자표 + 끝 화면의 다음 버튼
        pg.goto(NEW + '?scene=sampling&step=D1h&demo'); pg.wait_for_timeout(1500)
        say('BOD 글자표(채수)', pg.evaluate("[...document.querySelectorAll('.bod-label text')].map(t => [t.textContent, getComputedStyle(t).opacity, getComputedStyle(t).fontWeight])"))
        pg.wait_for_function("() => window.__mg.state().id === 'end' && !!document.querySelector('#choices .ch-one')", timeout=40000)
        say('채수 끝 다음 버튼', pg.evaluate("[...document.querySelectorAll('#choices button')].map(b => [b.textContent.trim(), b.disabled])"))
        say('스크롤 1600x900', pg.evaluate('[document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, innerWidth]'))

        # 6) 좁은 화면(1280x800): 이름 전체가 든 보기가 띠 안에 드는지 · 스크롤
        pg.set_viewport_size({'width': 1280, 'height': 800})
        for sid in ('D2a', 'D2ba', 'D2bc', 'K04', 'K05a'):
            pg.goto(NEW + '?scene=reagent&step=' + sid); pg.wait_for_function(READY, timeout=20000); pg.wait_for_timeout(500)
            say('보기 1280', sid, json.dumps(pg.evaluate(OVER), ensure_ascii=False))
        say('스크롤 1280x800', pg.evaluate('[document.documentElement.scrollHeight, innerHeight, document.documentElement.scrollWidth, innerWidth]'),
            '| 위 띠 한 줄', pg.evaluate("document.getElementById('top').getBoundingClientRect().height"), pg.evaluate("document.getElementById('prog').getBoundingClientRect().width"))
        say('콘솔 오류', len(errs), errs)
    finally:
        b.close()
(HERE / ('last_run_reagent_quick.txt' if QUICK else 'last_run_reagent.txt')).write_text('\n'.join(out), encoding='utf-8')
