# -*- coding: utf-8 -*-
"""hand_gen.py — 해부 비율 뼈대로 「사람 손처럼 보이는」 손 SVG 를 만들어 내는 생성기(순수 파이썬, 바깥 패키지 없음).

만드는 순서
  1) 뼈대: 손목 · 손바닥 · 손가락 4개(마디 3개씩) · 엄지(중수골 + 마디 2개)를 mm 단위 해부 비율로 둔다.
  2) 자세: 관절 각도(벌림 · 굽힘)를 주거나, 「손끝 살이 닿을 점」을 주면 각도를 찾아 준다(물체를 뚫지 않게).
  3) 그림: 3차원 뼈대를 화면에 그대로 비춰(정사영) 마디마다 굵기가 달라지는 살을 입히고,
     뒤에서 앞 순서로 칠한다(가려짐). 외곽선 · 손톱 · 마디 주름 · 손금 · 그늘을 SVG 로 낸다.

좌표
  세계: x 오른쪽 · y 위 · z 보는 사람 쪽.  화면(장면): x 오른쪽 · y 아래.  → 화면 = (x, -y)
  손 안(오른손 기준, mm): x 엄지 쪽 · y 손끝 쪽 · z 손바닥이 보는 쪽.  왼손은 x 를 뒤집는다.
"""
import math

# ───────────────────────────── 벡터
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def mul(a, k): return (a[0] * k, a[1] * k, a[2] * k)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def cross(a, b): return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
def norm(a): return math.sqrt(dot(a, a))
def unit(a):
    n = norm(a)
    return mul(a, 1.0 / n) if n > 1e-9 else (0.0, 0.0, 0.0)
def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
def rad(d): return d * math.pi / 180.0
def rot(v, axis, deg):
    """축 둘레로 deg 도 돌리기(오른손 법칙)"""
    k = unit(axis); c = math.cos(rad(deg)); s = math.sin(rad(deg))
    return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)))
def W(p): return (p[0], -p[1], p[2])          # 장면 좌표(x, y아래, z) → 세계 좌표
def P2(p): return (p[0], -p[1])               # 세계 → 화면

# ───────────────────────────── 뼈대(해부 비율 · mm)
SEG_RATIO = (1.0, 0.62, 0.48)                  # 마디 길이 근위 : 중위 : 원위(손끝 살 포함)
MID_LEN = 92.0                                 # 중지 길이(MCP 관절 ~ 손끝)
FINGERS = ['index', 'middle', 'ring', 'little']
FDEF = {                                       # 길이(중지=1) · MCP 자리 · 굵기 비
    'index':  dict(len=.93, mcp=(26.0, 96.0, 0.0), rk=.98),
    'middle': dict(len=1.0, mcp=(6.0, 100.0, -2.0), rk=1.0),
    'ring':   dict(len=.95, mcp=(-13.0, 95.0, 0.0), rk=.94),
    'little': dict(len=.78, mcp=(-30.0, 85.0, 3.0), rk=.84),
}
# 반지름: 관절(MCP · PIP · DIP · 끝) / 마디 가운데(근위 · 중위 · 원위) — 끝으로 갈수록 가늘고 관절은 살짝 볼록
RJ = (10.6, 9.9, 8.8, 7.3)
RM = (9.5, 9.0, 8.3)
THUMB = dict(cmc=(20.0, 22.0, 10.0), L=(46.0, 33.0, 27.0), rj=(15.0, 12.2, 11.3, 8.8), rm=(13.5, 10.9, 10.6))
THUMB_REST = (38.0, 22.0, 70.0, 12.0, 15.0)   # 요측 벌림 · 손바닥 쪽 올림 · 돌림 · MCP 굽힘 · IP 굽힘
# 손바닥 덩어리(공들의 겉을 이은 모양): x, y, z, 반지름
PALM = [(20, 4, 1, 14), (-18, 4, 1, 14), (-31, 32, 4, 14), (-33, 62, 4, 12), (28, 50, 2, 12),
        (26, 92, 0, 11.5), (6, 96, -1, 11.5), (-13, 92, 0, 11), (-30, 82, 3, 10.5),
        (16, 105, 0, 8.5), (-4, 106, 0, 8.5), (-22, 99, 1, 8)]
