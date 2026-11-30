"""4안 x 2상태 촬영(1280x800) + 두 크기 스크롤·단추 높이 실측 + 모음 사진 2장."""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
KEYS = 'b'
MEASURE = """() => {
  const bad = [];
  const de = document.documentElement, bd = document.body;
  if (de.scrollHeight > de.clientHeight || de.scrollWidth > de.clientWidth) bad.push('html');
  if (bd.scrollHeight > bd.clientHeight || bd.scrollWidth > bd.clientWidth) bad.push('body');
  const vw = innerWidth, vh = innerHeight;
  document.querySelectorAll('body *').forEach(e => {
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    if (e.clientHeight > 0 && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1))
      bad.push('scroll:' + e.tagName + '.' + e.className);
    const r = e.getBoundingClientRect();
    if (r.width > 0 && e.closest('.stage') && (r.bottom > vh + 1 || r.right > vw + 1 || r.left < -1))
      bad.push('out:' + e.tagName + '.' + e.className);
  });
  // 보이는 단추·줄 높이
  const small = [];
  document.querySelectorAll('button, .row, .chkw').forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.height < 47.5) small.push(e.className + ':' + Math.round(r.height));
  });
  return {bad, small};
}"""

def run():
    with sync_playwright() as p:
        base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
        exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True)
               if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
        b = p.chromium.launch(executable_path=exe)
        res = []
        try:
            for size in [(1280, 800), (1024, 768)]:
                pg = b.new_page(viewport={'width': size[0], 'height': size[1]})
                errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                for k in KEYS:
                    pg.goto((ROOT / f'{k}.html').as_uri()); pg.wait_for_timeout(300)
                    m1 = pg.evaluate(MEASURE)
                    if size[0] == 1280:
                        pg.screenshot(path=str(HERE / f'{k}_start.png'))
                    pg.click('.js-open'); pg.wait_for_timeout(200)
                    for n in (5, 7, 8):
                        pg.click(f'.row[data-n="{n}"] .chkw')
                    pg.wait_for_timeout(300)
                    m2 = pg.evaluate(MEASURE)
                    if size[0] == 1280:
                        pg.screenshot(path=str(HERE / f'{k}_menu.png'))
                    # 동작: 선택한 것 진행 -> 자막
                    pg.click('.menu .js-sel'); cap = pg.inner_text('#cap')
                    cnt = pg.inner_text('.menu .js-count')
                    pg.click(f'.row[data-n="6"] .go'); cap2 = pg.inner_text('#cap')
                    res.append((size, k, m1, m2, cap, cnt, cap2, errs[:]))
                pg.close()
        finally:
            b.close()
    return res

if __name__ == '__main__':
    for size, k, m1, m2, cap, cnt, cap2, errs in run():
        print(size, k.upper(), '시작', m1['bad'] or 'OK', m1['small'], '| 메뉴', m2['bad'] or 'OK', m2['small'], '|', cnt, cap, '|', cap2, errs)
    font = ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf', 36)
    for tag in (('start', 'menu') if KEYS == 'abcd' else ()):
        ims = [Image.open(HERE / f'{k}_{tag}.png').convert('RGB') for k in KEYS]
        w, h = ims[0].size
        sheet = Image.new('RGB', (w * 2 + 12, h * 2 + 12), '#c9cdec')
        d = ImageDraw.Draw(sheet)
        for i, im in enumerate(ims):
            x, y = (i % 2) * (w + 12), (i // 2) * (h + 12)
            sheet.paste(im, (x, y))
            d.rounded_rectangle([x + w - 70, y + h - 70, x + w - 18, y + h - 18], 10, fill='#ffffff', outline='#6e76c8', width=2)
            d.text((x + w - 44, y + h - 44), KEYS[i].upper(), font=font, fill='#1a1a1a', anchor='mm')
        sheet.save(ROOT / f'_sheet_{tag}.png')
