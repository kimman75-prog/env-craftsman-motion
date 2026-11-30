# -*- coding: utf-8 -*-
"""원본(motion_sampling) 과 새 판(motion_format) 을 헤드리스 Chromium 으로 돌려 비교한다.
 ① 시연 보기로 끝까지(자막·보기·시각·끝 화면·스크롤·콘솔)  ② 손으로 걷기(모든 오답 이유·감점·안내 복귀·숫자 키)
 ③ 새 판 ?step= 바로 가기.  결과: 표(표준 출력) + _qa/result.json + 스크린샷 3장(1280x800)"""
import asyncio, glob, json, os, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(r'D:\DB\5_app\lab2d_proto')
ORIG = (ROOT / 'motion_sampling' / 'index.html').as_uri()
NEW = (ROOT / 'motion_format' / 'index.html').as_uri()
OUT = ROOT / 'motion_format' / '_qa'
VP = {'width': 1280, 'height': 800}

INIT = r"""
(() => {
  window.__log = [];
  const st = () => { try { return window.__mg.state(); } catch (e) { return {}; } };
  window.__push = (kind, data) => window.__log.push(Object.assign({ kind, t: Math.round(performance.now()), s: st() }, data));
  document.addEventListener('DOMContentLoaded', () => {
    const cap = document.getElementById('capT'), box = document.getElementById('choices');
    new MutationObserver(() => window.__push('cap', { text: cap.textContent, cls: cap.className }))
      .observe(cap, { childList: true, characterData: true, subtree: true });
    new MutationObserver(() => { const b = [...box.querySelectorAll('button')]; if (b.length) window.__push('ch', { texts: b.map(x => x.textContent), dis: b.map(x => x.disabled) }); })
      .observe(box, { childList: true });
  });
})();
"""
READY = "(id) => { const s = window.__mg && window.__mg.state(); return !!s && s.id === id && !s.busy; }"
ENDED = "() => window.__mg.state().id === 'end' && !!document.querySelector('#choices .ch-one')"
SNAP = "(() => { const s = window.__mg.state(), c = document.getElementById('capT'); return { busy: s.busy, miss: s.miss, id: s.id, cap: c.textContent, cls: c.className }; })()"
SIG = r"""
(() => {
  const ANY = ['id', 'class', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'filter', 'clip-path', 'mask', 'text-anchor', 'pathLength', 'offset', 'stop-color', 'stop-opacity'];
  const NOID = ['d', 'transform', 'x', 'y', 'width', 'height', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2', 'opacity', 'style'];
  const sv = document.getElementById('sv');
  return [...sv.querySelectorAll('*')].filter(e => e.id !== 'scene' && !e.closest('#parts > *')).map(e => {
    const names = [...e.attributes].map(a => a.name).sort().join(',');
    let keys = ANY.slice();
    if (!e.id && !e.classList.contains('hf')) keys = keys.concat(NOID);
    const vals = keys.filter(n => e.hasAttribute(n)).map(n => n + '=' + e.getAttribute(n)).join(';');
    const txt = e.tagName === 'text' && e.id !== 'volN' && e.id !== 'volS' ? e.textContent : '';
    return e.tagName + '|' + (e.parentNode.id === 'scene' ? 'sv' : (e.parentNode.id || e.parentNode.tagName)) + '|' + names + '|' + vals + '|' + txt;
  }).sort();
})()
"""
CSSJ = r"""
(() => {
  const sels = ['html', 'body', '#app', '#top', '.brand', '.brand-k', '.brand-t', '#prog', '#prog li', '.meta', '#stepName', '.sep', '#miss', '#stage', '#sv', '#cap', '#capT', '#bar', '#choices', '.ch', '.ch:nth-child(3)', '.ch-k', '.ch-t', '.tools', '.tl', '#btnRe',
    '.sv-lbl', '.sv-sub', '.sv-num', '.sv-unit', '.sv-sub2', '.sv-ok', '.sv-title', '.sv-tsub', '.skin', '.hand', '.pop', '.co path', '.co text'];
  const props = ['font-size', 'font-weight', 'font-family', 'color', 'fill', 'stroke', 'background-color', 'border-top-color', 'border-top-width', 'border-bottom-color', 'border-top-left-radius', 'padding', 'margin', 'line-height', 'letter-spacing', 'text-shadow', 'transition', 'display', 'position', 'overflow', 'white-space', 'text-align', 'gap', 'cursor'];
  const out = {};
  for (const s of sels) {
    const e = document.querySelector(s);
    if (!e) { out[s] = null; continue; }
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    out[s] = props.map(p => cs.getPropertyValue(p)).join('|') + (e.ownerSVGElement ? '' : '|' + [r.x, r.y, r.width, r.height].map(v => Math.round(v * 10) / 10).join(','));
  }
  return out;
})()
"""
FINAL = r"""
(() => { const d = document, q = s => d.querySelector(s), n = q('#choices .ch-one'); return {
  log: window.__log, state: window.__mg.state(), keys: Object.keys(window.__mg.state()).join(','),
  end: { missText: q('#miss').textContent, stepName: q('#stepName').textContent, title: q('.sv-title').textContent, tsub: q('.sv-tsub').textContent,
    cap: q('#capT').textContent, capCls: q('#capT').className, next: n ? n.textContent + '|disabled=' + n.disabled : null,
    prog: [...d.querySelectorAll('#prog li')].map(li => li.className.replace('shine', '').trim()).join(','), demoOn: q('#btnDemo').classList.contains('on') },
  head: { docTitle: d.title, brand: q('.brand-t').textContent, aria: q('#sv').getAttribute('aria-label') },
  scroll: { scrollH: d.documentElement.scrollHeight, clientH: d.documentElement.clientHeight, bodyH: d.body.scrollHeight, scrollW: d.documentElement.scrollWidth, innerH: innerHeight, innerW: innerWidth }
}; })()
"""


