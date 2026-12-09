# 그림(에셋) 정리표 — 환경기능사 실기 모션그래픽

이 저장소의 그림은 **거의 다 코드(SVG)** 다. 사진에서 잘라 낸 파일은 **손 그림 5장 + 자리표 1개**, 그리고 AI로 그려 잘라 낸 **손 그림 2장 + 자리표 1개**뿐이고,
그 5장은 ② 시약 넣기(`js/scenes/reagent.js`)와 ⑦ 황산 넣기(`js/scenes/sulfuric.js`)만 쓴다
(⑦은 그중 `pf_s.png` · `pf_e.png` 두 장).
1~4·6·9번 장면은 `img/` 를 전혀 읽지 않는다.
**⑦ 메스실린더를 쥔 손·BOD병을 쥔 두 손과 ⑧ 코크를 집는 손·전분 점적병을 쥔 손은 그림**(`hand_grip.png` · `hand_cock.png`)이다.

- 목록(기계용): [`motion_format/img/assets_manifest.json`](img/assets_manifest.json) — 그림 110개 전부, 크기·픽셀·해시·상태·용도·참조한 파일
- 다시 만들기: `python motion_format/_qa/make_assets_manifest.py`
- 검사: `python motion_format/_qa/check_assets.py` (목록·실제 파일·파트 표·코드 참조가 서로 맞는지)

## 1. 파트별로 무엇을 그리는가

| 파트 | 장면 파일 | 스타일 | 그림 파일 | 그리는 것 |
|---|---|---|---|---|
| 0 시작 화면 | `js/scenes/intro.js` | `css/menu.css` | 없음 | 문구 표(`MG.src`)만 |
| 1 준비물 | `js/scenes/home.js` | `css/engine.css` | 없음 | 가방·실습복·볼펜·신분증·수험표·계산기 (코드) |
| 2 이동 | `js/scenes/travel.js` | `css/engine.css` | 없음 | 집·버스 정류장·학교·걷는 사람 (코드) |
| 3 번호표·대기 | `js/scenes/waiting.js` | `css/engine.css` | 없음 | 감독위원·수험자·비번호·등번호 (코드) |
| 4 물 받기 | `js/scenes/sampling.js` | `css/scenes/sampling.css` | 없음 | 물통·사이펀·BOD병·손 (코드) |
| 5 시약 넣기 | `js/scenes/reagent.js` | `css/scenes/reagent.css` | **손 그림 5장 + `pf_poses.json`** | 손에 든 필러·피펫은 사진, 병·꽂이·글자는 코드 |
| 6 실기 구성평가 | `js/scenes/oral.js` | `css/scenes/oral.css` | 없음 | 면접관·테이블·수험자 + 대기시료채취장치 도식 카드 3장(연결 순서 · 흡수액/바이패스액 2장, 끌어놓기) (전부 코드) |
| 7 황산 넣기 | `js/scenes/sulfuric.js` | `css/scenes/sulfuric.css` | **`pf_s.png` · `pf_e.png`** (②와 같은 두 장) · **`hand_grip.png`** (실린더를 쥔 손 · BOD병을 쥔 두 손 — 뒤집을 때는 왼손이 마개를 눌러 잡는다) | 황산병·BOD병·메스실린더·삼각플라스크는 코드, 필러를 쥔 손·실린더와 BOD병·마개를 쥔 손은 그림 |
| 8 적정 | `js/scenes/titration.js` | `css/scenes/titration.css` | **`hand_cock.png`** (코크를 집는 손) · **`hand_grip.png`** (전분 점적병을 쥔 손) | 뷰렛·코크·비이커·깔때기·삼각플라스크·전분 점적병은 코드, 손 2개는 그림 |
| 9 보고서 | `js/scenes/report.js` | `css/scenes/report.css` | 없음 | 보고서 용지·기록 칸·계산식·확인 도장 (전부 코드) |

## 2. 쓰는 그림 (active · 7장 + 자리표 2개)

| 파일 | 규격 | 용도 | 원본 |
|---|---|---|---|
| `img/hands/grip2.png` | PNG 688×1045 · 847 KB | 오른손 하나가 필러를 쥐고 피펫까지 든 그림 — ② 시약 넣기의 기본 손 | `_원본그림/피펫잡은손_v2.png` |
| `img/hands/grip2_tip.png` | PNG 90×491 · 52 KB | 끝방울 단계에서 검지가 옆관 마개를 덮은 부분만 잘라 낸 그림 | 위와 같음 |
| `img/hands/pf_s.png` | PNG 926×1698 · 774 KB | 필러 한 손 그립 — 엄지로 **S**(빨아올리기) · ②·⑦ | `_원본그림/pf-v10/pf-v10-S.png` |
| `img/hands/pf_e.png` | PNG 926×1698 · 810 KB | 필러 한 손 그립 — 엄지로 **E**(내보내기) · ②·⑦ | `_원본그림/pf-v10/pf-v10-E.png` |
| `img/hands/pf_d.png` | PNG 926×1698 · 777 KB | 필러 한 손 그립 — **끝방울**(검지로 마개) | `_원본그림/pf-v10/pf-v10-drop.png` |
| `img/hands/hand_grip.png` | PNG 840×810 · 494 KB | 무엇이든 감싸 쥐는 오른손(흰 가운 소매 · 5손가락 · 도구 없음) — ⑦ 메스실린더 · ⑦ BOD병을 쥔 두 손 · ⑧ 전분 점적병 | `_원본그림/손-v2/hand-grip.png` |
| `img/hands/hand_cock.png` | PNG 806×950 · 562 KB | 엄지·검지 끝으로 집는 손(흰 가운 소매) — ⑧ 뷰렛 코크 손잡이를 돌린다 | `_원본그림/손-v2/hand-cock.png` |

