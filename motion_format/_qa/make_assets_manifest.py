"""에셋 목록(motion_format/img/assets_manifest.json)을 다시 만든다.

    python motion_format/_qa/make_assets_manifest.py

그림 파일을 새로 넣거나 지운 뒤에 돌린다. 파일 정보(크기·픽셀·해시)와
'어디에서 쓰는지'(참조한 파일)는 이 스크립트가 다시 세고,
'무엇에 쓰는 그림인지'(용도)는 아래 PURPOSE 표에 적어 둔 것을 그대로 쓴다.
검사는 _qa/check_assets.py.
"""
import hashlib, json, pathlib, re

REPO = pathlib.Path(__file__).resolve().parents[2]      # 저장소 뿌리
OUT = REPO / 'motion_format' / 'img' / 'assets_manifest.json'
IMG_EXT = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'}

# 용도 — 사람이 읽는 설명. 새 그림을 넣으면 여기에 한 줄 적는다.
PURPOSE = {
    'motion_format/img/hands/pf_s.png': '피펫필러를 한 손으로 쥔 그림 — 엄지로 S(빨아올리기)를 누르는 자세(② 시약 넣기 · ⑦ 황산 넣기). 원본 _원본그림/pf-v10/pf-v10-S.png',
    'motion_format/img/hands/pf_e.png': '피펫필러 한 손 그립 — 엄지로 E(내보내기)를 누르는 자세(② 시약 넣기 · ⑦ 황산 넣기). 원본 _원본그림/pf-v10/pf-v10-E.png',
    'motion_format/img/hands/pf_d.png': '피펫필러 한 손 그립 — 끝방울: 검지로 옆관 끝 마개를 덮고 당기는 자세. 원본 _원본그림/pf-v10/pf-v10-drop.png',
    'motion_format/img/hands/grip2.webp': 'grip2.png 를 가볍게 바꾼 판 — 화면은 이 파일을 쓴다(크기·자리표는 png 와 같음)',
    'motion_format/img/hands/grip2_tip.webp': 'grip2_tip.png 를 가볍게 바꾼 판 — 화면은 이 파일을 쓴다(크기·자리표는 png 와 같음)',
    'motion_format/img/hands/pf_s.webp': 'pf_s.png 를 가볍게 바꾼 판 — 화면은 이 파일을 쓴다(크기·자리표는 png 와 같음)',
    'motion_format/img/hands/pf_e.webp': 'pf_e.png 를 가볍게 바꾼 판 — 화면은 이 파일을 쓴다(크기·자리표는 png 와 같음)',
    'motion_format/img/hands/pf_d.webp': 'pf_d.png 를 가볍게 바꾼 판 — 화면은 이 파일을 쓴다(크기·자리표는 png 와 같음)',
    'motion_format/img/hands/hand_grip.webp': 'hand_grip.png 를 가볍게 바꾼 판 — 화면은 이 파일을 쓴다(크기·자리표는 png 와 같음)',
    'motion_format/img/hands/hand_cock.webp': 'hand_cock.png 를 가볍게 바꾼 판 — 화면은 이 파일을 쓴다(크기·자리표는 png 와 같음)',
    'motion_format/img/hands/pf_poses.json': 'pf_s·pf_e·pf_d 그림마다 결속부(필러 줄기)와 고무구의 자리(cx·cy·r) — 화면에 놓을 때 쓴다',
    'motion_format/img/hands/hand_grip.png': '무엇이든 감싸 쥐는 오른손(흰 가운 소매·5손가락·도구 없음) — ⑦ 메스실린더를 쥔 손 · ⑦ BOD병을 양손으로 쥘 때(회전·200 mL 취하기) · ⑧ 전분 점적병을 쥔 손. 원본 _원본그림/손-v2/hand-grip.png',
    'motion_format/img/hands/hand_cock.png': '엄지·검지 끝으로 집는 손(흰 가운 소매) — ⑧ 뷰렛 코크 손잡이를 돌린다. 원본 _원본그림/손-v2/hand-cock.png',
    'motion_format/img/hands/hand_poses.json': 'hand_grip·hand_cock 그림마다 쥐는 자리(손가락이 감싸는 축 · 엄지와 검지 사이)의 자리(ax·ay) — 화면에 놓을 때 쓴다',
    'motion_format/img/hands/grip2.png': '오른손 하나가 필러를 감싸 쥐고 피펫까지 든 그림(② 시약 넣기에서 실제 사용). 원본 _원본그림/피펫잡은손_v2.png',
    'motion_format/img/hands/grip2_tip.png': '끝방울 단계에서 검지가 옆관 마개를 덮은 모습만 따로 잘라 낸 그림',
    'motion_format/img/hands/hand_base.png': '코드 SVG 손을 만들 때 쓰려고 잘라 낸 손 그림(지금 손은 코드로 그린다 · 미사용)',
    'motion_format/img/hands/hand_index.png': '위와 같은 목적의 검지 판(미사용)',
    'motion_format/img/hands/hand_thumbD.png': '위와 같은 목적의 엄지 판(미사용)',
    'motion_format/img/hands/hand_thumbP.png': '위와 같은 목적의 엄지 판(미사용)',
    'motion_format/img/hands/left_hold.png': '왼손으로 병을 잡는 그림(초기 손 시안 · 미사용)',
    'motion_format/img/hands/left_hold@2x.png': '왼손으로 병을 잡는 그림 2배 판(미사용)',
    'motion_format/img/hands/right_grip.png': '오른손 그립 그림(초기 시안 · 미사용)',
    'motion_format/img/hands/right_grip@2x.png': '오른손 그립 그림 2배 판(미사용)',
    'motion_format/img/hands/hands.json': '초기 손 시안(left_hold·right_grip)의 자리표(미사용)',
    'motion_format/img/hands/pose_s.png': '제미나이 손을 벡터로 옮기기 전 시안 그림(미사용)',
    'motion_format/img/hands/pose_e.png': '위와 같은 시안(미사용)',
    'motion_format/img/hands/pose_d.png': '위와 같은 시안(미사용)',
    'motion_format/img/hands/poses3.json': 'pose_s·e·d 시안의 자리표(미사용)',
    'motion_format/img/hands/_check.png': '손 자르기 결과를 한 장에 늘어놓은 확인 그림(작업용 · 미사용)',
    'motion_format/img/hands/_tools/_rig_check.png': '손 관절 층을 확인하려고 만든 그림(작업용 · 미사용)',
    'motion_format/img/hands/_tools/_probe/_src_copy.png': '자르기 실험용 원본 복사본',
    '_원본그림/피펫잡은손.png': '피펫 잡은 손 사진 원본 1차',
    '_원본그림/피펫잡은손_v2.png': '피펫 잡은 손 사진 원본 2차 — img/hands/grip2.png 의 원본',
    '_원본그림/pf-v10/pf-v10-S.png': '피펫필러 S 자세 사진 원본',
    '_원본그림/pf-v10/pf-v10-E.png': '피펫필러 E 자세 사진 원본',
    '_원본그림/pf-v10/pf-v10-drop.png': '피펫필러 끝방울 자세 사진 원본',
    '_원본그림/손-v2/hand-grip.png': '쥐는 손 그림 원본(흰 바탕 · 소매 포함) — img/hands/hand_grip.png 의 원본',
    '_원본그림/손-v2/hand-cock.png': '집는 손 그림 원본(흰 바탕 · 소매 포함 · 붉은 코크 없음) — img/hands/hand_cock.png 의 원본',
}

