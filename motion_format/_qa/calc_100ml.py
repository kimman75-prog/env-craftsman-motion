"""BOD병 겉모양(props.js BOD path)을 x=1000 축 회전체로 보고, 액면에서 아래로 100 mL(전체 300 mL 의 1/3)가 되는 높이 y 를 구한다.
 - 반지름 r(y): 바닥 둥근 모서리(Q) · 몸통 110 · 어깨(C) · 목 36 · 입구 벌어짐(36→46)
 - 마개를 닫으면 목 안의 마개 다리(478~526, 반지름 33→27)가 차지한 만큼은 액이 없다 → 뺀다
 - reagent.js 는 같은 계산을 브라우저에서 한다(getPointAtLength 표본). 여기는 식으로 따로 계산한 대조값.
"""
import math

STEP = 0.1
Y0, Y1 = 479.0, 780.0
n = int(round((Y1 - Y0) / STEP))
R = [0.0] * n   # 칸 가운데 높이의 반지름

def put(x, y):
    k = int((y - Y0) / STEP)
    if 0 <= k < n: R[k] = max(R[k], x - 1000)

def seg(a, b, m=20000):
    for i in range(m + 1):
        t = i / m; put(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)

M = 200000
for i in range(M + 1):   # 바닥 모서리 Q: (1090,780) (1110,780) (1110,760)
    t = i / M; u = 1 - t
    put(u*u*1090 + 2*u*t*1110 + t*t*1110, u*u*780 + 2*u*t*780 + t*t*760)
seg((1110, 760), (1110, 612))
for i in range(M + 1):   # 어깨 C: (1110,612) (1110,560) (1040,552) (1036,520)
    t = i / M; u = 1 - t
    put(u**3*1110 + 3*u*u*t*1110 + 3*u*t*t*1040 + t**3*1036, u**3*612 + 3*u*u*t*560 + 3*u*t*t*552 + t**3*520)
seg((1036, 520), (1036, 489)); seg((1036, 489), (1046, 479))
assert min(R) > 0, '빈 칸 있음'

def plug_r(y):   # 마개 다리: M967 478 L1033 478 L1027 526 L973 526
    return 33 - 6 * (y - 478) / 48 if 478 <= y <= 526 else 0.0

def area(k, plug):
    y = Y0 + (k + .5) * STEP
    return math.pi * (R[k] ** 2 - (plug_r(y) ** 2 if plug else 0))

for name, top, plug in (('마개 닫힘(액면 479 · 마개 다리 뺌)', 479, True), ('마개 없음(액면 479)', 479, False), ('마개 다리 아래부터(액면 526)', 526, False)):
    k0 = int(round((top - Y0) / STEP))
    total = sum(area(k, plug) for k in range(k0, n)) * STEP
    acc = 0.0; k = k0
    while acc < total / 3:
        acc += area(k, plug) * STEP; k += 1
    y = Y0 + k * STEP
    k576 = int(round((576 - Y0) / STEP))
    old = sum(area(j, plug) for j in range(k0, k576)) * STEP / total * 300
    print('%s: 전체 %.0f px^3 = 300 mL (1 mL = %.0f px^3) → 위에서 100 mL 가 되는 높이 y = %.1f (높이로는 위에서 %.1f %%) · 옛 선 y=576 까지는 %.1f mL'
          % (name, total, total / 300, y, (y - top) / (780 - top) * 100, old))
