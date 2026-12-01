"""768×1024(태블릿 세로) 확인 — 보기 띠가 한 줄로 유지되고 문서가 넘치지 않는지 본다."""
import pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
INDEX = (ROOT/'motion_format'/'index.html').as_uri()
OUT = pathlib.Path(__file__).parent
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':768,'height':1024})
    for sid in ['home','reagent','oral','sulfuric']:
        pg.goto(INDEX+'?scene='+sid)
        pg.wait_for_function("() => { const s=window.__mg.state(); return s.step === 0 && s.busy === false; }", timeout=20000)
        pg.wait_for_timeout(700)
        print(sid, pg.evaluate("""() => {const b=document.getElementById('bar').getBoundingClientRect();const c=document.querySelector('#choices .ch').getBoundingClientRect();
          return {bar:Math.round(b.height), ch:[Math.round(c.width),Math.round(c.height)], scroll:[document.documentElement.scrollHeight, window.innerHeight, document.documentElement.scrollWidth]};}"""))
    b.close()
