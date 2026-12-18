/* 8 적정 — 뷰렛 세척 → 0.025 N 티오황산나트륨 채우기 → 메니스커스 0.00 mL → 유리 요오드 적정(청색 → 무색 종말점)
 *  - 엔진(js/engine.js)의 MG.scene({...}) 으로 등록한다. 카메라·자막·3지선다·감점은 엔진이 맡는다.
 *  - 문항 근거(원문): 수질오염공정시험기준 ES 04308.1 용존산소-적정법
 *      7.2.5 BOD병의 용액 200 mL를 정확히 취하여 황색이 될 때까지 티오황산나트륨용액으로 적정한 다음,
 *            전분용액 1 mL를 넣어 용액을 청색으로 만든다. 이후 다시 티오황산나트륨용액으로
 *            용액이 청색에서 무색이 될 때까지 적정한다.
 *      8.1  DO(mg/L) = a × f × (V₁/V₂) × 1000/(V₁ − R) × 0.2   (V₁ = 300 · V₂ = 200 · R = 2 mL → a 5.00 이면 5.03 mg/L)
 *      종말점: 한 번 무색이 되면 다시 청색이 나타나도 더 적정하지 않는다(과적정 방지).
 *  - 실기 순서(유저 지시): ① 비커를 받치고 코크를 잠근 채 0.025 N 티오황산나트륨 미량으로 1~2회 세척(코크 열어 비이커로 버림)
 *      ② 깔때기를 꽂고 코크를 잠근 채 0 눈금보다 조금 더 천천히 채우기 ③ 깔때기를 빼고 코크로 메니스커스를 0.00 mL 에(공기방울 확인)
 *      ④ 황색까지 적정 → 전분 1 mL 청색 → 한 방울씩 무색 종말점 → 눈금 5.00 mL 읽기 → DO 계산.
 *  - 톤: ⑦ 황산 넣기와 같다. 기구·글자는 코드(SVG), 손은 그림(img/hands/hand_cock.png — 코크를 집는 손 ·
 *    img/hands/hand_grip.png — 전분 점적병을 쥐는 손). 코드 벡터 손은 쓰지 않는다.
 *  - 기하: 뷰렛 50 mL 눈금(0 눈금 y=96, 50 눈금 y=418 → 1 mL = 6.44) · 삼각플라스크 바닥 y=772 · 액면 200 mL y=678.
 *    비이커(입 y=636 · 바닥 y=780) · 깔때기(입 y=-10 · 꼭지가 뷰렛 입에 들어감).
 *    수위·색은 S.bur(뷰렛 눈금, 0 위로 채우면 음수)·S.bk(비이커 mL) · S.yel · S.blue · S.clr 로만 정해진다
 *    (?step= 바로 가기도 같은 값으로 세운다).
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  var PR = window.MGP;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // ───────────────────────────── 이름 표(글자는 여기 한 곳)
  var NAME = {
    thio: '티오황산나트륨', thioSub: '0.025 N · Na₂S₂O₃',
    burette: '뷰렛', cock: '코크', flask: '삼각플라스크', starch: '전분용액',
    sample: '시료 200 mL', beaker: '비이커', funnel: '깔때기'
  };

  // ───────────────────────────── 기구 자리(여기 한 곳)
  var FLX = 560, FRIM = 556, FNECK = 604, FSH = 690, FBOT = 772, FNW = 17, FBW = 67;
  var TOP200 = 678;                                   // 시료 200 mL 액면
  var BUX = 560, BTOP = 56, LY0 = 96, PXML = (418 - 96) / 50, BTUBE = 440;
  var TIP_Y = 566;
  var STAND_X = 660;   // 막대 x — 뷰렛(560)에서 100px(사용자 3D 모델: 팔 90 mm ≈ 뷰렛 가까이)
  // 비이커(뷰렛 끝 아래) — 입 y=636 · 바닥 y=780
  var BKX = 560, BKRIM = 636, BKBOT = 780, BKW = 80;
  // 뷰렛 위 깔때기 — 입 y=-10 · 꼭지 끝 y=66(뷰렛 입 48~57 에 들어간다)
  var FNX = 560, FNRIM = -10, FNSTEM = 92;   // 꼭지 끝 y=92: 뷰렛 입(48~57)을 지나 관 속 0 눈금(y=96) 바로 위까지 꽂는다
  function lvlY(v) { return LY0 + PXML * v; }

  // ───────────────────────────── 삼각플라스크 모양
  function flaskD(cx) {
    var nw = FNW, bw = FBW, rim = FRIM, ny = FNECK, sh = FSH, bot = FBOT;
    return 'M' + (cx - nw) + ' ' + rim + ' L' + (cx - nw) + ' ' + ny +
      ' C' + (cx - nw) + ' ' + (ny + 30) + ' ' + (cx - bw) + ' ' + (sh - 40) + ' ' + (cx - bw) + ' ' + sh +
      ' L' + (cx - bw) + ' ' + (bot - 16) + ' Q' + (cx - bw) + ' ' + bot + ' ' + (cx - bw + 18) + ' ' + bot +
      ' L' + (cx + bw - 18) + ' ' + bot + ' Q' + (cx + bw) + ' ' + bot + ' ' + (cx + bw) + ' ' + (bot - 16) +
      ' L' + (cx + bw) + ' ' + sh +
      ' C' + (cx + bw) + ' ' + (sh - 40) + ' ' + (cx + nw) + ' ' + (ny + 30) + ' ' + (cx + nw) + ' ' + ny +
      ' L' + (cx + nw) + ' ' + rim + ' Z';
  }
  var FLASK = flaskD(FLX);

  // ───────────────────────────── 비이커 모양(입이 조금 넓은 원뿔)
  function beakerD(cx, rim, bot, wt, wb) {
    return 'M' + (cx - wt) + ' ' + rim + ' L' + (cx - wb) + ' ' + (bot - 8) +
      ' Q' + (cx - wb) + ' ' + bot + ' ' + (cx - wb + 10) + ' ' + bot +
      ' L' + (cx + wb - 10) + ' ' + bot + ' Q' + (cx + wb) + ' ' + bot + ' ' + (cx + wb) + ' ' + (bot - 8) +
      ' L' + (cx + wt) + ' ' + rim + ' Z';
  }
  var BEAKER = beakerD(BKX, BKRIM, BKBOT, BKW, BKW - 9);

  // ───────────────────────────── 뷰렛 그림
  function ticks() {
    var s = '', v, y, big, mid;
    for (v = 0; v <= 50; v++) {
      y = r1(lvlY(v)); big = v % 10 === 0; mid = v % 5 === 0;
      s += '<path d="M547 ' + y + ' H' + (mid ? 556 : 551) + '" stroke="' + (big ? '#4f57a8' : '#8f97cf') + '" stroke-width="' + (big ? 2.4 : 1.6) + '"/>';
      if (big) s += '<text x="540" y="' + r1(y + 5) + '" text-anchor="end" style="font-size:13px;font-weight:' + (v === 0 ? 800 : 600) + ';fill:' + (v === 0 ? '#4f57a8' : '#8a90c8') + '">' + v + '</text>';
    }
    return s;
  }
  function buretteSVG() {
    return '<path d="M547 56 L547 432 Q547 440 555 440 L565 440 Q573 440 573 432 L573 56" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="541" y="48" width="38" height="9" rx="4" fill="#eef1fb" stroke="#8f97cf" stroke-width="2.4"/>' +
      ticks() +
      '<path d="M578 486 L596 486" stroke="#c9cdec" stroke-width="2"/>' +
      // 코크(마개) 몸통 + 손잡이(코드: S.cock 으로 돈다)
      '<rect x="543" y="442" width="34" height="30" rx="5" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3"/>' +
      '<g id="tKnob"><rect x="574" y="450" width="34" height="13" rx="6" fill="#6e76c8"/>' +
      '<circle cx="606" cy="456.5" r="4" fill="#4f57a8"/></g>' +
      // 끝관
      '<path d="M551 472 L553 538 L555.5 566 L564.5 566 L567 538 L569 472 Z" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M552.5 300 L552.5 430" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/>';
  }
  // 실제 스탠드(웹 확인): 직사각 쇠 받침 판 → 뷰렛 가까이 선 막대 → 막대에 보스헤드(조임쇠 · 나사 둘) → 보스헤드에서 뻗은 뷰렛 집게(두 갈래가 관을 감싸고 옆 나사로 조임)
  function standSVG() {
    var S = STAND_X, M = '#8f97cf', F = '#c7cce6';
    return '<g id="tStand" class="pop" style="--d:.35s">' +
      // 받침 판 + 고무 발
      '<rect x="' + (S - 330) + '" y="774" width="400" height="22" rx="5" fill="#f4f5fd" stroke="#c9cdec" stroke-width="2.4"/>' +
      '<path d="M' + (S - 322) + ' 777 H' + (S + 62) + '" stroke="#dfe3f2" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>' +
      '<rect x="' + (S - 316) + '" y="796" width="30" height="7" rx="3" fill="#6f76ac"/>' +
      '<rect x="' + (S + 26) + '" y="796" width="30" height="7" rx="3" fill="#6f76ac"/>' +
      // 막대(받침에 박힘) + 받침 쪽 플랜지
      '<rect x="' + (S - 7) + '" y="40" width="14" height="736" rx="5" fill="' + F + '" stroke="' + M + '" stroke-width="2.4"/>' +
      '<path d="M' + (S - 3) + ' 48 V768" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
      '<ellipse cx="' + S + '" cy="774" rx="21" ry="6" fill="#b9bfe2" stroke="' + M + '" stroke-width="2.2"/>' +
      // 뷰렛 집게 팔(보스헤드 → 집게)
      '<rect x="584" y="64" width="' + (S - 18 - 584) + '" height="12" rx="5" fill="#5a6090" stroke="#3d4280" stroke-width="2.2"/>' +
      // 보스헤드(막대를 감싼 조임쇠) + 위·옆 조임 나사
      '<rect x="' + (S - 19) + '" y="56" width="38" height="34" rx="7" fill="#5a6090" stroke="#3d4280" stroke-width="2.4"/>' +
      '<rect x="' + (S - 5) + '" y="44" width="10" height="14" rx="3" fill="' + F + '" stroke="' + M + '" stroke-width="2"/>' +
      '<circle cx="' + S + '" cy="40" r="8" fill="#6e76c8" stroke="#4f57a8" stroke-width="2"/>' +
      '<rect x="' + (S + 18) + '" y="68" width="16" height="9" rx="3" fill="' + F + '" stroke="' + M + '" stroke-width="2"/>' +
      '<circle cx="' + (S + 38) + '" cy="72.5" r="7" fill="#6e76c8" stroke="#4f57a8" stroke-width="2"/>' +
      // 뷰렛 집게: 관 양옆 두 갈래(고무 입힘) + 잇는 몸통 + 옆 조임 나사
      '<rect x="534" y="52" width="15" height="30" rx="6" fill="#5a6090" stroke="#3d4280" stroke-width="2.2"/>' +
      '<rect x="571" y="52" width="15" height="30" rx="6" fill="#5a6090" stroke="#3d4280" stroke-width="2.2"/>' +
      '<rect x="530" y="58" width="60" height="10" rx="4" fill="#5a6090" stroke="#3d4280" stroke-width="2.2"/>' +
      '<rect x="504" y="60" width="26" height="7" rx="3" fill="#5a6090" stroke="#3d4280" stroke-width="2"/>' +
      '<circle cx="500" cy="63.5" r="7.5" fill="#6e76c8" stroke="#4f57a8" stroke-width="2"/>' +
      '</g>';
  }

  // ───────────────────────────── 그림 손 — 자리표는 img/hands/hand_poses.json
  //   hand_cock.png : 엄지·검지 끝으로 집는 손(원점 = 집는 자리) — 뷰렛 코크 손잡이를 돌린다
  //   hand_grip.png : 무엇이든 감싸 쥐는 손(원점 = 쥐는 축) — 전분 점적병 목을 쥔다(⑦ 메스실린더 손과 같은 그림)
  var HAND_COCK = { w: 806, h: 950, ax: 120, ay: 220 };
  var HAND_GRIP = { w: 860, h: 830, ax: 310, ay: 550 };
  var CK_AT = { x: 588, y: 450, s: .30, rot: -28 };     // 코크 손잡이 자리(각도는 S.cock 따라 조금씩 돈다)
  var ST_AT = { x: 2, y: -88, s: .09, rot: 0 };         // 전분 점적병 목(병 좌표계 · 원점 = 병 바닥 가운데)
  function handImg(tag, H) {
    return '<image href="img/hands/hand_' + tag + '.webp" x="' + -H.ax + '" y="' + -H.ay +
      '" width="' + H.w + '" height="' + H.h + '"/>';
  }

  // ───────────────────────────── 전분 점적병(원점 = 병 바닥 가운데) — 유리와 이름표를 나눠 그린다(손이 그 사이에 들어간다)
  function starchGlassSVG() {
    return '<rect x="-30" y="-78" width="60" height="80" rx="10" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="3"/>' +
      '<rect x="-24" y="-72" width="48" height="68" rx="7" fill="#f7f4e6" opacity=".92"/>' +
      '<rect x="-10" y="-104" width="20" height="28" rx="4" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="2.6"/>' +
      '<rect x="-16" y="-118" width="32" height="16" rx="6" fill="#8a90c8"/>' +
      '<path d="M-3 -118 L-2 -134 L2 -134 L3 -118 Z" fill="#eef1fb" stroke="#8f97cf" stroke-width="2"/>';
  }
  function starchLabelSVG() {
    return '<rect x="-22" y="-62" width="44" height="34" rx="6" fill="#fff" stroke="#c9cdec" stroke-width="2"/>' +
      '<text x="0" y="-40" text-anchor="middle" style="font-size:13px;font-weight:800;fill:#4f57a8">전분</text>' +
      '<text x="0" y="-27" text-anchor="middle" style="font-size:10px;font-weight:700;fill:#8a90c8">1 %</text>';
  }

  // ───────────────────────────── defs
  var DEFS = [
    '<linearGradient id="tGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".6"/><stop offset=".45" stop-color="#e9ecfa" stop-opacity=".2"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".5"/></linearGradient>',
    '<linearGradient id="tThio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8f3ff"/><stop offset="1" stop-color="#c6dcf3"/></linearGradient>',
    '<clipPath id="tFlClip"><path d="' + FLASK + '"/></clipPath>',
    '<clipPath id="tBuClip"><rect x="550" y="58" width="20" height="382"/></clipPath>',
    '<clipPath id="tBkClip"><path d="' + BEAKER + '"/></clipPath>',
    '<clipPath id="tFnClip"><path d="M504 -8 L616 -8 L569 38 L552 38 Z"/><path d="M553 30 V98 L567 78 V30 Z"/></clipPath>',
    '<filter id="tShS" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#3d4280" flood-opacity=".18"/></filter>',
    '<filter id="tBlur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>'
  ].join('\n');

  // ───────────────────────────── 장면 그림
  var SVG = [
    '<rect x="-2600" y="-600" width="1801" height="2100" fill="url(#gBg)"/><rect x="2400" y="-600" width="1801" height="2100" fill="url(#gBg)"/>',
    '<rect x="-2600" y="790" width="7000" height="14" fill="#e6e8f6"/><line x1="-2600" y1="790" x2="4400" y2="790" stroke="#d6d9f0" stroke-width="3"/>',

    // ── 원액 시약병(0.025 N 티오황산나트륨) — 부을 때는 병째 들어 올린다(S.bx·S.by·S.brot)
    '<g id="tBot"><g class="pop" style="--d:.2s">' +
    '<rect x="192" y="690" width="100" height="84" rx="10" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="3"/>' +
    '<rect x="196" y="694" width="92" height="78" rx="8" fill="#d8b87a" opacity=".55"/>' +
    '<rect x="228" y="660" width="28" height="34" rx="4" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="2.6"/>' +
    '<rect x="220" y="646" width="44" height="18" rx="6" fill="#8a90c8"/>' +
    '<rect x="202" y="704" width="80" height="46" rx="6" fill="#ffffff" stroke="#c9cdec" stroke-width="2"/>' +
    '<text x="242" y="724" text-anchor="middle" style="font-size:12px;font-weight:800;fill:#4f57a8">0.025 N</text>' +
    '<text x="242" y="741" text-anchor="middle" style="font-size:11.5px;font-weight:700;fill:#5b5f78">Na₂S₂O₃</text></g></g>',

    // ── 뷰렛 스탠드(뒤)
    standSVG(),

    // ── 뷰렛: 속 액 → 유리 → 눈금·코크
    '<g class="pop" style="--d:.15s">',
    ' <g clip-path="url(#tBuClip)">',
    '  <rect id="tThioLiq" x="550" y="96" width="20" height="382" fill="url(#tThio)"/>',
    '  <rect id="tThioSurf" x="550" y="96" width="20" height="4" fill="#ffffff" opacity=".55"/>',
    ' </g>',
    ' <path id="tMen" d="" fill="none" stroke="#8fb4d8" stroke-width="1.8"/>',
    ' <g id="tBub" opacity="0"><ellipse cx="560" cy="150" rx="6" ry="4.5" fill="#ffffff" stroke="#a9c2e0" stroke-width="1.4"/></g>',
    buretteSVG(),
    '</g>',

    // ── 뷰렛 이름표
    '<g id="tLab" class="pop" style="--d:.3s"><path d="M514 222 H546" stroke="#c9cdec" stroke-width="2"/>' +
    '<rect x="400" y="196" width="114" height="52" rx="11" fill="#ffffff" fill-opacity=".94" stroke="#c9cdec" stroke-width="2"/>' +
    '<text x="457" y="218" text-anchor="middle" style="font-size:13.5px;font-weight:800;fill:#4f57a8">0.025 N</text>' +
    '<text x="457" y="238" text-anchor="middle" style="font-size:12.5px;font-weight:700;fill:#5b5f78">Na₂S₂O₃</text></g>',
    // 뷰렛 용량(50 mL)
    '<text x="540" y="128" text-anchor="end" style="font-size:12px;font-weight:800;fill:#4f57a8">50 mL</text>',

    // ── 깔때기(뷰렛 위 · S.funY 만큼 들어 올려 꽂고 뺀다)
    '<g id="tFnGrp" opacity="0">',
    ' <g clip-path="url(#tFnClip)"><rect id="tFnLiq" x="496" y="38" width="128" height="0" fill="url(#tThio)"/></g>',
    ' <path d="M502 -10 L618 -10 L570 40 L551 40 Z" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="2.8" stroke-linejoin="round"/>',
    // 꼭지: 왼쪽이 길고 오른쪽이 짧게 비스듬히 잘린 뾰족한 끝(실물 깔때기 꼭지)
    ' <path d="M553 34 V98 L567 78 V34 Z" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="2.4" stroke-linejoin="round"/>',
    ' <ellipse cx="560" cy="-10" rx="58" ry="8" fill="none" stroke="#8f97cf" stroke-width="2.8"/>',
    ' <path d="M512 -2 L554 34" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>',
    '</g>',
    '<path id="tFnStream" d="" fill="none" stroke="#c6dcf3" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 8" opacity="0"/>',

    // ── 비이커(뷰렛 끝 아래)
    '<g id="tBkGrp" opacity="0">',
    ' <g clip-path="url(#tBkClip)">',
    '  <rect id="tBkLiq" x="470" y="776" width="180" height="0" fill="url(#tThio)"/>',
    '  <path id="tBkSurf" d="" fill="none" stroke="#8fb4d8" stroke-width="1.8"/>',
    ' </g>',
    ' <path d="' + BEAKER + '" fill="url(#tGlass)" stroke="#8f97cf" stroke-width="3" stroke-linejoin="round"/>',
    ' <ellipse cx="' + BKX + '" cy="' + BKRIM + '" rx="' + BKW + '" ry="7.5" fill="none" stroke="#8f97cf" stroke-width="2.8"/>',
    ' <path d="M480 636 q-9 -1 -12 7" fill="none" stroke="#8f97cf" stroke-width="2.6" stroke-linecap="round"/>',
    // 눈금: 100 mL 비이커(내 자료: 뷰렛 세척용 100 mL) — 20 mL 간격 큰 눈금(숫자) 사이 작은 눈금, 바닥 y=776 이 0
    ' <g stroke="#9aa0cf" stroke-width="1.6" fill="none"><path d="' + [0, 1, 2, 3, 4].map(function (k) {
      var y = 776 - (k + 1) * 26, w = 626 - (776 - y) * 15 / 144;       // 오른쪽 벽 안쪽
      return 'M' + (w - 16) + ' ' + y + ' H' + (w - 2) + ' M' + (w - 9) + ' ' + (y + 13) + ' H' + (w - 2);
    }).join(' ') + '"/></g>',
    ' <g style="font-size:11px;font-weight:700;fill:#7f87c0" text-anchor="end">' + [[1, '20'], [2, '40'], [3, '60'], [4, '80'], [5, '100']].map(function (q) {
      var y = 776 - q[0] * 26, w = 626 - (776 - y) * 15 / 144;
      return '<text x="' + (w - 19) + '" y="' + (y + 4) + '">' + q[1] + '</text>';
    }).join('') + '</g>',
    ' <text x="' + (BKX - 46) + '" y="662" style="font-size:12px;font-weight:700;fill:#8a90c8">비이커</text>',
    ' <text x="' + (BKX - 46) + '" y="678" style="font-size:11px;font-weight:700;fill:#8a90c8">100 mL</text>',
    '</g>',

    // ── 삼각플라스크(속 → 유리 → 손)
    '<g id="tFlGrp">',
    ' <g clip-path="url(#tFlClip)">',
    '  <rect id="tLiq" x="470" y="678" width="180" height="110" fill="#dfa447"/>',
    '  <rect id="tLiqTop" x="470" y="678" width="180" height="26" fill="#ffffff" opacity=".18"/>',
    '  <ellipse id="tSwirl" cx="560" cy="726" rx="44" ry="10" fill="#ffffff" opacity="0"/>',
    '  <path id="tSurf" d="" fill="none" stroke="#ffffff" stroke-width="2.4" opacity=".85"/>',
    ' </g>',
    ' <path d="' + FLASK + '" fill="none" stroke="#8f97cf" stroke-width="3.4" stroke-linejoin="round"/>',
    ' <path d="' + FLASK + '" fill="url(#tGlass)"/>',
    // 용량 표시(내 자료: 삼각플라스크 250 mL · 시료는 200 mL 표선까지)
    ' <text x="' + FLX + '" y="752" text-anchor="middle" style="font-size:15px;font-weight:800;fill:#4f57a8;paint-order:stroke;stroke:#ffffff;stroke-width:3px;stroke-linejoin:round">250 mL</text>',
    ' <rect x="' + (FLX - FNW - 5) + '" y="' + (FRIM - 7) + '" width="' + (2 * FNW + 10) + '" height="11" rx="5" fill="#eef1fb" stroke="#8f97cf" stroke-width="2.4"/>',
    ' <path d="M512 700 L512 744" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>',
    '</g>',

    // ── 전분 점적병(유리 → 손 → 이름표) — 손이 유리 앞, 이름표 뒤에 온다
    '<g id="tStGrp">',
    ' <g class="pop" style="--d:.4s">' + starchGlassSVG() + '</g>',
    ' <g id="tStHand" opacity="0" filter="url(#tShS)">' + handImg('grip', HAND_GRIP) + '</g>',
    ' <g class="pop" style="--d:.4s">' + starchLabelSVG() + '</g>',
    '</g>',

    // ── 뷰렛 코크를 쥔 손
    '<g id="tCkHand" opacity="0" filter="url(#tShS)">' + handImg('cock', HAND_COCK) + '</g>',

    // ── 떨어지는 방울·줄기
    '<g id="tDrops"></g>',
    '<path id="tStreamB" d="" fill="none" stroke="#a9c8e8" stroke-width="3.6" stroke-linecap="round" opacity="0"/>',
    '<path id="tStream" d="" fill="none" stroke="#eaf4fe" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="6 10" opacity="0"/>',
    '<path id="tBotStream" d="" fill="none" stroke="#c6dcf3" stroke-width="4" stroke-linecap="round" stroke-dasharray="8 10" opacity="0"/>',

    // ── 메니스커스 0점 표시
    '<g id="tZero" opacity="0">',
    ' <path d="M546 96 H600" stroke="#c0505a" stroke-width="2" stroke-dasharray="7 5"/>',
    ' <g><rect x="600" y="66" width="214" height="60" rx="13" fill="#ffffff" fill-opacity=".96" stroke="#c9cdec" stroke-width="2.4"/>',
    '  <text x="616" y="90" style="font-size:13px;font-weight:700;fill:#666a85">메니스커스 0점</text>',
    '  <text x="616" y="115" style="font-size:22px;font-weight:800;fill:#34374e">0.00 mL</text></g>',
    '</g>',
    '<g id="tMenLab" opacity="0">',
    ' <path d="M545 104 L482 134" stroke="#c9cdec" stroke-width="2"/>',
    ' <text x="476" y="160" text-anchor="end" style="font-size:15px;font-weight:700;fill:#5b5f78">메니스커스(액면의 가장 낮은 곳)를 읽어요</text>',
    '</g>',

    // ── 눈금 읽기 표시
    '<g id="tRead" opacity="0">',
    ' <path id="tReadLn" d="" stroke="#c0505a" stroke-width="2" stroke-dasharray="7 5"/>',
    ' <g><rect x="600" y="88" width="216" height="86" rx="13" fill="#ffffff" fill-opacity=".96" stroke="#c9cdec" stroke-width="2.4"/>',
    '  <text x="618" y="116" style="font-size:14px;font-weight:700;fill:#666a85">최종 눈금</text>',
    '  <text x="618" y="148" style="font-size:26px;font-weight:800;fill:#34374e">5.00 mL</text>',
    '  <text x="618" y="166" style="font-size:13px;font-weight:700;fill:#4f57a8">a = 5.00 − 0.00</text></g>',
    '</g>',

    // ── 공기방울 없음 표시
    '<g id="tChk" opacity="0">',
    ' <rect x="640" y="286" width="196" height="46" rx="12" fill="#f1f7f3" stroke="#a9cdbd" stroke-width="2"/>',
    ' <path d="M658 309 L667 318 L683 300" fill="none" stroke="#2c7a5b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
    ' <text x="696" y="317" style="font-size:18px;font-weight:800;fill:#2c7a5b">공기방울 없음</text>',
    '</g>',

    // ── 종말점 표시
    '<g id="tEp" opacity="0">',
    ' <rect x="300" y="596" width="196" height="46" rx="12" fill="#f1f7f3" stroke="#a9cdbd" stroke-width="2"/>',
    ' <path d="M318 619 L327 628 L343 610" fill="none" stroke="#2c7a5b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
    ' <text x="356" y="627" style="font-size:18px;font-weight:800;fill:#2c7a5b">종말점 · 무색</text>',
    '</g>',

    // ── 적정 결과 카드(왼쪽 빈 자리)
    '<g id="tRes" opacity="0">',
    ' <g filter="url(#tShS)"><rect x="648" y="486" width="316" height="226" rx="18" fill="#fff" stroke="#d6d9f0" stroke-width="2"/></g>',
    ' <rect x="672" y="508" width="76" height="28" rx="9" fill="#eef0fb"/>',
    ' <text x="710" y="528" text-anchor="middle" style="font-size:14px;font-weight:800;fill:#4f57a8">적정 결과</text>',
    ' <text x="672" y="572" style="font-size:16px;font-weight:700;fill:#34374e">a = 5.00 mL</text>',
    ' <text x="672" y="600" style="font-size:16px;font-weight:700;fill:#34374e">f = 1.00 · R = 2 mL</text>',
    ' <text x="672" y="628" style="font-size:16px;font-weight:700;fill:#34374e">V₁ = 300 mL · V₂ = 200 mL</text>',
    ' <rect x="672" y="644" width="268" height="48" rx="12" fill="#eef0fb" stroke="#6e76c8" stroke-width="2"/>',
    ' <text x="806" y="676" text-anchor="middle" style="font-size:25px;font-weight:800;fill:#4f57a8">DO = 5.03 mg/L</text>',
    '</g>',

    // ── 부르는 말
    '<g id="callouts">',
    ' <g class="co" style="--d:1.1s"><path d="M586 152 l92 -38 l118 0" pathLength="1"/><text x="690" y="106">' + NAME.burette + '</text></g>',
    ' <g class="co" style="--d:1.3s"><path d="M612 462 l76 -22 l96 0" pathLength="1"/><text x="700" y="432">' + NAME.cock + '</text></g>',
    ' <g class="co" style="--d:1.5s"><path d="M505 700 l-58 26 l-104 0" pathLength="1"/><text x="338" y="740">' + NAME.flask + '</text></g>',
    '</g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = {
      t: 0, bur: 50, cock: 0, flow: 0, drip: 0, bub: 0, bubA: 0,
      yel: 0, blue: 0, clr: 0, swirl: 0, flRot: 0,
      ck: 0, flHand: 0, stHand: 0,
      st: { x: 760, y: 780, rot: 0, a: 1 }, stA: 1,
      drops: [], drT: 0,
      read: 0, ep: 0, res: 0, chk: 0, pulse: 0, lab: 0,
      // 세척·채우기·0점 (fresh = 1단계 세척 시작 모습: 비이커 받침 · 뷰렛 비어 있음)
      bk: 0, bkA: 1, flA: 0, fun: 0, funY: -170, funL: 0, fnFlow: 0,
      bx: 0, by: 0, brot: 0, pb: 0, bflow: 0,
      zero: 0, men: 0, wash: 0
    };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  // ───────────────────────────── 색 섞기(황갈색 → 담황색 → 청색 → 무색)
  var C = { amber: [223, 164, 71], pale: [243, 233, 186], blue: [26, 42, 133], clear: [233, 241, 250] };
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }

  // ───────────────────────────── 위치 계산
  /** 시약병 입(병 좌표 (242,646) 을 지금 변환으로 옮긴 자리) */
  function botMouth() {
    var a = S.brot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    var dx = 0, dy = 646 - 660;                       // 회전 중심 (242,660)
    return [242 + (dx * c - dy * s) + S.bx, 660 + (dx * s + dy * c) + S.by];
  }
  /** 비이커 액면 y */
  function bkY() { return BKBOT - 4 - Math.min(1, S.bk / 90) * 128; }

  // ───────────────────────────── 그리기
  function render(dt) {
    S.t += dt;

    // 시약병(부을 때 병째 든다)
    $('tBot').setAttribute('transform', 'translate(' + r1(S.bx) + ' ' + r1(S.by) + ') translate(242 660) rotate(' + r2(S.brot) + ') translate(-242 -660)');

    // 뷰렛: 수위·메니스커스·공기방울
    var my = r1(lvlY(S.bur));
    $('tThioLiq').setAttribute('y', my);
    $('tThioLiq').setAttribute('height', r1(BTUBE - my));
    $('tThioSurf').setAttribute('y', my);
    $('tMen').setAttribute('d', 'M550 ' + my + ' Q560 ' + r1(my + 7) + ' 570 ' + my);
    var bubY = 150 + S.bub * 380;
    $('tBub').style.opacity = r2(S.bubA);
    if (S.bubA > .01) { $('tBub').setAttribute('transform', 'translate(0 ' + r1(bubY - 150) + ')'); }

    // 코크 손잡이
    $('tKnob').setAttribute('transform', 'rotate(' + r1(-78 * S.cock) + ' 574 456.5)');

    // 깔때기(들어 올림 · 액면 · 꼭지 줄기)
    $('tFnGrp').style.opacity = r2(S.fun);
    $('tFnGrp').setAttribute('transform', 'translate(0 ' + r1(S.funY) + ')');
    var fl = r1(-6 + 44 * (1 - S.funL));
    $('tFnLiq').setAttribute('y', fl);
    $('tFnLiq').setAttribute('height', r1(Math.max(0, 40 - fl)));
    $('tFnStream').setAttribute('transform', 'translate(0 ' + r1(S.funY) + ')');
    $('tFnStream').setAttribute('d', 'M560 40 L560 ' + (FNSTEM - 6));
    $('tFnStream').style.opacity = r2(S.fnFlow);

    // 비이커(받침 · 씻은 용액)
    $('tBkGrp').style.opacity = r2(S.bkA);
    var bky = r1(bkY());
    $('tBkLiq').setAttribute('y', bky);
    $('tBkLiq').setAttribute('height', r1(BKBOT - 2 - bky));
    $('tBkSurf').setAttribute('d', S.bk > .5 ? 'M' + (BKX - 74) + ' ' + bky + ' Q' + BKX + ' ' + r1(bky + 5) + ' ' + (BKX + 74) + ' ' + bky : '');

    // 플라스크: 흔들기(액면이 살짝 기운다) · 색 · 액면
    S.flRot = S.swirl * 4.2 * Math.sin(S.t * 5.2);
    $('tFlGrp').setAttribute('transform', 'rotate(' + r2(S.flRot) + ' 560 640)');
    $('tFlGrp').style.opacity = r2(S.flA);
    var c = mix(C.amber, C.pale, S.yel);
    c = mix(c, C.blue, S.blue);
    c = mix(c, C.clear, S.clr);
    var lvl = r1(TOP200 - 0.55 * S.bur);
    $('tLiq').setAttribute('fill', rgb(c));
    $('tLiq').setAttribute('y', lvl);
    $('tLiq').setAttribute('height', r1(FBOT + 2 - lvl));
    $('tLiqTop').setAttribute('y', lvl);
    $('tSurf').setAttribute('d', 'M498 ' + lvl + ' H622');
    $('tSurf').setAttribute('stroke', S.clr > .45 ? '#c3d3e6' : '#ffffff');
    $('tSwirl').style.opacity = r2(S.swirl * .22);
    $('tSwirl').setAttribute('cy', r1(lvl + 46));
    $('tSwirl').setAttribute('cx', r1(560 + 30 * Math.sin(S.t * 5.2 + 1)));

    // 코크를 쥔 손
    $('tCkHand').style.opacity = r2(S.ck);
    $('tCkHand').setAttribute('transform', 'translate(' + r1(CK_AT.x + 18 * (1 - S.ck)) + ' ' + r1(CK_AT.y + 7 * (1 - S.ck)) +
      ') rotate(' + r2(CK_AT.rot - 16 * S.cock) + ') scale(' + CK_AT.s + ')');

    // 전분 점적병
    $('tStGrp').setAttribute('transform', 'translate(' + r1(S.st.x) + ' ' + r1(S.st.y) + ') rotate(' + r1(S.st.rot) + ' 0 -100)');
    $('tStGrp').style.opacity = r2(S.stA);
    $('tStHand').style.opacity = r2(S.stHand);

    // 시약병에서 붓는 줄기
    if (S.bflow > .02 && S.pb > .02) {
      var m = botMouth(), to = S.wash > .5 ? [560, 58] : [560, -4];
      var mx = (m[0] + to[0]) / 2, myy = (m[1] + to[1]) / 2 - 6;
      $('tBotStream').setAttribute('d', 'M' + r1(m[0]) + ' ' + r1(m[1]) + ' Q' + r1(mx) + ' ' + r1(myy) + ' ' + to[0] + ' ' + to[1]);
      $('tBotStream').style.opacity = r2(S.bflow);
      $('tBotStream').setAttribute('stroke-dashoffset', r1(-(S.t * 150) % 36));
    } else $('tBotStream').style.opacity = 0;

    // 떨어지는 방울(뷰렛 끝 → 액면)
    var dst = S.flA > .5 ? lvl + 2 : bky;
    var d = S.drops.filter(function (p) { p.y += p.v * dt; p.life -= dt; return p.life > 0 && p.y < dst; });
    S.drops = d;
    var html = '';
    d.forEach(function (p) {
      html += '<path d="' + PR.dropD(p.x, p.y, p.r) + '" fill="' + p.col + '" opacity="' + r2(Math.min(1, p.life * 3)) + '"' + (p.st ? ' stroke="#8fb4d8" stroke-width="1.4"' : '') + '/>';
    });
    $('tDrops').innerHTML = html;

    // 줄기(코크를 열었을 때)
    var st = $('tStream'), sb = $('tStreamB'), sd = 'M560 ' + TIP_Y + ' L560 ' + r1(dst);
    if (S.flow > .02) {
      st.setAttribute('d', sd); sb.setAttribute('d', sd);
      st.style.opacity = r2(S.flow * .9); sb.style.opacity = r2(S.flow * .55);
      st.setAttribute('stroke-dashoffset', r1(-(S.t * 170) % 32));
    } else { st.style.opacity = 0; sb.style.opacity = 0; }

    // 0점·메니스커스·눈금 읽기
    if (S.read > .01) {
      $('tReadLn').setAttribute('d', 'M548 ' + r1(lvlY(5)) + ' H612');
      $('tRead').setAttribute('transform', 'translate(0 ' + r1((S.read - 1) * -6) + ')');
    }
    $('tZero').style.opacity = r2(S.zero);
    $('tMenLab').style.opacity = r2(S.men);
    $('tRead').style.opacity = r2(S.read * (.92 + .08 * Math.sin(S.t * 4)));
    $('tChk').style.opacity = r2(S.chk);
    $('tLab').style.opacity = r2(S.lab);
    $('tEp').style.opacity = r2(S.ep);
    $('tRes').style.opacity = r2(S.res);
    $('tRes').setAttribute('transform', 'translate(0 ' + r1((1 - S.res) * 14) + ')');
  }

  // ───────────────────────────── 원자 동작
  function mount() {
    $('app').classList.add('sc-titr');
    $('tStHand').setAttribute('transform', 'translate(' + ST_AT.x + ' ' + ST_AT.y + ') rotate(' + ST_AT.rot + ') scale(' + ST_AT.s + ')');
  }
  function drop(x, y, col, st) {
    MG.fx('drop');
    S.drops.push({ x: x, y: y, v: 260 + Math.random() * 90, r: 3.4 + Math.random() * 1.6, life: 1.6, col: col, st: st });
  }
  var ACT = {
    /** 코크를 쥐고 열기 */
    cockOpen: function (sec) {
      tween(S, 'ck', 1, .45, easeOut);
      return tween(S, 'cock', 1, sec || .5, easeIO);
    },
    cockClose: function (sec) {
      return tween(S, 'cock', 0, sec || .45, easeIO).then(function () { return tween(S, 'ck', 0, .5, easeIO); });
    },
    /** 공기방울 빼기(끝관까지 내려가 빠진다) */
    bubble: function () {
      S.bubA = 1; S.bub = 0;
      return tween(S, 'bub', 1, 1.3, easeIO).then(function () { S.bubA = 0; return wait(260); });
    },
    /** 흔들기(코크 조작과 함께) */
    swirl: function (on) {
      if (on) return tween(S, 'swirl', 1, .7, easeOut);
      return tween(S, 'swirl', 0, .7, easeIO);
    },
    /** 시약병을 들어 붓는 자리로 (wash=뷰렛 입에, 아니면 깔때기 위에) */
    bottleUp: function (to) {
      S.pb = 1; S.bflow = 0; S.wash = to ? 1 : 0;
      tween(S, 'brot', to ? -95 : -100, 1.1, easeIO);
      return Promise.all([tween(S, 'bx', to ? 332 : 412, 1.1, easeIO), tween(S, 'by', to ? -642 : -702, 1.1, easeIO)]);
    },
    bottleDown: function () {
      tween(S, 'bflow', 0, .35);
      return Promise.all([tween(S, 'bx', 0, 1, easeIO), tween(S, 'by', 0, 1, easeIO), tween(S, 'brot', 0, 1, easeIO)])
        .then(function () { S.pb = 0; });
    },
    /** 전분용액 1 mL — 점적병을 들어 기울여 떨어뜨린다 */
    starch: function () {
      S.stHand = 1;
      return tween(S.st, 'x', 664, .9, easeIO)
        .then(function () { return Promise.all([tween(S.st, 'y', 712, .9, easeIO), tween(S.st, 'rot', -70, 1, easeIO)]); })
        .then(function () { return Promise.all([tween(S.st, 'x', 600, .7, easeIO), tween(S.st, 'y', 660, .7, easeIO)]); })
        .then(function () {
          say('전분용액 1 mL를 넣자\n진한 청색이 됐어요.', 'ok');
          return Promise.all([tween(S, 'blue', 1, 1.9, easeIO), dripLoop(3, 568, 552, 3.4)]);
        })
        .then(function () { return Promise.all([tween(S.st, 'rot', 0, .8, easeIO), tween(S.st, 'y', 780, .8, easeIO), tween(S.st, 'x', 700, .8, easeIO)]); })
        .then(function () { return tween(S.st, 'x', 760, .7, easeIO); })
        .then(function () { return tween(S, 'stHand', 0, .4); });
    }
  };
  /** ms 간격으로 count 방울을 (x, 지면)에서 떨어뜨린다 */
  function dripLoop(count, x, y, gap) {
    var chain = Promise.resolve();
    for (var i = 0; i < count; i++) {
      chain = chain.then(function () { drop(x + (Math.random() - .5) * 4, y, '#eef4fb', true); return wait(gap * 1000 / count); });
    }
    return chain;
  }
  /** 코크를 연 동안 끝관에서 비이커로 흘려보내며 수위를 to 까지 내린다 */
  function drainTo(to, sec, flow, bkTo) {
    S.flow = flow || 1;
    var tick = setInterval(function () { if (S.flow > .02) drop(560 + (Math.random() - .5) * 3, TIP_Y + 4, '#eaf4fb', true); }, 170);
    var p = tween(S, 'bur', to, sec, easeIO);
    if (bkTo != null) tween(S, 'bk', bkTo, sec, easeIO);
    return p.then(function () { clearInterval(tick); S.flow = 0; });
  }
  /** 시약병으로 붓는 동안 뷰렛 수위를 to 까지 올린다 */
  function pourTo(to, sec, funnel) {
    S.bflow = 1;
    if (funnel) { tween(S, 'fnFlow', .9, .4); tween(S, 'funL', 1, sec * .55, easeIO); }
    return tween(S, 'bur', to, sec, easeIO).then(function () {
      S.bflow = 0;
      if (funnel) { tween(S, 'fnFlow', 0, .5); tween(S, 'funL', 0, 1.2, easeIO); }
    });
  }

  // ───────────────────────────── 단계별 시작 상태(?step= 바로 가기)
  /** 적정 단계 공통: 비이커 없음 · 삼각플라스크 있음 · 뷰렛 0.00 */
  function base() {
    put({
      bur: 0, cock: 0, flow: 0, bub: 0, bubA: 0, yel: 0, blue: 0, clr: 0, swirl: 0, read: 0, ep: 0, res: 0,
      ck: 0, flHand: 0, stHand: 0, drops: [], lab: 1, chk: 0,
      bk: 0, bkA: 0, flA: 1, fun: 0, funY: -170, funL: 0, fnFlow: 0,
      bx: 0, by: 0, brot: 0, pb: 0, bflow: 0, zero: 0, men: 0, wash: 0
    });
    S.st = { x: 760, y: 780, rot: 0 };
  }
  /** 세척 첫 단계: 비이커를 받쳐 두고 뷰렛은 비어 있다(50 눈금 = 끝) */
  function washed() { base(); put({ bkA: 1, bk: 0, bur: 50, flA: 0 }); }
  /** 세척을 마친 뒤: 비이커에 씻은 용액, 뷰렛은 비어 있다 */
  function rinsed() { base(); put({ bkA: 1, bk: 40, bur: 50, flA: 0 }); }
  /** 깔때기를 꽂고 0 눈금보다 조금 더 채운 상태 */
  function filled() { base(); put({ bkA: 1, bk: 40, bur: -2.6, flA: 0, fun: 1, funY: 0, bubA: 1, bub: 1 }); }
  function pale() { base(); put({ bur: 4.6, yel: 1 }); }
  function blue() { pale(); put({ blue: 1 }); }
  function endp() { blue(); put({ bur: 5, clr: 1, ep: 1 }); }
  var SETUP = {
    T01: function () { washed(); },
    T02: function () { rinsed(); },
    T03: function () { filled(); },
    T04: function () { base(); },
    T05: function () { pale(); },
    T06: function () { blue(); },
    T07: function () { endp(); },
    T08: function () { endp(); put({ res: 1 }); }
  };

  // ───────────────────────────── 단계 표
  var STEPS = [
    {
      id: 'T01', name: '뷰렛 세척', cam: 'wash',
      guide: '뷰렛을 쓰기 전에 먼저 씻어요.\n어떻게 씻을까요?',
      ch: [
        { t: '코크를 잠그고 0.025 N 티오황산나트륨 미량을 부어 1~2회 씻어요', ok: true },
        { t: '수돗물로 가득 채워 한 번에 씻어요', bad: '물로 씻으면 뷰렛 안이 묽어져요.\n쓸 용액으로 씻어요.' },
        { t: '코크를 연 채로 위에서 계속 부어 내려요', bad: '코크를 열면 곧바로 빠져\n벽이 씻기지 않아요.' }
      ],
      setup: SETUP.T01,
      enter: function () { return tween(S, 'bkA', 1, .6, easeOut); },
      run: function () {
        say('뷰렛 끝 아래에 비이커를 받쳐요.\n코크는 잠근 채로 두어요.', 'ok');
        return wait(1500)
          .then(function () { return Promise.all([camTo('pour', 1.1), ACT.bottleUp(1)]); })
          .then(function () {
            say('0.025 N 티오황산나트륨을 조금만 부어\n벽을 헹궈요.', 'ok');
            return pourTo(28, 2.4);
          })
          .then(function () { return ACT.bottleDown(); })
          .then(function () {
            say('코크를 열어 씻은 용액을 비이커로 버려요.', 'ok');
            return Promise.all([camTo('wash', 1.2), ACT.cockOpen(.5).then(function () { return drainTo(50, 2.2, 1, 20); })]);
          })
          .then(function () { return ACT.cockClose(); })
          .then(function () { return camTo('pour', 1.1); })
          .then(function () {
            say('한 번 더 부어 헹군 뒤 버려요.\n모두 2회 세척해요.', 'ok');
            return ACT.bottleUp(1).then(function () { return pourTo(26, 2.1); });
          })
          .then(function () { return ACT.bottleDown(); })
          .then(function () { return Promise.all([camTo('wash', 1.2), ACT.cockOpen(.5).then(function () { return drainTo(50, 2.2, 1, 40); })]); })
          .then(function () { return ACT.cockClose(); })
          .then(function () { say('내부를 2회 씻었어요.\n이제 용액을 채워요.', 'ok'); return wait(1800); });
      }
    },
    {
      id: 'T02', name: '티오황산나트륨 채우기', cam: 'fill',
      guide: '씻은 뷰렛에 0.025 N 티오황산나트륨을\n어떻게 채울까요?',
      ch: [
        { t: '뷰렛이 넘칠 때까지 한 번에 부어요', bad: '넘치면 용액이 낭비되고\n눈금도 읽기 어려워요.' },
        { t: '깔때기를 꽂고 0 눈금보다 조금 더 천천히 채워요', ok: true },
        { t: '0 눈금에 딱 맞게만 채우고 끝내요', bad: '0 보다 내려가면 다시 채울 수 없어요.\n조금 더 채워 두어요.' }
      ],
      setup: SETUP.T02,
      enter: function () { return tween(S, 'fun', 1, .7, easeOut); },
      run: function () {
        say('뷰렛 위에 깔때기를 꽂아요.\n코크는 잠근 채예요.', 'ok');
        return Promise.all([tween(S, 'funY', 0, 1, easeIO), wait(1500)])
          .then(function () { return ACT.bottleUp(0); })
          .then(function () {
            say('0 눈금보다 조금 더 남도록\n천천히 채워요.', 'ok');
            return pourTo(-2.6, 5.6, 1);
          })
          .then(function () { return ACT.bottleDown(); })
          .then(function () { say('0 눈금보다 조금 위까지 채웠어요.\n공기방울을 빼고 0점을 맞춰요.', 'ok'); return wait(1900); });
      }
    },
    {
      id: 'T03', name: '메니스커스 0점', cam: 'fill',
      guide: '깔때기를 빼고 0.00 mL에 맞춰요.\n무엇을 확인하며 맞출까요?',
      ch: [
        { t: '공기방울은 두고 눈금만 0에 맞춰요', bad: '공기방울이 빠지면 눈금보다\n많은 양이 나가 적정량이 커져요.' },
        { t: '뷰렛을 기울여 용액을 버려 0에 맞춰요', bad: '기울이면 용액이 새고\n눈금도 흔들려요. 코크로 맞춰요.' },
        { t: '코크를 조금씩 열어 공기방울을 빼고 메니스커스를 0.00에 맞춰요', ok: true }
      ],
      setup: SETUP.T03,
      enter: function () {
        return Promise.all([tween(S, 'fun', 0, .6, easeIO), tween(S, 'funY', -170, .7, easeIO)])
          .then(function () { return wait(300); });
      },
      run: function () {
        say('깔때기를 빼요.\n끝관에 공기방울이 보여요.', 'ok');
        return wait(1500)
          .then(function () { return camTo('cock', 1.2); })
          .then(function () { return ACT.cockOpen(.55).then(function () { return ACT.bubble(); }); })
          .then(function () { return drainTo(0.8, 1.6); })
          .then(function () { return ACT.cockClose(); })
          .then(function () { say('공기방울이 빠졌어요.\n이제 0.00 mL에 맞춰요.', 'ok'); return Promise.all([camTo('menis', 1.2), wait(900)]); })
          .then(function () { return ACT.cockOpen(.6).then(function () { return drainTo(0, 1.4, .45); }); })
          .then(function () { return ACT.cockClose(); })
          .then(function () {
            tween(S, 'zero', 1, .6, easeOut); tween(S, 'men', 1, .6, easeOut); tween(S, 'chk', 1, .5, easeOut);
            say('메니스커스가 0.00 mL에 맞았어요.\n여기서부터 소비량을 읽어요.', 'ok');
            return wait(2400);
          })
          .then(function () { say('비이커를 치우고 시료 200 mL를 놓아요.', 'ok'); tween(S, 'men', 0, .5); return camTo('flask', 1.3); })
          .then(function () { return Promise.all([tween(S, 'bkA', 0, .7, easeIO), wait(400).then(function () { tween(S, 'flA', 1, .7, easeOut); })]); })
          .then(function () { return wait(1500); });
      }
    },
    {
      id: 'T04', name: '1차 적정', cam: 'cock',
      guide: '시료 200 mL는 유리 요오드로 황갈색이에요.\n어디까지 넣을까요?',
      ch: [
        { t: '전분용액을 먼저 1 mL 넣고 적정해요', bad: '전분을 먼저 넣으면 요오드가\n전분에 붙어 종말점이 늦어져요.' },
        { t: '황색이 될 때까지 넣어요', ok: true },
        { t: '무색이 될 때까지 한 번에 다 넣어요', bad: '한 번에 넣으면 종말점을 지나쳐요.\n먼저 황색까지만 넣어요.' }
      ],
      setup: SETUP.T04,
      enter: function () { tween(S, 'chk', 0, .5); tween(S, 'zero', 0, .5); },
      run: function () {
        say('코크를 열어 황색이 될 때까지 넣어요.', 'ok');
        return wait(500)
          .then(function () { return ACT.cockOpen(); })
          .then(function () { S.flow = 1; ACT.swirl(true); return wait(1400); })
          .then(function () { return camTo('flask', 1.4); })
          .then(function () { tween(S, 'yel', 1, 6, easeIO); return tween(S, 'bur', 4.6, 6.4, easeIO); })
          .then(function () { S.flow = 0; return ACT.cockClose(); })
          .then(function () { ACT.swirl(false); say('담황색이 됐어요.\n아직 요오드가 남아 있어요.', 'ok'); return wait(1700); });
      }
    },
    {
      id: 'T05', name: '전분 1 mL', cam: 'flask',
      guide: '담황색이 됐어요. 이제 무엇을 넣을까요?',
      ch: [
        { t: '전분용액 1 mL를 넣어 청색으로 만들어요', ok: true },
        { t: '전분용액을 5 mL 넣어요', bad: '원문은 전분용액 1 mL예요.\n많이 넣으면 색이 진해 종말점이 흐려져요.' },
        { t: '지시약 없이 그대로 적정해요', bad: '지시약이 없으면\n종말점을 알아볼 수 없어요.' }
      ],
      setup: SETUP.T05,
      run: function () {
        return ACT.starch().then(function () { return wait(1800); });
      }
    },
    {
      id: 'T06', name: '종말점까지', cam: 'cock',
      guide: '진한 청색이 됐어요. 종말점까지는\n어떻게 넣을까요?',
      ch: [
        { t: '코크를 활짝 열어 빨리 넣어요', bad: '빨리 넣으면 종말점을 지나쳐요.\n한 방울씩 넣어야 해요.' },
        { t: '한 방울씩 넣으며 흔들어, 청색이 완전히 사라질 때 멈춰요', ok: true },
        { t: '청색이 옅어지면 거기서 멈춰요', bad: '청색이 남아 있으면 요오드가\n아직 남은 거예요. 무색이 되어야 끝이에요.' }
      ],
      setup: SETUP.T06,
      run: function () {
        say('한 방울씩 넣으며 흔들어 섞어요.', 'ok');
        return wait(500)
          .then(function () { return ACT.cockOpen(); })
          .then(function () {
            ACT.swirl(true); S.drip = 1;
            var my = 0;
            var tick = setInterval(function () { if (S.drip && my++ < 40) drop(560 + (Math.random() - .5) * 3, TIP_Y + 4, '#eef4fb', true); }, 240);
            S._dripT = tick;
            return wait(1500).then(function () { return camTo('flask', 1.5); }).then(function () { return tween(S, 'bur', 5, 7.5, easeIO); });
          })
          .then(function () {
            clearInterval(S._dripT); S.drip = 0;
            tween(S, 'blue', 0, 2.2, easeIO); tween(S, 'clr', 1, 2.6, easeIO);
            say('청색이 완전히 사라졌어요.\n여기가 종말점이에요.', 'ok');
            return wait(2600);
          })
          .then(function () { return ACT.cockClose(); })
          .then(function () { ACT.swirl(false); tween(S, 'ep', 1, .6, easeOut); return wait(1600); });
      }
    },
    {
      id: 'T07', name: '눈금 읽기', cam: 'read',
      guide: '청색이 완전히 사라졌어요. 이제?',
      ch: [
        { t: '한 방울 더 넣어 확인해요', bad: '종말점 뒤에 더 넣으면 과적정이에요.\n값이 실제보다 커져요.' },
        { t: '뷰렛 눈금을 읽어 소비량을 적어요', ok: true },
        { t: '청색이 다시 나타나면 계속 넣어요', bad: '한 번 무색이 됐으면 적정은 끝이에요.\n다시 파래져도 더 넣지 않아요.' }
      ],
      setup: SETUP.T07,
      enter: function () { return wait(400).then(function () { tween(S, 'read', 1, .7, easeOut); }); },
      run: function () {
        say('눈금은 액면의 가장 낮은 곳(메니스커스)을 읽어요.', 'ok');
        return wait(2400).then(function () {
          say('처음 0.00 mL → 지금 5.00 mL\n소비량 a = 5.00 mL예요.', 'ok');
          return wait(2400);
        });
      }
    },
    {
      id: 'T08', name: '결과 계산', cam: 'res',
      guide: 'a = 5.00, f = 1.00, V₁ = 300, V₂ = 200, R = 2.\nDO는 얼마일까요?',
      ch: [
        { t: '5.03 mg/L', ok: true },
        { t: '5.00 mg/L', bad: '시약 2 mL만큼 밀려난 시료를 빼지 않았어요.\n1000/(V₁ − R) = 1000/298 이에요.' },
        { t: '50.3 mg/L', bad: '0.2를 2로 넣으면 이렇게 나와요.\n5.03 mg/L예요.' }
      ],
      setup: SETUP.T08,
      enter: function () {
        return wait(300).then(function () { tween(S, 'stA', 0, .6); tween(S, 'ep', 0, .5); tween(S, 'res', 1, .7, easeOut); });
      },
      run: function () {
        say('DO = a × f × V₁/V₂ × 1000/(V₁ − R) × 0.2', 'ok');
        return wait(1500).then(function () {
          say('= 5.00 × 1.00 × 300/200 × 1000/298 × 0.2\n= 5.0336 → 5.03 mg/L예요.', 'ok');
          return wait(2600);
        });
      }
    }
  ];

  // ───────────────────────────── 등록
  MG.scene({
    id: 'titration',
    part: 8,
    docTitle: '적정 모션그래픽',
    brand: '용존산소 · ④ 적정',
    label: '적정 장면',
    defs: DEFS,
    svg: SVG,
    cams: {
      wide: [40, 30, 1080, 656],
      burette: [220, 40, 980, 500],
      wash: [400, 60, 860, 788],
      pour: [400, -200, 860, 340],
      fill: [400, -60, 880, 470],
      menis: [420, 20, 790, 350],
      cock: [430, 390, 780, 570],
      flask: [340, 500, 900, 754],
      read: [340, 40, 960, 326],
      res: [240, 400, 1000, 733]
    },
    home: 'wide',
    title: { x: 40, y: 160, h: '④ 적정', sub: '뷰렛 세척 · 채우기 · 0점 → 종말점까지' },
    done: {
      label: '적정 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · a = 5.0 mL'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 보고서예요.'; }
    },
    next: { k: '⑤', t: '보고서 · 다음 파트', scene: 'report' },
    steps: STEPS,
    fresh: fresh,
    mount: mount,
    render: render,
    flow: function () { return Math.max(S.bflow || 0, (S.flow || 0) * .7); },   // 물 흐르는 소리 크기(js/sound.js)
    outro: function () { tween(S, 'read', 0, .4); tween(S, 'ep', 0, .4); tween(S, 'chk', 0, .4); tween(S, 'bkA', 0, .4); tween(S, 'fun', 0, .4); return camTo('wide', 1.6); },
    inspect: function () {
      return {
        bur: r2(S.bur), cock: r2(S.cock), flow: r2(S.flow), bubA: r2(S.bubA), yel: r2(S.yel), blue: r2(S.blue), clr: r2(S.clr),
        swirl: r2(S.swirl), read: r2(S.read), ep: r2(S.ep), res: r2(S.res), chk: r2(S.chk), ck: r2(S.ck), stHand: r2(S.stHand),
        bk: r1(S.bk), bkA: r2(S.bkA), flA: r2(S.flA), fun: r2(S.fun), funL: r2(S.funL), zero: r2(S.zero), wash: r2(S.wash),
        lvl: r1(TOP200 - 0.55 * S.bur),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; })
      };
    }
  });
})(window.MG);
