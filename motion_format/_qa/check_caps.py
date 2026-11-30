"""reagent.js 자막(줄바꿈이 든 문자열) 줄 길이 검사 — 두 줄 · 한 줄 16자 안팎(18자 넘으면 표시). 이름 표({키})는 풀어서 센다."""
import pathlib, re
JS = (pathlib.Path(__file__).resolve().parent.parent / 'js' / 'scenes' / 'reagent.js').read_text(encoding='utf-8')
NAME = {'mn': '황산망간용액', 'second': '둘째 시약', 'bottle': '시약병', 'bod': 'BOD병', 'stopper': '마개', 'rack': '피펫꽂이', 'pip': '피펫', 'filler': '필러',
        'bulb': '고무구', 'smallBulb': '작은 구', 'mark': '표선', 'hood': '흄후드', 'A': 'A(Air)', 'S': 'S(Suction)', 'E': 'E(Evacuation)', 'acid': '황산'}
caps = re.findall(r"'((?:[^'\\]|\\.)*\\n(?:[^'\\]|\\.)*)'", JS)
worst = 0; n = 0
for c in caps:
    t = re.sub(r'\{(\w+)\}', lambda m: NAME[m.group(1)], c)
    lines = t.split('\\n'); n += 1
    L = max(len(x) for x in lines); worst = max(worst, L)
    if len(lines) != 2 or L > 18: print('★', len(lines), '줄', [len(x) for x in lines], t.replace('\\n', ' / '))
print('자막', n, '개 · 가장 긴 줄', worst, '자')
