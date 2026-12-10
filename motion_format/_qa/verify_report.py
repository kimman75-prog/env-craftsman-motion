"""9 보고서(장면 report) 검사 — 4해상도 무스크롤·콘솔 오류 0·시연 완주·오답 감점/복귀·큐 연결·1~8번 회귀

실행: python motion_format/_qa/verify_report.py [--shots] [--section=sizes|steps|links|mobile|flow|all] [--sizes=1440x900,...]

기준(95% 일치): 아래 항목이 모두 통과해야 한다.
  · 1440×900 · 1024×768 · 768×1024 · 390×844 에서 문서가 넘치지 않는다(가로·세로 스크롤 없음)
  · 어느 해상도에서도 콘솔 오류·페이지 오류가 0
  · 시연 보기(?demo)로 6단계를 끝까지 완주하고 실수 0 · 끝 화면(실험 완료 · ← 처음으로)이 뜬다
  · 오답을 고르면 실수 +1 · 빨간 자막 · 단계 그대로, 안내 자막은 되돌아온다
  · 정답을 고르면 다음 단계로 넘어가고, 6단계 뒤에는 끝 화면이 뜬다
  · ?run=9 는 이 장면을 바로 열고, ?run=8,9 · ?run=4,5,6,7,8,9 · ?run=1,2,3,4,5,6,7,8,9 는 앞 파트를 마친 뒤 9번으로 잇는다
  · 8번 끝 화면의 「⑤ 보고서 · 다음 파트」 단추를 눌러 9번이 실제로 열린다 · 박스 메뉴 9번이 활성
  · 1~8번 장면은 그대로 열리고(콘솔 0 · 무스크롤) 회귀가 없다
"""
import json, pathlib, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WS = ROOT.parents[1]
INDEX = (ROOT / 'motion_format' / 'index.html').as_uri()
SHOTS = WS / 'downloads' / 'env-craftsman-part9-preview'
SIZES = [(1440, 900), (1024, 768), (768, 1024), (390, 844)]
STEPS = ['R01', 'R02', 'R03', 'R04', 'R05', 'R06']
DONE_LABEL = '실험 완료'
PARTS = [(0, 'intro'), (1, 'home'), (2, 'travel'), (3, 'waiting'), (4, 'sampling'),
         (5, 'reagent'), (6, 'oral'), (7, 'sulfuric'), (8, 'titration'), (9, 'report')]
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


