"""시작 화면 검사: 제목·출처 문구·단추 3개·기본 주소가 시작 화면·콘솔 오류·스크롤. (크기별·메뉴·큐는 verify_menu.py)"""
import pathlib, glob, os
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent
NEW = (HERE.parent / 'index.html').as_uri()


def launch(p):
    """브라우저 열기 — 윈도우(ms-playwright 의 exe)와 리눅스·맥(번들 크로미움) 모두."""
    base = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True)
           if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe']
    return p.chromium.launch(executable_path=exe[0]) if exe else p.chromium.launch()


with sync_playwright() as p:
    b = launch(p); pg = b.new_page(viewport={'width': 1280, 'height': 800})
    errs = []; pg.on('console', lambda m: m.type == 'error' and errs.append(m.text)); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(NEW + '?scene=intro'); pg.wait_for_timeout(5000)
    print('상태', pg.evaluate('window.__mg.state()'), '| 장면', pg.evaluate('window.__mg.scene()'))
    print('글', pg.evaluate("[...document.querySelectorAll('#mstart p, #mstart h1')].map(e=>e.textContent)"))
    print('단추', pg.evaluate("[...document.querySelectorAll('.m-start')].map(b=>[b.textContent.trim(), b.disabled])"))
    pg.screenshot(path=str(HERE / 'shot_intro.png'))
    pg.goto(NEW); pg.wait_for_timeout(1500)
    print('기본 장면(주소 없음)', pg.evaluate('window.__mg.scene()'))
    pg.goto(NEW + '?unlock'); pg.click('.m-start[data-act=full]'); pg.wait_for_load_state(); pg.wait_for_timeout(1500)
    print('전체 진행 →', pg.evaluate('window.__mg.scene()'))
    print('스크롤', pg.evaluate('document.documentElement.scrollHeight'), '| 콘솔 오류', errs)
    b.close()
