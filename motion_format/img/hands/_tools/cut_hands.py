# -*- coding: utf-8 -*-
"""피펫잡은손.png 에서 두 손(+소매)만 투명 PNG 로 오려 내고 hands.json 을 만든다.
원본은 읽기만 한다. 결과: ../right_grip.png, ../left_hold.png, (@2x), ../hands.json

방법 요약
 1) 살색 = 색상각(hue) 17도 이상 + R-B 40 이상  -> 필러 빨강(색상각 4~13도)·흰 후광과 갈림
 2) 소매 = 씨앗점에서 번지는 흰 영역(라벤더 외곽선·살에 막힘) + 그 둘레 외곽선(어두운 라벤더, 8px 이내)
 3) 가장자리 2px 띠는 「가까운 확실한 손색 F / 가까운 확실한 바깥색 B」 사이의 섞임 비율로 알파를 풀고
    색은 F 로 바꿔(배경 물 빼기) 라벤더·분홍 띠가 남지 않게 한다.
"""
import os, json, math
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC = r"D:\DB\3_book\image\피펫잡은손.png"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.dirname(HERE)
PROBE = os.path.join(HERE, "_probe")
os.makedirs(PROBE, exist_ok=True)

rgb = Image.open(SRC).convert("RGB")
a = np.asarray(rgb).astype(np.int32)
H, W = a.shape[:2]
R, G, B = a[..., 0], a[..., 1], a[..., 2]
ST8 = np.ones((3, 3), bool)

# ---------- 1. 색 분류 ----------
sat = R - B
skin = (sat >= 40) & ((G - B) * 60 >= 17 * sat) & (R > 150)
red = (sat >= 55) & ((G - B) * 60 < 15 * sat)
lav_dark = (np.minimum(R, G) < 226) & (B - R >= 6) & ~skin & ~red   # 소매 외곽선·피펫 외곽선
light = (np.minimum(R, G) >= 236) & ~skin & ~red
neutral = (np.abs(R - B) < 30) & (np.abs(R - G) < 30)

# ---------- 2. 소매 ----------
SEED = {"right": (840, 400), "left": (200, 520)}   # 소매 안쪽 흰 점(원본 좌표)
lab_light, _ = ndi.label(light, structure=ST8)

def sleeve_of(seed):
    x, y = seed
    comp = lab_light == lab_light[y, x]
    assert comp.sum() < 120000 and not (comp[0].any() or comp[-1].any() or comp[:, 0].any() or comp[:, -1].any()), "소매 영역이 바깥으로 샜다"
    comp = ndi.binary_fill_holes(comp)
    # 외곽선(min(R,G) 203~217) 과 그 바깥 그림자(221~235)를 가른다: 219 이하만 외곽선.
    # 안쪽 흰 면과 외곽선 사이의 섞임 1~2px(220~235)은 안쪽에 붙은 것만 받는다.
    mn = np.minimum(R, G)
    inner_aa = (mn < 236) & ndi.binary_dilation(comp, structure=ST8, iterations=2)
    line = (mn <= 219) & ~skin & ~red
    ring = ndi.binary_dilation(comp, structure=ST8, iterations=24, mask=comp | inner_aa | line)
    far = ring & ~ndi.binary_dilation(comp, structure=ST8, iterations=8)
    # 8px 넘게 뻗은 부분은 손목 옆 끝동 그늘만 인정(바탕 점이 외곽선에 붙어 딸려 오는 것 방지)
    drop = far & ~ndi.binary_dilation(skin, structure=ST8, iterations=14)
    ring &= ~drop
    print("  8px 넘게 뻗은 외곽선 px", int(far.sum()), "그중 버림(바탕 점)", int(drop.sum()))
    # 계단 다듬기: 좁은 홈을 메우고(닫기 2px) 살짝 흐려 0.5 에서 다시 자른다
    ring = ndi.binary_closing(ring | comp, structure=ST8, iterations=2)
    # 외곽선 밖으로 튀어나온 1~3px 돌기(그림자 잡티·바탕 점)는 반지름 3 원판 열기로 깎는다. 손목 옆은 그대로 둔다.
    yy, xx = np.mgrid[-4:5, -4:5]
    disk = (xx * xx + yy * yy) <= 3.3 ** 2
    opened = ndi.binary_opening(ring, structure=disk)
    near_skin = ndi.binary_dilation(skin, structure=ST8, iterations=14)
    print("  돌기로 깎은 px", int((ring & ~opened & ~near_skin).sum()))
    ring = np.where(near_skin, ring, opened)
    ring = ndi.gaussian_filter(ring.astype(float), 1.0) > 0.5
    return comp, ring | comp