PALM_LINES = [                                 # 손금(손바닥 쪽 겉면 z = 11)
    [(15, 92), (6, 76), (2, 56), (4, 36), (10, 16)],
    [(-37, 76), (-22, 84), (-4, 88), (10, 97)],
    [(33, 83), (14, 80), (-6, 70), (-24, 56)],
]


def seg_lengths(name):
    tot = MID_LEN * FDEF[name]['len']; s = sum(SEG_RATIO)
    return tuple(tot * r / s for r in SEG_RATIO)


def ratio_table():
    """보고용 비율표"""
    t = {'마디 근위:중위:원위': '1 : %.2f : %.2f' % (SEG_RATIO[1], SEG_RATIO[2])}
    for n in FINGERS:
        L = seg_lengths(n)
        t[n] = dict(길이비=FDEF[n]['len'], 마디mm=[round(x, 1) for x in L], 합mm=round(sum(L), 1),
                    폭mm=[round(2 * r * FDEF[n]['rk'], 1) for r in RJ])
    t['thumb'] = dict(중수골_근위_원위mm=list(THUMB['L']), 폭mm=[round(2 * r, 1) for r in THUMB['rj'][1:]])
    xs = [p[0] + p[3] for p in PALM] + [p[0] - p[3] for p in PALM]
    t['손바닥'] = dict(폭mm=round(max(xs) - min(xs), 1), 길이mm=round(FDEF['middle']['mcp'][1], 1),
                    손길이mm=round(FDEF['middle']['mcp'][1] + MID_LEN, 1))
    return t


def finger_local(name, ang):
    """ang = (벌림, MCP 굽힘, PIP 굽힘, DIP 굽힘) 도. 벌림 + = 엄지 쪽"""
    spread, f1, f2, f3 = ang
    d = FDEF[name]; L = seg_lengths(name); rk = d['rk']
    s = rad(spread)
    u = (math.sin(s), math.cos(s), 0.0); n = (0.0, 0.0, 1.0); w = cross(u, n)
    p = d['mcp']; pts = [p]; us = []; ns = []
    rj = [r * rk for r in RJ]; rm = [r * rk for r in RM]
    for i, f in enumerate((f1, f2, f3)):
        c = math.cos(rad(f)); sn = math.sin(rad(f))
        u, n = add(mul(u, c), mul(n, sn)), add(mul(u, -sn), mul(n, c))
        seg = L[i] - (rj[3] if i == 2 else 0.0)      # 끝 마디는 끝 공의 중심까지
        p = add(p, mul(u, seg)); pts.append(p); us.append(u); ns.append(n)
    return dict(p=pts, u=us, n=ns, w=w, rj=rj, rm=rm, L=L)


def thumb_local(ang):
    """ang = (요측 벌림, 손바닥 쪽 올림, 돌림, MCP 굽힘, IP 굽힘) 도"""
    al, be, ro, f1, f2 = ang
    u = (math.sin(rad(al)) * math.cos(rad(be)), math.cos(rad(al)) * math.cos(rad(be)), math.sin(rad(be)))
    z = (0.0, 0.0, 1.0)
    nref = unit(sub(z, mul(u, dot(z, u))))
    l0 = cross(u, nref)
    n = sub(mul(nref, math.cos(rad(ro))), mul(l0, math.sin(rad(ro))))   # 살(지문 쪽)이 보는 방향
    w = cross(u, n)
    L = THUMB['L']; rj = list(THUMB['rj']); rm = list(THUMB['rm'])
    p = THUMB['cmc']; pts = [p]; us = []; ns = []
    for i, f in enumerate((0.0, f1, f2)):
        c = math.cos(rad(f)); sn = math.sin(rad(f))
        u, n = add(mul(u, c), mul(n, sn)), add(mul(u, -sn), mul(n, c))
        seg = L[i] - (rj[3] if i == 2 else 0.0)
        p = add(p, mul(u, seg)); pts.append(p); us.append(u); ns.append(n)
    return dict(p=pts, u=us, n=ns, w=w, rj=rj, rm=rm, L=L)


# ───────────────────────────── 물체(뚫림 검사 · 자세 풀이용)
def cap(name, a, b, r): return dict(name=name, t='cap', a=W(a), b=W(b), r=r)
def ell(name, c, radii): return dict(name=name, t='ell', c=W(c), rad=radii, r=0.0)


