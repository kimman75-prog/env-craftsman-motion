import glob, os, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    base = os.path.join(os.environ['LOCALAPPDATA'], 'ms-playwright')
    exe = [x for x in glob.glob(os.path.join(base, '**', '*.exe'), recursive=True) if 'headless' in os.path.basename(x).lower() or os.path.basename(x).lower() == 'chrome.exe'][0]
    b = p.chromium.launch(executable_path=exe)
    try:
        pg = b.new_page(viewport={'width': 1280, 'height': 800})
        pg.goto((ROOT / 'c.html').as_uri())
        print(pg.evaluate("(()=>{const e=document.querySelector('h1');return [e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight,getComputedStyle(e).fontSize]})()"))
    finally:
        b.close()
