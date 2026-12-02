"""8 적정(장면 titration) 검사 — 4해상도 무스크롤·콘솔 오류 0·시연 완주·오답 감점/안내 복귀·큐 연결(?run=8·7,8·6,7,8)

실행: python motion_format/_qa/verify_titration.py [--shots] [--section=sizes|steps|links|mobile|flow|all] [--sizes=1440x900,...]

기준(95% 일치): 아래 항목이 모두 통과해야 한다.
  · 1440×900 · 1024×768 · 768×1024 · 390×844 에서 문서가 넘치지 않는다(가로·세로 스크롤 없음)
  · 어느 해상도에서도 콘솔 오류·페이지 오류가 0
  · 시연 보기(?demo)로 8단계(뷰렛 세척 → 채우기 → 메니스커스 0점 → 적정 5단계)를 끝까지 완주하고 실수 0 · 끝 화면이 뜬다
  · 오답을 고르면 실수 +1 · 빨간 자막 · 단계 그대로, 안내 자막은 되돌아온다
  · 정답을 고르면 다음 단계로 넘어가고, 8단계 뒤에는 끝 화면이 뜬다
  · ?run=8 은 이 장면을 바로 열고, ?run=7,8 은 7번을 마친 뒤 8번으로 잇는다 · 박스 메뉴 8번이 활성
  · ?step=T01~T08 바로 가기가 그 단계의 시작 상태(비이커·깔때기·뷰렛 수위)로 열린다
"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WS = ROOT.parents[1]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
SHOTS = WS / 'downloads' / 'env-craftsman-part8-preview'
SIZES = [(1440, 900), (1024, 768), (768, 1024), (390, 844)]
STEPS = ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08']
DONE_LABEL = '적정 완료'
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


def wait_step(pg, want, timeout=30000):
    pg.wait_for_function(
        """(want) => {
             const s = window.__mg && window.__mg.state();
             if (!s) return false;
             if (want === 'end') return document.getElementById('stepName').textContent.indexOf('완료') >= 0;
             return s.id === want && s.busy === false;
           }""", arg=want, timeout=timeout)


def scroll_ok(s):
    return s['sh'] <= s['ch'] and s['sw'] <= s['cw'] and s['bh'] <= s['ih']


def main(shots, section, sizes, only=None):
    if shots:
        SHOTS.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch()

        # ── 1) 해상도별: 무스크롤 · 콘솔 0 · 시연 완주
        for (w, h) in ([] if section not in ('sizes', 'all') else sizes):
            pg = b.new_page(viewport={'width': w, 'height': h})
            errs = []
            watch(pg, errs)
            tag = '%dx%d' % (w, h)
            pg.goto(INDEX + '?scene=titration')
            wait_step(pg, 'T01')
            pg.wait_for_timeout(1000)         # 보기 단추가 아래에서 올라오는 동안에는 일시적으로 8px 넘친다
            sc = no_scroll(pg)
            rec('[%s] 무스크롤(1단계)' % tag, scroll_ok(sc), sc)
            rec('[%s] 열린 단계 = T01' % tag, (state(pg) or {}).get('id') == 'T01', state(pg))
            if shots and (w, h) == (1440, 900):
                pg.screenshot(path=str(SHOTS / '01-뷰렛-세척.png'))
            pg.goto(INDEX + '?scene=titration&demo=1')
            try:
                wait_step(pg, 'end', timeout=300000)
                pg.wait_for_timeout(2600)          # 끝 화면(제목·다음 단추)이 다 뜰 때까지
                done = pg.evaluate("document.getElementById('stepName').textContent")
                st = state(pg)
                rec('[%s] 시연 완주 · 실수 0' % tag, done == DONE_LABEL and st['miss'] == 0, {'done': done, 'miss': st['miss']})
                ttl = pg.evaluate("document.querySelector('#title .sv-title').textContent")
                nx = pg.evaluate("document.querySelectorAll('#choices .ch-one').length")
                rec('[%s] 끝 화면 · 완료 제목·다음 단추' % tag, ttl == DONE_LABEL and nx >= 1, {'title': ttl, 'next': nx})
                rec('[%s] 무스크롤(끝 화면)' % tag, scroll_ok(no_scroll(pg)), no_scroll(pg))
                if shots and (w, h) == (1440, 900):
                    pg.screenshot(path=str(SHOTS / '09-끝-화면.png'))
                if shots and (w, h) == (390, 844):
                    pg.screenshot(path=str(SHOTS / '10-끝-화면-390x844.png'))
            except Exception as e:
                rec('[%s] 시연 완주 · 실수 0' % tag, False, 'timeout: ' + str(e)[:140])
            rec('[%s] 콘솔 오류 0' % tag, not errs, errs[:4])
            pg.close()

        # ── 2) 단계마다: 오답 감점·빨간 자막·단계 유지·안내 복귀 → 정답 진행
        for sid in ([] if section not in ('steps', 'all') else [x for x in STEPS if not only or x in only]):
            pg = b.new_page(viewport={'width': 1440, 'height': 900})
            errs = []
            watch(pg, errs)
            pg.goto(INDEX + '?scene=titration&step=' + sid)
            wait_step(pg, sid)
            pg.wait_for_timeout(600)
            guide = pg.evaluate("document.getElementById('capT').textContent")
            n = pg.evaluate("document.querySelectorAll('#choices .ch').length")
            ans = pg.evaluate('window.__mg.state().ans')[STEPS.index(sid)]
            wrong_k = 1 if ans != 1 else 2
            pg.click('#choices .ch:nth-child(%d)' % wrong_k)
            pg.wait_for_timeout(600)
            st = state(pg)
            cap = pg.evaluate("({t: document.getElementById('capT').textContent, c: document.getElementById('capT').className})")
            ok = st['id'] == sid and st['miss'] == 1 and 'bad' in cap['c'] and cap['t'].strip() != guide.strip()
            rec('[오답] %s 실수 +1 · 빨간 자막 · 단계 유지' % sid, ok,
                {'id': st['id'], 'miss': st['miss'], 'cap': cap['t'][:22], 'cls': cap['c']})
            if shots and sid == 'T06':
                pg.screenshot(path=str(SHOTS / '02-오답-감점.png'))
            pg.wait_for_timeout(3300)
            back = pg.evaluate("document.getElementById('capT').textContent")
            rec('[오답] %s 안내 자막 복귀' % sid, back.strip() == guide.strip(),
                {'back': back.strip()[:22], 'guide': guide.strip()[:22]})
            pg.click('#choices .ch:nth-child(%d)' % ans)
            advanced = False
            try:
                pg.wait_for_function("(s) => window.__mg.state().id !== s", arg=sid, timeout=60000)
                advanced = True
            except Exception:
                pass
            rec('[정답] %s 다음 단계로 진행' % sid, advanced, {'ans': ans, 'next': (state(pg) or {}).get('id'), 'n': n})
            rec('[정답] %s 콘솔 오류 0' % sid, not errs, errs[:3])
            pg.close()

        # ── 3) 주소 연결
        if section in ('links', 'all'):
            pg = b.new_page(viewport={'width': 1440, 'height': 900})
            errs = []
            watch(pg, errs)
            pg.goto(INDEX + '?run=8')
            wait_step(pg, 'T01')
            rec('?run=8 → 적정 장면', pg.evaluate('window.__mg.scene()') == 'titration', state(pg))
            pg.goto(INDEX + '?run=7,8&at=8')
            wait_step(pg, 'T01')
            rec('?run=7,8&at=8 → 적정 장면', pg.evaluate('window.__mg.scene()') == 'titration', state(pg))
            pg.goto(INDEX + '?run=6,7,8&at=8')
            wait_step(pg, 'T01')
            rec('?run=6,7,8&at=8 → 적정 장면', pg.evaluate('window.__mg.scene()') == 'titration', state(pg))
            nxt = pg.evaluate("""() => window.MGFlow.after({part: 7, brand: 'x'}, false,
                  [{part: 6, brand: 'a'}, {part: 7, brand: 'b'}, {part: 8, brand: 'c'}])""")
            rec('?run=7,8 7번 끝 → 8번 안내', bool(nxt) and 'at=8' in nxt.get('search', ''), nxt)
            # 7번 장면 끝 화면의 「다음 파트」 단추가 8번으로 켜지고 눌러서 넘어가는지
            pg.goto(INDEX + '?scene=sulfuric&step=P06')
            wait_step(pg, 'P06', timeout=40000)
            pg.wait_for_timeout(500)
            ans7 = pg.evaluate('window.__mg.state().ans')[5]
            pg.click('#choices .ch:nth-child(%d)' % ans7)
            wait_step(pg, 'end', timeout=90000)
            try:
                pg.wait_for_selector('#choices .ch-one', timeout=20000)
            except Exception:
                pass
            pg.wait_for_timeout(400)
            btn = pg.evaluate("""() => { const b = document.querySelector('#choices .ch-one');
                return b ? {disabled: b.disabled, text: b.textContent} : null; }""")
            rec('7번 끝 화면 「다음 파트」 단추 활성', bool(btn) and btn['disabled'] is False, btn)
            if btn and not btn['disabled']:
                pg.click('#choices .ch-one')
                try:
                    pg.wait_for_function("() => !!(window.__mg && window.__mg.scene() === 'titration')", timeout=25000)
                    rec('7번 끝 「다음 파트」 → 8번 열림', True, pg.evaluate('location.search'))
                except Exception as e:
                    rec('7번 끝 「다음 파트」 → 8번 열림', False, str(e)[:120])
            pg.goto(INDEX + '?unlock')
            pg.wait_for_timeout(1000)
            pg.click('[data-act="pick"]')
            pg.wait_for_timeout(500)
            tile = pg.evaluate("""() => {
                const b = document.querySelector('.m-tile[data-n="8"] .m-go');
                return b ? {disabled: b.disabled, text: b.textContent.trim()} : null;
            }""")
            rec('박스 메뉴 8번 활성', bool(tile) and tile['disabled'] is False, tile)
            if shots:
                pg.screenshot(path=str(SHOTS / '00-박스-메뉴-8번.png'))
            rec('주소 연결 콘솔 오류 0', not errs, errs[:3])
            pg.close()

        # ── 4) 모바일 세로(390×844): 1~8번 모두 무스크롤 · 보기가 한 글자씩 쌓이지 않는다
        if section in ('mobile', 'all'):
            pg = b.new_page(viewport={'width': 390, 'height': 844})
            errs = []
            watch(pg, errs)
            for sid in ['home', 'travel', 'waiting', 'sampling', 'reagent', 'oral', 'sulfuric', 'titration']:
                errs.clear()
                pg.goto(INDEX + '?scene=' + sid)
                try:
                    pg.wait_for_function("() => { const s = window.__mg.state(); return s.step === 0 && s.busy === false; }", timeout=30000)
                except Exception:
                    pass
                pg.wait_for_timeout(400)
                sc = no_scroll(pg)
                ch = pg.evaluate("""() => Array.from(document.querySelectorAll('#choices .ch')).map(b => {
                    const r = b.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height)};
                  })""")
                widest = max([c['w'] for c in ch] or [0])
                tallest = max([c['h'] for c in ch] or [0])
                rec('[390x844] %s 무스크롤' % sid, scroll_ok(sc), sc)
                # 아래 띠를 장면이 직접 그리는 단계(6번 끌어놓기 tray)는 보기 단추가 없다 — 그때는 넘침만 본다
                rec('[390x844] %s 보기 줄바꿈(폭 ≥ 100 · 높이 ≤ 96)' % sid, (not ch) or (widest >= 100 and tallest <= 96),
                    {'ch': ch, 'widest': widest, 'tallest': tallest})
                rec('[390x844] %s 콘솔 오류 0' % sid, not errs, errs[:2])
            pg.close()

        # ── 5) 실제 이어짐: ?run=7,8&demo 로 7번을 시연하면 8번이 이어서 열린다
        if section in ('flow', 'all'):
            pg = b.new_page(viewport={'width': 1280, 'height': 800})
            errs = []
            watch(pg, errs)
            try:
                pg.goto(INDEX + '?run=7,8&demo')
                pg.wait_for_function("() => !!(window.__mg && window.__mg.scene() === 'titration')", timeout=420000)
                rec('?run=7,8 시연 → 7번 뒤 8번 자동 연결', True, state(pg))
            except Exception as e:
                rec('?run=7,8 시연 → 7번 뒤 8번 자동 연결', False, str(e)[:140])
            rec('7→8 이어짐 콘솔 오류 0', not errs, errs[:3])
            pg.close()
        b.close()

    bad = [r for r in rows if not r['ok']]
    total = len(rows)
    print('\n통과 %d / %d (%.0f%%)' % (total - len(bad), total, 100 * (total - len(bad)) / total))
    for r in bad:
        print(' - 실패:', r['check'], r['detail'])
    (pathlib.Path(__file__).parent / ('titr_last_%s.json' % section)).write_text(
        json.dumps({'rows': rows, 'pass': total - len(bad), 'total': total}, ensure_ascii=False, indent=1), encoding='utf-8')
    return 0 if not bad else 1


if __name__ == '__main__':
    sec, sizes, only = 'all', SIZES, None
    for a in sys.argv[1:]:
        if a.startswith('--section='):
            sec = a.split('=', 1)[1]
        if a.startswith('--sizes='):
            sizes = [tuple(int(v) for v in t.split('x')) for t in a.split('=', 1)[1].split(',') if t]
        if a.startswith('--only-steps='):
            only = a.split('=', 1)[1].split(',')
    sys.exit(main('--shots' in sys.argv, sec, sizes, only))
