"""시작 화면 · 박스 메뉴 · 진행 순서(?run) 검사 (verify_toc.py 대체)
 6 크기: 스크롤 0 · 단추/박스 화면 안 + 위·아래 띠 겹침 0 · 「고른 것 진행」 보임
 + 잠금/해제 · ?run=4,5 시연 이어짐 · 박스 4 클릭 · 1–3 끝나면 localStorage 저장 · 콘솔 오류 0
"""
import pathlib, glob, os, re, json
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'index.html').as_uri()
HTML = (HERE.parent / 'index.html').read_text(encoding='utf-8')


def launch(p):
    """브라우저 열기 — 윈도우(ms-playwright 의 exe)와 리눅스·맥(번들 크로미움) 모두."""
    base = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True)
           if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe']
    return p.chromium.launch(executable_path=exe[0]) if exe else p.chromium.launch()


SIZES = [(1280, 800), (1024, 768), (1536, 730), (1366, 650), (1280, 600), (1024, 600), (390, 844), (360, 740)]
KEY = 'lab2d_practice_done'
errs = []
res = []

def ok(name, cond, extra=''):
    res.append((name, bool(cond)))
    print(('통과 ' if cond else '실패 ') + name, extra)

def page(b, w=1280, h=800):
    ctx = b.new_context(viewport={'width': w, 'height': h})
    pg = ctx.new_page()
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    return ctx, pg

JS_GEOM = """(sels0) => {
  const top = document.getElementById('top').getBoundingClientRect(), bar = document.getElementById('bar').getBoundingClientRect();
  const W = innerWidth, H = innerHeight, bad = [];
  const sels = sels0.filter(s => s[0] !== '@'), inBar = sels0.filter(s => s[0] === '@').map(s => s.slice(1));
  for (const s of inBar) for (const e of document.querySelectorAll(s)) {   // 아래 띠 안에 완전히 들어가야 하는 단추(위 띠·무대와는 겹치지 않음)
    const r = e.getBoundingClientRect(); if (!r.width) { bad.push(s + ' 안 보임'); continue; }
    if (r.top < bar.top - 0.5 || r.bottom > bar.bottom + 0.5 || r.left < 0 || r.right > W + 0.5) bad.push(s + ' 띠 밖 ' + [r.top | 0, r.bottom | 0, bar.top | 0, bar.bottom | 0]);
  }
  for (const s of sels) for (const e of document.querySelectorAll(s)) {
    const r = e.getBoundingClientRect(); if (!r.width) continue;
    if (r.left < -0.5 || r.right > W + 0.5 || r.top < -0.5 || r.bottom > H + 0.5) bad.push(s + ' 화면밖');
    if (r.top < top.bottom - 0.5 || r.bottom > bar.top + 0.5) bad.push(s + ' 띠겹침 ' + [r.top | 0, r.bottom | 0, top.bottom | 0, bar.top | 0]);
  }
  for (const t of document.querySelectorAll('.m-tile')) {
    const tr = t.getBoundingClientRect();
    for (const c of t.querySelectorAll('.m-ico,.m-go,.m-chkw')) { const r = c.getBoundingClientRect();
      if (r.top < tr.top - 0.5 || r.bottom > tr.bottom + 0.5 || r.left < tr.left - 0.5 || r.right > tr.right + 0.5) bad.push('타일 안 넘침 ' + c.className); }
  }
  for (const e of document.querySelectorAll('.m-start')) if (e.scrollWidth > e.clientWidth + 1) bad.push('단추 글 넘침');
  return { bad, sx: document.documentElement.scrollWidth - W, sy: document.documentElement.scrollHeight - H, ico: [...document.querySelectorAll('.m-ico')].map(e => Math.round(e.getBoundingClientRect().height)) };
}"""

JS_LINES = """() => {
  const h = document.querySelector('#mstart .m-h1'), cs = h ? getComputedStyle(h) : null;
  const lh = cs ? parseFloat(cs.lineHeight) : 0;
  const bs = [...document.querySelectorAll('.m-start')], W = innerWidth;
  return {lines: lh ? Math.round(h.getBoundingClientRect().height / lh) : 0, ws: cs && cs.whiteSpace, btns: bs.length,
          inside: bs.every(b => { const r = b.getBoundingClientRect(); return r.width > 0 && r.left >= -0.5 && r.right <= W + 0.5; }),
          w: [...bs].map(b => Math.round(b.getBoundingClientRect().width))};
}"""

