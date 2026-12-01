"""390×844(휴대폰 세로) 확인 캡처 — 1~7번 장면의 위 띠·보기 띠가 한 화면에 들어오는지 본다."""
import pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]
INDEX = (ROOT/'motion_format'/'index.html').as_uri()
OUT = pathlib.Path(__file__).parent
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width':390,'height':844})
    for sid in ['home','sampling','reagent','oral','sulfuric']:
        pg.goto(INDEX+'?scene='+sid)
        pg.wait_for_function("() => { const s = window.__mg.state(); return s.step === 0 && s.busy === false; }", timeout=20000)
        pg.wait_for_timeout(900)
        pg.screenshot(path=str(OUT/('m390_%s.png'%sid)))
        print(sid, pg.evaluate("""() => {const t=document.getElementById('top').getBoundingClientRect();const b=document.getElementById('bar').getBoundingClientRect();const c=document.getElementById('choices').getBoundingClientRect();return {top:Math.round(t.height),bar:Math.round(b.height),ch:[Math.round(c.width),Math.round(c.height)],scroll:[document.documentElement.scrollHeight,window.innerHeight]};}"""))
    b.close()
