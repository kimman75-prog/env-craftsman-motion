"""정답 자리(1~3) 17칸 배치 고르기 — 규칙이 보이지 않게.
조건: 자리별 6·6·5 · 같은 자리 3연속 없음 · 같은 자리 2연속은 1~2곳 · 순환 5칸(a b c a b) 없음 · 순환 4칸(a b c a)은 많아야 2곳
      · 번갈아(a b a b) 없음 · 7칸 이상 좌우 대칭 없음 · 같은 4칸 묶음 두 번 없음
check(s) 는 지금 배치를 같은 조건으로 검사할 때도 쓴다(verify_reagent.py).
"""
import random

def check(s):
    n = len(s); bad = []
    if sorted(s.count(v) for v in (1, 2, 3)) != [5, 6, 6]: bad.append('자리별 개수 %s' % [s.count(v) for v in (1, 2, 3)])
    if any(s[i] == s[i + 1] == s[i + 2] for i in range(n - 2)): bad.append('3연속')
    pairs = sum(s[i] == s[i + 1] for i in range(n - 1))
    if not 1 <= pairs <= 2: bad.append('2연속 %d곳' % pairs)
    cyc4 = 0
    for i in range(n - 3):
        a, b, c, d = s[i:i + 4]
        if len({a, b, c}) == 3 and d == a:
            cyc4 += 1
            if i + 4 < n and s[i + 4] == b: bad.append('순환 5칸 @%d' % i)
        if a == c and b == d and a != b: bad.append('번갈아 @%d' % i)
    if cyc4 > 2: bad.append('순환 4칸 %d곳' % cyc4)
    for i in range(n - 6):
        w = s[i:i + 7]
        if w == w[::-1]: bad.append('7칸 대칭 @%d' % i)
    if any(s[i:i + 4] == s[j:j + 4] for i in range(n - 3) for j in range(i + 1, n - 3)): bad.append('같은 4칸 묶음 두 번')
    return bad

if __name__ == '__main__':
    rnd = random.Random(20261128)
    found = []; tries = 0
    while len(found) < 8 and tries < 400000:
        tries += 1
        s = [rnd.randint(1, 3) for _ in range(17)]
        if not check(s): found.append(s)
    print('시도', tries)
    for s in found: print(s, [s.count(v) for v in (1, 2, 3)])
