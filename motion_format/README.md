# motion_format — 모션그래픽 공통 엔진 + 파트별 장면

`motion_sampling`(① 채수 시안)을 「공통 엔진 + 장면 파일」로 나눈 판. 동작·모양은 시안과 같다.
`index.html` 을 그대로 열면 된다(file://, 빌드 없음).

```
index.html              셸(위 띠·진행 막대·무대 SVG 바탕·자막 자리·보기 자리·시연 보기/처음부터)
css/engine.css          공통 스타일      css/scenes/<장면>.css   장면 고유 스타일
js/engine.js            공통 엔진        js/scenes/<장면>.js     장면(그림·상태·단계)
_qa/compare.py          원본 대 새 판 비교(Playwright)
```

지금 등록된 장면(파트): `intro` 0 시작 · `home` 1 준비물 · `travel` 2 이동 · `waiting` 3 번호표·대기 ·
`sampling` 4 물 받기 · `reagent` 5 시약 넣기 · `oral` 6 실기 구성평가(책의 출제 두 가지만 — 장치 8칸 연결 순서 · 가스별 흡수액/바이패스액 4칸씩 2장, 모두 아래 판의 항목을 끌어 칸에 순서대로 놓기 · 용어·값은 책(Win-Q 환경기능사 실기 대기시료측정) 기준, 그림 파일 없이 코드로만) ·
`sulfuric` 7 황산 넣기(맑은 층 100 mL 확인 → 황산 2 mL → 침전 용해 → 200 mL 분취) ·
`titration` 8 적정(뷰렛 세척 2회 → 깔때기로 채우기 → 메니스커스 0.0 mL·공기방울 빼기 → 황색까지 → 전분 1 mL 청색 → 한 방울씩 무색 종말점 → 눈금 5.00 mL) ·
`report` 9 보고서(적정량 a 기록 → f·V₁·V₂ → 시약 보정 R → 식 대입 5.03 mg/L → 현장 기록 → 확인 도장).
그림 목록과 규칙은 [`ASSETS.md`](ASSETS.md)(기계용 `img/assets_manifest.json`), 지난 판 장면은 `_archive/scenes/`.

주소: `?step=D1d` 그 단계부터 · `?demo` 시연 보기 켠 채 시작 · `?scene=<id>` 장면 고르기(검사용 바로 가기) ·
`?run=4,5,7` 파트 번호 순서로 진행 · `?unlock` 첫 연습 잠금 풀기(검사·녹화용). 주소가 없으면 시작 화면(intro).
`?step=` 만 있으면 처음 등록된 장면(채수)의 그 단계.

## 말소리 · 효과음 · 빠르기 (`js/sound.js`) · 그리기 가볍게 (`js/fast.js`)

- 단추 3개(말소리 · 효과음 · 1/1.5/2배속, 기본 1.5배) — 넓은 화면은 위 띠, 820px 이하는 아래 도구 줄. `localStorage['lab2d_sound']` 에 저장.
- 주소 `?speed=1`(원래 속도) · `?mute`(소리 끔)는 그때만 적용(검사·녹화용).
- 말소리: 기기의 한국어 음성(speechSynthesis)이 자막을 읽고, 다 읽은 뒤 다음으로 넘어간다. 음성이 없으면 단추를 숨기고 자막만.
  안드로이드 앱 안 화면(WebView)은 이 기능이 없어 말소리가 나오지 않는다 — 앱에 넣으려면 네이티브 TTS 연결이 따로 필요하다.
- 효과음: 파일 없이 Web Audio 로 만든다. 동작(tween 키) → 소리 표는 `sound.js` 의 `BASE`·`MAP`. 물소리는 장면의 `flow()` (0–1).
- 엔진: 빠르기는 tween · wait · later · render(dt) 에 함께 곱한다. 자막 읽을 틈은 글자 수만큼 남긴다.
- 끊김: 값이 그대로면 SVG 에 다시 적지 않음(`fast.js`) · 보기를 기다릴 때 다가가는 움직임은 viewBox 대신 화면 확대 · 글자는 geometricPrecision.

## 시작 화면 · 박스 메뉴 · 진행 순서 (`js/menu.js` · `css/menu.css`, 확정 시안 menu_mockups B)

- 시작 화면(intro): 제목·방법·출처(문구는 `intro.js` 의 `SRC` 한 곳) 아래에 단추 3개 —
  「전체 진행(1–9)」 `?run=1,…,9` · 「실험 진행(4–9)」 `?run=4,…,9` · 「골라서 진행」 박스 메뉴(2×3, 파트 4–9).
- 박스 메뉴: 박스를 누르면 그 파트만(`?run=n`), 체크 뒤 아래 띠 「고른 것 진행(n개)」 · 「전체 선택」 · 「실험 진행(4–9)」. Esc · 「← 처음으로」로 닫음.
  장면이 등록되지 않은 파트는 박스가 꺼지고 부제가 「준비 중」. 높이가 모자라면 그림 축소 → 부제 숨김(scale 쓰지 않음).
- 진행 순서(큐): 장면이 끝나면 「다음」 단추가 큐의 다음 파트 장면으로(주소 유지), 큐 마지막이면 「처음으로」. 등록 안 된 파트는 건너뜀.
  시연 보기(`?demo`) 중이면 끝 화면 2.5초 뒤 저절로 이어짐(demo 유지). 파트 번호 ↔ 장면은 장면의 `part` 필드로 찾는다.
- 첫 한 번은 순서대로: `localStorage['lab2d_practice_done']` 가 없으면 「실험 진행」「골라서 진행」이 꺼지고 「전체 진행을 한 번 마치면 열려요」.
  파트 3(번호표·대기)이 끝나면 저장. `?unlock` 이면 바로 열림.
- 엔진과의 연결 고리는 `window.MGFlow`(`pick` 처음 장면 · `boot` 시작 화면 세우기 · `after` 끝난 뒤 「다음」 결정) 하나. 단계 번호 목차는 없앰.
- 검사: `_qa/verify_menu.py`(`verify_toc.py` 는 목차가 없어져 쓰지 않음).
  파트 7 검사는 `_qa/verify_sulfuric.py` — `--section=sizes|steps|links|mobile|flow` 로 나눠 돌린다(시연 완주가 해상도마다 ~80초).
  파트 8 검사는 `_qa/verify_titration.py` — 같은 구획에 `--sizes=1440x900` · `--only-steps=T01,T02` 로 나눠 돌릴 수 있다(8단계 시연 완주가 해상도마다 ~125초).
  **9 보고서 검사는 `_qa/verify_report.py`** — `--section=sizes|steps|links|mobile|flow|all`, 캡처는 `_qa/shots_report.py`.
  `--section=links` 는 `?run=9` · `?run=8,9` · `?run=4,5,6,7,8,9` · `?run=1,2,3,4,5,6,7,8,9` 큐 연결과 8번 끝 「⑤ 보고서」 단추를 본다.
  `--section=mobile` 은 1~9번을 390×844 로 열어 무스크롤·보기 줄바꿈을 본다.
  **6 실기 구성평가 글자 점검**: `_qa/probe_oral_text.py [기준px] ["1280,폰 세로"]`(화면 5종에서 카드 글자 크기·가려짐·보기 줄수) · `_qa/shot_oral.py phone|desk O01 …`(사람 눈 확인용 사진) · `_qa/verify_oral_demo.py`(시연 완주·오류·넘침).
  **6 구성평가 끌어놓기**: 연결 순서(O01)·암모니아/염화수소(O06)·황산화물/황화수소(O07)는 보기 대신 아래 판의 항목 칩을 끌어 위 카드의 칸에 순서대로 놓는다(짧게 눌러도 지금 칸에 놓임). 엔진의 `step.tray(box, trayApi)` 확장을 쓴다 — 장면이 아래 띠를 직접 그리고 `trayApi.bad/info/ok/done` 으로 알린다(시연 보기는 `step.demoTray`). 검사 `_qa/verify_oral_drag.py` · 기존 `_qa/verify_oral.py`(끌어놓기 단계는 칩을 눌러 처리).
  **파일 하나짜리 HTML**: `python tools/build_single_html.py` → `../dist/env-craftsman-motion.html`(오프라인 더블클릭, 그림은 data URI 로 안에 넣고 화면에 나타날 때 바꿔 침, 글꼴만 구글 주소).
  카드 안 글자는 18단위 이상만 둔다(폰 폭 390px 에서 배율 ≈0.59 → 약 10px). 폰에서 보기 띠가 접히면 무대 높이가 줄어 카메라가 어긋나므로 `oral.js` 도 `report.js` 처럼 무대 크기를 감시해 다시 맞춘다.
점검: `window.__mg.state()` → `step,id,miss,busy` + 장면의 `inspect()` 값. `__mg.steps()` 단계 id 목록.

## 알려진 문제

- (해결됨 2026-12-01) 폭 390px(휴대폰 세로)에서 1~5번 장면의 보기 3개가 24px 폭으로 눌려 한 글자씩 세로로 쌓이고
  아래 띠가 화면을 넘치던 문제 — 「≤820px 이면 아래 띠를 두 줄로 접고 보기를 세로로 쌓는」 규칙을 `css/scenes/oral.css` 에서
  `css/engine.css` 공통으로 옮겨 1~7번 모두 무스크롤·정상 줄바꿈이 된다(`_qa/verify_sulfuric.py --section=mobile` 로 확인).
  데스크톱·태블릿(>820px) 레이아웃은 그대로다.
- (해결됨 2026-12-02) 휴대폰 세로(390×844·360×740)에서 시작 화면이 깨지던 두 가지 — 제목 「환경기능사 실기 시험방법」이
  두 줄로 접히고, 진행 단추 3개(고정 236px ×3 = 736px)가 화면(390px) 밖으로 나가 가운데 것만 보이던 문제.
  `css/menu.css` 의 ≤820px 규칙에서 제목을 `clamp(20px, 8vw, 34px)` + `nowrap`(폭에 맞춰 한 줄), 단추 격자를
  `repeat(3, minmax(0, 1fr))`(화면 폭을 셋이 나눠 갖음)으로 바꿔 셋 다 화면 안에 들어온다. 부제는 설명·범위 두 조각으로 나눠
  (`.m-rg: 1–9`) 좁은 폭에서는 범위만 다음 줄로 내린다. 박스 메뉴도 휴대폰에서는 2열×3행으로 넓혀 이름이 한 글자씩 쌓이지 않고,
  메뉴가 열린 동안 아래 띠 단추(전체 선택·실험 진행·고른 것 진행)는 두 줄로 놀인다. 데스크톱(>820px)은 그대로다.
  `_qa/verify_menu.py` 에 390×844·360×740 을 넣고 「제목 한 줄 · 단추 3개 화면 안」을 검사한다.
- (해결됨 2026-12-02) `_qa/verify_menu.py`·`_qa/verify_intro.py` 가 윈도우 `LOCALAPPDATA` 의 크로미움 exe 만 찾아
  리눅스·맥에서 열리지 않던 문제 — `launch(p)` 로 번들 크로미움으로 돌려준다. `_qa/verify_report.py` 의 휴대폰 보기 검사도
  6번 끌어놓기 단계(보기 대신 칩)에서 실패하던 것을 `verify_sulfuric.py` 와 같은 예외로 맞췄다.
- (해결됨 2026-12-01) 휴대폰에서 9 보고서 용지가 무대의 70%만 차지하고 작게 들어가던 문제 — 아래 띠가 두 줄로 접혀
  무대 높이가 바뀌는데 엔진은 창 크기가 바뀔 때만 카메라를 다시 맞춘다(장면이 생기는 첫 단계에서 어긋난다).
  `report.js` 가 무대 크기를 `ResizeObserver` 로 보고 있다가 바뀌면 같은 카메라로 다시 맞춘다(짧은 `camTo`).
  다른 장면도 자기만의 카메라 표를 쓰면 같은 방식으로 막을 수 있다.

## 새 파트 장면을 추가하는 법

1. `js/scenes/<이름>.js` 를 하나 만든다(`sampling.js` 를 본으로). 안에서 `MG.scene({...})` 을 한 번 부른다.
2. `index.html` 끝에 `<script src="js/scenes/<이름>.js"></script>` 한 줄(엔진 뒤). 고유 스타일이 있으면 `css/scenes/<이름>.css` 한 줄.
3. `index.html?scene=<id>` 로 연다. 앞 파트의 `next.scene` 에 이 id 를 적으면 끝 화면의 「다음」 버튼이 켜진다.

엔진이 주는 도구: `MG.tween(obj, key, to, 초, ease)` · `MG.wait(ms)` · `MG.until(fn)` · `MG.later(fn, ms)`(다시 시작하면 무효) ·
`MG.say(문구, 'ok'|'bad')` · `MG.camTo(이름, 초)` · `MG.ease.io/out/sb/back` · `MG.el(id)`

## MG.scene 에 넘기는 장면 객체

| 필드 | 뜻 |
|---|---|
| `id` · `docTitle` · `brand` · `label` | 장면 id · 문서 제목 · 위 띠 글 · SVG aria-label |
| `defs` · `svg` | 장면 고유 `<defs>` 내용 · 장면 그림(문자열). 엔진이 공통 defs 뒤와 `<g id="scene">` 에 넣는다 |
| `cams` · `home` | 카메라 이름 → 피사체 상자 `[x0,y0,x1,y1]`(자막 띠는 엔진이 비움) · 여는 화면 카메라 |
| `title` | `{x, y, h, sub}` 여는 제목 자리와 문구 |
| `done` | `{label, sub(miss), say(miss)}` 끝 화면 제목 · 부제 · 자막 |
| `next` | `{k, t, scene?}` 끝 화면의 다음 버튼(`scene` 이 등록돼 있을 때만 눌림) |
| `mount()` | 그림이 들어간 직후 한 번(고정 path 넣기, 요소 찾아 두기) |
| `fresh()` | 상태를 처음 값으로(처음부터·시작 때마다) |
| `render(dt)` | 매 프레임 상태 → 그림. viewBox·배경 시차·제목은 엔진 몫 |
| `outro()` | 끝난 뒤 정리 움직임(Promise). 없으면 `home` 카메라로만 돌아감 |
| `inspect()` | `__mg.state()` 에 합쳐질 장면 값 |
| `steps` | 단계 배열(아래) |

## 단계 객체

| 필드 | 뜻 |
|---|---|
| `id` · `name` | 단계 ID(게임 원본과 같게, `?step=` 에 씀) · 이름 |
| `cam` | 이 단계의 카메라 이름 |
| `guide` | 안내 자막(두 줄, `\n`) |
| `ch` | 보기 3개 `{t, ok:true}` / `{t, bad:'이유'}` / `{t, guard(){ return {bad} \| {info} \| null }}`. 정답 자리는 단계마다 다르게 |
| `enter()` | (선택) 카메라가 옮겨 가는 동안 할 준비 움직임(Promise) |
| `run()` | 정답을 골랐을 때의 움직임(Promise). 끝나면 다음 단계 |
| `demoWait()` | (선택) 시연 보기가 정답을 누르기 전에 기다릴 조건 |
| `setup()` | `?step=` 으로 바로 들어올 때의 시작 상태 만들기(`fresh()` 뒤에 불림, 앞 단계들이 끝난 모습) |

규칙: 오답 = 빨강 이유 자막 + 감점(`miss`) + 2.8초 뒤 안내 복귀, `info` 는 감점 없음. 문구·정답·순서는 게임 원본과 같게.
