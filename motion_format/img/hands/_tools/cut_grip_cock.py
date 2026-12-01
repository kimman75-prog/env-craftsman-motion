"""손 그림 2장(쥐는 손 · 집는 손) → 알파 투명 PNG 2장 + 자리표 JSON.

    python cut_grip_cock.py [출력 폴더 = 이 폴더]

입력(원본, 고치지 않는다)
  _원본그림/손-v2/hand-grip.png — 흰 가운 소매 · 5손가락으로 무엇을 감싸 쥐는 손(도구 없음)
  _원본그림/손-v2/hand-cock.png — 엄지·검지 끝으로 무엇을 집는 손(도구 없음)

하는 일
  1. 흰 바탕(스튜디오 흰색)을 알파로 지운다 — 가장자리에서 이어진 흰색만 지운다(실험복 흰 소매 안쪽은 테두리 선에 막혀 남는다).
  2. 바탕에 떠 있는 작은 티끌(알파 덩어리 200 px 미만)을 지운다.
  3. 손 + 소매 앞부분만 남기고 자른다. 자르는 자리는 알파를 60 px에 걸쳐 흐려 끝낸다(칼로 자른 선이 보이지 않게).
  4. 그림마다 '무엇을 쥐는 자리'(손가락이 감싸는 축 · 엄지와 검지 사이)를 자리표로 적는다 — 장면이 이 점을 기구에 맞춘다.

자리표(hand_poses.json)의 값은 **자를 뒤 그림 좌표**다.
"""
import json, os, sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve()
REPO = HERE.parents[4]
SRC = REPO / '_원본그림' / '손-v2'
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parents[1]
BG_MIN = 250          # 바탕으로 볼 밝기(가장 어두운 채널) — 소매 흰 천(245~249)은 남는다

# 이름: (원본 파일, 자를 상자 l,t,r,b, 쥐는 자리 x,y, 흐림 없는 상자 l,t,r,b, 흐림 폭)
#   흐림 없는 상자 바깥은 흐림 폭만큼 알파가 줄어 0 이 된다 — 소매 끝이 배경으로 사라진다
JOBS = [
    ('grip', 'hand-grip.png', (40, 20, 900, 850), (350, 570), (40, 120, 760, 850), 130),
    ('cock', 'hand-cock.png', (120, 350, 926, 1300), (240, 570), (120, 350, 640, 980), 120),
]


def flood_bg(im, thr=BG_MIN):
    """가장자리에서 이어진 밝은 픽셀(바탕)"""
    H, W = im.shape[:2]
    keyable = im.min(axis=2) >= thr
    seen = np.zeros((H, W), bool)
    q = deque()
    for x in range(W):
        for y in (0, H - 1):
            if keyable[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    for y in range(H):
        for x in (0, W - 1):
            if keyable[y, x] and not seen[y, x]:
                seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < H and 0 <= nx < W and keyable[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    return seen


def drop_specks(alpha, keep_min=200):
    """바탕에 떨어진 작은 알파 덩어리 지우기(가장 큰 덩어리 + keep_min 이상 덩어리만 남긴다)"""
    H, W = alpha.shape
    solid = alpha > 40
    lab = np.zeros((H, W), np.int32)
    n = 0
    sizes = [0]
    for y0 in range(H):
        row = solid[y0]
        if not row.any():
            continue
        for x0 in np.nonzero(row & (lab[y0] == 0))[0]:
            if lab[y0, x0]:
                continue
            n += 1
            q = deque([(y0, x0)]); lab[y0, x0] = n; cnt = 0
            while q:
                y, x = q.popleft(); cnt += 1
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if 0 <= ny < H and 0 <= nx < W and solid[ny, nx] and not lab[ny, nx]:
                        lab[ny, nx] = n; q.append((ny, nx))
            sizes.append(cnt)
    if n <= 1:
        return alpha
    big = max(range(1, n + 1), key=lambda k: sizes[k])
    keep = {k for k in range(1, n + 1) if sizes[k] >= keep_min or k == big}
    out = alpha.copy()
    out[~np.isin(lab, list(keep))] = 0
    return out


def cut(tag, name, box, anchor, keep, fade):
    src = np.asarray(Image.open(SRC / name).convert('RGB')).astype(np.int16)
    bg = flood_bg(src)
    alpha = np.where(bg, 0, 255).astype(np.uint8)
    alpha = drop_specks(alpha)
    l, t, r, b = box
    kl, kt, kr, kb = keep
    im = src[t:b, l:r]
    al = alpha[t:b, l:r].astype(np.float32)
    H, W = al.shape
    yy, xx = np.mgrid[0:H, 0:W]
    # 흐림 없는 상자 바깥으로 갈수록 알파를 줄인다(소매 끝이 배경으로 사라지게)
    out = np.maximum.reduce([kl - l - xx, kt - t - yy, xx - (kr - l), yy - (kb - t)])
    al *= np.clip(1 - out / float(fade), 0, 1)
    # 상자 가장자리 3 px 도 흐린다
    for e in (xx, yy, W - 1 - xx, H - 1 - yy):
        al *= np.clip(e / 3.0, 0, 1)
    a8 = Image.fromarray(al.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.5))
    img = Image.fromarray(np.dstack([im.astype(np.uint8), np.asarray(a8)]))
    f = 'hand_%s.png' % tag
    img.save(OUT / f, optimize=True)
    ax, ay = anchor[0] - l, anchor[1] - t
    return dict(file=f, src='_원본그림/손-v2/' + name, w=W, h=H, ax=round(ax, 1), ay=round(ay, 1),
                cut=list(box), keep=list(keep))


def main():
    meta = {}
    for tag, name, box, anchor, keep, fade in JOBS:
        m = cut(tag, name, box, anchor, keep, fade)
        a = np.asarray(Image.open(OUT / m['file']))
        ys, xs = np.nonzero(a[..., 3] > 8)
        m['ink'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
        m['bytes'] = (OUT / m['file']).stat().st_size
        meta[tag] = m
        print(tag, m)
    (OUT / 'hand_poses.json').write_text(json.dumps(meta, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
