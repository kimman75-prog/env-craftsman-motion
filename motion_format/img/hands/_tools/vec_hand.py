"""제미나이 손(피펫잡은손_v2.png, 2026-11-30 확정)을 벡터로 따서 코드 손으로 만든다 → js/scenes/reagent_hand.js
부위: rest(손바닥·중지·약지·새끼·소매) · index(검지) · thumbP(엄지 뿌리 마디) · thumbD(엄지 끝마디)
 - fill = 부위 살빛 채움(바깥 테두리선을 뺀 실루엣). 테두리선은 장면이 필터로 부위 둘레에 두른다(돌려도 선이 끊기지 않음)
 - ink  = 부위 안쪽 선(손가락 사이 주름 · 손톱 · 마디 주름 · 소맷부리) — 그림의 선을 그대로 채움 도형으로
좌표 = 도구 좌표(원점 = 그림 (344, 322) px = 고무구 가운데, 1 px = 506/1154 단위).  python vec_hand.py"""
import json
from collections import deque
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

SRC = r'D:\DB\3_book\image\피펫잡은손_v2.png'
OUT = r'D:\DB\5_app\lab2d_proto\motion_format\js\scenes\reagent_hand.js'
GK = 506 / 1154
PIV = {'thumbP': (465, 605), 'thumbD': (402, 484), 'index': (398, 598)}

im = np.array(Image.open(SRC).convert('RGB')).astype(int)
H, W = im.shape[:2]
R, G, B = im[..., 0], im[..., 1], im[..., 2]
yy, xx = np.mgrid[0:H, 0:W]

# ── 바탕 지우기(가장자리에서 번지기)
bg = np.array([225, 223, 247]); near = np.abs(im - bg).sum(axis=2) < 48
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
obj = ~seen

def poly(pts):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.array(m) > 0

HAND = poly([(366, 362), (452, 362), (520, 520), (600, 690), (688, 740), (688, 1045), (540, 1045), (420, 905), (330, 830), (222, 790), (210, 700), (212, 500), (300, 492), (366, 496)])
skin = (R > 200) & (G > 120) & (G < 215) & (B > 80) & (B < 190) & (R - B > 45)
red = (R > 150) & (G < 120) & (B < 120)
glass = (B > R + 10) & (B > 200) & ~skin
white = (R > 240) & (G > 240) & (B > 240)
sleeveZ = (xx > 420) & (yy > 690)
dark = im.sum(axis=2) < 330
keep = HAND & obj & ~red & ~glass & ~(white & ~sleeveZ)
keep &= ~(((xx >= 321) & (xx <= 362) & (yy < 566)) & ~skin)
keep &= ~(((xx >= 324) & (xx <= 364) & (yy >= 745)) & ~skin & ~white)
keep &= ~((((xx - 344) ** 2 + (yy - 322) ** 2) <= 80 ** 2) & ~skin)
keep &= yy < 1040                                     # 소매는 여기까지(장면이 흐리게 끝낸다)
keep = ndi.binary_opening(keep, iterations=1)
lab, n = ndi.label(keep); sizes = ndi.sum(keep, lab, range(1, n + 1)); keep = lab == (1 + int(np.argmax(sizes)))   # 가장 큰 덩어리만
keep = ndi.binary_fill_holes(keep) & ~(((xx >= 321) & (xx <= 362) & (yy < 566)) & ~skin)

THUMB = poly([(366, 362), (452, 362), (500, 500), (520, 575), (500, 600), (440, 600), (395, 592), (366, 566)])
INDEX = poly([(206, 500), (300, 488), (368, 494), (398, 560), (400, 604), (350, 603), (320, 592), (260, 578), (206, 572)])
def disc(c, r): return (xx - c[0]) ** 2 + (yy - c[1]) ** 2 <= r * r
SLV = keep & white & sleeveZ
SLV = ndi.binary_closing(SLV, iterations=2) & keep
#  움직이는 부위는 이음매 쪽 끝을 장면 마스크로 흐리게 지운다(엄지 끝마디 y 478~494 · 엄지 뿌리 y 572~598 · 검지 x 372~402)
#  → 그 밑의 아래 부위(겹침 띠)가 받쳐 이음매에 선이 생기지 않는다
part = {
    'thumbD': keep & THUMB & (yy < 494),
    'thumbP': keep & THUMB & (yy >= 470) & ~(INDEX & (xx < 380)),
    'index': keep & INDEX,
}
rest = keep & ~(THUMB & (yy < 548)) & ~(INDEX & (xx < 372))