sl_in, sl_all = {}, {}
for k, s in SEED.items():
    sl_in[k], sl_all[k] = sleeve_of(s)
    print(k, "소매 안쪽", int(sl_in[k].sum()), "외곽선 포함", int(sl_all[k].sum()))

# ---------- 3. 손 마스크 ----------
M = skin | sl_all["right"] | sl_all["left"]
# 2px 이하 잡티 구멍 메움(손톱 반사광 등은 이미 살색) / 씨앗 성분만 남김
holes = ndi.binary_fill_holes(M, structure=ST8) & ~M      # 대각선으로라도 바깥과 이어지면 구멍이 아님
lab_h, n_h = ndi.label(holes)
if n_h:
    sizes = ndi.sum(holes, lab_h, range(1, n_h + 1))
    for i, sz in enumerate(sizes, 1):
        hole = lab_h == i
        red_share = float(red[hole].mean())
        # 손 안에 완전히 갇힌 구멍 중 빨강(필러)이 아닌 것 = 손톱 반사광·섞임 픽셀 -> 메움
        if sz <= 6 or red_share < 0.2:
            M |= hole
            print("  구멍 메움", int(sz), "px, 빨강 비율", round(red_share, 2))
        else:
            print("  구멍 유지(필러가 비치는 틈)", int(sz), "px")

def split(M):
    lab, n = ndi.label(M, structure=ST8)
    lr = lab[SEED["right"][1], SEED["right"][0]]
    ll = lab[SEED["left"][1], SEED["left"][0]]
    if lr != ll:
        print("두 손은 떨어져 있음(성분", lr, ll, ")")
        return lab == lr, lab == ll
    both = lab == lr
    for k in range(1, 12):
        er = ndi.binary_erosion(both, structure=ST8, iterations=k)
        l2, _ = ndi.label(er, structure=ST8)
        a_, b_ = l2[SEED["right"][1], SEED["right"][0]], l2[SEED["left"][1], SEED["left"][0]]
        if a_ and b_ and a_ != b_:
            print("두 손이 붙어 있어 침식", k, "회로 갈라 가까운 쪽에 배정")
            dr = ndi.distance_transform_edt(l2 != a_)
            dl = ndi.distance_transform_edt(l2 != b_)
            return both & (dr <= dl), both & (dl < dr)
    raise SystemExit("두 손을 가를 수 없음")

Mr, Ml = split(M)
print("오른손 px", int(Mr.sum()), "왼손 px", int(Ml.sum()))

# ---------- 4. 가장자리 알파 풀기 ----------
_skin_wide = ndi.binary_dilation(skin, structure=ST8, iterations=4)
sleeve_zone = ndi.binary_dilation((sl_all["right"] | sl_all["left"]) & ~_skin_wide, structure=ST8, iterations=2) & ~_skin_wide

