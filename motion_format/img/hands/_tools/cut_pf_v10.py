"""pf-v10 3장 → 손 + 필러만 잘라 낸 그림 3장(투명 PNG) + 자리표 JSON.
  - 흰 스튜디오 바탕은 알파로 지우고, 실험복 흰 소매는 같은 흰색이라 색으로 못 가르므로 손으로 잡은 다각형 안쪽을 흰 칠로 되살린다.
  - 필러 아래로 나온 유리 피펫(1ml 눈금·액체·줄기·방울)은 지운다 — 장면의 피펫(코드)이 그린다.
  - 세 그림은 필러 부분이 1 px 안에서 겹치므로(상호상관 0.97) 그림마다 잰 결속부(필러 줄기가 유리로 바뀌는 자리)를 그대로 자리표로 쓴다.
  쓰기: python cut_pf_v10.py [출력 폴더 = 이 폴더]  (원본 = _원본그림/pf-v10/)
"""
import json, os, sys
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SRC = str(Path(__file__).resolve().parents[4] / '_원본그림' / 'pf-v10' / ('pf-v10-%s.png'))
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
NAMES = [('S', 's'), ('E', 'e'), ('drop', 'd')]
# 소매(실험복 흰 천) 다각형 — drop 그림에서 옷테두리를 따라 잡은 값(그림 셋이 같은 자리에 소매가 있다). 바탕과 같은 흰색이라 색으로는 못 가른다
SLEEVE = [(690, 615), (926, 858), (926, 1698), (780, 1698), (775, 1200), (693, 1050), (632, 950), (578, 850), (585, 780), (620, 700)]
CUT_X = (406, 502)          # 유리 피펫 띠(그림 x) — 손 피부·빨강은 건드리지 않는다
FADE_Y0, FADE_Y1 = 795, 905   # 소매를 흐리기 시작·끝내는 줄(그림 y)


def near_bg(rgb, tol=7):
    return (np.abs(rgb - np.array([247, 245, 246])).max(axis=2) <= tol)