async def launch(pw):
    try:
        return await pw.chromium.launch(headless=True)
    except Exception:
        base = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ms-playwright')
        c = [p for p in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True)
             if 'headless' in os.path.basename(p).lower() or os.path.basename(p).lower() == 'chrome.exe']
        return await pw.chromium.launch(headless=True, executable_path=c[0])


async def open_page(browser, url):
    page = await browser.new_page(viewport=VP)
    errors = []
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('pageerror', lambda e: errors.append(str(e)))

    async def font(route):
        await route.fulfill(status=200, content_type='text/css', body='')
    await page.route('**/fonts.googleapis.com/**', font)  # 두 판 모두 같은 대체 글꼴(맑은 고딕)로 — 통신 상태에 따라 달라지지 않게
    await page.add_init_script(INIT)
    await page.goto(url)
    return page, errors


async def run_demo(pw, url, shot):
    browser = await launch(pw)
    try:
        page, errors = await open_page(browser, url)
        await page.wait_for_function(READY, arg='D1a', timeout=30000)
        await page.wait_for_timeout(1200)
        sig = await page.evaluate(SIG)
        css = await page.evaluate(CSSJ)
        await page.evaluate("window.__push('mark', { name: 'demo' })")
        await page.click('#btnDemo')
        await page.wait_for_function(ENDED, timeout=240000)
        await page.wait_for_timeout(1500)
        fin = await page.evaluate(FINAL)
        await page.screenshot(path=str(shot))
        fin.update(sig=sig, css=css, errors=errors)
        return fin
    finally:
        await browser.close()


