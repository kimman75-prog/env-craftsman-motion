# -*- coding: utf-8 -*-
"""오린 PNG 를 어두운/밝은 바탕에 얹어 가장자리 조각을 크게 본다(검수용, _probe/ 에 저장)."""
import os, json
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(HERE); PROBE = os.path.join(HERE, "_probe")
J = json.load(open(os.path.join(OUT, "hands.json"), encoding="utf-8"))

def comp(name, bg):
    im = Image.open(os.path.join(OUT, name + ".png")).convert("RGBA")
    base = Image.new("RGBA", im.size, bg + (255,))
    return Image.alpha_composite(base, im).convert("RGB"), np.asarray(im)

def tile(name, boxes, scale=6):
    off = J[name]["offset"]
    for bgname, bg in (("dark", (18, 48, 60)), ("mag", (255, 0, 255))):
        c, arr = comp(name, bg)
        for tag, (x0, y0, x1, y1) in boxes.items():       # 원본 좌표
            b = (x0 - off[0], y0 - off[1], x1 - off[0], y1 - off[1])
            c.crop(b).resize(((x1 - x0) * scale, (y1 - y0) * scale), Image.NEAREST).save(os.path.join(PROBE, f"e_{name}_{tag}_{bgname}.png"))
    a = arr[..., 3]
    print(name, "알파 분포: 0=", int((a == 0).sum()), "부분=", int(((a > 0) & (a < 255)).sum()), "255=", int((a == 255).sum()))

tile("right_grip", {"grip": (466, 272, 606, 472), "cuff": (690, 290, 760, 470), "sleeve_br": (880, 400, 975, 500)}, 5)
tile("left_hold", {"fingers": (440, 440, 590, 560), "cuff": (296, 436, 356, 616), "sleeve_bl": (72, 540, 232, 620)}, 5)