def matte(Mh):
    sure_fg = ndi.binary_erosion(Mh, structure=ST8)
    sure_bg = ndi.binary_erosion(~Mh, structure=ST8, border_value=1)
    band = ~sure_fg & ~sure_bg
    i_f = ndi.distance_transform_edt(~sure_fg, return_distances=False, return_indices=True)
    i_b = ndi.distance_transform_edt(~sure_bg, return_distances=False, return_indices=True)
    F = a[i_f[0], i_f[1]].astype(np.float64)
    Bc = a[i_b[0], i_b[1]].astype(np.float64)
    d = F - Bc
    den = (d * d).sum(-1)
    num = ((a - Bc) * d).sum(-1)
    al = np.clip(num / np.maximum(den, 1), 0, 1)
    # (a) 이 픽셀이 F 와 B 의 섞임으로 설명되지 않으면(예: S 흰 원판·고리 옆) 색으로 풀지 않는다:
    #     손 안쪽 띠는 불투명, 바깥 띠는 투명.
    res = np.sqrt(((a - (Bc + al[..., None] * d)) ** 2).sum(-1))
    al = np.where(res > 45, Mh.astype(float), al)
    # (b) F 와 B 가 너무 비슷하면(소매 외곽선 옆 그림자) 색 대신 모양으로: 마스크를 흐린 값
    geo = np.clip((ndi.gaussian_filter(Mh.astype(float), 0.7) - 0.2) / 0.6, 0, 1)
    al = np.where(den > 900, al, geo)
    # (c) 소매 둘레(손목 옆 제외)는 마스크를 이미 다듬었으므로 전부 모양으로 — 그림자 쪽에 점선처럼 남는 반투명 픽셀 방지
    al = np.where(sleeve_zone, geo, al)
    al = np.where(al > 0.93, 1.0, np.where(al < 0.07, 0.0, al))
    alpha = np.where(sure_fg, 1.0, np.where(sure_bg, 0.0, al))
    col = np.where((band & (alpha < 1.0))[..., None], F, a.astype(np.float64))
    # 띠 안의 불투명 픽셀인데 손색 F 와 크게 다른 색(흰 후광·고리색이 한 점 묻은 것)은 F 로 바꾼다
    odd = band & (alpha >= 1.0) & (np.sqrt(((a - F) ** 2).sum(-1)) > 60)
    col = np.where(odd[..., None], F, col)
    # 띠 바깥 한 겹 더: 투명 픽셀의 색도 F 로 채워 둔다(확대·보간 때 어두운 테 방지)
    col = np.where((alpha == 0)[..., None], F, col)
    out = np.dstack([np.clip(col, 0, 255), alpha * 255]).round().astype(np.uint8)
    return out

PAD = 4
def crop_save(rgba, name):
    ys, xs = np.nonzero(rgba[..., 3] > 0)
    x0, x1 = max(xs.min() - PAD, 0), min(xs.max() + 1 + PAD, W)
    y0, y1 = max(ys.min() - PAD, 0), min(ys.max() + 1 + PAD, H)
    c = rgba[y0:y1, x0:x1]
    im = Image.fromarray(c, "RGBA")
    im.save(os.path.join(OUT, name + ".png"), optimize=True)
    # @2x: 미리곱한 알파로 Lanczos 확대(새 정보는 없음 — 확대 장면에서 계단만 줄임)
    pm = c.astype(np.float64)
    pm[..., :3] *= pm[..., 3:4] / 255.0
    big = [np.asarray(Image.fromarray(pm[..., i].astype(np.float32), "F").resize((c.shape[1] * 2, c.shape[0] * 2), Image.LANCZOS)) for i in range(4)]
    big = np.dstack(big)
    al = np.clip(big[..., 3], 0, 255)
    un = np.where(al[..., None] > 0.5, big[..., :3] * 255.0 / np.maximum(al[..., None], 0.5), 0)
    b8 = np.dstack([np.clip(un, 0, 255), al]).round().astype(np.uint8)
    Image.fromarray(b8, "RGBA").save(os.path.join(OUT, name + "@2x.png"), optimize=True)
    print(name, "잘린 크기", c.shape[1], "x", c.shape[0], "원본 위치", (int(x0), int(y0)))
    return int(x0), int(y0), int(c.shape[1]), int(c.shape[0])

rgba_r, rgba_l = matte(Mr), matte(Ml)
box_r = crop_save(rgba_r, "right_grip")
box_l = crop_save(rgba_l, "left_hold")

# ---------- 5. 좌표 재기(원본 좌표) ----------
def r1(v):
    return round(float(v), 1)

# 5-1 피펫 줄기(왼손 아래~표선 위)
pipe_line = (B - R >= 25) & (R < 205) & ~skin & ~red
def row_extent(mask, y, xa, xb):
    xs = np.nonzero(mask[y, xa:xb])[0]
    return (xa + xs.min(), xa + xs.max()) if xs.size else None

