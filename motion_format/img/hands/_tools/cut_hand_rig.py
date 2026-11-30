"""피펫잡은손_v2.png(제미나이, 2026-11-30 확정) → 손만 떼어 관절 층으로 나눈다(실험도구는 코드가 그린다).
층: hand_base(손바닥·중지·약지·새끼·소매) · hand_thumbP(엄지 뿌리 마디) · hand_thumbD(엄지 끝마디) · hand_index(검지)
모든 층은 같은 잘라 낸 상자(BOX) 크기 — 그림 좌표 그대로 겹쳐 놓고 관절 축으로 돌린다.
  python cut_hand_rig.py        → img/hands/hand_*.png + _tools/_rig_check.png(층별 색 확인)"""
from collections import deque
import numpy as np
from PIL import Image, ImageDraw

SRC = r'D:\DB\3_book\image\피펫잡은손_v2.png'
OUT = r'D:\DB\5_app\lab2d_proto\motion_format\img\hands'
BOX = (200, 360, 688, 1045)                       # 손 상자(그림 px): x0 y0 x1 y1

im = np.array(Image.open(SRC).convert('RGBA')).astype(int)
H, W = im.shape[:2]
rgb = im[..., :3]; R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
yy, xx = np.mgrid[0:H, 0:W]

# 1) 바탕 지우기(가장자리에서 번지기)
bg = np.array([225, 223, 247]); near = np.abs(rgb - bg).sum(axis=2) < 48
seen = np.zeros((H, W), bool); q = deque()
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

def poly(pts):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.array(m) > 0

# 2) 손만: 손 다각형 안 · 기구(빨강 필러 · 흰 밸브 · 유리) 픽셀 빼기
HAND = poly([(366, 362), (452, 362), (520, 520), (600, 690), (688, 740), (688, 1045), (540, 1045), (420, 905), (330, 830), (222, 790), (210, 700), (212, 500), (300, 492), (366, 496)])
skin = (R > 200) & (G > 120) & (G < 215) & (B > 80) & (B < 190) & (R - B > 45)
red = (R > 150) & (G < 120) & (B < 120)
glass = (B > R + 10) & (B > 200) & ~skin
white = (R > 240) & (G > 240) & (B > 240)
sleeve = (xx > 420) & (yy > 690)
keep = HAND & (a > 0) & ~red & ~glass & ~(white & ~sleeve)
# 필러 줄기 · 피펫 자리(코드가 같은 자리에 그린다)의 남은 테두리선 지우기 — 살빛은 남김
keep &= ~(((xx >= 321) & (xx <= 362) & (yy < 566)) & ~skin)
keep &= ~(((xx >= 324) & (xx <= 364) & (yy >= 745)) & ~skin & ~white)
keep &= ~((((xx - 344) ** 2 + (yy - 322) ** 2) <= 80 ** 2) & ~skin)   # 엄지 끝에 닿은 고무구 테두리
a = np.where(keep, a, 0)
# 소매를 손목 아래에서 · 오른쪽 끝으로 부드럽게 흐려 끝낸다(가까운 카메라에서 팔이 자막 띠를 지나지 않게)
fade = np.minimum(np.clip((1040 - yy) / 110.0, 0, 1), np.where(yy > 640, np.clip((684 - xx) / 120.0, 0, 1), 1))
a = np.where(xx > 390, (a * fade).astype(int), a)