# 지금 화면이 실제로 쓰는 그림 — 사람이 정한다(코드가 이름을 조립해 참조하는 경우가 있어 글자 검색만으로는 알 수 없다)
ACTIVE = {
    'motion_format/img/hands/grip2.webp': ['part5'],
    'motion_format/img/hands/grip2_tip.webp': ['part5'],
    'motion_format/img/hands/pf_s.webp': ['part5', 'part7'],
    'motion_format/img/hands/pf_e.webp': ['part5', 'part7'],
    'motion_format/img/hands/pf_d.webp': ['part5'],
    'motion_format/img/hands/pf_poses.json': ['part5'],
    'motion_format/img/hands/hand_grip.webp': ['part7', 'part8'],
    'motion_format/img/hands/hand_cock.webp': ['part8'],
    'motion_format/img/hands/hand_poses.json': ['part7', 'part8'],
}

# 화면은 webp 판을 쓰고, 이 png 들은 다시 자르거나 고칠 때의 원본으로 남긴다
WEBP_SRC = {'motion_format/img/hands/%s.png' % n for n in ('grip2', 'grip2_tip', 'pf_s', 'pf_e', 'pf_d', 'hand_grip', 'hand_cock')}

FOLDER_RULE = [
    ('motion_format/img/hands/_tools/_probe/', 'probe', '그림 자르기 실험 산출물(런타임 아님)'),
    ('motion_format/img/hands/_tools/', 'tool_asset', '자르기·확인 스크립트가 쓰는 작업 그림'),
    ('motion_format/img/hands/', 'active', '손·도구 그림(런타임 후보)'),
    ('motion_format/_qa/', 'qa_capture', '검사 스크립트가 남긴 확인 캡처'),
    ('menu_mockups/', 'mockup', '목차 화면 시안과 그 캡처'),
    ('hand3d/out/', 'experiment', '3D 손 실험 렌더'),
    ('_원본그림/', 'original', '사진 원본 — 고치지 않는다'),
    ('motion_sampling/', 'original_scene', '① 채수 원본 장면(옛 판)'),
]