def odist(p, o):
    """점에서 물체 겉면까지 거리(안쪽이면 음수)"""
    if o['t'] == 'cap':
        ab = sub(o['b'], o['a']); den = dot(ab, ab) or 1e-9
        t = max(0.0, min(1.0, dot(sub(p, o['a']), ab) / den))
        return norm(sub(p, add(o['a'], mul(ab, t)))) - o['r']
    q = sub(p, o['c']); rx, ry, rz = o['rad']
    k = math.sqrt((q[0] / rx) ** 2 + (q[1] / ry) ** 2 + (q[2] / rz) ** 2)
    if k < 1e-6: return -min(o['rad'])
    return norm(q) * (1 - 1 / k)


def minimize(cost, x0, lo, hi, iters=70):
    """좌표별 내려가기(미분 없이). 걸음을 줄여 가며 찾는다."""
    x = [min(h, max(l, v)) for v, l, h in zip(x0, lo, hi)]; best = cost(x)
    step = [(h - l) * .16 for l, h in zip(lo, hi)]
    for _ in range(iters):
        moved = False
        for i in range(len(x)):
            for sg in (1, -1):
                y = x[:]; y[i] = min(hi[i], max(lo[i], y[i] + sg * step[i]))
                if y[i] == x[i]: continue
                c = cost(y)
                if c < best - 1e-7:
                    x, best, moved = y, c, True; break
        if not moved:
            step = [s * .55 for s in step]
            if max(step) < .08: break
    return x, best


F_LO = (-18.0, -15.0, 0.0, 0.0); F_HI = (28.0, 95.0, 115.0, 78.0)
T_LO = (-20.0, 0.0, 0.0, -10.0, -15.0); T_HI = (75.0, 85.0, 175.0, 62.0, 82.0)
F_INITS = [(0, 30, 60, 30), (0, 55, 95, 50), (0, 10, 100, 60), (0, 45, 105, 45), (0, 70, 70, 30), (0, 20, 30, 15)]
T_INITS = [THUMB_REST, (25, 50, 110, 15, 25), (35, 35, 140, 20, 30), (15, 65, 150, 25, 35), (50, 40, 90, 5, 10), (30, 60, 60, 20, 40)]


