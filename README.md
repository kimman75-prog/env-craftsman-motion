# 환경기능사 실험 모션그래픽 (lab2d_proto)

환경기능사 실기 「용존산소(DO) 측정 — 윙클러-아지드화나트륨 변법」을 2D 모션그래픽으로 익히는 시안 모음입니다.

- `motion_format/` — 공통 엔진 + 파트별 장면. `index.html` 을 브라우저로 열면 됩니다(`?scene=reagent` = ② 시약 넣기).
  - `js/engine.js` — 카메라·자막·3지선다·감점·진행 막대. 장면은 `MG.scene({...})` 한 번으로 등록합니다.
  - `js/menu.js` — 시작 화면 · 박스 메뉴 · 진행 순서(`?run=4,5,6`). 파트 이름은 여기 `NAMES` 한 곳.
  - `js/scenes/` — 파트별 장면
    - `intro.js` 0 시작 화면 · `home.js` 1 준비물 · `travel.js` 2 이동 · `waiting.js` 3 번호표·대기
    - `sampling.js` 4 물 받기(사이펀) · `reagent.js` 5 시약 넣기(피펫 + 3밸브 필러) · `oral.js` 6 구술평가(대기시료채취장치 카드 7문항)
    - `sulfuric.js` 7 황산 넣기(맑은 층 100 mL → 황산 2 mL → 침전 용해 → 시료 200 mL 분취)
    - `titration.js` 8 적정(뷰렛 0.025 N 티오황산나트륨 → 황색 적정 → 전분 1 mL 청색 → 한 방울씩 무색 종말점 → 눈금 5.0 mL)
    - `report.js` 9 보고서(적정량 a 기록 → 조건 f·V₁·V₂ → 시약 보정 R → 식 대입 5.03 mg/L → 현장 기록 → 확인 도장)
  - `img/hands/` — 손 그림과 자르기·벡터화 도구(`_tools/`). 손에 든 도구 = 한 손 그립 3장
    `pf_s.png`(엄지로 S) · `pf_e.png`(엄지로 E) · `pf_d.png`(끝방울: 검지로 E 끝 마개) — 자리표 `pf_poses.json`,
    잘라 내는 스크립트 `_tools/cut_pf_v10.py`(원본 `_원본그림/pf-v10/` → 흰 바탕 알파 컷 · 소매 살리기 · 유리 피펫 지우기).
    필러 아래 유리 피펫과 액면·메니스커스는 장면 코드가 그린다.
    **그림 목록·규칙은 [`motion_format/ASSETS.md`](motion_format/ASSETS.md)** (기계용 `img/assets_manifest.json`).
  - `_qa/` — 헤드리스 검사 스크립트와 확인 캡처. `verify_oral.py`(6 구술평가), `verify_sulfuric.py`(7 황산 넣기),
    `verify_titration.py`(8 적정 · 4해상도·오답·큐·1~8 회귀), `verify_report.py`(9 보고서 · 4해상도·오답·큐·1~8 회귀),
    `verify_all_parts.py`(1~6 회귀), `check_assets.py`(그림 목록 검사)
  - `_archive/scenes/` — 지난 판 장면 파일(실행되지 않음)
- `motion_sampling/` — ① 채수 시안(옛 판)
- `menu_mockups/` — 목차 화면 시안
- `_원본그림/` — 손·필러 참고 그림 원본 (고치지 않는다)

필러 조작: A(공기 빼기) · S(빨아올리기) · E(내보내기, S 옆 짧은 옆관) · 끝방울은 옆관 끝 마개를 검지로 덮고 당긴다.
