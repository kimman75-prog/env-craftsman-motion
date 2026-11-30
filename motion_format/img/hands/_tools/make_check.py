# -*- coding: utf-8 -*-
"""확인 시트 ../_check.png 를 만든다.
(가) 원본 (나) 오린 두 손을 체크무늬 위에 (다) 라벤더 바탕 + hands.json 좌표로 그린 SVG 필러·피펫 위에 손을 다시 얹은 합성.
아랫줄은 쥔 부분 확대. 헤드리스 크로미움으로 찍고 브라우저는 꼭 닫는다."""
import os, json, glob, pathlib, shutil, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE.parent
SRC = r"D:\DB\3_book\image\피펫잡은손.png"
PROBE = HERE / "_probe"
PROBE.mkdir(exist_ok=True)
J = json.loads((OUT / "hands.json").read_text(encoding="utf-8"))
A = J["apparatus_src"]; RG = J["right_grip"]; LH = J["left_hold"]
W, H = J["source"]["w"], J["source"]["h"]

# 원본은 읽기만: 시트용 복사본을 _probe 에 둔다(브라우저가 한글 경로를 안 타게)
shutil.copyfile(SRC, PROBE / "_src_copy.png")

def svg_apparatus():
    b, body, p = A["bulb"], A["body"], A["pipette"]
    e = A["e_arm"]; k = e["knob"]; m = p["mark"]; be = p["belly"]
    ax = p["axis_x"]; hw = p["stem_w"] / 2 - p["line_w"] / 2      # 선 중심까지 반폭
    bw = be["w"] / 2 - p["line_w"] / 2
    jy = A["joint"]["filler_bottom_y"] - 6
    RED, RED_D, GL, GL_L = "#de6258", "#a8463f", "rgba(242,244,255,.92)", "#9a9cce"
    o = []
    # 피펫(유리): 줄기 -> 배 -> 줄기 -> 끝
    d = (f"M{ax-hw},{jy} L{ax-hw},{be['y0']} C{ax-hw},{be['y0']+22} {ax-bw},{be['cy']-52} {ax-bw},{be['cy']} "
         f"C{ax-bw},{be['cy']+52} {ax-hw},{be['y1']-22} {ax-hw},{be['y1']} L{ax-hw},{p['taper_y']} L{ax-3},{p['tip_y']-3} "
         f"L{ax+3},{p['tip_y']-3} L{ax+hw},{p['taper_y']} L{ax+hw},{be['y1']} C{ax+hw},{be['y1']-22} {ax+bw},{be['cy']+52} {ax+bw},{be['cy']} "
         f"C{ax+bw},{be['cy']-52} {ax+hw},{be['y0']+22} {ax+hw},{be['y0']} L{ax+hw},{jy} Z")
    o.append(f'<path d="{d}" fill="{GL}" stroke="{GL_L}" stroke-width="{p["line_w"]}" stroke-linejoin="round"/>')
    o.append(f'<rect x="{m["x0"]}" y="{m["y0"]}" width="{m["x1"]-m["x0"]+1}" height="{m["y1"]-m["y0"]+1}" rx="2" fill="#373c50"/>')
    # 필러: E 가지 -> 꼭지 -> 몸통 -> 고무구
    o.append(f'<rect x="{k["x0"]+10}" y="{e["y0"]+1.5}" width="{body["x0"]-k["x0"]}" height="{e["h"]-3}" fill="{RED}" stroke="{RED_D}" stroke-width="3"/>')
    o.append(f'<rect x="{k["x0"]+1.5}" y="{k["y0"]+1.5}" width="{k["x1"]-k["x0"]-3}" height="{k["y1"]-k["y0"]-3}" rx="15" fill="{RED}" stroke="{RED_D}" stroke-width="3"/>')
    o.append(f'<rect x="{body["x0"]+1.5}" y="{body["top"]-14}" width="{body["w"]-3}" height="{body["bottom"]-body["top"]+13}" rx="12" fill="{RED}" stroke="{RED_D}" stroke-width="3"/>')
    el = b["ellipse"]
    o.append(f'<ellipse cx="{el["cx"]}" cy="{el["cy"]}" rx="{el["rx"]-1.5}" ry="{el["ry"]-1.5}" fill="{RED}" stroke="{RED_D}" stroke-width="3"/>')
    for name in ("A", "S", "E"):
        c = A[name]
        o.append(f'<circle cx="{c["cx"]}" cy="{c["cy"]}" r="{c["r_disc"]+c["ring_w"]/2}" fill="#fff" stroke="{RED_D}" stroke-width="{c["ring_w"]}"/>'
                 f'<text x="{c["cx"]}" y="{c["cy"]+9}" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="26" fill="#44424f">{name}</text>')
    return f'<svg class="lay" viewBox="0 0 {W} {H}" width="{W}" height="{H}">' + "".join(o) + "</svg>"

def hands(sfx=""):
    r = f'<img class="hand" src="../right_grip{sfx}.png" style="left:{RG["offset"][0]}px;top:{RG["offset"][1]}px;width:{RG["w"]}px;height:{RG["h"]}px">'
    l = f'<img class="hand" src="../left_hold{sfx}.png" style="left:{LH["offset"][0]}px;top:{LH["offset"][1]}px;width:{LH["w"]}px;height:{LH["h"]}px">'
    return l + r