# 3) 층 나누기(겹침 띠를 두어 돌릴 때 틈이 안 보이게)
THUMB = poly([(366, 362), (452, 362), (500, 500), (520, 575), (500, 600), (440, 600), (395, 592), (366, 566)])
THUMB_D = THUMB & (yy < 490)                      # 끝마디(주름 y≈478 위 + 겹침)
THUMB_P = THUMB & (yy >= 470)                     # 뿌리 마디
INDEX = poly([(206, 500), (300, 488), (368, 494), (398, 560), (400, 604), (350, 603), (320, 592), (260, 578), (206, 572)])
CREASE = INDEX & (yy > 0)                         # 검지·중지 사이 주름선은 바탕에도 남긴다(검지를 들면 중지 윗선이 보이게)
dark = rgb.sum(axis=2) < 260
crease_line = CREASE & dark & (yy >= 585)
strip = INDEX & ~np.roll(INDEX, -7, axis=0)          # 검지 아래 가장자리 7 px(바탕에도 남겨 검지를 조금 들 때 손가락 사이 실틈을 막는다)
# 이음매 부드럽게(2026-11-30 부장님 「행동이 바뀔 때 선이 틀어짐」): 아래 층에 원래 그림을 한 겹 더 남기고(겹침 띠), 위 층은 이음매 쪽으로 점점 투명해진다
#  → 관절을 돌려도 두 층의 테두리선이 끊기지 않고 섞여 이어진다
base = (a > 0) & ~(THUMB & (yy < 548)) & ~(INDEX & (xx < 372) & ~crease_line & ~strip)
F = {'hand_thumbP.png': np.clip((594 - yy) / 22.0, 0, 1),      # 엄지 뿌리 → 손바닥(y 572~594)
     'hand_thumbD.png': np.clip((492 - yy) / 16.0, 0, 1),      # 엄지 끝마디 → 뿌리 마디(y 476~492)
     'hand_index.png': np.clip((402 - xx) / 30.0, 0, 1)}       # 검지 → 손등 쪽 뿌리(x 372~402)

# 겹침 띠(바탕에 남긴 엄지 뿌리 · 검지 뿌리)는 테두리선 없이 살빛만 — 위 층이 움직여도 「두 번째 선」이 남지 않게
under = ((THUMB & (yy >= 548) & (yy < 600)) | (INDEX & (xx >= 372))) & ~crease_line
skin_rgb = np.median(rgb[skin & HAND & (yy > 640) & (yy < 760) & (xx > 420) & (xx < 520)], axis=0).astype(int)
out_bg = a == 0                                    # 손 바깥(바탕)에 닿은 바깥 윤곽선은 살빛으로 덮지 않고 남긴다(쉴 때 윤곽이 끊기지 않게)
nearbg = out_bg.copy()
for d in range(1, 7):
    nearbg |= np.roll(out_bg, d, 0) | np.roll(out_bg, -d, 0) | np.roll(out_bg, d, 1) | np.roll(out_bg, -d, 1)
im_base = im.copy(); im_base[..., :3] = np.where((under & (a > 0) & ~nearbg)[..., None], skin_rgb, im[..., :3])

def save(mask, name):
    out = (im_base if name == 'hand_base.png' else im).copy(); out[..., 3] = np.where(mask, (a * F.get(name, 1)).astype(int), 0)
    Image.fromarray(out.astype(np.uint8)).crop(BOX).save(OUT + '\\' + name, optimize=True)
    return out
L = {'hand_base.png': base, 'hand_thumbP.png': THUMB_P & (a > 0), 'hand_thumbD.png': THUMB_D & (a > 0), 'hand_index.png': INDEX & (a > 0)}
for k, m in L.items(): save(m, k)

# 4) 확인용: 층마다 색을 덧입혀 나란히
chk = Image.new('RGB', (BOX[2] - BOX[0], BOX[3] - BOX[1]), (40, 40, 60))
tint = {'hand_base.png': (255, 255, 255), 'hand_thumbP.png': (120, 200, 255), 'hand_thumbD.png': (90, 255, 140), 'hand_index.png': (255, 160, 90)}
for k, m in L.items():
    lay = im.copy(); lay[..., 3] = np.where(m, a, 0)
    t = np.array(tint[k]); lay[..., :3] = (lay[..., :3] * .55 + t * .45).astype(int)
    chk.paste(Image.fromarray(lay.astype(np.uint8)).crop(BOX), (0, 0), Image.fromarray(lay.astype(np.uint8)).crop(BOX))
chk.save(OUT + r'\_tools\_rig_check.png')
print('saved', list(L), 'box', BOX)