def main(shots, section, sizes):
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
            pg.goto(INDEX + '?scene=report')
            wait_step(pg, 'R01')
            sc = no_scroll(pg)
            rec('[%s] 무스크롤(1단계)' % tag, scroll_ok(sc), sc)
            rec('[%s] 열린 단계 = R01' % tag, (state(pg) or {}).get('id') == 'R01', state(pg))
            pg.wait_for_timeout(2500)              # 카메라가 자리를 잡을 때까지
            # 용지가 무대 폭을 제대로 채우는지(카메라 fit 이 어긋나 작게 들어가지 않게)
            #   데스크톱은 단계 카메라가 1.1배로 당겨 용지가 무대의 60% 남짓, 휴대폰은 용지 폭에 맞춰 85% 이상
            fit = pg.evaluate("""(() => { const r = document.getElementById('pPaper').getBoundingClientRect();
                const s = document.getElementById('stage').getBoundingClientRect();
                return {ratio: Math.round(r.width / s.width * 100) / 100, pw: Math.round(r.width)}; })()""")
            need = 0.85 if w <= 560 else 0.8
            if w > 560:   # 세로로 긴 답안지라 넓은 화면에서는 무대 「높이」를 얼마나 쓰는지 본다
                fit = pg.evaluate("(() => { const r = document.getElementById('pPaper').getBoundingClientRect(), s = document.getElementById('stage').getBoundingClientRect(); return {ratio: Math.round(Math.max(r.height / s.height, r.width / s.width) * 100) / 100, ph: Math.round(r.height)}; })()")
            rec('[%s] 용지가 무대 폭(넓은 화면은 높이)의 %d%% 이상' % (tag, need * 100), fit['ratio'] >= need, fit)
            if shots and (w, h) == (1440, 900):
                pg.screenshot(path=str(SHOTS / '01-기록지-빈칸.png'))
            pg.goto(INDEX + '?scene=report&demo=1')
            try:
                wait_step(pg, 'end', timeout=300000)
                pg.wait_for_function("document.querySelector('#choices .ch-one')", timeout=30000)
                pg.wait_for_timeout(1200)          # 끝 화면(제목·다음 단추)이 다 뜰 때까지
                done = pg.evaluate("document.getElementById('stepName').textContent")
                st = state(pg)
                rec('[%s] 시연 완주 · 실수 0' % tag, done == DONE_LABEL and st['miss'] == 0, {'done': done, 'miss': st['miss']})
                ttl = pg.evaluate("document.querySelector('#title .sv-title').textContent")
                nx = pg.evaluate("""() => { const b = document.querySelector('#choices .ch-one:last-child');
                    return b ? {disabled: b.disabled, text: b.textContent} : null; }""")
                rec('[%s] 끝 화면 · 완료 제목·처음으로 단추' % tag,
                    ttl == DONE_LABEL and bool(nx) and nx['disabled'] is False and '처음으로' in nx['text'],
                    {'title': ttl, 'next': nx})
                fin = state(pg)
                rec('[%s] 시연 끝 값(적정량·계산·보고·도장)' % tag,
                    all(fin[k] >= 0.99 for k in ('a', 'eq', 'item', 'cal', 'res', 'dev', 'gas')),
                    {k: fin[k] for k in ('a', 'eq', 'item', 'cal', 'res', 'dev', 'gas')})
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
        for sid in ([] if section not in ('steps', 'all') else STEPS):
            pg = b.new_page(viewport={'width': 1440, 'height': 900})
            errs = []
            watch(pg, errs)
            pg.goto(INDEX + '?scene=report&step=' + sid)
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
            if shots and sid == 'R04':
                pg.screenshot(path=str(SHOTS / '02-오답-감점.png'))
            pg.wait_for_timeout(3300)
            back = pg.evaluate("document.getElementById('capT').textContent")
            rec('[오답] %s 안내 자막 복귀' % sid, back.strip() == guide.strip(),
                {'back': back.strip()[:22], 'guide': guide.strip()[:22]})
            pg.click('#choices .ch:nth-child(%d)' % ans)
            advanced = False
            try:
                pg.wait_for_function("(s) => { const st = window.__mg.state(); return st.id !== s || document.getElementById('stepName').textContent.indexOf('완료') >= 0; }",
                                     arg=sid, timeout=60000)
                advanced = True
            except Exception:
                pass
            rec('[정답] %s 다음 단계로 진행' % sid, advanced, {'ans': ans, 'next': (state(pg) or {}).get('id'), 'n': n})
            rec('[정답] %s 콘솔 오류 0' % sid, not errs, errs[:3])
            pg.close()

        # ── 3) 주소 연결 · 8→9 이어짐 · 메뉴
        if section in ('links', 'all'):
            pg = b.new_page(viewport={'width': 1440, 'height': 900})
            errs = []
            watch(pg, errs)
            pg.goto(INDEX + '?run=9')
            wait_step(pg, 'R01')
            rec('?run=9 → 보고서 장면', pg.evaluate('window.__mg.scene()') == 'report', state(pg))
            for q in ['?run=8,9&at=9', '?run=4,5,6,7,8,9&at=9', '?run=1,2,3,4,5,6,7,8,9&at=9']:
                pg.goto(INDEX + q)
                try:
                    wait_step(pg, 'R01')
                    ok = pg.evaluate('window.__mg.scene()') == 'report'
                except Exception as e:
                    ok = False
                rec('%s → 보고서 장면' % q, ok, state(pg))
            # 큐: 각 실행 순서에서 파트 n 을 마치면 다음 파트로 (마지막 9번은 처음으로)
            for run in ([8, 9], [4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 5, 6, 7, 8, 9]):
                js = """(run) => run.map((n) => {
                    const sc = [{part: n, brand: 'p' + n}];
                    const list = run.map((m) => ({part: m, brand: 'p' + m}));
                    return window.MGFlow.after({part: n, brand: 'p' + n}, false, list);
                  })"""
                got = pg.evaluate(js, run)
                want = []
                for i, n in enumerate(run):
                    if i + 1 < len(run):
                        want.append(('at=%d' % run[i + 1]) in (got[i] or {}).get('search', ''))
                    else:
                        want.append('처음으로' in (got[i] or {}).get('t', ''))
                rec('?run=%s 큐 연결' % ','.join(map(str, run)), all(want), {'got': got, 'want': 'at=다음 · 마지막=처음으로'})
            # 8번 끝 화면의 「⑤ 보고서 · 다음 파트」 단추가 켜지고 눌러서 9번으로
            pg.goto(INDEX + '?scene=titration&step=T08')
            wait_step(pg, 'T08', timeout=40000)
            pg.wait_for_timeout(500)
            ans8 = pg.evaluate('window.__mg.state().ans')[7]
            pg.click('#choices .ch:nth-child(%d)' % ans8)
            wait_step(pg, 'end', timeout=90000)
            try:
                pg.wait_for_selector('#choices .ch-one', timeout=20000)
            except Exception:
                pass
            pg.wait_for_timeout(400)
            btn = pg.evaluate("""() => { const b = document.querySelector('#choices .ch-one:last-child');
                return b ? {disabled: b.disabled, text: b.textContent} : null; }""")
            rec('8번 끝 화면 「다음 파트」 단추 활성', bool(btn) and btn['disabled'] is False, btn)
            if btn and not btn['disabled']:
                pg.click('#choices .ch-one')
                try:
                    pg.wait_for_function("() => !!(window.__mg && window.__mg.scene() === 'report')", timeout=25000)
                    rec('8번 끝 「다음 파트」 → 9번 열림', True, pg.evaluate('location.search'))
                except Exception as e:
                    rec('8번 끝 「다음 파트」 → 9번 열림', False, str(e)[:120])
            pg.goto(INDEX + '?unlock')
            pg.wait_for_timeout(1000)
            pg.click('[data-act="pick"]')
            pg.wait_for_timeout(500)
            tile = pg.evaluate("""() => {
                const b = document.querySelector('.m-tile[data-n="9"] .m-go');
                return b ? {disabled: b.disabled, text: b.textContent.trim()} : null;
            }""")
            rec('박스 메뉴 9번 활성(1~9번 모두)', bool(tile) and tile['disabled'] is False, tile)
            tiles = pg.evaluate("() => Array.from(document.querySelectorAll('.m-tile .m-go')).map(b => !b.disabled)")
            rec('박스 메뉴 4~9번 모두 활성(6칸)', len(tiles) == 6 and all(tiles), tiles)
            if shots:
                pg.screenshot(path=str(SHOTS / '00-박스-메뉴-9번.png'))
            rec('주소 연결 콘솔 오류 0', not errs, errs[:3])
            pg.close()

        # ── 4) 모바일 세로(390×844): 1~9번 모두 무스크롤 · 보기가 한 글자씩 쌓이지 않는다
        if section in ('mobile', 'all'):
            pg = b.new_page(viewport={'width': 390, 'height': 844})
            errs = []
            watch(pg, errs)
            for sid in [s for _, s in PARTS if s != 'intro']:
                errs.clear()
                pg.goto(INDEX + '?scene=' + sid)
                try:
                    pg.wait_for_function("() => { const s = window.__mg.state(); return s.step === 0 && s.busy === false; }", timeout=30000)
                except Exception:
                    pass
                pg.wait_for_timeout(500)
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

        # ── 5) 실제 이어짐: ?run=8,9&demo 로 8번을 시연하면 9번이 이어서 열린다
        if section in ('flow', 'all'):
            pg = b.new_page(viewport={'width': 1280, 'height': 800})
            errs = []
            watch(pg, errs)
            try:
                pg.goto(INDEX + '?run=8,9&demo')
                pg.wait_for_function("() => !!(window.__mg && window.__mg.scene() === 'report')", timeout=420000)
                rec('?run=8,9 시연 → 8번 뒤 9번 자동 연결', True, state(pg))
            except Exception as e:
                rec('?run=8,9 시연 → 8번 뒤 9번 자동 연결', False, str(e)[:140])
            rec('8→9 이어짐 콘솔 오류 0', not errs, errs[:3])
            pg.close()
        b.close()

    bad = [r for r in rows if not r['ok']]
    total = len(rows)
    print('\n통과 %d / %d (%.0f%%)' % (total - len(bad), total, 100 * (total - len(bad)) / total))
    for r in bad:
        print(' - 실패:', r['check'], r['detail'])
    (pathlib.Path(__file__).parent / ('report_last_%s.json' % section)).write_text(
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