ext = [row_extent(pipe_line, y, 470, 600) for y in range(550, 606)]
ext = [e for e in ext if e]
pl = float(np.median([e[0] for e in ext])); pr = float(np.median([e[1] for e in ext]))
pip_cx = (pl + pr + 1) / 2
stem_w = pr - pl + 1
# 안쪽 폭: 줄기 가운데 줄에서 선이 아닌 구간
row = pipe_line[580, int(pl):int(pr) + 1]
inner_w = int((~row).sum())
line_w = (stem_w - inner_w) / 2

# 5-2 표선(짙은 가로 막대)
dark = (R < 120) & (G < 120) & (B < 140)
ys = [y for y in range(595, 640) if dark[y, 500:560].sum() >= 20]
mark_y0, mark_y1 = min(ys), max(ys)
mx = np.nonzero(dark[(mark_y0 + mark_y1) // 2, 480:580])[0]
mark_x0, mark_x1 = 480 + mx.min(), 480 + mx.max()

# 5-3 배(벌브)·끝
rows = {}
for y in range(mark_y1 + 3, H):
    e = row_extent(pipe_line, y, 440, 620)
    if e:
        rows[y] = e
tip_y = max(rows)
wid = {y: e[1] - e[0] + 1 for y, e in rows.items()}
belly_ys = [y for y, w in wid.items() if w >= stem_w + 6 and y < tip_y - 60]
belly_y0, belly_y1 = min(belly_ys), max(belly_ys)
belly_wmax = max(wid[y] for y in belly_ys)
belly_mid = [y for y in belly_ys if wid[y] >= belly_wmax - 1]
belly_cy = (min(belly_mid) + max(belly_mid)) / 2
belly_x0 = min(rows[y][0] for y in belly_ys); belly_x1 = max(rows[y][1] for y in belly_ys)
# 끝이 가늘어지기 시작하는 y
taper = [y for y in range(belly_y1 + 20, tip_y) if wid.get(y, 99) <= stem_w - 4]
taper_y = min(taper) if taper else tip_y - 40

# 5-4 필러(빨강)
def red_rows(y0, y1, xa, xb):
    o = {}
    for y in range(y0, y1):
        e = row_extent(red, y, xa, xb)
        if e:
            o[y] = e
    return o
rr = red_rows(138, 320, 420, 640)          # 138 위는 A 동그라미 고리와 겹침
rw = {y: e[1] - e[0] + 1 for y, e in rr.items()}
# 고무구 윗부분은 A 가 가리므로 좌우 윤곽점으로 타원을 맞춰 꼭대기를 구한다: P x^2 + Q x + S y^2 + T y = 1
_pts = [(e[0], y) for y, e in rr.items() if 150 <= y <= 270] + [(e[1] + 1, y) for y, e in rr.items() if 150 <= y <= 270]
_px = np.array([p[0] for p in _pts], float); _py = np.array([p[1] for p in _pts], float)
_sol, *_ = np.linalg.lstsq(np.c_[_px ** 2, _px, _py ** 2, _py], np.ones(_px.size), rcond=None)
ell_cx = -_sol[1] / (2 * _sol[0]); ell_cy = -_sol[3] / (2 * _sol[2])
_k = 1 + _sol[0] * ell_cx ** 2 + _sol[2] * ell_cy ** 2
ell_rx = math.sqrt(_k / _sol[0]); ell_ry = math.sqrt(_k / _sol[2])
print("고무구 타원", ell_cx, ell_cy, ell_rx, ell_ry)
bulb_top = int(round(ell_cy - ell_ry))
bulb_wmax = max(rw.values())
bulb_mid = [y for y, w in rw.items() if w >= bulb_wmax - 1]
bulb_cy_wide = (min(bulb_mid) + max(bulb_mid)) / 2
bulb_x0 = min(e[0] for e in rr.values()); bulb_x1 = max(e[1] for e in rr.values())
# 고무구 아래 끝 = 폭이 몸통 폭(약 44) 이하로 떨어지는 첫 y (손이 가리지 않는 구간에서)
neck = [y for y in sorted(rr) if y > bulb_cy_wide and rw[y] <= 60]
bulb_bot = min(neck) if neck else max(rr)
# 몸통(줄기): 고무구 아래~S 위 사이에서 손이 덜 가린 줄
stem_rows = [(y, rr[y]) for y in sorted(rr) if bulb_bot + 2 <= y <= bulb_bot + 12]
print("몸통 줄 표본", [(y, e) for y, e in stem_rows][:12])
# 몸통 왼·오른 가장자리: 손가락 사이(중지~약지 틈)·S 위에서 각각 재기
body_right = float(np.median([row_extent(red, y, 500, 580)[1] for y in range(395, 408) if row_extent(red, y, 500, 580)]))
left_c = [row_extent(red, y, 490, 560) for y in range(bulb_bot + 2, bulb_bot + 10)]
left_c = [e for e in left_c if e]
body_left = float(np.median([e[0] for e in left_c])) if left_c else pl
body_right_top = float(np.median([e[1] for e in left_c])) if left_c else body_right
# 몸통 아래 끝
bot_rows = [y for y in range(420, 480) if red[y, 500:570].sum() >= 3]
body_bot = max(bot_rows)
# E 가지
e_rows = [y for y in range(340, 450) if red[y, 380:430].sum() >= 20]
e_y0, e_y1 = min(e_rows), max(e_rows)
knob_cols = [x for x in range(300, 440) if red[340:450, x].sum() >= 3]
knob_x0 = min(knob_cols)
knob_rows = [y for y in range(340, 450) if red[y, knob_x0:knob_x0 + 30].sum() >= 3]
knob_y0, knob_y1 = min(knob_rows), max(knob_rows)
# 꼭지 오른쪽 끝: 세로 높이가 가지 높이+4 이하로 줄어드는 x
knob_x1 = knob_x0
for x in range(knob_x0, knob_x0 + 70):
    hcol = int(red[340:450, x].sum())
    if hcol >= (e_y1 - e_y0 + 1) + 5:
        knob_x1 = x

# 5-5 A·S·E 동그라미: 흰 원판(글자 포함) 성분의 가장자리 중 빨강 고리에 닿는 점으로 원 맞춤
lab_n, _ = ndi.label(neutral & ~skin, structure=np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]], bool))
red_near = ndi.binary_dilation(red, structure=ST8, iterations=2)
skin_near = ndi.binary_dilation(skin, structure=ST8, iterations=2)
def fit_circle(seed):
    comp = lab_n == lab_n[seed[1], seed[0]]
    assert 300 < comp.sum() < 4000, ("원판 크기 이상", seed, int(comp.sum()))
    comp = ndi.binary_fill_holes(comp)
    edge = comp & ~ndi.binary_erosion(comp, structure=ST8) & red_near & ~skin_near
    yy, xx = np.nonzero(edge)
    A_ = np.c_[2 * xx, 2 * yy, np.ones(xx.size)]
    sol, *_ = np.linalg.lstsq(A_, xx ** 2 + yy ** 2, rcond=None)
    cx, cy = sol[0], sol[1]
    rad = math.sqrt(sol[2] + cx * cx + cy * cy)
    return cx + 0.5, cy + 0.5, rad + 0.5, int(xx.size)