# ───────────────────────────── 손
class Hand(object):
    def __init__(self, side, fwd, palm, anchor_local, anchor_scene, scale=1.5, arm=None, sleeve=True):
        """side 'R'|'L' · fwd 손끝 방향 · palm 손바닥이 보는 방향(둘 다 세계 벡터) ·
        anchor_local(mm) 이 anchor_scene(장면 좌표)에 오도록 놓는다 · arm 손목→팔꿈치 방향(세계)"""
        self.side = side; self.S = scale
        Y = unit(fwd); Z = unit(sub(palm, mul(Y, dot(palm, Y)))); X = cross(Y, Z)
        self.Xr, self.Y, self.Z = X, Y, Z
        self.M = (mul(X, 1.0 if side == 'R' else -1.0), Y, Z)
        self.O = sub(W(anchor_scene), mul(self.dr(anchor_local), scale))
        self.arm = unit(arm) if arm else mul(Y, -1.0)
        self.sleeve = sleeve
        self.dg = {}; self.info = {}
        for n in FINGERS: self.dg[n] = self.digit(n, (0, 12, 18, 10))
        self.dg['thumb'] = self.digit('thumb', THUMB_REST)

    def dr(self, l):
        M = self.M
        return (l[0] * M[0][0] + l[1] * M[1][0] + l[2] * M[2][0],
                l[0] * M[0][1] + l[1] * M[1][1] + l[2] * M[2][1],
                l[0] * M[0][2] + l[1] * M[1][2] + l[2] * M[2][2])

    def pt(self, l): return add(self.O, mul(self.dr(l), self.S))

    def digit(self, name, ang):
        loc = thumb_local(ang) if name == 'thumb' else finger_local(name, ang)
        S = self.S
        return dict(name=name, ang=tuple(ang), P=[self.pt(p) for p in loc['p']], U=[self.dr(u) for u in loc['u']],
                    N=[self.dr(n) for n in loc['n']], W=self.dr(loc['w']),
                    rj=[r * S for r in loc['rj']], rm=[r * S for r in loc['rm']], L=loc['L'])

    @staticmethod
    def pad_of(d):
        """손끝 살 한가운데(물체에 닿는 점)"""
        return add(lerp(d['P'][2], d['P'][3], .6), mul(d['N'][2], d['rm'][2]))

    def set(self, name, ang):
        self.dg[name] = self.digit(name, ang); self.info[name] = dict(ang=[round(a, 1) for a in ang], how='각도')

    def reach(self, name, pad=None, n=None, objs=(), skip=(), inits=None, wn=250.0, prefer=None, wpref=.004, soft=.88):
        """손끝 살이 pad(장면 좌표)에 닿고 살이 n(세계 벡터) 쪽을 보게, 물체는 뚫지 않게 각도를 찾는다"""
        thumb = name == 'thumb'
        lo, hi = (T_LO, T_HI) if thumb else (F_LO, F_HI)
        tp = W(pad) if pad else None; tn = unit(n) if n else None
        pref = prefer or (THUMB_REST if thumb else None)
        use = [o for o in objs if o['name'] not in skip]

        def cost(a):
            d = self.digit(name, a); c = 0.0
            if tp:
                q = sub(self.pad_of(d), tp); c += dot(q, q)
            if tn: c += wn * (1 - dot(d['N'][2], tn))
            for i in range(3):
                if thumb and i == 0: continue
                for t in (0.0, .25, .5, .75, 1.0):
                    p = lerp(d['P'][i], d['P'][i + 1], t); r = d['rj'][i] + (d['rj'][i + 1] - d['rj'][i]) * t
                    for o in use:
                        dd = odist(p, o) - r * soft
                        if dd < 0: c += 8.0 * dd * dd
            if thumb:
                c += wpref * sum((x - y) ** 2 for x, y in zip(a, pref))
            else:
                c += .015 * (a[3] - .62 * a[2]) ** 2 + .02 * a[0] ** 2
                if pref: c += wpref * sum((x - y) ** 2 for x, y in zip(a, pref))
            return c

        best = None
        for x0 in (inits or (T_INITS if thumb else F_INITS)):
            x, c = minimize(cost, list(x0), lo, hi)
            if best is None or c < best[1]: best = (x, c)
        d = self.digit(name, best[0]); self.dg[name] = d
        err = norm(sub(self.pad_of(d), tp)) if tp else 0.0
        self.info[name] = dict(ang=[round(a, 1) for a in best[0]], how='닿는 점', 남은거리px=round(err, 1))
        return best[0]

    # ── 점검: 물체를 얼마나 파고드는가(px)
    def penetration(self, objs, allow=None):
        allow = allow or {}
        out = {}
        for name, d in self.dg.items():
            worst = 0.0; what = ''
            for i in range(3):
                if name == 'thumb' and i == 0: continue
                for k in range(9):
                    t = k / 8.0
                    p = lerp(d['P'][i], d['P'][i + 1], t); r = d['rj'][i] + (d['rj'][i + 1] - d['rj'][i]) * t
                    for o in objs:
                        if o['name'] in allow.get(name, ()): continue
                        dd = r - odist(p, o)
                        if dd > worst: worst, what = dd, o['name']
            out[name] = (round(worst, 1), what)
        worst = 0.0; what = ''
        for (x, y, z, r) in PALM:
            p = self.pt((x, y, z))
            for o in objs:
                dd = r * self.S - odist(p, o)
                if dd > worst: worst, what = dd, o['name']
        out['palm'] = (round(worst, 1), what)
        return out


def frame_R(phi, gamma=0.0, tilt=0.0):
    """오른손 방향: phi 0 = 손바닥이 보는 사람 쪽 · 손끝 왼쪽 · 엄지 위. phi 를 키우면 손끝이 화면 안쪽으로 돈다.
    gamma = 화면 안에서 돌리기(반시계) · tilt = 가로축 둘레로 숙이기"""
    c, s = math.cos(rad(phi)), math.sin(rad(phi))
    F = (-c, 0.0, -s); N = (-s, 0.0, c)
    F = rot(rot(F, (0, 0, 1), gamma), (1, 0, 0), tilt); N = rot(rot(N, (0, 0, 1), gamma), (1, 0, 0), tilt)
    return F, N


def frame_L(phi, gamma=0.0, tilt=0.0):
    """왼손 방향(오른손의 좌우 거울): 손끝 오른쪽 · 엄지 위"""
    c, s = math.cos(rad(phi)), math.sin(rad(phi))
    F = (c, 0.0, -s); N = (s, 0.0, c)
    F = rot(rot(F, (0, 0, 1), -gamma), (1, 0, 0), tilt); N = rot(rot(N, (0, 0, 1), -gamma), (1, 0, 0), tilt)
    return F, N