> 화면은 위 7장의 **`.webp` 판**(같은 이름·같은 픽셀 크기, 합계 4.4 MB → 0.26 MB)을 읽는다. `.png` 는 원본으로 남긴다.
> 그림을 다시 자르면 webp 도 다시 만든다: `Image.open(png).save(webp, quality=88, method=6, alpha_quality=100)`

자리표 `img/hands/pf_poses.json` — 위 세 그림에서 **결속부(필러 줄기)** 와 **고무구**가 그림 안 어디에 있는지
(`w·h·cx·cy·r`). `reagent.js` 의 `POSE3` 상수가 이 값을 그대로 쓴다(그림을 바꾸면 여기 숫자도 다시 잰다).

자리표 `img/hands/hand_poses.json` — `hand_grip` · `hand_cock` 에서 **쥐는 자리**(손가락이 감싸는 축 · 엄지와 검지 사이)가
그림 안 어디에 있는지(`w·h·ax·ay`). 장면 코드는 그림을 `x = -ax, y = -ay` 에 놓고 그 자리를 기구에 맞춘다
(`sulfuric.js` `CY_AT` · `titration.js` `CK_AT` · `ST_AT`). 그림은 `_tools/cut_grip_cock.py` 가 원본에서 잘라 낸다
(흰 바탕 → 알파 · 실험복 흰 소매는 살림 · 소매 끝은 흐려서 끊음 · 자리표 다시 적기).

필러 조작 이름: **A**(공기 빼기) · **S**(빨아올리기) · **E**(내보내기) · 끝방울은 옆관 끝 마개를 검지로 덮고 당긴다.

## 3. 쓰지 않는 그림 (unused · 12장 — 지우지 않고 남긴다)

| 파일 | 무엇이었나 |
|---|---|
| `hand_base·hand_index·hand_thumbD·hand_thumbP.png` | 코드 SVG 손을 만들려고 잘라 둔 손 조각. 지금 손은 코드(`reagent.js` HAND 표)로 그린다 |
| `left_hold·left_hold@2x·right_grip·right_grip@2x.png` + `hands.json` | 첫 손 시안(왼손 병 잡기·오른손 그립)과 자리표 |
| `pose_s·pose_e·pose_d.png` + `poses3.json` | 제미나이 손을 벡터로 옮기기 전 시안 |
| `_check.png` | 손 자르기 결과를 한 장에 늘어놓은 작업 확인 그림 |

지우지 않는 이유: 원본에서 다시 잘라야 하는 수고를 되풀이하지 않으려고. 다시 쓰면 목록에서 `status` 만 `active` 로 바꾼다.

## 4. 폴더 지도

| 폴더 | 성격 | 화면에 쓰나 |
|---|---|---|
| `motion_format/` | 지금 쓰는 장면(엔진·장면·스타일). `index.html` 을 열면 실행 | ✅ |
| `motion_format/img/hands/` | 손 그림 + `_tools/`(자르기 스크립트) + `_tools/_probe/`(자르기 실험 산출물 24장) | 일부 |
| `motion_format/_qa/` | 헤드리스 검사 스크립트(`verify_*.py`)와 확인 캡처 32장 | ❌ |
| `motion_format/_archive/scenes/` | 지난 판 장면 파일(`reagent.js.*` 3개) — 실행되지 않음 | ❌ |
| `_원본그림/` | 손·필러 사진 원본 8장(pf-v10 3장 포함) + AI로 그린 손 원본 2장(`손-v2/`). **고치거나 옮기지 않는다** | ❌ (자르기 입력) |
| `hand3d/out/` | 3D 손 실험 렌더 9장 | ❌ |
| `menu_mockups/` | 목차 화면 시안 a~d 와 캡처 15장 (지금 메뉴의 원본) | ❌ |
| `motion_sampling/` | ① 채수 원본 장면(옛 판) — 지금은 `scenes/sampling.js` 로 옮김 | ❌ |

## 5. 규칙

1. **글자·기구·사람은 코드로 그린다.** 새 그림 파일은 손처럼 코드로 못 그리는 것만.
2. 새 그림은 `motion_format/img/hands/` 에 `<도구>_<자세>.png` 로 넣는다(예: `pf_a.png` · `hand_grip.png`). 코드 손을 대신하는 그림은 원본을 `_원본그림/` 에 두고 `_tools/` 의 자르기 스크립트로 만든다.
3. 넣은 뒤 → `make_assets_manifest.py` → `check_assets.py`. 목록에 용도 한 줄이 비면 검사가 실패한다.
4. 장면 코드는 `index.html` 기준 상대 경로(`img/hands/…`)를 쓴다. 목록의 `path` 는 저장소 뿌리 기준이다.
5. `_원본그림/` 은 사진 원본이다. 자르기 스크립트의 입력이므로 옮기거나 덮어쓰지 않는다.
6. 쓰지 않게 된 그림은 지우지 말고 `status: unused` 로 목록에 남긴다.