def navwait(pg, cond_js, timeout_s, step_ms=700):
    for _ in range(int(timeout_s * 1000 / step_ms)):
        try:
            if pg.evaluate(cond_js): return True
        except Exception:
            pass
        pg.wait_for_timeout(step_ms)
    return False

with sync_playwright() as p:
    b = launch(p)
    try:
        # 1) 6 크기 × (시작 화면[잠금] · 시작 화면[열림] · 메뉴 5 체크)
        for (w, h) in SIZES:
            ctx, pg = page(b, w, h)
            tag = f'{w}x{h}'
            pg.goto(URL); pg.wait_for_timeout(900)
            g = pg.evaluate(JS_GEOM, ['.m-start', '.m-hero > *'])
            ok(f'{tag} 시작(잠금) 스크롤0·겹침0', not g['bad'] and g['sx'] <= 0 and g['sy'] <= 0, g['bad'])
            pg.goto(URL + '?unlock'); pg.wait_for_timeout(900)
            g = pg.evaluate(JS_GEOM, ['.m-start', '.m-hero > *'])
            ok(f'{tag} 시작(열림) 스크롤0·겹침0', not g['bad'] and g['sx'] <= 0 and g['sy'] <= 0, g['bad'])
            one = pg.evaluate(JS_LINES)
            ok(f'{tag} 시작 제목 한 줄 · 단추 3개 화면 안', one['lines'] == 1 and one['btns'] == 3 and one['inside'], one)
            if (w, h) == (1280, 800): pg.screenshot(path=str(HERE / 'shot_menu_start_1280x800.png'))
            pg.click('.m-start[data-act=pick]'); pg.wait_for_timeout(400)
            pg.evaluate("""() => { document.querySelectorAll('.m-chk').forEach((c, i) => { if (i < 5) { c.disabled = false; c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } }); }""")
            pg.wait_for_timeout(200)
            g = pg.evaluate(JS_GEOM, ['.m-panel', '.m-tile', '.m-link', '@.m-acts .m-btn', '@.m-hint'])
            vis = pg.is_visible('[data-act=sel]') and '(5개)' in pg.inner_text('[data-act=sel]').replace('\n', '')
            ok(f'{tag} 메뉴(5체크) 스크롤0·겹침0·고른것 보임', not g['bad'] and g['sx'] <= 0 and g['sy'] <= 0 and vis, f"{g['bad']} 그림높이{g['ico']}")
            if (w, h) == (1280, 600): pg.screenshot(path=str(HERE / 'shot_menu_1280x600.png'))
            ctx.close()

        # 2) 잠금 · Esc · 닫기 · 준비 중
        ctx, pg = page(b); pg.goto(URL); pg.wait_for_timeout(800)
        st = pg.evaluate("[...document.querySelectorAll('.m-start')].map(e => [e.dataset.act, e.disabled, e.querySelector('small').textContent])")
        ok('잠금: 전체 열림·실험/골라서 꺼짐+안내', [s[1] for s in st] == [False, True, True] and all('한 번 마치면 열려요' in s[2] for s in st[1:]), st)
        ctx.close()
        ctx, pg = page(b); pg.goto(URL + '?unlock'); pg.wait_for_timeout(800)
        st = pg.evaluate("[...document.querySelectorAll('.m-start')].map(e => e.disabled)")
        ok('?unlock: 세 단추 모두 열림', st == [False, False, False], st)
        pg.click('.m-start[data-act=pick]'); pg.wait_for_timeout(300)
        ok('메뉴 열림', pg.evaluate("document.body.classList.contains('m-open')"))
        off = pg.evaluate("[...document.querySelectorAll('.m-tile')].map(t => [t.dataset.n, t.querySelector('.m-go').disabled, t.querySelector('small').textContent])")
        print('   박스', off)
        ok('등록 안 된 파트 꺼짐+준비 중', all((s == '준비 중') == d for _, d, s in off), off)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        ok('Esc 닫힘', not pg.evaluate("document.body.classList.contains('m-open')"))
        pg.click('.m-start[data-act=pick]'); pg.click('[data-act=close]'); pg.wait_for_timeout(200)
        ok('← 처음으로 닫힘', not pg.evaluate("document.body.classList.contains('m-open')"))
        pg.click('.m-start[data-act=pick]')
        pg.click('[data-act=selall]'); n = pg.evaluate("[...document.querySelectorAll('.m-chk')].filter(c => c.checked).length")
        en = pg.evaluate("[...document.querySelectorAll('.m-chk')].filter(c => !c.disabled).length")
        ok('전체 선택 = 켜진 박스만', n == en and en >= 1, (n, en))
        # 박스 4 → 4 만
        pg.click('[data-act=selall]')
        pg.click('.m-tile[data-n="4"] .m-go'); pg.wait_for_load_state(); pg.wait_for_timeout(2500)
        qs = pg.evaluate('location.search'); sc = pg.evaluate('window.__mg.scene()')
        ok('박스 4 클릭 → ?run=4 · 물 받기 장면', qs == '?run=4' + '&unlock' and sc == 'sampling', (qs, sc))
        ctx.close()
        # 체크 2개 → 고른 것 진행
        ctx, pg = page(b); pg.goto(URL + '?unlock'); pg.click('.m-start[data-act=pick]')
        pg.evaluate("""() => { document.querySelectorAll('.m-chk').forEach((c, i) => { if (i === 0 || i === 1) { c.disabled = false; c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); } }); }""")
        pg.click('[data-act=sel]'); pg.wait_for_load_state(); pg.wait_for_timeout(1500)
        ok('고른 것 진행 → ?run=4,5', pg.evaluate('location.search') == '?run=4,5&unlock', pg.evaluate('location.search'))
        ctx.close()

        # 3) 전체/실험 진행 주소
        ctx, pg = page(b); pg.goto(URL + '?unlock'); pg.click('.m-start[data-act=full]'); pg.wait_for_load_state(); pg.wait_for_timeout(1200)
        ok('전체 진행 → run=1..9 · 준비물 장면', pg.evaluate('location.search') == '?run=1,2,3,4,5,6,7,8,9&unlock' and pg.evaluate('window.__mg.scene()') == 'home', pg.evaluate('location.search'))
        ctx.close()
        ctx, pg = page(b); pg.goto(URL + '?unlock'); pg.click('.m-start[data-act=exp]'); pg.wait_for_load_state(); pg.wait_for_timeout(1200)
        ok('실험 진행 → run=4..9 · 물 받기 장면', pg.evaluate('location.search') == '?run=4,5,6,7,8,9&unlock' and pg.evaluate('window.__mg.scene()') == 'sampling', pg.evaluate('location.search'))
        ok('목차 없음(#toc·#btnToc)', pg.evaluate("!document.getElementById('toc') && !document.getElementById('btnToc')"))
        ctx.close()

        # 4) 1–3 끝나면 저장 → 시연으로 3 만 끝까지 → 시작 화면 → 잠금 풀림
        ctx, pg = page(b); pg.goto(URL + '?run=3&demo');
        pg.wait_for_timeout(500)
        ok('처음엔 저장값 없음', pg.evaluate(f"localStorage.getItem('{KEY}')") is None)
        got = navwait(pg, f"localStorage.getItem('{KEY}') === '1'", 150)
        ok('번호표·대기 끝나면 localStorage 저장', got)
        back = navwait(pg, "window.__mg && window.__mg.scene() === 'intro'", 20)
        ok('시연 3 → 끝나고 자동으로 시작 화면', back, pg.evaluate('location.search') if back else '')
        if back:
            pg.wait_for_timeout(800)
            st = pg.evaluate("[...document.querySelectorAll('.m-start')].map(e => e.disabled)")
            ok('저장 뒤 잠금 풀림(주소에 unlock 없이)', st == [False, False, False], st)
        ctx.close()

        # 5) ?run=4,5 시연으로 끝까지
        has5 = 'reagent.js' in HTML
        ctx, pg = page(b); pg.goto(URL + '?run=4,5&demo'); seq = []
        for _ in range(int(600 / 0.7)):
            try:
                sc = pg.evaluate('window.__mg.scene()'); qs = pg.evaluate('location.search')
                if not seq or seq[-1] != sc: seq.append(sc)
                if sc == 'intro': break
            except Exception:
                pass
            pg.wait_for_timeout(700)
        want = ['sampling', 'reagent', 'intro'] if has5 else ['sampling', 'intro']
        ok('?run=4,5 시연 이어짐 ' + ('(5 등록됨)' if has5 else '(5 없음 → 4 뒤 시작 화면)'), seq == want, seq)
        ctx.close()
    finally:
        b.close()
    ok('콘솔 오류 0', not errs, errs)

bad = [n for n, c in res if not c]
print('\n요약', len(res) - len(bad), '/', len(res), '통과', '| 실패:', bad)
