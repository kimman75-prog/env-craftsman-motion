"""6 구술평가(장면 oral) 검사 — 4해상도 무스크롤·콘솔 오류 0·시연 완주·오답 감점/안내 복귀·?run=6·?run=5,6 연결

실행: python motion_format/_qa/verify_oral.py [--shots]
  --shots : 확인용 캡처를 downloads/env-craftsman-part6-preview/ 에 저장

기준(95% 일치): 아래 항목이 모두 통과해야 한다.
  · 1440×900 · 1024×768 · 768×1024 · 390×844 에서 문서가 넘치지 않는다(가로·세로 스크롤 없음)
  · 어느 해상도에서도 콘솔 오류·페이지 오류가 0
  · 시연 보기(?demo)로 7문항을 끝까지 완주하고 실수 0 · 끝 화면이 뜬다
  · 오답을 고르면 실수 +1 · 빨간 자막 · 단계 그대로, 안내 자막은 되돌아온다
  · 정답을 고르면 다음 단계로 넘어가고, 7문항이면 끝 화면이 뜬다
  · ?run=6 은 이 장면을 바로 열고, ?run=5,6 은 5번을 마친 뒤 6번으로 잇는다 · 박스 메뉴 6번이 활성
"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]        # 저장소 뿌리
WS = ROOT.parents[1]                                       # 사용자 작업 공간(/workspace)
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
SHOTS = WS / 'downloads' / 'env-craftsman-part6-preview'   # 확인 캡처는 저장소 밖에 둔다
SIZES = [(1440, 900), (1024, 768), (768, 1024), (390, 844)]
STEPS = ['O01', 'O02', 'O03', 'O04', 'O05', 'O06', 'O07']
DONE_LABEL = '구성평가 완료'
# 끌어놓기 단계(보기 대신 아래 판에 항목 칩): 칸에 놓는 정답 순서
TRAY_SEQ = {'O01': ['채취관', '여과재', '삼방콕', '바이패스병', '흡수병', '가스건조탑', '흡인펌프', '가스미터'],
            'O06': ['붕산용액 0.5%', '황산용액 10%', '수산화나트륨 0.1N', '수산화나트륨 20%'],
            'O07': ['과산화수소수 1+9', '과산화수소수 1+9', '아연아민착염용액', '수산화나트륨 20%']}
rows = []


def rec(name, ok, detail):
    rows.append({'check': name, 'ok': bool(ok), 'detail': detail})
    print(('PASS ' if ok else 'FAIL ') + name + ' :: ' + str(detail))


def watch(pg, errs):
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))


def no_scroll(pg):
    return pg.evaluate("""(() => {
      const d = document.documentElement, b = document.body;
      return {sh: d.scrollHeight, ch: d.clientHeight, sw: d.scrollWidth, cw: d.clientWidth,
              bh: b.scrollHeight, ih: window.innerHeight, iw: window.innerWidth};
    })()""")


def state(pg):
    return pg.evaluate('window.__mg ? window.__mg.state() : null')


def wait_step(pg, want, timeout=15000):
    pg.wait_for_function(
        """(want) => {
             const s = window.__mg && window.__mg.state();
             if (!s) return false;
             if (want === 'end') return document.getElementById('stepName').textContent.indexOf('완료') >= 0;
             return s.id === want && s.busy === false;
           }""", arg=want, timeout=timeout)


def scroll_ok(s):
    return s['sh'] <= s['ch'] and s['sw'] <= s['cw'] and s['bh'] <= s['ih']


def main(shots, section, sizes):
    if shots:
        SHOTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        import glob, os
        exe = [x for x in glob.glob(os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright', '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower()][0]
        b = p.chromium.launch(executable_path=exe)

        # ── 1) 해상도별: 무스크롤 · 콘솔 0 · 시연 완주
        for (w, h) in ([] if section not in ('sizes', 'all') else sizes):
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs = []
            watch(pg, errs)
            tag = f'{w}x{h}'
            pg.goto(INDEX + '?scene=oral')
            wait_step(pg, 'O01')
            sc = no_scroll(pg)
            rec(f'[{tag}] 무스크롤(문항 화면)', scroll_ok(sc), sc)
            rec(f'[{tag}] 열린 단계 = O01', (state(pg) or {}).get('id') == 'O01', state(pg))
            if shots and (w, h) == (1440, 900):
                pg.screenshot(path=str(SHOTS / '01-면접-질문.png'))

            pg.goto(INDEX + '?scene=oral&demo=1')
            try:
                wait_step(pg, 'end', timeout=120000)
                done = pg.evaluate("document.getElementById('stepName').textContent")
                st = state(pg)
                rec(f'[{tag}] 시연 완주 · 실수 0', done == DONE_LABEL and st['miss'] == 0, {'done': done, 'miss': st['miss']})
                rec(f'[{tag}] 무스크롤(끝 화면)', scroll_ok(no_scroll(pg)), no_scroll(pg))
                if shots and (w, h) == (1440, 900):
                    pg.screenshot(path=str(SHOTS / '09-끝-화면.png'))
                if shots and (w, h) == (390, 844):
                    pg.screenshot(path=str(SHOTS / '10-끝-화면-390x844.png'))
            except Exception as e:
                rec(f'[{tag}] 시연 완주 · 실수 0', False, 'timeout: ' + str(e)[:160])
            rec(f'[{tag}] 콘솔 오류 0', not errs, errs[:4])
            pg.close()

        # ── 2) 문항마다: 오답 감점·빨간 자막·단계 유지·안내 복귀 → 정답 진행
        for sid in ([] if section not in ('steps', 'all') else STEPS):
            pg = b.new_page(viewport={'width': 1440, 'height': 900})
            errs = []
            watch(pg, errs)
            pg.goto(INDEX + '?scene=oral&step=' + sid)
            wait_step(pg, sid)
            pg.wait_for_timeout(500)          # 안내 자막이 뜬 뒤에 읽는다
            guide = pg.evaluate("document.getElementById('capT').textContent")
            n = pg.evaluate("document.querySelectorAll('#choices .ch').length")
            tray = pg.evaluate("!!document.querySelector('#choices .o-tray')")
            ans = pg.evaluate('window.__mg.state().ans')[STEPS.index(sid)]
            wrong_k = 1 if ans != 1 else 2
            # ── 오답: 실수 +1 · 빨간 자막 · 단계 유지 · 안내 복귀
            if tray:   # 끌어놓기: 첫 칸에 맞지 않는 항목을 짧게 눌러 놓아 본다
                seq = TRAY_SEQ[sid]
                bad = next(l for l in pg.evaluate("[...document.querySelectorAll('#choices .o-chip')].map(c => c.dataset.n)") if l != seq[0])
                pg.click(f'#choices .o-chip[data-n="{bad}"]')
            else:
                pg.click(f'#choices .ch:nth-child({wrong_k})')
            pg.wait_for_timeout(500)
            st = state(pg)
            cap = pg.evaluate("({t: document.getElementById('capT').textContent, c: document.getElementById('capT').className})")
            ok = st['id'] == sid and st['miss'] == 1 and 'bad' in cap['c'] and cap['t'].strip() != guide.strip()
            rec(f'[오답] {sid} 실수 +1 · 빨간 자막 · 단계 유지', ok,
                {'id': st['id'], 'miss': st['miss'], 'cap': cap['t'][:22], 'cls': cap['c']})
            if shots and sid == 'O01':
                pg.screenshot(path=str(SHOTS / '02-오답-감점.png'))
            pg.wait_for_timeout(3200)
            back = pg.evaluate("document.getElementById('capT').textContent")
            rec(f'[오답] {sid} 안내 자막 복귀', back.strip() == guide.strip(),
                {'back': back.strip()[:22], 'guide': guide.strip()[:22]})
            # ── 정답: 다음 단계로
            if tray:   # 끌어놓기: 정답 순서대로 칸마다 놓는다(짧게 누름 = 지금 칸에 놓기)
                for lab in TRAY_SEQ[sid]:
                    pg.click(f'#choices .o-chip:not(.gone)[data-n="{lab}"] >> nth=0'); pg.wait_for_timeout(450)
            else:
                pg.click(f'#choices .ch:nth-child({ans})')
            advanced = False
            try:
                pg.wait_for_function("(s) => window.__mg.state().id !== s", arg=sid, timeout=9000)
                advanced = True
            except Exception:
                pass
            rec(f'[정답] {sid} 다음 단계로 진행', advanced, {'ans': ans, 'next': (state(pg) or {}).get('id'), 'n': n})
            rec(f'[정답] {sid} 콘솔 오류 0', not errs, errs[:3])
            if shots:
                pg.screenshot(path=str(SHOTS / f'03-{sid}.png'))
            pg.close()

        # ── 3) 주소 연결: ?run=6 · ?run=5,6&at=6 · ?run=5,6 실제 이어짐 · 박스 메뉴 6번
        pg = (b.new_page(viewport={'width': 1440, 'height': 900}) if section in ('links', 'all') else None)
        errs = []
        if pg:
            watch(pg, errs)
        if pg:
            pg.goto(INDEX + '?run=6')
            wait_step(pg, 'O01')
            rec('?run=6 → 구술평가 장면', pg.evaluate('window.__mg.scene()') == 'oral', state(pg))
            pg.goto(INDEX + '?run=5,6&at=6')
            wait_step(pg, 'O01')
            rec('?run=5,6&at=6 → 구술평가 장면', pg.evaluate('window.__mg.scene()') == 'oral', state(pg))
            nxt = pg.evaluate("""() => window.MGFlow.after({part: 5, brand: 'x'}, false,
                  [{part: 5, brand: 'a'}, {part: 6, brand: 'b'}])""")
            rec('?run=5,6 5번 끝 → 6번 안내', bool(nxt) and 'at=6' in nxt.get('search', ''), nxt)
            pg.goto(INDEX + '?unlock')
            pg.wait_for_timeout(900)
            pg.click('[data-act="pick"]')
            pg.wait_for_timeout(400)
            tile = pg.evaluate("""() => {
                const b = document.querySelector('.m-tile[data-n="6"] .m-go');
                return b ? {disabled: b.disabled, text: b.textContent.trim()} : null;
            }""")
            rec('박스 메뉴 6번 활성', bool(tile) and tile['disabled'] is False, tile)
            if shots:
                pg.screenshot(path=str(SHOTS / '00-박스-메뉴-6번.png'))
            rec('주소 연결 콘솔 오류 0', not errs, errs[:3])
            pg.close()

        # ── 4) 실제 이어짐: ?run=5,6&demo 로 5번을 시연하면 6번이 이어서 열린다
        if section in ('flow', 'all'):
            pg = b.new_page(viewport={'width': 1280, 'height': 800})
            errs = []
            watch(pg, errs)
            try:
                pg.goto(INDEX + '?run=5,6&demo')
                pg.wait_for_function("() => window.__mg.scene() === 'oral'", timeout=260000)
                rec('?run=5,6 시연 → 5번 뒤 6번 자동 연결', True, state(pg))
            except Exception as e:
                rec('?run=5,6 시연 → 5번 뒤 6번 자동 연결', False, str(e)[:160])
            rec('5→6 이어짐 콘솔 오류 0', not errs, errs[:3])
            pg.close()
        b.close()

    bad = [r for r in rows if not r['ok']]
    total = len(rows)
    print('\n통과 %d / %d (%.0f%%)' % (total - len(bad), total, 100 * (total - len(bad)) / total))
    for r in bad:
        print(' - 실패:', r['check'], r['detail'])
    (pathlib.Path(__file__).parent / ('oral_last_%s.json' % section)).write_text(
        json.dumps({'rows': rows, 'pass': total - len(bad), 'total': total}, ensure_ascii=False, indent=1), encoding='utf-8')
    return 0 if not bad else 1


if __name__ == '__main__':
    sec, sizes = 'all', SIZES
    for a in sys.argv[1:]:
        if a.startswith('--section='):
            sec = a.split('=', 1)[1]
        if a.startswith('--sizes='):
            sizes = [tuple(int(v) for v in t.split('x')) for t in a.split('=', 1)[1].split(',') if t]
    sys.exit(main('--shots' in sys.argv, sec, sizes))