cA = fit_circle((530, 98)); cS = fit_circle((530, 316)); cE = fit_circle((440, 388))
print("A", cA, "S", cS, "E", cE)
# 고리 두께: A 원 위쪽에서 빨강 고리 줄 수
ax_ = int(round(cA[0]))
ring_w = int(red[int(cA[1] - cA[2] - 8):int(cA[1] - cA[2] + 3), ax_].sum())

# 5-6 왼손이 피펫에 닿는 구간(피펫 축 위 살색 구간)
cx_i = int(round(pip_cx))
col = Ml[:, cx_i]
ys = np.nonzero(col)[0]
touch_y0, touch_y1 = int(ys.min()), int(ys.max())
# 검지·중지 사이 골(축 위에서 살색 외곽선이 가장 어두운 y)
seg = a[touch_y0 + 8:touch_y1 - 8, cx_i].sum(-1)
split_y = touch_y0 + 8 + int(np.argmin(seg))
ys_l, xs_l = np.nonzero(Ml & skin)
tip_x = int(xs_l.max()); tip_y_l = int(np.median(ys_l[xs_l >= tip_x - 2]))
# 결속부: 오른손 아래와 왼손 위 사이에 피펫이 보이는 구간
gap = [y for y in range(430, touch_y0) if pipe_line[y, cx_i - 25:cx_i + 25].sum() >= 3]
joint_vis_y0, joint_vis_y1 = (min(gap), max(gap)) if gap else (None, None)