async def run_walk(pw, url):
    """모든 보기를 1→3 순서로 눌러 본다(짝수 단계는 클릭, 홀수 단계는 숫자 키). 정답이 눌리면 다음 단계로."""
    browser = await launch(pw)
    try:
        page, errors = await open_page(browser, url)
        await page.wait_for_function(READY, arg='D1a', timeout=30000)
        rec = []
        for _ in range(12):
            s = await page.evaluate('window.__mg.state()')
            if s['id'] == 'end':
                break
            cur, done = s['id'], False
            # 고정 시간 대신 「자막이 실제로 바뀐 것」을 기다린다(CPU 가 바쁠 때도 두 판 기록이 같게)
            ncap = "window.__log.filter(e => e.kind === 'cap').length"
            more = "(n) => window.__mg.state().busy || window.__log.filter(e => e.kind === 'cap').length > n"
            # 안내 자막이 뜬(180 ms) 뒤에 누른다 — 그 전에 누르면 안내가 오답 자막에 덮임
            await page.wait_for_function("(c) => window.__log.some(e => e.kind === 'cap' && e.s.id === c && e.cls === 'on')", arg=cur, timeout=15000)
            await page.wait_for_timeout(250)
            for attempt in range(3):
                for i in range(3):
                    n = await page.evaluate(ncap)
                    if s['step'] % 2:
                        await page.keyboard.press(str(i + 1))
                    else:
                        await page.click('#choices button:nth-child(%d)' % (i + 1))
                    await page.wait_for_function(more, arg=n, timeout=15000)
                    await page.wait_for_timeout(250)
                    r = await page.evaluate(SNAP)
                    if r['busy']:
                        rec.append([cur, i + 1, '(정답)', '', r['miss']])
                        done = True
                        break
                    rec.append([cur, i + 1, r['cap'], r['cls'], r['miss']])
                    if cur == 'D1b' and i == 0 and attempt == 0:  # 오답 뒤 2.8초 → 안내 자막으로 복귀
                        n = await page.evaluate(ncap)
                        await page.wait_for_function(more, arg=n, timeout=15000)
                        await page.wait_for_timeout(250)
                        r = await page.evaluate(SNAP)
                        rec.append([cur, 0, '(안내 복귀) ' + r['cap'], r['cls'], r['miss']])
                if done:
                    break
                await page.wait_for_function('() => window.__mg.state().over >= 0.5', timeout=30000)  # D1d: 넘칠 때까지
            await page.wait_for_function(
                "(c) => { const s = window.__mg.state(); return s.id !== c && (!s.busy || (s.id === 'end' && !!document.querySelector('#choices .ch-one'))); }",
                arg=cur, timeout=60000)
        await page.wait_for_timeout(800)
        fin = await page.evaluate(FINAL)
        fin.update(rec=rec, errors=errors)
        return fin
    finally:
        await browser.close()


async def run_step(pw, sid, mode, shot=None):
    """새 판 ?step=<id> 바로 가기. mode: 'look'(들어가서 2.5초 지켜봄) · 'demo'(시연으로 끝까지) · 'key'(정답 키로 끝까지)"""
    browser = await launch(pw)
    try:
        page, errors = await open_page(browser, NEW + '?step=' + sid + ('&demo' if mode == 'demo' else ''))
        await page.wait_for_function(READY, arg=sid, timeout=30000)
        s0 = await page.evaluate('window.__mg.state()')
        prog = await page.evaluate("[...document.querySelectorAll('#prog li')].map(li => li.className).join(',')")
        out = {'id': sid, 'mode': mode, 's0': s0, 'prog': prog}
        if mode == 'look':
            await page.wait_for_timeout(2500)
            out['s1'] = await page.evaluate('window.__mg.state()')
            if shot:
                await page.screenshot(path=str(shot))
        else:
            if mode == 'key':
                n = await page.evaluate("window.__mg.steps().length")
                for k in ('1', '2', '3'):
                    if (await page.evaluate('window.__mg.state().busy')):
                        break
                    await page.keyboard.press(k)
                    await page.wait_for_timeout(120)
                out['n'] = n
            await page.wait_for_function(ENDED, timeout=120000)
            await page.wait_for_timeout(800)
            fin = await page.evaluate(FINAL)
            out['end'] = fin['end']
            out['log'] = fin['log']
        out['errors'] = errors
        return out
    finally:
        await browser.close()


def norm(log):
    out = []
    for e in log:
        if e['kind'] == 'cap':
            out.append(['cap', e['s'].get('id'), e['text'], e['cls'], e['s'].get('miss')])
        elif e['kind'] == 'ch':
            out.append(['ch', e['s'].get('id'), e['texts'], e['dis']])
    return out


def per_step(log):
    d = {}
    for e in log:
        sid = e['s'].get('id')
        r = d.setdefault(sid, {'guide': None, 'ch': None, 'ok': []})
        if e['kind'] == 'ch' and r['ch'] is None:
            r['ch'] = e['texts']
        if e['kind'] == 'cap':
            if 'ok' in e['cls'].split():
                r['ok'].append(e['text'])
            elif r['guide'] is None and e['cls'] == 'on':
                r['guide'] = e['text']
    return d


def cap_times(log):
    t0 = [e['t'] for e in log if e['kind'] == 'mark'][0]
    return [e['t'] - t0 for e in log if e['kind'] == 'cap' and e['t'] >= t0]


def mark(a, b):
    return '일치' if a == b else '불일치'


def one(s):
    return (s or '').replace('\n', ' / ')