# ───────────────────────────── 그림
SKIN = '#f3c6a5'; SHADE = '#e6ab85'; LINE = '#b07857'; NAIL = '#fbe3d3'; CREASE = '#cf9672'
LW = 1.9                                        # 외곽선 굵기(장면 px)
LIGHT = (-.55, -.83)                            # 빛이 오는 쪽(화면 왼쪽 위)


def f1(v):
    s = '%.1f' % v
    return s[:-2] if s.endswith('.0') else s
def fp(p): return f1(p[0]) + ' ' + f1(p[1])


def circ(c, r, n=26):
    return [(c[0] + r * math.cos(2 * math.pi * i / n), c[1] + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def hull(pts):
    pts = sorted(set((round(x, 2), round(y, 2)) for x, y in pts))
    if len(pts) < 3: return pts
    def cr(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo = []
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    up = []
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return lo[:-1] + up[:-1]


def poly_d(polys): return ''.join('M' + 'L'.join(fp(p) for p in pl) + 'Z' for pl in polys if len(pl) >= 3)


def smooth_closed(pts):
    n = len(pts); d = 'M' + fp(pts[0])
    for i in range(n):
        p0, p1, p2, p3 = pts[(i - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6.0, p1[1] + (p2[1] - p0[1]) / 6.0)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6.0, p2[1] - (p3[1] - p1[1]) / 6.0)
        d += 'C' + fp(c1) + ' ' + fp(c2) + ' ' + fp(p2)
    return d + 'Z'


def smooth_open(pts):
    if len(pts) < 2: return ''
    q = [pts[0]] + list(pts) + [pts[-1]]; d = 'M' + fp(pts[0])
    for i in range(1, len(q) - 2):
        p0, p1, p2, p3 = q[i - 1], q[i], q[i + 1], q[i + 2]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6.0, p1[1] + (p2[1] - p0[1]) / 6.0)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6.0, p2[1] - (p3[1] - p1[1]) / 6.0)
        d += 'C' + fp(c1) + ' ' + fp(c2) + ' ' + fp(p2)
    return d


def prim(name, groups, key, kind='skin'):
    """groups = [[(세계점, 반지름), …], …] — 묶음마다 공들의 겉을 잇고, 묶음끼리는 합친다"""
    polys = []; rs = []
    for g in groups:
        pts = []
        for c, r in g:
            pts += circ(P2(c), r); rs.append(r)
        polys.append(hull(pts))
    return dict(name=name, d=poly_d(polys), key=key, kind=kind, r=sum(rs) / len(rs), deco=[], links=[])


def surf_arc(J, u, d, w, r, off=0.0, bow=0.0, span=48, step=8):
    """관절 J 둘레 겉면 위를 가로지르는 짧은 선(보이는 쪽만). d = 겉면 가운데 방향, w = 옆 방향"""
    pts = []
    a = -span
    while a <= span + 1e-6:
        nrm = add(mul(d, math.cos(rad(a))), mul(w, math.sin(rad(a))))
        if nrm[2] > .1:
            p = add(add(J, mul(u, off + bow * (1 - (a / float(span)) ** 2))), mul(nrm, r))
            pts.append(P2(p))
        elif pts: break
        a += step
    return pts


def nail_path(d, thumb=False):
    """끝 마디 등 쪽 겉면 위의 손톱. 보는 쪽으로 향한 부분만 그린다(옆에서 보면 얇게)"""
    A, B = d['P'][2], d['P'][3]; dv = mul(d['N'][2], -1.0); w = d['W']; u = d['U'][2]
    r0, r1 = d['rj'][2], d['rj'][3]
    span = 56 if thumb else 52
    vis = [a for a in range(-span, span + 1, 2) if math.cos(rad(a)) * dv[2] + math.sin(rad(a)) * w[2] > .04]
    if not vis or vis[-1] - vis[0] < 16: return ''
    lo, hi = vis[0], vis[-1]; pc, ph = (lo + hi) / 2.0, (hi - lo) / 2.0
    seglen = norm(sub(B, A)) or 1.0
    t0, t1 = (.36, 1.0 + r1 * .45 / seglen)
    tc, th = (t0 + t1) / 2.0, (t1 - t0) / 2.0
    pts = []
    for k in range(20):
        a = 2 * math.pi * k / 20.0
        cx, sy = math.cos(a), math.sin(a)
        ex = (abs(cx) ** .7) * (1 if cx >= 0 else -1); ey = (abs(sy) ** .8) * (1 if sy >= 0 else -1)
        t = tc + th * ex; ps = pc + ph * ey * (1.0 - .12 * max(0.0, -ex))    # 뿌리 쪽이 살짝 좁다
        rr = r0 + (r1 - r0) * min(1.0, t)
        if t > 1.0: rr = math.sqrt(max(1.0, r1 * r1 - ((t - 1.0) * seglen) ** 2))
        nrm = add(mul(dv, math.cos(rad(ps))), mul(w, math.sin(rad(ps))))
        pts.append(P2(add(add(A, mul(u, t * seglen)), mul(nrm, rr * .985))))
    return smooth_closed(pts)


def build_hand(h, pid, prims, links):
    """손 하나를 그림 조각(살 덩어리)으로 바꾼다. 조각마다 깊이(key)가 있어 뒤에서 앞으로 칠한다."""
    S = h.S; nz = h.Z[2]                         # 손바닥이 보는 사람 쪽을 얼마나 보는가(+1 손바닥 · -1 손등)
    pc = [(h.pt((x, y, z)), r * S) for (x, y, z, r) in PALM]
    pkey = sum(c[2] for c, r in pc) / len(pc) - 4.0
    palm = prim(pid + 'palm', [pc], pkey); prims.append(palm)

    # 손목 살 + 소매
    c0 = h.pt((0, 4, 1)); A = h.arm
    Lx = unit(sub(h.M[0], mul(A, dot(h.M[0], A))))
    def ap(dist, lat): return add(add(c0, mul(A, dist * S)), mul(Lx, lat * S))
    sl = [(ap(34, 13), 21 * S), (ap(34, -13), 21 * S), (ap(150, 17), 27 * S), (ap(150, -17), 27 * S)]
    skey = sum(c[2] for c, r in sl) / 4.0
    stub = prim(pid + 'wrist', [[(ap(0, 13), 13.5 * S), (ap(44, 12), 12.5 * S)], [(ap(0, -13), 13.5 * S), (ap(44, -12), 12.5 * S)],
                                [(ap(0, 0), 14 * S), (ap(44, 0), 13 * S)]], min(pkey, skey) - .4)
    prims.append(stub)
    links.append(dict(a=stub, b=palm, c=P2(c0), R=25 * S, plain=True))
    if h.sleeve:
        sv = prim(pid + 'sleeve', [sl], skey, kind='sleeve')
        cuff = [(ap(34, 13), 21 * S), (ap(34, -13), 21 * S), (ap(50, 13.5), 21.8 * S), (ap(50, -13.5), 21.8 * S)]
        pts = []
        for c, r in cuff: pts += circ(P2(c), r)
        sv['cuff'] = poly_d([hull(pts)])
        prims.append(sv)

    # 엄지 두덩(중수골) + 엄지·검지 사이 물갈퀴
    t = h.dg['thumb']
    web = (h.pt((22, 64, 2)), 10 * S)
    th0 = prim(pid + 'thenar', [[(t['P'][0], t['rj'][0]), (t['P'][1], t['rj'][1]), web]], (t['P'][0][2] + t['P'][1][2]) / 2.0 + .5)
    prims.append(th0)
    links.append(dict(a=th0, b=palm, c=P2(t['P'][0]), dir=P2(sub(t['P'][1], t['P'][0])), L3=norm(sub(t['P'][1], t['P'][0])), r=t['rj'][0], k0=.3, kr=1.45))

    def segs(d, first, base):
        prev = base; name = d['name']
        for i in range(first, 3):
            a, b = d['P'][i], d['P'][i + 1]; m = lerp(a, b, .5)
            sg = prim(pid + name + str(i), [[(a, d['rj'][i]), (m, d['rm'][i])], [(m, d['rm'][i]), (b, d['rj'][i + 1])]], (a[2] + b[2]) / 2.0)
            sg['dig'] = d; sg['i'] = i
            prims.append(sg)
            lk = dict(a=sg, b=prev, c=P2(a), dir=P2(sub(b, a)), L3=norm(sub(b, a)), r=d['rj'][i])
            if prev is palm: lk.update(k0=.3, kr=1.6)
            elif i > 0: lk.update(dirb=P2(sub(d['P'][i - 1], a)), Lb=norm(sub(d['P'][i - 1], a)))
            links.append(lk); prev = sg
            # 손톱(끝 마디)
            if i == 2:
                nd = nail_path(d, name == 'thumb')
                if nd: sg['deco'].append('<path d="%s" fill="%s" stroke="%s" stroke-width="1.1" stroke-opacity=".6"/>' % (nd, NAIL, LINE))
        # 마디 주름: 등 쪽(PIP 두 줄 · DIP 한 줄) / 살 쪽(한 줄씩)
        for j in (1, 2):
            if name == 'thumb' and j == 1: continue
            ua = unit(add(d['U'][j - 1], d['U'][j])); na = unit(add(d['N'][j - 1], d['N'][j])); r = d['rj'][j]
            bend = d['ang'][j + 1] if name != 'thumb' else d['ang'][4]
            host = [p for p in prims if p.get('dig') is d and p['i'] in (j - 1, j)]
            host = max(host, key=lambda p: p['key']) if host else None
            if not host: continue
            dors = mul(na, -1.0)
            offs = (-.2 * r, .22 * r) if (j == 1 or name == 'thumb') else (0.0,)
            if bend < 80:
                for o in offs:
                    pts = surf_arc(d['P'][j], ua, dors, d['W'], r * 1.0, off=o, bow=.16 * r, span=46)
                    if len(pts) >= 4: host['deco'].append('<path d="%s" fill="none" stroke="%s" stroke-width="1.2" stroke-linecap="round" opacity=".8"/>' % (smooth_open(pts), CREASE))
            if bend < 62:
                pts = surf_arc(d['P'][j], ua, na, d['W'], r * 1.0, off=0.0, bow=-.1 * r, span=54)
                if len(pts) >= 4: host['deco'].append('<path d="%s" fill="none" stroke="%s" stroke-width="1.3" stroke-linecap="round" opacity=".85"/>' % (smooth_open(pts), CREASE))

    segs(t, 1, th0)
    for n in FINGERS:
        segs(h.dg[n], 0, palm)

    # 손바닥 쪽이 보이면 손금, 손등 쪽이 보이면 MCP 마디 표시
    if nz > .22:
        op = min(1.0, (nz - .12) * 1.5)
        for ln in PALM_LINES:
            pts = [P2(h.pt((x, y, 11))) for (x, y) in ln]
            palm['deco'].append('<path d="%s" fill="none" stroke="%s" stroke-width="1.5" stroke-linecap="round" opacity="%.2f"/>' % (smooth_open(pts), CREASE, .75 * op))
    elif nz < -.22:
        op = min(1.0, (-nz - .12) * 1.5)
        for n in FINGERS:
            m = FDEF[n]['mcp']
            pts = [P2(h.pt((m[0] + dx, m[1] + dy, m[2] - 10))) for (dx, dy) in ((-7, 1), (-3.5, 5), (3.5, 5), (7, 1))]
            palm['deco'].append('<path d="%s" fill="none" stroke="%s" stroke-width="1.4" stroke-linecap="round" opacity="%.2f"/>' % (smooth_open(pts), CREASE, .8 * op))


def render(pid, hands, obj_svg='', obj_mask='', vb=(-200, -100, 400, 400), extra_front=''):
    """손(들) + 물체를 깊이 순서로 칠한 SVG 를 돌려준다. 물체는 z = 0 판에 있다고 본다."""
    prims = []; links = []
    for k, h in enumerate(hands): build_hand(h, '%s%d' % (pid, k), prims, links)
    for i, p in enumerate(prims): p['id'] = i
    order = sorted(prims + [dict(kind='obj', key=0.0, id=-1)], key=lambda p: p['key'])
    pos = dict((p['id'], n) for n, p in enumerate(order)); objpos = pos[-1]
    defs = ['<filter id="%ssoft" x="-30%%" y="-30%%" width="160%%" height="160%%"><feGaussianBlur stdDeviation="1.4"/></filter>' % pid]
    if obj_mask:
        defs.append('<mask id="%som" maskUnits="userSpaceOnUse" x="%s" y="%s" width="%s" height="%s"><rect x="%s" y="%s" width="%s" height="%s" fill="#fff"/>%s</mask>'
                    % ((pid,) + tuple(f1(v) for v in vb) + tuple(f1(v) for v in vb) + (obj_mask,)))
    body = []

    def content(p):
        """조각의 속(그늘 바탕 + 빛 받는 면). 외곽선 없이"""
        dx, dy = LIGHT[0] * p['r'] * .42, LIGHT[1] * p['r'] * .42
        return ('<path d="%s" fill="%s"/><g clip-path="url(#%sc%d)"><path d="%s" transform="translate(%s %s)" fill="%s" filter="url(#%ssoft)"/></g>'
                % (p['d'], SHADE, pid, p['id'], p['d'], f1(dx), f1(dy), SKIN, pid))

    drawn = set(); nj = 0
    for p in order:
        if p['kind'] == 'obj':
            body.append('<g class="hp-obj">' + obj_svg + '</g>'); continue
        defs.append('<clipPath id="%sc%d"><path d="%s"/></clipPath>' % (pid, p['id'], p['d']))
        if p['kind'] == 'sleeve':
            body.append('<path d="%s" fill="#ffffff" stroke="#c9cdec" stroke-width="3" stroke-linejoin="round"/><g clip-path="url(#%sc%d)"><path d="%s" fill="#e0e3f3"/></g>'
                        % (p['d'], pid, p['id'], p['cuff']))
            drawn.add(p['id']); continue
        dx, dy = LIGHT[0] * p['r'] * .42, LIGHT[1] * p['r'] * .42
        body.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%s" paint-order="stroke" stroke-linejoin="round"/>' % (p['d'], SHADE, LINE, f1(LW * 2)))
        body.append('<g clip-path="url(#%sc%d)"><path d="%s" transform="translate(%s %s)" fill="%s" filter="url(#%ssoft)"/></g>' % (pid, p['id'], p['d'], f1(dx), f1(dy), SKIN, pid))
        drawn.add(p['id'])
        # 이어진 조각과의 이음매 지우기(뒤 조각의 속을 관절 둘레에만 다시 칠한다)
        for lk in links:
            if lk['a'] is p: other = lk['b']
            elif lk['b'] is p: other = lk['a']
            else: continue
            if other['id'] not in drawn: continue
            if lk.get('plain'):
                c = lk['c']; R = lk['R']
            else:
                # 앞 조각이 관절에서 뻗는 방향(손바닥 이음매는 늘 손가락 방향) — 그 반대쪽 반원(뿌리 마감선)만 지운다
                if 'k0' in lk or lk['a'] is p or 'dirb' not in lk: d2, L3 = lk['dir'], lk['L3']
                else: d2, L3 = lk['dirb'], lk['Lb']
                l2 = math.hypot(d2[0], d2[1]); f = l2 / (L3 or 1.0)
                if f < .3 or l2 < 1e-6: continue
                ux, uy = d2[0] / l2, d2[1] / l2
                k0 = lk.get('k0', .5); kr = lk.get('kr', 1.0)
                sc = min(1.0, f * 1.6)
                c = (lk['c'][0] - ux * lk['r'] * k0 * sc, lk['c'][1] - uy * lk['r'] * k0 * sc)
                R = (lk['r'] * kr + (LW + .6 if kr == 1.0 else 0)) * sc
            nj += 1
            defs.append('<clipPath id="%sj%d"><circle cx="%s" cy="%s" r="%s"/></clipPath>' % (pid, nj, f1(c[0]), f1(c[1]), f1(R)))
            between = min(pos[p['id']], pos[other['id']]) < objpos < max(pos[p['id']], pos[other['id']])
            mk = ' mask="url(#%som)"' % pid if (between and obj_mask) else ''
            body.append('<g clip-path="url(#%sj%d)"%s>%s</g>' % (pid, nj, mk, content(other)))
        if p['deco']:
            body.append('<g clip-path="url(#%sc%d)">%s</g>' % (pid, p['id'], ''.join(p['deco'])))
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="%s" role="img"><defs>%s</defs>%s%s</svg>'
            % (' '.join(f1(v) for v in vb), ''.join(defs), ''.join(body), extra_front))


if __name__ == '__main__':
    import json
    print(json.dumps(ratio_table(), ensure_ascii=False, indent=1))