# 5-7 소매 축·손목
def sleeve_axis(mask_in, skin_mask):
    yy, xx = np.nonzero(mask_in)
    c = np.array([xx.mean(), yy.mean()])
    P = np.c_[xx, yy] - c
    w, v = np.linalg.eigh(np.cov(P.T))
    ax = v[:, np.argmax(w)]
    ys_, xs_ = np.nonzero(skin_mask)
    hand_c = np.array([xs_.mean(), ys_.mean()])
    if np.dot(hand_c - c, ax) < 0:
        ax = -ax          # 축 방향 = 소매 -> 손
    t = P @ ax
    cuff = c + ax * t.max()        # 소매 끝(손목 쪽)
    far = c + ax * t.min()         # 팔꿈치 쪽(화면 밖으로 이어지는 끝)
    ang = math.degrees(math.atan2(ax[1], ax[0]))
    nrm = np.array([-ax[1], ax[0]])
    wid_ = (P @ nrm).max() - (P @ nrm).min()
    return c, cuff, far, ang, float(wid_)
ax_r = sleeve_axis(sl_in["right"], Mr & skin)
ax_l = sleeve_axis(sl_in["left"], Ml & skin)

# 엄지 끝(오른손에서 S 원에 가장 가까운 살색 점들 중 S 오른쪽)
ys_r, xs_r = np.nonzero(Mr & skin)
dS = np.hypot(xs_r - cS[0], ys_r - cS[1])
thumb_sel = (xs_r > cS[0]) & (dS < cS[2] + 3)
thumb_tip = (float(xs_r[thumb_sel].mean()), float(ys_r[thumb_sel].mean())) if thumb_sel.any() else None

body_cx = (body_left + body_right + 1) / 2
src = {
    "bulb": {"cx": r1((bulb_x0 + bulb_x1 + 1) / 2), "top": int(bulb_top), "bottom": int(bulb_bot),
             "x0": int(bulb_x0), "x1": int(bulb_x1), "w": int(bulb_x1 - bulb_x0 + 1), "h": int(bulb_bot - bulb_top),
             "widest_y": r1(bulb_cy_wide),
             "ellipse": {"cx": r1(ell_cx), "cy": r1(ell_cy), "rx": r1(ell_rx), "ry": r1(ell_ry)}},
    "body": {"axis_x": r1(body_cx), "x0": r1(body_left), "x1": r1(body_right), "w": r1(body_right - body_left + 1),
             "top": int(bulb_bot), "bottom": int(body_bot)},
    "A": {"cx": r1(cA[0]), "cy": r1(cA[1]), "r_disc": r1(cA[2]), "ring_w": ring_w},
    "S": {"cx": r1(cS[0]), "cy": r1(cS[1]), "r_disc": r1(cS[2]), "ring_w": ring_w},
    "E": {"cx": r1(cE[0]), "cy": r1(cE[1]), "r_disc": r1(cE[2]), "ring_w": ring_w},
    "e_arm": {"axis_y": r1((e_y0 + e_y1 + 1) / 2), "y0": int(e_y0), "y1": int(e_y1), "h": int(e_y1 - e_y0 + 1),
              "knob": {"x0": int(knob_x0), "x1": int(knob_x1), "y0": int(knob_y0), "y1": int(knob_y1)}},
    "joint": {"filler_bottom_y": int(body_bot), "pipette_visible_y": [joint_vis_y0, joint_vis_y1]},
    "pipette": {"axis_x": r1(pip_cx), "stem_w": r1(stem_w), "stem_inner_w": inner_w, "line_w": r1(line_w),
                "stem_x0": r1(pl), "stem_x1": r1(pr),
                "mark": {"y0": int(mark_y0), "y1": int(mark_y1), "y": r1((mark_y0 + mark_y1 + 1) / 2), "x0": int(mark_x0), "x1": int(mark_x1)},
                "belly": {"y0": int(belly_y0), "y1": int(belly_y1), "cy": r1(belly_cy), "x0": int(belly_x0), "x1": int(belly_x1), "w": int(belly_wmax)},
                "taper_y": int(taper_y), "tip_y": int(tip_y)},
}

