"""B안 6개 창 크기 검사: (a) 스크롤 0 (b) 단추·박스가 화면 안 + 위/아래 띠와 겹침 0 (c) 고른 것 진행 단추가 보임. 사진 2장."""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / 'b.html').as_uri()
SIZES = [(1280, 800), (1024, 768), (1536, 730), (1366, 650), (1280, 600), (1024, 600)]
JS = """() => {
  const R = e => e.getBoundingClientRect();
  const vw = innerWidth, vh = innerHeight, bad = [];
  const de = document.documentElement, bd = document.body;
  if (de.scrollHeight > de.clientHeight || de.scrollWidth > de.clientWidth || bd.scrollHeight > bd.clientHeight) bad.push('doc');
  document.querySelectorAll('body *').forEach(e => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || e.closest('svg') && e.tagName !== 'svg') return;
    if (e.clientHeight > 0 && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)) bad.push('scroll:' + e.tagName + '.' + e.className);
  });
  const top = R(document.querySelector('.top')), cap = R(document.querySelector('.cap'));
  const sel = '.stage .btn, .stage .link, .stage .row, .stage .panel, .stage .tile .ico, .stage .tile .go, .stage h1, .stage .kick, .stage .method, .stage .src, .stage .starts, .cap .btn, .cap #cap';
  document.querySelectorAll(sel).forEach(e => {
    const r = R(e);
    if (r.width === 0 || r.height === 0) return;
    const inStage = !!e.closest('.stage');
    if (r.left < -0.5 || r.right > vw + 0.5 || r.top < -0.5 || r.bottom > vh + 0.5) bad.push('out:' + e.className);
    if (inStage && (r.top < top.bottom - 0.5 || r.bottom > cap.top + 0.5)) bad.push('band:' + e.tagName + '.' + e.className);
    if (!inStage && r.top < cap.top - 0.5) bad.push('capbtn:' + e.className);
  });
  const small = [...document.querySelectorAll('button, .row')].filter(e => { const r = R(e); return r.width > 0 && r.height > 0 && r.height < 47.5; }).map(e => e.className + ':' + Math.round(R(e).height));
  const sb = document.querySelector('.cap .js-sel'), r = sb && R(sb);
  let vis = false;
  if (r && r.width > 0) { const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); vis = !!h && (h === sb || sb.contains(h)) && r.bottom <= vh && r.top >= cap.top - 0.5; }
  const ico = [...document.querySelectorAll('.tile .ico')].map(e => Math.round(R(e).height));
  return { bad, small, vis, ico, sub: document.querySelector('.tile .go small') ? getComputedStyle(document.querySelector('.tile .go small')).display : '' };
}"""


def main():
    with sync_playwright() as p:
        base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
        exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True)
               if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
        b = p.chromium.launch(executable_path=exe)
        try:
            for w, h in SIZES:
                pg = b.new_page(viewport={'width': w, 'height': h})
                errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.goto(URL); pg.wait_for_timeout(300)
                s = pg.evaluate(JS)
                pg.click('.js-open'); pg.wait_for_timeout(200)
                for n in (5, 7, 8): pg.click(f'.row[data-n="{n}"] .chkw')
                pg.wait_for_timeout(300)
                m = pg.evaluate(JS)
                if (w, h) in ((1280, 600), (1280, 800)):
                    pg.screenshot(path=str(HERE / f'b_fit_{w}x{h}_menu.png'))
                if (w, h) == (1280, 600):
                    pg.click('.cap .js-sel')
                    print('자막', pg.inner_text('#cap'))
                print(f'{w}x{h} 시작 bad={s["bad"] or "OK"} small={s["small"]} | 메뉴 bad={m["bad"] or "OK"} small={m["small"]} 진행단추보임={m["vis"]} 그림높이={m["ico"][:2]} 부제={m["sub"]} 오류={errs}')
                pg.close()
        finally:
            b.close()


main()