# ── 윤곽 따기(Moore 이웃 추적) · 줄이기(RDP) · 부드럽게(중점 2차 곡선)
NB = [(-1, 0), (-1, 1), (0, 1), (1, 1), (1, 0), (1, -1), (0, -1), (-1, -1)]
def trace(m):
    ys, xs = np.nonzero(m)
    if not len(ys): return []
    i = np.lexsort((xs, ys))[0]; start = (ys[i], xs[i])
    pts = [start]; cur = start; d = 6
    Hm, Wm = m.shape
    for _ in range(200000):
        found = False
        for k in range(8):
            dd = (d + k) % 8; ny, nx = cur[0] + NB[dd][0], cur[1] + NB[dd][1]
            if 0 <= ny < Hm and 0 <= nx < Wm and m[ny, nx]:
                cur = (ny, nx); d = (dd + 5) % 8; found = True; break
        if not found: break
        if cur == start: break
        pts.append(cur)
    return [(p[1] + .5, p[0] + .5) for p in pts]
def rdp(p, e):
    if len(p) < 3: return p
    a, b = np.array(p[0]), np.array(p[-1]); v = b - a; L = np.hypot(*v)
    ds = [abs(v[0] * (x[1] - a[1]) - v[1] * (x[0] - a[0])) / L if L else np.hypot(x[0] - a[0], x[1] - a[1]) for x in p[1:-1]]
    k = int(np.argmax(ds)) + 1
    if ds[k - 1] > e: return rdp(p[:k + 1], e)[:-1] + rdp(p[k:], e)
    return [p[0], p[-1]]
def U(x, y): return '%.1f %.1f' % ((x - 344) * GK, (y - 322) * GK)
def smooth_path(p):
    if len(p) < 3: return ''
    n = len(p); mids = [((p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2) for i in range(n)]
    s = 'M' + U(*mids[-1])
    for i in range(n): s += 'Q' + U(*p[i]) + ' ' + U(*mids[i])
    return s + 'Z'
def shape_path(m, eps, minpx):
    """덩어리마다 바깥 둘레 + 구멍 둘레(evenodd)"""
    out = []; lab, n = ndi.label(m)
    for k in range(1, n + 1):
        c = lab == k
        if c.sum() < minpx: continue
        ys, xs = np.nonzero(c); y0, y1, x0, x1 = max(0, ys.min() - 2), ys.max() + 3, max(0, xs.min() - 2), xs.max() + 3
        cc = c[y0:y1, x0:x1]
        p = trace(cc); p = [(x + x0, y + y0) for x, y in p]
        p = rdp(p + [p[0]], eps)[:-1]; out.append(smooth_path(p))
        holes, hn = ndi.label(~cc)
        for h in range(1, hn + 1):
            hm = holes == h
            if hm[0, :].any() or hm[-1, :].any() or hm[:, 0].any() or hm[:, -1].any() or hm.sum() < 6: continue
            hp = trace(hm); hp = [(x + x0, y + y0) for x, y in hp]; hp = rdp(hp + [hp[0]], eps * .8)[:-1]; out.append(smooth_path(hp))
    return ''.join(out)

def fill_of(m): return shape_path(ndi.binary_erosion(m, iterations=2), 1.1, 40)   # 바깥 테두리선 두께만큼 줄인 실루엣(테두리는 필터가 다시 두른다)
def ink_of(m):
    inner = ndi.binary_erosion(keep, iterations=5)                                   # 손 바깥 둘레선은 빼고 안쪽 선만
    return shape_path(dark & m & inner, .7, 10)

res = {'piv': {k: [round((v[0] - 344) * GK, 2), round((v[1] - 322) * GK, 2)] for k, v in PIV.items()}, 'parts': {}}
for name, m in (('rest', rest), ('index', part['index']), ('thumbP', part['thumbP']), ('thumbD', part['thumbD'])):
    inkm = m & ~SLV if name != 'rest' else m
    if name == 'rest':   # 움직이는 부위 자리의 선은 rest 에서 뺀다(그 부위가 가져감)
        inkm = m & ~(THUMB & (yy < 600)) & ~(INDEX & ~(yy >= 585))
    if name == 'thumbP': inkm = part['thumbP'] & (yy >= 486)
    res['parts'][name] = {'fill': fill_of(m & ~SLV) if name == 'rest' else fill_of(m), 'ink': ink_of(inkm)}
res['sleeve'] = fill_of(SLV)
js = '/* 자동 생성 — img/hands/_tools/vec_hand.py (제미나이 손을 벡터로). 손으로 고치지 말 것 */\nwindow.MG_HAND = ' + json.dumps(res, ensure_ascii=False) + ';\n'
open(OUT, 'w', encoding='utf-8').write(js)
print('saved', OUT, len(js), 'bytes', {k: (len(v['fill']), len(v['ink'])) for k, v in res['parts'].items()}, 'sleeve', len(res['sleeve']))