def anchors(box, pts):
    x0, y0 = box[0], box[1]
    o = {}
    for k, p in pts.items():
        if p is None:
            continue
        o[k] = {"src": [r1(p[0]), r1(p[1])], "png": [r1(p[0] - x0), r1(p[1] - y0)]}
    return o

data = {
    "_note": "좌표는 모두 px. src=원본(피펫잡은손.png 1008x1066) 좌표, png=잘린 PNG 좌표(= src - offset). @2x 는 png 좌표 x2. 원본 좌표에 PNG 를 offset 위치에 놓으면 원본과 같은 자리.",
    "source": {"file": "D:/DB/3_book/image/피펫잡은손.png", "w": W, "h": H, "bg": [245, 245, 253]},
    "right_grip": {
        "file": "right_grip.png", "file2x": "right_grip@2x.png", "w": box_r[2], "h": box_r[3], "offset": [box_r[0], box_r[1]],
        "anchors": anchors(box_r, {
            "filler_axis": (body_cx, cS[1]),
            "S_center": (cS[0], cS[1]),
            "E_center": (cE[0], cE[1]),
            "E_arm_joint": (body_left, (e_y0 + e_y1 + 1) / 2),
            "thumb_tip": thumb_tip,
            "wrist": ax_r[1],
            "sleeve_center": ax_r[0],
            "sleeve_far_end": ax_r[2],
        }),
        "axis_x_png": r1(body_cx - box_r[0]),
        "sleeve_angle_deg": r1(ax_r[3]), "sleeve_width": r1(ax_r[4]),
    },
    "left_hold": {
        "file": "left_hold.png", "file2x": "left_hold@2x.png", "w": box_l[2], "h": box_l[3], "offset": [box_l[0], box_l[1]],
        "anchors": anchors(box_l, {
            "pipette_axis": (pip_cx, (touch_y0 + touch_y1 + 1) / 2),
            "touch_top": (pip_cx, touch_y0),
            "touch_bottom": (pip_cx, touch_y1 + 1),
            "finger_split": (pip_cx, split_y),
            "fingertip": (tip_x, tip_y_l),
            "wrist": ax_l[1],
            "sleeve_center": ax_l[0],
            "sleeve_far_end": ax_l[2],
        }),
        "axis_x_png": r1(pip_cx - box_l[0]),
        "touch_y_png": [touch_y0 - box_l[1], touch_y1 + 1 - box_l[1]],
        "sleeve_angle_deg": r1(ax_l[3]), "sleeve_width": r1(ax_l[4]),
    },
    "apparatus_src": src,
    "ratios": {
        "_unit": "피펫 줄기 바깥 폭 = 1",
        "bulb_w": r1(src["bulb"]["w"] / stem_w), "bulb_h": r1(src["bulb"]["h"] / stem_w),
        "body_w": r1(src["body"]["w"] / stem_w), "body_h": r1((body_bot - bulb_bot) / stem_w),
        "label_r_outer": r1((cS[2] + ring_w) / stem_w),
        "e_arm_h": r1(src["e_arm"]["h"] / stem_w), "e_arm_len_from_axis": r1((body_cx - knob_x0) / stem_w),
        "belly_w": r1(belly_wmax / stem_w), "belly_h": r1((belly_y1 - belly_y0) / stem_w),
        "mark_below_joint": r1(((mark_y0 + mark_y1) / 2 - body_bot) / stem_w),
        "pipette_len_joint_to_tip": r1((tip_y - body_bot) / stem_w),
    },
}
with open(os.path.join(OUT, "hands.json"), "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print(json.dumps(data, ensure_ascii=False))

# 마스크 미리보기(검수용)
dbg = np.zeros((H, W, 3), np.uint8) + 40
dbg[red] = (200, 60, 60); dbg[pipe_line] = (90, 90, 200); dbg[Mr] = (250, 200, 120); dbg[Ml] = (120, 220, 160)
dbg[sl_in["right"]] = (255, 255, 255); dbg[sl_in["left"]] = (230, 255, 240)
Image.fromarray(dbg).save(os.path.join(PROBE, "mask.png"))
