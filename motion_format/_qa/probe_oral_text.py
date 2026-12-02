"""6 구술평가(oral) 글자 점검 — 화면 크기별로 문항마다 ① 카드 글자의 실제 화면 크기(px) ② 카드 밖으로 잘리거나 자막·보기 띠에 가려지는 글자 ③ 보기 줄바꿈을 잰다.
  python probe_oral_text.py [작은글자기준px]   → 표 출력 + probe_oral_text.txt"""
import pathlib, glob, os, sys, json
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'index.html').as_uri()
LIM = float(sys.argv[1]) if len(sys.argv) > 1 else 10
VIEWS = [('모니터 가로 1600x900', 1600, 900), ('모니터 1280x800', 1280, 800), ('태블릿 768x1024', 768, 1024), ('폰 세로 390x844', 390, 844), ('폰 가로 844x390', 844, 390)]
READY = "() => window.__mg && !window.__mg.state().busy && (document.querySelectorAll('#choices .ch').length === 3 || document.querySelector('#choices .o-tray'))"
JS = """(i) => {
  const card = document.getElementById('oC' + i); if (!card) return null;
  const cr = card.getBoundingClientRect(), vis = c => { const r = c.getBoundingClientRect(); return r;};
  const cap = document.getElementById('cap').getBoundingClientRect(), bar = document.getElementById('bar').getBoundingClientRect();
  const stage = document.getElementById('stage').getBoundingClientRect();
  const out = { small: [], hidden: [], texts: 0, minpx: 999 };
  const rects = card.querySelectorAll('rect');
  card.querySelectorAll('text').forEach(t => {
    const m = t.getScreenCTM(); if (!m) return; const fs = parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.a, m.b);
    const r = t.getBoundingClientRect(); if (r.width < 1) return; out.texts++;
    out.minpx = Math.min(out.minpx, fs);
    const txt = t.textContent.trim().slice(0, 22);
    if (fs < %LIM%) out.small.push([Math.round(fs * 10) / 10, txt]);
    // 카드 둘레(첫 rect)·무대 둘레 밖으로 잘림
    const c0 = rects[0].getBoundingClientRect();
    const outCard = r.left < c0.left - 1 || r.right > c0.right + 1 || r.top < c0.top - 1 || r.bottom > c0.bottom + 1;
    const outStage = r.left < stage.left - 1 || r.right > stage.right + 1 || r.top < stage.top - 1 || r.bottom > stage.bottom + 1;
    // 자막 띠·보기 띠에 겹침
    const ov = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) > 4;
    const hid = outCard ? '카드밖' : outStage ? '무대밖' : (ov(r, cap) ? '자막' : (ov(r, bar) ? '보기띠' : ''));
    if (hid) out.hidden.push([hid, txt]);
  });
  const ch = [...document.querySelectorAll('#choices .ch')].map(b => { const t = b.querySelector('.ch-t'); return Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)); });
  out.choiceLines = ch; out.scrollH = document.documentElement.scrollHeight - innerHeight; out.scrollW = document.documentElement.scrollWidth - innerWidth;
  out.minpx = Math.round(out.minpx * 10) / 10;
  return out; }""".replace('%LIM%', str(LIM))
lines = []
def say(*a):
    s = ' '.join(str(x) for x in a); print(s); lines.append(s)
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower()][0]
    b = p.chromium.launch(executable_path=exe); errs = []
    for name, w, h in VIEWS:
        if len(sys.argv) > 2 and not any(k in name for k in sys.argv[2].split(',')): continue   # 예: python probe_oral_text.py 10 "1280,폰 세로"
        say('\n■', name)
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
        for k in range(1, 8):
            sid = 'O0%d' % k
            pg.goto(URL + '?scene=oral&step=' + sid); pg.wait_for_function(READY, timeout=30000); pg.wait_for_timeout(1700)
            if sid == 'O01':   # 칸을 다 채운 모습(장치 이름이 모두 나온 상태)으로 잰다
                for nm in ['채취관', '여과재', '삼방콕', '바이패스병', '흡수병', '가스건조탑', '흡인펌프', '가스미터']:
                    pg.locator('#choices .o-chip:visible', has_text=nm).first.click(); pg.wait_for_timeout(420)
                pg.wait_for_timeout(500)
            o = pg.evaluate(JS, k - 1)
            if not o: say(' ', sid, '카드 없음'); continue
            say('  %s 글자 %2d개 · 가장 작은 %.1fpx · 작은 글자 %d · 가려짐 %d · 보기 줄 %s · 넘침 %s/%s' % (sid, o['texts'], o['minpx'], len(o['small']), len(o['hidden']), o['choiceLines'], o['scrollH'], o['scrollW']))
            for s_ in o['small'][:12]: say('       작음', s_)
            for s_ in o['hidden'][:8]: say('       가려짐', s_)
        pg.close()
    say('\n콘솔 오류', len(errs), errs[:3])
    b.close()
open(HERE / 'probe_oral_text.txt', 'w', encoding='utf-8').write('\n'.join(lines))