async def main():
    rows, bad = [], []

    def row(name, a, b, show=True):
        m = mark(a, b)
        rows.append('| %s | %s | %s | %s |' % (name, one(str(a)) if show else '-', one(str(b)) if show else '-', m))
        if m != '일치':
            bad.append(name)

    async with async_playwright() as pw:
        od, nd = await asyncio.gather(run_demo(pw, ORIG, OUT / 'shot_orig_end.png'), run_demo(pw, NEW, OUT / 'shot_new_end.png'))
        ow, nw = await asyncio.gather(run_walk(pw, ORIG), run_walk(pw, NEW))
        steps = await asyncio.gather(run_step(pw, 'D1d', 'look', OUT / 'shot_new_step_D1d.png'), run_step(pw, 'D1g', 'demo'), run_step(pw, 'D1h', 'key'))

    # ── 시연 보기
    po, pn = per_step(od['log']), per_step(nd['log'])
    ids_o = [k for k in po if k not in ('end', None)]
    ids_n = [k for k in pn if k not in ('end', None)]
    row('단계 id 순서(시연)', ' '.join(ids_o), ' '.join(ids_n))
    row('자막·보기 기록 전체(시연, %d건)' % len(norm(od['log'])), len(norm(od['log'])), len(norm(nd['log'])))
    if norm(od['log']) != norm(nd['log']):
        bad.append('시연 기록 내용')
    rows.append('| 시연 기록 내용(순서·문구·색·그때의 단계) | - | - | %s |' % mark(norm(od['log']), norm(nd['log'])))
    row('miss(시연)', od['state']['miss'], nd['state']['miss'])
    row('__mg.state() 키', od['keys'], nd['keys'])
    for k in od['end']:
        row('끝 화면 · ' + k, od['end'][k], nd['end'][k])
    for k in od['head']:
        row('머리 · ' + k, od['head'][k], nd['head'][k])
    row('스크롤(1280x800)', json.dumps(od['scroll']), json.dumps(nd['scroll']))
    row('콘솔 오류 수(시연)', len(od['errors']), len(nd['errors']))
    row('SVG 요소 서명(%d개: 태그·부모·속성 이름·색·선·고정 path)' % len(od['sig']), len(od['sig']), len(nd['sig']))
    sig_diff = sorted(set(od['sig']) ^ set(nd['sig']))
    rows.append('| SVG 요소 서명 내용 | - | - | %s |' % mark(od['sig'], nd['sig']))
    if od['sig'] != nd['sig']:
        bad.append('SVG 요소 서명 내용')
    css_diff = [k for k in od['css'] if od['css'][k] != nd['css'].get(k)]
    rows.append('| 계산된 스타일·상자(%d개 선택자 x 24속성 + 위치·크기) | - | - | %s |' % (len(od['css']), '일치' if not css_diff else '불일치'))
    if css_diff:
        bad.append('계산된 스타일')
    to, tn = cap_times(od['log']), cap_times(nd['log'])
    dts = [abs(a - b) for a, b in zip(to, tn)] if len(to) == len(tn) else []
    rows.append('| 자막이 뜬 시각(시연 버튼 기준, %d건) | 끝 %s ms | 끝 %s ms | 최대 차 %s ms |' % (len(to), to[-1] if to else '-', tn[-1] if tn else '-', max(dts) if dts else '건수 다름'))

    # ── 손으로 걷기
    row('오답·안내 기록 건수(걷기)', len(ow['rec']), len(nw['rec']))
    rows.append('| 오답 이유·색·감점 누계(걷기, 보기마다) | - | - | %s |' % mark(ow['rec'], nw['rec']))
    if ow['rec'] != nw['rec']:
        bad.append('걷기 기록 내용')
    def no_back(log):
        """2.8초 안내 복귀(같은 단계 안내가 다시 뜨는 것)는 누르는 시각(검사기·CPU 사정)에 따라 생기기도 안 생기기도 하므로 뺀다.
        복귀 동작 자체는 위 걷기 기록의 D1b '(안내 복귀)' 줄로 따로 본다."""
        out, guide = [], {}
        for x in norm(log):
            if x[0] == 'cap' and x[3] == 'on':
                if x[1] not in guide:
                    guide[x[1]] = x[2]
                elif guide[x[1]] == x[2]:
                    continue
            out.append(x)
        return out

    lo, ln = no_back(ow['log']), no_back(nw['log'])
    rows.append('| 자막·보기 기록 전체(걷기, 안내 복귀 뺀 %d건) | - | - | %s |' % (len(lo), mark(lo, ln)))
    if lo != ln:
        bad.append('걷기 자막 기록')
        print('걷기 자막 첫 차이:', [(a, b) for a, b in zip(lo, ln) if a != b][:1], len(lo), len(ln))
    row('miss(걷기)', ow['state']['miss'], nw['state']['miss'])
    for k in ('missText', 'tsub', 'cap', 'capCls', 'next'):
        row('걷기 끝 화면 · ' + k, ow['end'][k], nw['end'][k])
    row('콘솔 오류 수(걷기)', len(ow['errors']), len(nw['errors']))

    print('## 원본 대 새 판')
    print('| 항목 | 원본 | 새 판 | 판정 |\n|---|---|---|---|')
    print('\n'.join(rows))

    print('\n## 단계별(시연 + 걷기)')
    print('| id | 안내 자막 | 보기 3개(순서) | 정답 뒤 설명 자막 | 오답 이유(걷기) |\n|---|---|---|---|---|')
    wo, wn = {}, {}
    for r in ow['rec']:
        wo.setdefault(r[0], []).append(r)
    for r in nw['rec']:
        wn.setdefault(r[0], []).append(r)
    for sid in ids_o:
        a, b = po[sid], pn.get(sid, {})
        print('| %s | %s | %s | %s | %s |' % (sid, mark(a['guide'], b.get('guide')), mark(a['ch'], b.get('ch')), mark(a['ok'], b.get('ok')), mark(wo.get(sid), wn.get(sid))))

    print('\n## 새 판 ?step= 바로 가기 (원본은 시연 중 그 단계 안내가 뜬 순간의 값)')
    print('| 주소 | id·step·busy | 진행 막대 | 새 판 시작 상태 | 원본 같은 순간 | 그 뒤 | 콘솔 오류 |\n|---|---|---|---|---|---|---|')
    keys = ['fill', 'over', 'lever', 'pinch', 'tipX', 'tipY', 'stopDY']
    guide_state = {}
    for e in od['log']:
        if e['kind'] == 'cap' and e['cls'] == 'on' and e['s'].get('id') not in guide_state:
            guide_state[e['s'].get('id')] = e['s']
    tail_o = [x for x in norm(od['log']) if x[1] in ('D1g', 'D1h', 'end')]
    for st in steps:
        f = lambda s: ' '.join('%s=%s' % (k, round(s[k], 2)) for k in keys)
        if st['mode'] == 'look':
            after = '2.5초 뒤 fill %.2f→%.2f, over %.2f→%.2f(물리 이어짐)' % (st['s0']['fill'], st['s1']['fill'], st['s0']['over'], st['s1']['over'])
        elif st['mode'] == 'demo':
            tail_n = [x for x in norm(st['log'])]
            after = '시연으로 끝까지: 기록이 원본 D1g 이후와 %s · 끝 자막 "%s"' % (mark(tail_o, tail_n), one(st['end']['cap']))
        else:
            after = '숫자 키 정답 → 끝: %s / %s' % (st['end']['stepName'], st['end']['tsub'])
        print('| ?step=%s%s | %s·%s·%s | %s | %s | %s | %s | %d |' % (st['id'], '&demo' if st['mode'] == 'demo' else '', st['s0']['id'], st['s0']['step'], st['s0']['busy'], st['prog'], f(st['s0']), f(guide_state[st['id']]), after, len(st['errors'])))

    print('\n불일치 항목:', bad if bad else '없음')
    if sig_diff:
        print('SVG 서명 차이(앞 6개):', sig_diff[:6])
    if css_diff:
        print('스타일 차이:', [(k, od['css'][k], nd['css'].get(k)) for k in css_diff[:4]])
    if norm(od['log']) != norm(nd['log']):
        for a, b in zip(norm(od['log']), norm(nd['log'])):
            if a != b:
                print('시연 기록 첫 차이:', a, b)
                break
    if ow['rec'] != nw['rec']:
        for a, b in zip(ow['rec'], nw['rec']):
            if a != b:
                print('걷기 기록 첫 차이:', a, b)
                break
    errs = od['errors'] + nd['errors'] + ow['errors'] + nw['errors'] + sum([s['errors'] for s in steps], [])
    if errs:
        print('콘솔 오류:', errs[:5])
    (OUT / 'result.json').write_text(json.dumps({'orig_demo': od, 'new_demo': nd, 'orig_walk': ow, 'new_walk': nw, 'steps': steps, 'mismatch': bad}, ensure_ascii=False, indent=1), encoding='utf-8')


asyncio.run(main())
