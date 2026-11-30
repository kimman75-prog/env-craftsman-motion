# 목차 없어짐 — verify_menu.py 사용
"""목차 검사: 열기·현재 단계 표시·고르면 그 단계로·Esc 닫기·콘솔 오류·스크롤."""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe); pg = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []; pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(NEW + '?step=D1c'); pg.wait_for_timeout(2500)
    pg.click('#btnToc'); pg.wait_for_timeout(400)
    print('열림', pg.is_visible('#toc'), '| 단추', pg.eval_on_selector_all('#toc button[data-st]', 'e=>e.map(x=>x.textContent)'),
          '| 현재', pg.eval_on_selector('[aria-current]', 'e=>e.dataset.st'), '| 정답문구 노출', pg.evaluate("document.getElementById('toc').textContent.includes('수직')"))
    pg.screenshot(path=str(HERE / 'shot_toc.png'))
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200); print('Esc 닫힘', not pg.is_visible('#toc'))
    pg.keyboard.press('3'); pg.wait_for_timeout(300)
    pg.click('#btnToc'); pg.click('#toc button[data-st="D1e"]'); pg.wait_for_load_state(); pg.wait_for_timeout(2500)
    print('이동', pg.evaluate('window.__mg.state().id'), pg.url.split('?')[1], '| 자막', pg.evaluate("document.getElementById('capT').textContent").replace('\n', ' '))
    print('스크롤', pg.evaluate('document.documentElement.scrollHeight'), '| 콘솔 오류', errs)
    b.close()