def anchors_svg():
    o = []
    for hk, col in (("right_grip", "#0a7"), ("left_hold", "#06c")):
        for nm, v in J[hk]["anchors"].items():
            x, y = v["src"]
            o.append(f'<circle cx="{x}" cy="{y}" r="5" fill="none" stroke="{col}" stroke-width="2"/><line x1="{x-9}" y1="{y}" x2="{x+9}" y2="{y}" stroke="{col}" stroke-width="1.5"/><line x1="{x}" y1="{y-9}" x2="{x}" y2="{y+9}" stroke="{col}" stroke-width="1.5"/>')
    return f'<svg class="lay" viewBox="0 0 {W} {H}" width="{W}" height="{H}">' + "".join(o) + "</svg>"

P_A = '<img class="lay" src="_probe/_src_copy.png">'
P_B = '<div class="lay chk"></div>' + hands()
P_C = '<div class="lay lav"></div>' + svg_apparatus() + hands()
P_D = '<div class="lay dark"></div>' + hands()                       # 잔상 검사용(어두운 바탕, 뒤에 아무것도 없음)
P_E = '<div class="lay lav"></div>' + svg_apparatus() + hands() + anchors_svg()

S1 = 0.6
ZX, ZY, ZW, ZH, ZS = 425, 262, 242, 290, 2.5       # 쥔 부분 확대 창(원본 좌표)

def panel(inner, cap):
    return (f'<figure><div class="box" style="width:{W*S1:.0f}px;height:{H*S1:.0f}px"><div class="stage" style="transform:scale({S1})">{inner}</div></div>'
            f'<figcaption>{cap}</figcaption></figure>')

def zoom(inner, cap, zx=ZX, zy=ZY, zw=ZW, zh=ZH, zs=ZS, cls=""):
    return (f'<figure class="{cls}"><div class="box" style="width:{zw*zs:.0f}px;height:{zh*zs:.0f}px"><div class="stage" style="transform:scale({zs}) translate({-zx}px,{-zy}px)">{inner}</div></div>'
            f'<figcaption>{cap}</figcaption></figure>')

html = f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>hands check</title><style>
body{{margin:0;padding:18px;background:#fff;font-family:'Malgun Gothic',sans-serif;color:#222;width:max-content}}
h1{{font-size:20px;margin:0 0 10px}} .row{{display:flex;gap:16px;margin-bottom:14px}}
figure{{margin:0}} figcaption{{font-size:15px;padding:5px 2px}}
.box{{position:relative;overflow:hidden;outline:1px solid #999}}
.stage{{position:absolute;left:0;top:0;width:{W}px;height:{H}px;transform-origin:0 0}}
.lay{{position:absolute;left:0;top:0;width:{W}px;height:{H}px}} .hand{{position:absolute}}
.chk{{background:conic-gradient(#8c8c8c 25%,#c4c4c4 0 50%,#8c8c8c 0 75%,#c4c4c4 0) 0 0/24px 24px}}
.lav{{background:#f5f5fd}} .dark{{background:#12303c}}
</style></head><body>
<h1>손 오려 내기 확인 — 피펫잡은손.png → right_grip.png / left_hold.png</h1>
<div class="row">{panel(P_A, "(가) 원본")}{panel(P_B, "(나) 오린 두 손 — 체크무늬 위(원본 자리)")}{panel(P_C, "(다) 라벤더 바탕 + 코드(SVG) 필러·피펫 + 오린 손")}</div>
<div class="row">{zoom(P_A, "(가) 확대 x2.5")}{zoom(P_B, "(나) 확대 x2.5")}{zoom(P_C, "(다) 확대 x2.5")}</div>
<div class="row" id="extra">{zoom(P_D, "어두운 바탕 확대(잔상 검사)", cls="x")}{zoom(P_D, "오른 소매", 690, 285, 300, 240, 2.0, "x")}{zoom(P_D, "왼손·소매", 60, 425, 540, 200, 1.6, "x")}{zoom(P_E, "붙는 점", 300, 250, 700, 330, 1.3, "x")}</div>
</body></html>"""
(HERE / "_check.html").write_text(html, encoding="utf-8")

errs = []
with sync_playwright() as p:
    base = os.path.join(os.environ["LOCALAPPDATA"], "ms-playwright")
    exe = [x for x in glob.glob(os.path.join(base, "**", "*.exe"), recursive=True)
           if "headless" in os.path.basename(x).lower() or os.path.basename(x).lower() == "chrome.exe"][0]
    b = p.chromium.launch(executable_path=exe)
    try:
        pg = b.new_page(viewport={"width": 2000, "height": 1500})
        pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("requestfailed", lambda r: errs.append("요청 실패 " + r.url))
        pg.goto((HERE / "_check.html").as_uri()); pg.wait_for_timeout(600)
        bad = pg.evaluate("[...document.images].filter(i=>!i.complete||!i.naturalWidth).length")
        # 검수용 조각(내가 직접 볼 것) — 본 시트에는 넣지 않는 줄
        figs = pg.query_selector_all("figure")
        for i, f in enumerate(figs):
            f.screenshot(path=str(PROBE / f"fig{i}.png"))
        pg.evaluate("document.getElementById('extra').remove()")
        pg.wait_for_timeout(100)
        pg.screenshot(path=str(OUT / "_check.png"), full_page=True)
        print("깨진 그림", bad, "| 콘솔 오류", len(errs), errs[:3])
    finally:
        b.close()
