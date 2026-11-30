"""피펫잡은손_v2.png(제미나이, 2026-11-30 확정) → grip2.png
배경(라벤더 점무늬)을 가장자리에서 번져 투명하게 · 오른쪽 아래 제미나이 별표 지움 ·
고무구 둥근 부분을 비움(코드가 뒤에 고무구를 그려 짜기를 보여 준다 — 엄지 살빛은 남김)."""
import sys
from collections import deque
import numpy as np
from PIL import Image

SRC = r'D:\DB\3_book\image\피펫잡은손_v2.png'
OUT = r'D:\DB\5_app\lab2d_proto\motion_format\img\hands\grip2.png'
BULB = (344, 322, 79)          # 고무구 원(가운데 x, y, 반지름 + 테두리 + 번진 가장자리)

im = np.array(Image.open(SRC).convert('RGBA')).astype(int)
H, W = im.shape[:2]
rgb = im[..., :3]
bg = np.array([225, 223, 247])
near = np.abs(rgb - bg).sum(axis=2) < 48          # 바탕색과 점무늬
seen = np.zeros((H, W), bool)
q = deque()
for x in range(W):
    for y in (0, H - 1):
        if near[y, x]: seen[y, x] = True; q.append((y, x))
for y in range(H):
    for x in (0, W - 1):
        if near[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < H and 0 <= nx < W and not seen[ny, nx] and near[ny, nx]:
            seen[ny, nx] = True; q.append((ny, nx))
a = np.where(seen, 0, 255)
a[1380:1450, 530:600] = np.where(near[1380:1450, 530:600] | (rgb[1380:1450, 530:600].sum(axis=2) > 650), 0, a[1380:1450, 530:600])   # 제미나이 별표
# 테두리 한 겹 부드럽게: 바탕에 닿은 반투명 가장자리
edge = (a == 255) & (np.pad(seen, 1)[0:-2, 1:-1] | np.pad(seen, 1)[2:, 1:-1] | np.pad(seen, 1)[1:-1, 0:-2] | np.pad(seen, 1)[1:-1, 2:])
d = np.abs(rgb - bg).sum(axis=2)
a = np.where(edge, np.clip(d * 255 // 120, 60, 255), a)
# 고무구 비우기(살빛은 남김)
yy, xx = np.mgrid[0:H, 0:W]
inb = (xx - BULB[0]) ** 2 + (yy - BULB[1]) ** 2 <= BULB[2] ** 2
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
skin = (R > 200) & (G > 130) & (G < 215) & (B > 90) & (B < 185) & (R - B > 50)
stem = (yy >= 378) & (xx >= 322) & (xx <= 366)      # 고무구 아래 줄기(코드 고무구가 덮지 않는 곳)는 남김
a = np.where(inb & ~skin & ~stem & (yy > 250), 0, a)
# 소매(손목 아래)를 부드럽게 흐려 끝낸다 — 가까운 카메라에서 팔이 자막 띠(화면 아래 가운데)를 지나지 않게. 피펫(x < 390)은 그대로
fade = np.minimum(np.clip((1040 - yy) / 110.0, 0, 1), np.where(yy > 640, np.clip((684 - xx) / 120.0, 0, 1), 1))   # 아래로 · 그림 오른쪽 끝으로 흐려짐
a = np.where(xx > 390, (a * fade).astype(int), a)
im[..., 3] = a
full = Image.fromarray(im.astype(np.uint8))
# 두 장으로 나눈다: 위(손·필러, y < 1045) · 아래(피펫 끝 줄기만, x 300~390) — 투명한 넓은 사각형이 화면 아래 자막 띠에 걸치지 않게
CUT, TX0, TX1 = 1045, 300, 390
full.crop((0, 0, W, CUT)).save(OUT, optimize=True)
full.crop((TX0, CUT, TX1, H)).save(OUT.replace('grip2.png', 'grip2_tip.png'), optimize=True)
red = rgb[(R > 150) & (G < 120) & (B < 120)]
print('saved', OUT, W, H, 'red median', np.median(red, axis=0), 'outline sample', rgb[322, 270], rgb[322, 271])