TEXT_EXT = {'.js', '.css', '.html', '.py', '.json', '.md'}
# 화면이 실제로 읽는 파일(런타임)과, 만들 때만 쓰는 도구를 나눠 센다
RUNTIME_EXT = {'.js', '.css', '.html'}


def status_of(rel):
    for pre, st, _ in FOLDER_RULE:
        if rel.startswith(pre):
            return st
    return 'unused'


def refs_of(rel, files, cache):
    name = pathlib.Path(rel).name
    hits = []
    for t in files:
        if t == rel:
            continue
        body = cache.get(t)
        if body is None:
            try:
                body = (REPO / t).read_text(encoding='utf-8', errors='ignore')
            except Exception:
                body = ''
            cache[t] = body
        if name in body:
            hits.append(t)
    return hits


def dims(p):
    try:
        from PIL import Image
        with Image.open(p) as im:
            return im.width, im.height
    except Exception:
        return None, None


def main():
    images = []
    texts = [str(p.relative_to(REPO)) for p in REPO.rglob('*')
             if p.is_file() and p.suffix.lower() in TEXT_EXT and '.git' not in p.parts
             and p.stat().st_size < 400000 and p.name not in ('make_assets_manifest.py', 'check_assets.py', 'assets_manifest.json')]
    # 런타임: index.html 이 싣는 js·css
    runtime = [t for t in texts if t.startswith('motion_format/js/') or t.startswith('motion_format/css/') or t == 'motion_format/index.html']
    cache = {}
    for p in sorted(REPO.rglob('*')):
        if not p.is_file() or p.suffix.lower() not in IMG_EXT or '.git' in p.parts:
            continue
        rel = str(p.relative_to(REPO))
        if rel == 'motion_format/img/assets_manifest.json':
            continue
        w, h = dims(p)
        used = refs_of(rel, runtime, cache)
        tools = refs_of(rel, [t for t in texts if t not in runtime], cache)
        st = 'active' if rel in ACTIVE else status_of(rel)
        if st == 'active' and rel not in ACTIVE and (not used or rel in WEBP_SRC):
            st = 'unused'
        images.append({
            'path': rel,
            'format': p.suffix.lower().lstrip('.'),
            'bytes': p.stat().st_size,
            'w': w, 'h': h,
            'md5': hashlib.md5(p.read_bytes()).hexdigest()[:12],
            'status': st,
            'purpose': PURPOSE.get(rel, FOLDER_RULE_PURPOSE(rel)),
            'used_by': ACTIVE.get(rel, used),
            'used_by_tools': [t for t in tools if t not in used],
        })

    parts = [
        {'part': 0, 'name': '시작 화면', 'scene': 'motion_format/js/scenes/intro.js', 'style': 'motion_format/css/menu.css', 'images': [], 'note': '문구 표(MG.src)만 · 그림 없음'},
        {'part': 1, 'name': '준비물', 'scene': 'motion_format/js/scenes/home.js', 'style': 'motion_format/css/engine.css', 'images': [], 'note': '가방·물건 5종은 코드 SVG'},
        {'part': 2, 'name': '이동', 'scene': 'motion_format/js/scenes/travel.js', 'style': 'motion_format/css/engine.css', 'images': [], 'note': '집·버스·학교는 코드 SVG'},
        {'part': 3, 'name': '번호표·대기', 'scene': 'motion_format/js/scenes/waiting.js', 'style': 'motion_format/css/engine.css', 'images': [], 'note': '사람·비번호·등번호는 코드 SVG'},
        {'part': 4, 'name': '물 받기', 'scene': 'motion_format/js/scenes/sampling.js', 'style': 'motion_format/css/scenes/sampling.css', 'images': [], 'note': '사이펀·BOD병·손은 코드 SVG'},
        {'part': 5, 'name': '시약 넣기', 'scene': 'motion_format/js/scenes/reagent.js', 'style': 'motion_format/css/scenes/reagent.css',
         'images': ['motion_format/img/hands/grip2.webp', 'motion_format/img/hands/grip2_tip.webp',
                    'motion_format/img/hands/pf_s.webp', 'motion_format/img/hands/pf_e.webp',
                    'motion_format/img/hands/pf_d.webp', 'motion_format/img/hands/pf_poses.json'],
         'note': '손에 든 필러는 grip2 그림, 피펫·병·꽂이는 코드 SVG'},
        {'part': 6, 'name': '실기 구성평가', 'scene': 'motion_format/js/scenes/oral.js', 'style': 'motion_format/css/scenes/oral.css', 'images': [], 'note': '면접관·테이블·원리 카드 전부 코드 SVG(그림 파일 0개)'},
        {'part': 7, 'name': '황산 넣기', 'scene': 'motion_format/js/scenes/sulfuric.js', 'style': 'motion_format/css/scenes/sulfuric.css',
         'images': ['motion_format/img/hands/pf_s.webp', 'motion_format/img/hands/pf_e.webp',
                    'motion_format/img/hands/hand_grip.webp', 'motion_format/img/hands/hand_poses.json'],
         'note': '황산병·BOD병·메스실린더·삼각플라스크는 코드 SVG, 필러를 쥔 손은 pf_s·pf_e, 실린더를 쥔 손과 BOD병을 쥔 두 손은 hand_grip'},
        {'part': 8, 'name': '적정', 'scene': 'motion_format/js/scenes/titration.js', 'style': 'motion_format/css/scenes/titration.css',
         'images': ['motion_format/img/hands/hand_cock.webp', 'motion_format/img/hands/hand_grip.webp',
                    'motion_format/img/hands/hand_poses.json'],
         'note': '뷰렛·코크·삼각플라스크·전분 점적병은 코드 SVG, 코크를 집는 손은 hand_cock, 점적병을 쥔 손은 hand_grip'},
        {'part': 9, 'name': '보고서', 'scene': 'motion_format/js/scenes/report.js', 'style': 'motion_format/css/scenes/report.css', 'images': [], 'note': '보고서 용지·기록 칸·계산식·확인 도장 전부 코드 SVG(그림 파일 0개)'},
    ]

    folders = [
        {'path': 'motion_format/', 'role': '지금 쓰는 장면(엔진·장면·스타일). index.html 을 열면 실행'},
        {'path': 'motion_format/js/', 'role': 'engine.js(공통 엔진) · menu.js(시작 화면·박스 메뉴) · props.js(공통 소품) · scenes/장면'},
        {'path': 'motion_format/css/', 'role': 'engine.css · menu.css · scenes/장면별 스타일'},
        {'path': 'motion_format/img/hands/', 'role': '손 그림. _tools/ 는 자르기 스크립트, _tools/_probe/ 는 실험 산출물'},
        {'path': 'motion_format/_qa/', 'role': '헤드리스 검사 스크립트(verify_*.py)와 확인 캡처. 화면에 쓰지 않는다'},
        {'path': 'motion_format/_archive/', 'role': '지난 판 장면 파일 보관(실행되지 않음)'},
        {'path': 'motion_format/tools/', 'role': '한 번만 쓰는 점검 스크립트'},
        {'path': '_원본그림/', 'role': '손·필러 사진 원본. 자르기 스크립트의 입력 — 고치지 않는다'},
        {'path': 'hand3d/ · hand_py/ · gemini_tools/', 'role': '손 3D·벡터 실험. 화면에 쓰지 않는다'},
        {'path': 'menu_mockups/', 'role': '목차 화면 시안(a~d). 지금 메뉴(menu.js)의 원본'},
        {'path': 'motion_sampling/', 'role': '① 채수 원본 장면. 지금은 motion_format/js/scenes/sampling.js 로 옮겨짐'},
    ]

    doc = {
        'version': 2,
        'updated': '2026-12-01',
        'root': 'repo',
        'rules': {
            'vector_first': '기구·사람·글자는 코드(SVG)로 그린다. 그림 파일은 사진에서 잘라 낸 손뿐이다.',
            'new_image': '새 그림은 motion_format/img/hands/ 에 넣고 이름을 <도구>_<자세>.png 로. 넣은 뒤 make_assets_manifest.py → check_assets.py.',
            'originals': '_원본그림/ 은 사진 원본이다. 자르기 스크립트의 입력이므로 옮기거나 고치지 않는다.',
            'unused': '쓰지 않게 된 그림도 지우지 않고 status: unused 로 남긴다(다시 쓸 수 있고, 지우면 원본에서 다시 잘라야 한다).',
            'paths': '장면 코드는 index.html 기준 상대 경로(img/hands/…)를 쓴다. 이 목록의 path 는 저장소 뿌리 기준이다.',
            'qa': '검사는 _qa/verify_*.py. 그림이 늘거나 줄면 _qa/check_assets.py 가 목록과 실제 파일을 맞춘다.',
        },
        'parts': parts,
        'folders': folders,
        'images': images,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    act = [i for i in images if i['status'] == 'active']
    print('이미지 %d개 · 쓰는 중 %d · 목록 %s' % (len(images), len(act), OUT.relative_to(REPO)))
    for i in act:
        print('  active', i['path'], '←', ', '.join(i['used_by'][:3]))


def FOLDER_RULE_PURPOSE(rel):
    for pre, st, note in FOLDER_RULE:
        if rel.startswith(pre):
            if st == 'probe':
                return '그림 자르기 실험에서 나온 조각(런타임 아님)'
            if st == 'qa_capture':
                return '헤드리스 검사 확인 캡처'
            if st == 'mockup':
                return '목차 화면 시안 캡처'
            if st == 'experiment':
                return '3D 손 실험 렌더'
            if st == 'original':
                return '사진 원본'
            if st == 'tool_asset':
                return '자르기 스크립트 작업 그림'
            return note
    return '용도 미기록'


if __name__ == '__main__':
    main()
