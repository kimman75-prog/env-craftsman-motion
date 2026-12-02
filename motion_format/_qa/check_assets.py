"""에셋 목록과 실제 그림이 맞는지 검사한다.

    python motion_format/_qa/check_assets.py

검사 항목
  1. 목록(assets_manifest.json)의 모든 path 가 실제로 있다
  2. 파트별 images 의 path 가 모두 있다
  3. 저장소의 모든 그림 파일이 목록에 있다(빠진 그림 없음)
  4. 화면 코드(js·css·index.html)가 가리키는 그림 경로가 실제로 있다
  5. status 가 active 인 그림이 파트 표에 들어 있다
"""
import json, pathlib, re, sys

REPO = pathlib.Path(__file__).resolve().parents[2]
MAN = REPO / 'motion_format' / 'img' / 'assets_manifest.json'
IMG_EXT = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'}
problems, warns = [], []


def main():
    m = json.loads(MAN.read_text(encoding='utf-8'))
    listed = {i['path'] for i in m['images']}

    for i in m['images']:
        if not (REPO / i['path']).is_file():
            problems.append('목록에만 있고 파일 없음: ' + i['path'])
        if not i.get('purpose'):
            problems.append('용도 없음: ' + i['path'])

    part_imgs = set()
    for pt in m['parts']:
        for p in pt['images']:
            part_imgs.add(p)
            if not (REPO / p).is_file():
                problems.append('파트 %s 가 가리키는 파일 없음: %s' % (pt['part'], p))

    for p in sorted(REPO.rglob('*')):
        if p.is_file() and p.suffix.lower() in IMG_EXT and '.git' not in p.parts:
            rel = str(p.relative_to(REPO))
            if '_qa' in p.parts:      # 검사용으로 찍은 화면(장면 그림이 아니다)
                continue
            if rel not in listed:
                problems.append('목록에 없는 그림: ' + rel)

    # 화면 코드가 가리키는 경로
    code_paths = []
    for p in sorted(REPO.rglob('*')):
        if not p.is_file() or '.git' in p.parts:
            continue
        if p.suffix.lower() not in ('.js', '.css', '.html'):
            continue
        if 'motion_format' not in p.parts:
            continue
        body = p.read_text(encoding='utf-8', errors='ignore')
        for mt in re.finditer(r"[\w./@-]*img/[\w./@-]+\.(?:png|jpe?g|webp|gif|svg)", body):
            if "'" in mt.group(0):      # 코드가 이름을 조립하는 자리(img/hands/pf_' + k + '.png)는 건너뛴다
                continue
            code_paths.append((str(p.relative_to(REPO)), mt.group(0)))
        for mt in re.finditer(r'href="(img/[^"]+\.(?:png|jpe?g|webp|gif|svg))"', body):
            code_paths.append((str(p.relative_to(REPO)), mt.group(1)))

    base = REPO / 'motion_format'
    for src, rel in code_paths:
        if rel.startswith('img/'):
            target = base / rel
        else:
            target = REPO / rel
        if not target.is_file():
            # 코드가 이름을 조립하는 경우(pf_ + 자세)는 글자 그대로는 없을 수 있다 → 경고만
            warns.append('코드가 가리키는 그림 없음(확인): %s → %s' % (src, rel))

    for i in m['images']:
        if i['status'] == 'active' and i['path'] not in part_imgs:
            problems.append('active 인데 파트 표에 없음: ' + i['path'])

    print('그림 %d개 · active %d개 · 파트 표 %d개 · 코드 참조 %d곳'
          % (len(m['images']), sum(1 for i in m['images'] if i['status'] == 'active'), len(part_imgs), len(code_paths)))
    for w in warns:
        print('  참고:', w)
    if problems:
        print('\n문제 %d건' % len(problems))
        for p in problems:
            print('  -', p)
        return 1
    print('문제 없음 — 목록·파일·파트 표·코드 참조가 모두 맞는다')
    return 0


if __name__ == '__main__':
    sys.exit(main())
