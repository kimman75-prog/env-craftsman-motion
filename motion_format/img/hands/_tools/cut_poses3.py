"""부장님 그림 3장(2026-11-30 21:16, D:\DB\3_book\image\KakaoTalk_20261130_211121099*.png) → 손 + 필러만 잘라 자세 그림 3장
  pose_s.png  = 엄지로 S 누름   (…099.png)
  pose_e.png  = 엄지로 E 누름   (…099_01.png)
  pose_d.png  = 끝방울 — 검지로 E 끝 마개를 덮어 당김 (…099_02.png)
피펫(손 아래로 나온 유리·액체·방울)은 지운다 — 장면의 코드 피펫이 그린다. 필러 축(고무구 가운데 → 피펫)을 수직으로 돌려 세우고,
고무구 가운데·반지름을 poses3.json 에 적는다(장면이 이 값으로 도구 원점에 맞춘다).  python cut_poses3.py"""
import json
from collections import deque
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = r'D:\DB\3_book\image\KakaoTalk_20261130_211121099'
OUT = r'D:\DB\5_app\lab2d_proto\motion_format\img\hands'
# 그림마다: 파일 끝 · 피펫 띠(지울 x 범위, 이 y 아래) — 그림을 보고 잡은 값
POSES = {'s': ('.png', (392, 436, 1156)), 'e': ('_01.png', (466, 514, 1004)), 'd': ('_02.png', (488, 545, 1042))}

def cut(name, suf, band):
    im = np.array(Image.open(SRC + suf).convert('RGBA')).astype(int)
    H, W = im.shape[:2]; rgb = im[..., :3]
    R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    yy, xx = np.mgrid[0:H, 0:W]
    # 1) 바탕(흰색) — 위·왼쪽 가장자리에서만 번진다(소매가 닿은 오른쪽·아래 가장자리는 씨앗에서 뺌)
    nearw = (rgb.min(axis=2) > 246)
    pure = rgb.min(axis=2) > 251                     # 씨앗은 아주 흰 곳만(소매는 옅은 보라 그늘이라 씨앗이 안 된다)
    seen = np.zeros((H, W), bool); q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if pure[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if pure[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx] and nearw[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    a = np.where(seen, 0, 255)
    # 2) 손 아래로 나온 피펫(유리·액체·방울) 지우기
    x0, x1, yc = band
    pip = (xx >= x0) & (xx <= x1) & (yy >= yc)
    skin = (R > 180) & (G > 130) & (B > 90) & (R - B > 35)
    a = np.where(pip & ~skin, 0, a)
    a = np.where((yy > yc + 40) & (xx < x1 + 30) & (xx > x0 - 30) & ~skin, 0, a)   # 떨어지는 방울 등
    # 3) 축 재기: 고무구(빨강 가장 넓은 줄) 가운데 · 반지름, 피펫(지우기 전 유리) 가운데
    red = (R > 170) & (G < 110) & (B < 110)
    rows = red.sum(axis=1)
    top = np.nonzero(rows)[0][0]
    by = top + int(np.argmax(rows[top:top + 600]))                  # 고무구 가장 넓은 줄
    rx = np.nonzero(red[by])[0]; bcx = (rx.min() + rx.max()) / 2; br = (rx.max() - rx.min()) / 2
    # 필러 축 = A 관 가운데(맨 위 빨강 몇 줄) → 줄기 가운데(고무구 아래 · 줄기 폭만 빨간 줄 중 맨 아래 몇 줄). 그림의 필러가 기운 만큼 돌려 세운다
    def runs(y):
        xs = np.nonzero(red[y])[0]
        if not len(xs): return []
        cut = np.nonzero(np.diff(xs) > 3)[0]; st = np.r_[0, cut + 1]; en = np.r_[cut, len(xs) - 1]
        return [(xs[s], xs[e]) for s, e in zip(st, en)]
    ay = [y for y in range(top + 25, top + 110) if runs(y)]
    ax = np.mean([np.mean(max(runs(y), key=lambda r: r[1] - r[0])) for y in ay]); aym = np.mean(ay)
    stem = []
    for y in range(int(by + br * 1.25), int(yc)):
        for r0, r1 in runs(y):
            w = r1 - r0; c = (r0 + r1) / 2
            if br * .3 < w < br * .62 and abs(c - bcx) < br * .9: stem.append((y, c))
    stem = stem[-12:] if len(stem) >= 4 else [(py, bcx) for py in [H - 1]]
    sy = np.mean([s[0] for s in stem]); sx = np.mean([s[1] for s in stem])
    ang = np.degrees(np.arctan2(sx - ax, sy - aym))                 # 필러 줄기가 아래로 오른쪽으로 기운 각(도)
    bcx = ax + (sx - ax) * (by - aym) / (sy - aym)                  # 고무구 높이에서의 축 x(돌린 뒤 이 점이 도구 원점)
    # 소매가 그림 가장자리(아래·오른쪽)에서 각지게 잘리지 않게 끝으로 갈수록 흐리게
    edge = np.minimum(np.clip((H - 20 - yy) / 170.0, 0, 1), np.clip((W - 15 - xx) / 140.0, 0, 1))
    a = (a * edge).astype(int)
    im[..., 3] = a
    img = Image.fromarray(im.astype(np.uint8))
    rot = img.rotate(-ang, resample=Image.BICUBIC, expand=True, center=(bcx, by))
    # 돌린 뒤 고무구 가운데 자리(expand 로 생긴 여백 포함) — 같은 회전으로 점을 옮긴다
    t = np.radians(ang); cx0, cy0 = W / 2, H / 2
    def mv(x, y):
        dx, dy = x - bcx, y - by
        nx, ny = bcx + dx * np.cos(t) - dy * np.sin(t), by + dx * np.sin(t) + dy * np.cos(t)
        return nx + (rot.width - W) / 2, ny + (rot.height - H) / 2
    c2 = mv(bcx, by)
    bb = rot.getbbox(); rot = rot.crop(bb)
    rot.save(OUT + '\\pose_' + name + '.png', optimize=True)
    return {'w': rot.width, 'h': rot.height, 'cx': round(c2[0] - bb[0], 1), 'cy': round(c2[1] - bb[1], 1), 'r': round(br, 1), 'tilt': round(ang, 2)}

meta = {k: cut(k, v[0], v[1]) for k, v in POSES.items()}
json.dump(meta, open(OUT + r'\poses3.json', 'w'), indent=1)
print(json.dumps(meta))