def outside_mask(nb):
    H, W = nb.shape
    seen = np.zeros((H, W), bool); q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if nb[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if nb[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx] and nb[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return seen


def redmask(a):
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    return (R > 120) & (G < 120) & (B < 120)


def shift_to(ref, other, box=(0, 340, 330, 600), rng=12):
    """필러 부분(손이 닿지 않는 고무구·A 관)의 상호상관으로 그림 사이 어긋남(px)을 잰다"""
    y0, y1, x0, x1 = box
    R = ref[y0:y1, x0:x1].astype(float)
    best = None
    for dy in range(-rng, rng + 1):
        for dx in range(-rng, rng + 1):
            a, b = max(0, dy), max(0, -dy), 
            A = other[y0 + max(0, dy):y1 + min(0, dy), x0 + max(0, dx):x1 + min(0, dx)].astype(float)
            B2 = R[max(0, -dy):y1 - y0 - max(0, dy), max(0, -dx):x1 - x0 - max(0, dx)]
            if A.shape != B2.shape or A.size == 0: continue
            s = (A * B2).sum() / np.sqrt((A * A).sum() * (B2 * B2).sum())
            if best is None or s > best[0]: best = (s, dx, dy)
    return best[1], best[2], best[0]


def measure(a):
    """고무구 가운데·반지름 · A 관 가운데 · 결속부(줄기 끝) 자리"""
    red = redmask(a)
    rows = red[:, 330:600].sum(axis=1)
    top = int(np.nonzero(rows)[0][0])
    wide = [y for y in range(top, top + 330) if rows[y] > 100]
    bcy = (wide[0] + wide[-1]) / 2
    band = np.nonzero(red[int(bcy)])[0]
    br = (band.max() - band.min()) / 2
    bcx = (band.max() + band.min()) / 2
    def runs(y):
        xs = np.nonzero(red[y])[0]
        if not len(xs): return []
        c = np.nonzero(np.diff(xs) > 3)[0]; st = np.r_[0, c + 1]; en = np.r_[c, len(xs) - 1]
        return [(int(xs[s]), int(xs[e])) for s, e in zip(st, en)]
    axt = float(np.mean([np.mean([(r0 + r1) / 2 for r0, r1 in runs(y)]) for y in range(top + 30, top + 70) if runs(y)]))  # noqa: E501
    jy = None
    for y in range(900, 500, -1):                      # 줄기(폭 10~46)가 축 근처에서 끝나는 마지막 줄
        for r0, r1 in runs(y):
            if abs((r0 + r1) / 2 - axt) < 16 and 10 < r1 - r0 < 46:
                jy = y; break
        if jy: break
    cs = [(y, np.mean([(r0 + r1) / 2 for r0, r1 in runs(y) if abs((r0 + r1) / 2 - axt) < 16 and 10 < r1 - r0 < 46]))
          for y in range(jy - 30, jy + 1)]
    cs = [c for c in cs if not np.isnan(c[1])]
    return dict(bcx=round(bcx, 1), bcy=round(bcy, 1), br=round(br, 1), axt=round(axt, 1),
                jx=round(float(np.mean([c[1] for c in cs])), 1), jy=round(float(np.mean([c[0] for c in cs])), 1))


def cut(name, tag):
    im = np.asarray(Image.open(SRC % name).convert('RGB')).astype(np.int16)
    H, W = im.shape[:2]
    m = measure(im)
    a = np.full((H, W), 255, np.uint8)
    a[outside_mask(near_bg(im))] = 0
    poly = Image.new('L', (W, H), 0)
    ImageDraw.Draw(poly).polygon(SLEEVE, fill=255)
    poly = poly.filter(ImageFilter.GaussianBlur(5))                       # 테두리에서 3 px쯤 안쪽만 흰 칠(옷테두리 선은 그대로)
    a = np.maximum(a, (np.asarray(poly) > 140).astype(np.uint8) * 255)     # 소매 흰 천 되살리기
    R, G, B = im[..., 0], im[..., 1], im[..., 2]
    skin = (R > 150) & (G > 100) & (B > 60) & (R - B > 25)
    red = (R > 110) & (G < 80) & (B < 80)
    yy, xx = np.mgrid[0:H, 0:W]
    band = (xx >= CUT_X[0]) & (xx <= CUT_X[1]) & (yy >= m['jy'] - 2)
    a[(band & ~skin & ~red)] = 0                               # 유리 피펫 지우기
    # 소매는 손목 바로 아래에서 흐려 끝낸다(가까운 카메라에서 팔이 자막 띠를 지나지 않게).
    #  흐려지는 만큼 빛깔도 흰 쪽으로 밀어 준다 — 흰 천보다 어두운 주름 그늘이 혼자 남아 떠 보이지 않게.
    t = np.clip((yy - FADE_Y0) / float(FADE_Y1 - FADE_Y0), 0, 1)[..., None]
    rgb = np.round(im * (1 - t) + 255 * t).astype(np.int16)
    edge = np.minimum(np.clip((FADE_Y1 - yy) / float(FADE_Y1 - FADE_Y0), 0, 1),
                      np.clip((W - 2 - xx) / 165.0, 0, 1))
    a = (a * edge).astype(np.uint8)
    al = Image.fromarray(a).filter(ImageFilter.GaussianBlur(0.6))   # 잘린 테두리를 0.6 px 부드럽게
    img = Image.fromarray(np.dstack([rgb.astype(np.uint8), np.asarray(al)]))
    f = 'pf_%s.png' % tag
    img.save(os.path.join(OUT, f), optimize=True)
    m['file'] = f; m['w'] = W; m['h'] = H
    return m


os.makedirs(OUT, exist_ok=True)
# 기준 = drop(유리관이 비어 있고 손가락이 결속부를 덜 가린다). 나머지 두 장은 상호상관으로 어긋남만 잰다
ref = np.asarray(Image.open(SRC % 'drop').convert('RGB')).astype(np.int16)
G0 = measure(ref)
print('drop geometry', G0)
meta = {}
for nm, tag in NAMES:
    a = np.asarray(Image.open(SRC % nm).convert('RGB')).astype(np.int16)
    sdx, sdy, sc = (0, 0, 1.0) if nm == 'drop' else shift_to(redmask(ref), redmask(a))
    m = cut(nm, tag)
    m.update(jx=round(G0['jx'] + sdx, 1), jy=round(G0['jy'] + sdy, 1), dx=sdx, dy=sdy, corr=round(sc, 4),
             bcx=G0['bcx'] + sdx, bcy=G0['bcy'] + sdy, br=G0['br'])
    meta[tag] = m
json.dump(meta, open(os.path.join(OUT, 'pf_poses.json'), 'w'), indent=1)
print(json.dumps(meta, ensure_ascii=False, indent=1))
