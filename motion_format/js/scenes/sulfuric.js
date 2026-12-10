/* 7 황산 넣기 — 갈색 침전을 황산으로 녹여 유리 요오드(맑은 황갈색)로 만들고, 200 mL를 삼각플라스크로 옮긴다
 *  - 엔진(js/engine.js)의 MG.scene({...}) 으로 등록한다. 카메라·자막·3지선다·감점은 엔진이 맡는다.
 *  - 문항 근거(원문): 수질오염공정시험기준 ES 04308.1 용존산소-적정법
 *      7.2.2 2분 이상 정치시킨 후에, 상층액에 미세한 침전이 남아 있으면 다시 회전시켜 혼화한 다음 정치하여 완전히 침전시킨다.
 *      7.2.3 100 mL 이상의 맑은 층이 생기면 마개를 열고 황산 2 mL를 병목으로부터 넣는다. 갈색의 침전물이 생긴다.
 *      7.2.4 마개를 다시 닫고 갈색의 침전물이 완전히 용해할 때까지 병을 회전시킨다.
 *      7.2.5 BOD병의 용액 200 mL를 정확히 취하여 황색이 될 때까지 티오황산나트륨용액으로 적정한 다음 …(파트 8)
 *      4.13  황산용액(3 M) — 황산 180 mL 를 정제수 1 L 에 섞으면서 천천히 넣어 식힌다.
 *  - ④ 마개 닫고 회전: 뒤집기 전에 왼손이 마개로 옮겨 가 꾹 눌러 잡는다(마개가 빠져 시료가 쏟아지는 것을 막는 동작).
 *    손은 그림 그대로(img/hands/hand_grip.png) — 코드 벡터 손을 쓰지 않는다.
 *  - 톤: ② 시약 넣기와 같다. 기구·글자는 코드(SVG), 손·필러만 그림(img/hands/pf_s · pf_e).
 *    메스실린더를 쥔 손도 그림(img/hands/hand_grip.png — ⑧ 전분 점적병 손과 같은 그림).
 *    피펫은 ②와 같은 홀피펫 기하(PIP_TF 등)를 쓰고 배에 「2 mL」, 표선은 가는 빨간 선.
 *  - 맑은 층 100 mL 선: BOD병 겉모양(props.js BOD)을 회전체로 보고 액면에서 1/3(100 mL) 되는 높이를 계산한다(clearLineY).
 *  - 안전(보안경·장갑, 병목 벽을 따라 천천히): 무대 위 한 줄 칩(#sSafe)과 3단계 자막에 함께 적는다.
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
    acid: '황산', acidSub: '3 M · H₂SO₄',
    bod: 'BOD병', stopper: '마개', cyl: '메스실린더', flask: '삼각플라스크',
    pip: '피펫', clear: '맑은 층'
  };

  // ───────────────────────────── 피펫(2 mL 홀피펫) 기하 — ② 시약 넣기와 같은 도구 좌표(원점 = 고무구 가운데)
  var PIP_TF = 'translate(-54.4 118.4) scale(3.4)';
  var BY0 = 40.35, BY1 = 51.97, TAPER = 95.2, TIPU = 113.9;
  var SHW = 1.15, BHW = 2.6, PTOP = -6;
  var LV0 = 114.6, LV_MARK = 30.68, LV_OVER = 27.7, LV_LAST = 113;
  function uy(u) { return 118.4 + 3.4 * u; }
  function hwAt(y) {
    if (y >= TAPER) return Math.max(.4, SHW - (SHW - .4) * (y - TAPER) / (TIPU - TAPER));
    if (y >= BY1 || y <= BY0) return SHW;
    return SHW + (BHW - SHW) * Math.sin(Math.PI * (y - BY0) / (BY1 - BY0));
  }
  function pipD(ex) {
    var R = [], L = [], y;
    for (y = PTOP; y < TIPU; y += (y > BY0 - 1 && y < BY1 + 1) ? .5 : 2) { R.push(r2(16 + hwAt(y) + ex) + ' ' + r2(y)); L.unshift(r2(16 - hwAt(y) - ex) + ' ' + r2(y)); }
    return 'M' + R.join('L') + 'L' + r2(16 + .4 + ex) + ' ' + r2(TIPU + ex * .6) + 'L' + r2(16 - .4 - ex) + ' ' + r2(TIPU + ex * .6) + 'L' + L.join('L') + 'Z';
  }
  var PIP_IN = pipD(0);
  var TOOL = { bulb: { rx: 31.1, ry: 31.1 }, mark: { y: uy(LV_MARK) }, tip: { y: 506 } };

  // ───────────────────────────── 메스실린더를 쥔 손 그림 — 자리표는 img/hands/hand_poses.json 의 grip
  //   원점 = 쥐는 자리(손가락이 감싸는 축). 그림을 좌우로 뒤집어(scale 음수) 소매가 왼쪽 위로 가게 한다 —
  //   실린더를 기울이면(rotate +70°) 소매가 오른쪽 위로 돌아 삼각플라스크를 가리지 않는다.
  var CY_HAND = { w: 860, h: 830, ax: 310, ay: 550 };            // hand_grip.png 크기 · 쥐는 자리
  var CY_AT = { x: 1345, y: 648, s: .26, rot: 45 };               // 실린더 좌표계에 얹는 자리(회전·크기)
  function cyHandSVG() {
    return '<image href="img/hands/hand_grip.webp" x="' + -CY_HAND.ax + '" y="' + -CY_HAND.ay +
      '" width="' + CY_HAND.w + '" height="' + CY_HAND.h + '"/>';
  }
  // BOD병을 양손으로 쥘 때(④ 마개 닫고 회전 · ⑤ 200 mL 취하기) — 같은 그림을 좌우로 마주 보게 놓는다
  var HOLD_S = .24;
  function holdHandSVG() {
    return '<image href="img/hands/hand_grip.webp" x="' + -CY_HAND.ax + '" y="' + -CY_HAND.ay +
      '" width="' + CY_HAND.w + '" height="' + CY_HAND.h + '"/>';
  }

  // ───────────────────────────── 손 그림(pf-v10) — 그림마다 고무구 가운데·반지름을 도구 원점·고무구 반지름에 맞춘다
  var POSE3 = { s: { w: 926, h: 1698, cx: 462, cy: 180.5, r: 82 }, e: { w: 926, h: 1698, cx: 462, cy: 181.5, r: 82 } };
  function poseSVG() {
    var s = '<g id="sPose" opacity="0" style="pointer-events:none">';
    ['s', 'e'].forEach(function (k) {
      var P = POSE3[k], f = TOOL.bulb.rx / P.r;
      s += '<image id="sPose' + k + '" href="img/hands/pf_' + k + '.webp" x="' + r2(-P.cx * f) + '" y="' + r2(-P.cy * f) + '" width="' + r2(P.w * f) + '" height="' + r2(P.h * f) + '" opacity="0"/>';
    });
    return s + '</g>';
  }

  // ───────────────────────────── 자리 값(여기 한 곳)
  var BODX = 1000, TOP_LIQ = 470, FLOOR = 780;
  var ACX = 470, ATOP = 470, ALIQ = 560;
  var CYX = 1330, CY_TOP = 470, CY_BOT = 742;
  var FLX = 1620, FL_SC = 2.2;
  var Y100 = 632;
  var STOP_X = -300;
  var ACID_LV = 60, BODY_Y = -36, CARRY_Y = -150;
  function cy(v) { return CY_BOT - v * .92; }          // 실린더 눈금: 0 mL → 742, 250 mL → 512

  // ───────────────────────────── defs
  var DEFS = [
    '<linearGradient id="sgGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient>',
    '<linearGradient id="sgWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe8f6"/><stop offset="1" stop-color="#8fc4e0"/></linearGradient>',
    '<linearGradient id="sgAmber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbe3ae"/><stop offset=".55" stop-color="#f0c471"/><stop offset="1" stop-color="#dfa447"/></linearGradient>',
    '<linearGradient id="sgBrown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c89464"/><stop offset="1" stop-color="#a06b3c"/></linearGradient>',
    '<linearGradient id="sgDark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8c5a2a"/><stop offset="1" stop-color="#6b3f1b"/></linearGradient>',
    '<clipPath id="sBodClip"><path d="' + PR.BOD + '"/></clipPath>',
    '<clipPath id="sPipClip"><path d="' + PIP_IN + '"/></clipPath>',
    '<clipPath id="sAcClip"><path d="' + acidD(ACX) + '"/></clipPath>',
    '<filter id="sBlur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>',
    '<clipPath id="sCyClip"><path d="M1272 470 L1272 748 Q1272 764 1288 764 L1372 764 Q1388 764 1388 748 L1388 470 Z"/></clipPath>',
    '<clipPath id="sFlClip"><path d="M-14 -66 L-34 -10 Q-37 0 -27 0 L27 0 Q37 0 34 -10 L14 -66 Z" transform="translate(' + FLX + ' ' + FLOOR + ') scale(' + FL_SC + ')"/></clipPath>'
  ].join('\n');

  // ───────────────────────────── 기구 그림
  function acidD(cx) {
    var L = cx - 100, R = cx + 100, t = ATOP;
    return 'M' + L + ' 768 Q' + L + ' 780 ' + (L + 12) + ' 780 L' + (R - 12) + ' 780 Q' + R + ' 780 ' + R + ' 768 L' + R + ' ' + (t + 116) +
      ' C' + R + ' ' + (t + 74) + ' ' + (cx + 24) + ' ' + (t + 82) + ' ' + (cx + 24) + ' ' + (t + 40) +
      ' L' + (cx + 24) + ' ' + (t + 12) + ' L' + (cx + 30) + ' ' + (t + 12) + ' L' + (cx + 30) + ' ' + t + ' L' + (cx - 30) + ' ' + t + ' L' + (cx - 30) + ' ' + (t + 12) + ' L' + (cx - 24) + ' ' + (t + 12) + ' L' + (cx - 24) + ' ' + (t + 40) +
      ' C' + (cx - 24) + ' ' + (t + 82) + ' ' + L + ' ' + (t + 74) + ' ' + L + ' ' + (t + 116) + ' Z';
  }
  function cylSVG() {
    var s = '<path d="M1272 470 L1272 748 Q1272 764 1288 764 L1372 764 Q1388 764 1388 748 L1388 470 Z" fill="url(#sgGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<rect x="1266" y="461" width="128" height="11" rx="4" fill="url(#sgGlass)" stroke="#8f97cf" stroke-width="3"/>' +
      '<rect x="1256" y="760" width="148" height="16" rx="6" fill="#eef0fb" stroke="#b9bfe2" stroke-width="3"/>' +
      '<path d="M1380 486 L1380 742" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>';
    [50, 100, 150, 200, 250].forEach(function (v) {
      var y = r1(cy(v)), big = v === 200;
      s += '<path d="M1272 ' + y + ' H' + (big ? 1296 : 1288) + '" stroke="' + (big ? '#4f57a8' : '#8f97cf') + '" stroke-width="' + (big ? 3 : 2) + '"/>' +
        '<text x="1266" y="' + r1(y + 6) + '" text-anchor="end" style="font-size:' + (big ? 17 : 14) + 'px;font-weight:' + (big ? 800 : 600) + ';fill:' + (big ? '#4f57a8' : '#8a90c8') + '">' + v + '</text>';
    });
    [25, 75, 125, 175, 225].forEach(function (v) {
      s += '<path d="M1272 ' + r1(cy(v)) + ' H1280" stroke="#b9bfe2" stroke-width="1.6"/>';
    });
    s += '<text x="1330" y="725" text-anchor="middle" style="font-size:14px;font-weight:700;fill:#5b5f78">' + NAME.cyl + '</text>' +
      '<text x="1330" y="745" text-anchor="middle" style="font-size:13px;font-weight:800;fill:#4f57a8">250 mL</text>';   // 용량(내 자료: 메스실린더 250 mL)
    return s;
  }
  var FLASK_D = 'M-14 -66 L-34 -10 Q-37 0 -27 0 L27 0 Q37 0 34 -10 L14 -66 Z';
  function flaskSVG() {
    return '<g transform="translate(' + FLX + ' ' + FLOOR + ') scale(' + FL_SC + ')">' +
      '<path d="' + FLASK_D + '" fill="url(#sgGlass)" stroke="#8f97cf" stroke-width="1.8" stroke-linejoin="round"/>' +
      '<path d="M-12 -100 L-12 -64 L12 -64 L12 -100 Z" fill="url(#sgGlass)" stroke="#8f97cf" stroke-width="1.8"/>' +
      '<rect x="-15" y="-104" width="30" height="7" rx="3" fill="#c9cdec"/>' +
      '<path d="M-30 4 Q-6 -4 12 2" stroke="#fff" stroke-width="2.4" fill="none" opacity=".7"/>' +
      '<text x="0" y="-22" text-anchor="middle" style="font-size:12px;font-weight:800;fill:#4f57a8">250 mL</text></g>';   // 용량(내 자료: 삼각플라스크 250 mL)
  }

  // ───────────────────────────── 장면 그림
  var SVG = [
    '<rect x="-2600" y="-600" width="1801" height="2100" fill="url(#gBg)"/><rect x="2399" y="-600" width="1801" height="2100" fill="url(#gBg)"/>',
    '<rect x="-2600" y="782" width="6800" height="16" fill="#e6e8f6"/><line x1="-2600" y1="782" x2="4200" y2="782" stroke="#d6d9f0" stroke-width="3"/>',

    '<ellipse cx="' + ACX + '" cy="787" rx="104" ry="8" fill="#3d4280" opacity=".07"/>',
    '<ellipse cx="1000" cy="787" rx="128" ry="8" fill="#3d4280" opacity=".07"/>',
    '<ellipse cx="' + CYX + '" cy="787" rx="74" ry="7" fill="#3d4280" opacity=".07"/>',
    '<ellipse cx="' + FLX + '" cy="787" rx="80" ry="7" fill="#3d4280" opacity=".07"/>',

    // ── 황산병(뒤: 속 색)
    '<g class="pop" style="--d:.05s"><g id="sAcB"><path d="' + acidD(ACX) + '" fill="#f7f8fd"/>' +
    '<g clip-path="url(#sAcClip)"><rect x="' + (ACX - 108) + '" y="' + ALIQ + '" width="216" height="300" fill="#f6e2b4" opacity=".8"/>' +
    '<path d="M' + (ACX - 108) + ' ' + ALIQ + ' H' + (ACX + 108) + '" stroke="#e0b96a" stroke-width="2.4" opacity=".85"/></g></g></g>',

    // ── 메스실린더(속 + 유리 한 묶음 — 기울일 때 함께 돈다)
    '<g id="sCyGrp">',
    ' <g clip-path="url(#sCyClip)"><rect id="sCyLiq" x="1268" y="742" width="124" height="24" fill="url(#sgAmber)" opacity="0"/></g>',
    ' <g class="pop" style="--d:.15s">' + cylSVG() + '</g>',
    // 실린더를 쥔 손(기울여 부을 때) — 그림(img/hands/hand_grip.png)을 실린더 좌표계에 얹는다(기울면 함께 돈다)
    ' <g id="sCyHand" opacity="0" filter="url(#fShS)"><g id="sCyHandTf">' + cyHandSVG() + '</g></g></g>',

    // ── 삼각플라스크(속)
    '<g clip-path="url(#sFlClip)"><rect id="sFlLiq" x="' + (FLX - 80) + '" y="' + (FLOOR - 4) + '" width="160" height="20" fill="url(#sgAmber)" opacity="0"/></g>',

    // ── BOD병(변환 묶음): 속 → 유리 → 병을 잡는 두 손
    '<g id="sBodTf">',
    ' <g clip-path="url(#sBodClip)">',
    '  <rect id="sWater" x="880" y="' + TOP_LIQ + '" width="240" height="330" fill="url(#sgWater)"/>',
    '  <rect id="sAmber" x="880" y="' + TOP_LIQ + '" width="240" height="330" fill="url(#sgAmber)" opacity="0"/>',
    '  <rect id="sTurbS" x="878" y="610" width="244" height="26" fill="#c69562" opacity=".45" filter="url(#sBlur)"/>',
    '  <rect id="sTurb" x="878" y="632" width="244" height="156" fill="url(#sgBrown)"/>',
    '  <rect id="sDark" x="878" y="632" width="244" height="156" fill="url(#sgDark)" opacity="0"/>',
    '  <g id="sInk" opacity="0"><ellipse cx="1012" cy="540" rx="30" ry="44" fill="#8c5a2a" filter="url(#sBlur)"/></g>',
    '  <path id="sSurf" d="" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".85"/>',
    ' </g>',
    ' <path d="' + PR.BOD + '" fill="url(#sgGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/>',
    ' <path d="' + PR.BOD + '" fill="none" stroke="#ffffff" stroke-width="2" opacity=".55" transform="translate(1000 630) scale(.962 .986) translate(-1000 -630)"/>',
    ' <ellipse cx="1000" cy="772" rx="100" ry="6" fill="none" stroke="#8f97cf" stroke-width="1.5" opacity=".35"/>',
    ' <path d="M904 640 L904 742" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>',
    ' <path d="M1028 498 L1028 520" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>',
    ' ' + PR.bodLabel(1000, 706),
    ' <g id="sStop">',
    '  <path d="M967 478 L1033 478 L1027 526 L973 526 Z" fill="#eef1fb" stroke="#8f97cf" stroke-width="3" opacity=".95"/>',
    '  <rect x="956" y="446" width="88" height="34" rx="14" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3"/>',
    '  <path d="M970 456 L990 456" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    ' </g>',
    ' <g id="sHold" opacity="0" filter="url(#fShS)">',
    // BOD병을 쥔 두 손 — 코드 벡터 손 대신 그림(img/hands/hand_grip.png · ⑦ 메스실린더·⑧ 전분 점적병과 같은 그림).
    //  오른손은 병 오른쪽에서(소매 오른쪽 위), 왼손은 좌우를 뒤집어 병 왼쪽에서(소매 왼쪽 위). 병 변환 안에 있어 돌리면 함께 돈다.
    '  <g transform="translate(1090 600) scale(' + HOLD_S + ')">' + holdHandSVG() + '</g>',
    '  <g id="sHoldL">' + holdHandSVG() + '</g>',
    ' </g>',
    '</g>',

    // ── 황산병(앞: 유리·글자)
    '<g class="pop" style="--d:.05s"><path d="' + acidD(ACX) + '" fill="#ffffff" fill-opacity=".4" stroke="#b9bfe2" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M' + (ACX - 86) + ' 578 V604" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".9"/>' +
    '<rect x="' + (ACX - 84) + '" y="628" width="168" height="88" rx="10" fill="#ffffff" stroke="#c9cdec" stroke-width="2"/>' +
    '<text x="' + ACX + '" y="664" text-anchor="middle" style="font-size:27px;font-weight:800;fill:#34374e">' + NAME.acid + '</text>' +
    '<text x="' + ACX + '" y="692" text-anchor="middle" style="font-size:17px;font-weight:600;fill:#5b5f78">' + NAME.acidSub + '</text></g>',

    // ── 삼각플라스크(앞: 유리)
    '<g class="pop" style="--d:.2s">' + flaskSVG() + '</g>',

    // ── 맑은 층 100 mL 선
    '<g id="sLine" opacity="0">',
    ' <path id="sLineL" fill="none" stroke="#6e76c8" stroke-width="2.5" stroke-dasharray="9 6"/>',
    ' <path id="sLineB" fill="none" stroke="#4f57a8" stroke-width="3" stroke-linecap="round"/>',
    ' <text id="sLineT1" x="836" text-anchor="end" style="font-size:24px;font-weight:700;fill:#4f57a8;paint-order:stroke;stroke:#ffffff;stroke-width:6px;stroke-linejoin:round">' + NAME.clear + '</text>',
    ' <text id="sLineT2" x="836" text-anchor="end" style="font-size:31px;font-weight:800;fill:#3c4170;paint-order:stroke;stroke:#ffffff;stroke-width:6px;stroke-linejoin:round">100 mL</text>',
    ' <g id="sChk" opacity="0"><rect x="596" y="700" width="206" height="46" rx="12" fill="#f1f7f3" stroke="#a9cdbd" stroke-width="2"/>',
    '  <path d="M614 723 L623 732 L639 714" fill="none" stroke="#2c7a5b" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>',
    '  <text x="652" y="731" style="font-size:18px;font-weight:800;fill:#2c7a5b">100 mL 이상 ✓</text></g>',
    '</g>',

    // ── 붓는 줄기 · 병목을 타고 내려가는 황산
    '<path id="sPour" d="" fill="none" stroke="#e6b25e" stroke-width="9" stroke-linecap="round" stroke-dasharray="16 9" opacity="0"/>',
    '<path id="sWall" d="" fill="none" stroke="#e0a44a" stroke-width="6" stroke-linecap="round" stroke-dasharray="10 7" opacity="0"/>',
    '<path id="sStream" d="" fill="none" stroke="#e6b25e" stroke-width="5" stroke-linecap="round" stroke-dasharray="10 6" opacity="0"/>',

    // ── 피펫(코드) + 손 그림
    '<g id="sT" opacity="0">',
    ' <g transform="' + PIP_TF + '">',
    '  <path d="' + pipD(.4) + '" fill="#dfe8f8" stroke="#3c2c44" stroke-width=".42" stroke-linejoin="round"/>',
    '  <path d="M' + r2(16 - SHW + .5) + ' ' + (BY1 + 3) + 'V' + (TAPER - 4) + '" stroke="#ffffff" stroke-width=".6" stroke-linecap="round" opacity=".9"/>',
    '  <text transform="translate(16 ' + r2((BY0 + BY1) / 2 - .3) + ')" text-anchor="middle" style="font-size:2.3px;font-weight:700;fill:#34374e"><tspan x="0">2</tspan><tspan x="0" dy="2.5">mL</tspan></text>',
    '  <path d="M' + r2(16 - SHW) + ' ' + LV_MARK + 'h' + r2(2 * SHW) + '" stroke="#d64545" stroke-width=".45"/>',
    '  <g clip-path="url(#sPipClip)"><path id="sLiq" d="" fill="#e8b06a" opacity=".8"/><path id="sMen" d="" fill="none" stroke="#c9853a" stroke-width=".45"/></g>',
    ' </g>',
    ' <path id="sHang" d="" fill="#d99a3a"/>',
    '</g>',
    poseSVG(),

    '<g id="sParts"></g>',

    // ── 부르는 말
    '<g id="callouts">',
    ' <g class="co" style="--d:1.1s"><path d="M' + (ACX + 96) + ' 506 l54 -40 l120 0" pathLength="1"/><text x="' + (ACX + 156) + '" y="454">황산용액</text></g>',
    ' <g class="co" style="--d:1.3s"><path d="M1046 462 L1106 414 L1180 414" pathLength="1"/><text x="1114" y="402">' + NAME.stopper + '</text></g>',
    ' <g class="co" style="--d:1.5s"><path d="M1392 566 l58 -32 l84 0" pathLength="1"/><text x="1398" y="522">' + NAME.cyl + '</text></g>',
    ' <g class="co" style="--d:1.7s"><path d="M' + (FLX + 64) + ' 700 l64 -30 l84 0" pathLength="1"/><text x="' + (FLX + 72) + '" y="660">' + NAME.flask + '</text></g>',
    '</g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = {
      t: 0, bx: 0, by: 0, rot: 0, hold: 0,
      seat: 1, stopX: 0, stopY: 0, stopR: 0, squash: 0,
      wl: TOP_LIQ, turb: 1, swirl: 0, dark: 0, amber: 0, ink: 0,
      line: 0, chk: 0, pulse: 0,
      hand: 0, hslide: 1, pw: { s: 1, e: 0 }, toolA: 0,
      lh: { x: 910, y: 610, r: 0 },
      tool: { x: ACX - 260, y: CARRY_Y, lv: LV0, press: '', flow: 0, hang: 0 },
      wall: 0, pour: 0, pourMode: '', pourTo: null, vol: 0, cylV: 0, flV: 0, cyRot: 0, cyHand: 0,
      parts: []
    };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  /** 맑은 층 100 mL 선의 높이 — BOD병 겉모양을 x = 1000 축 회전체로 보고 액면(479)부터 1/3(100 mL) 되는 y */
  function clearLineY() {
    var p = document.querySelector('#sBodClip path'), st = .5, n = 602, R = [], L, i, pt, k, tot = 0, acc = 0;
    function area(j) { var y = 479 + (j + .5) * st, pl = y <= 526 ? 33 - 6 * (y - 478) / 48 : 0; return Math.PI * (R[j] * R[j] - pl * pl); }
    try { L = p.getTotalLength(); } catch (e) { return 0; }
    for (i = 0; i < n; i++) R.push(0);
    for (i = 0; i <= 9000; i++) {
      pt = p.getPointAtLength(L * i / 9000);
      if (pt.x < 1000) continue;
      k = Math.floor((pt.y - 479) / st);
      if (k >= 0 && k < n) R[k] = Math.max(R[k], pt.x - 1000);
    }
    for (i = 1; i < n; i++) if (!R[i]) R[i] = R[i - 1];
    for (i = 0; i < n; i++) tot += area(i) * st;
    for (i = 0; i < n && acc < tot / 3; i++) acc += area(i) * st;
    return 479 + i * st;
  }

  function mount() {
    $('app').classList.add('sc-sulf');
    $('sCyHandTf').setAttribute('transform', 'translate(' + CY_AT.x + ' ' + CY_AT.y + ') rotate(' + CY_AT.rot +
      ') scale(' + (-CY_AT.s) + ' ' + CY_AT.s + ')');
    if (!$('sSafe')) {
      var chip = document.createElement('div');
      chip.id = 'sSafe'; chip.setAttribute('role', 'note');
      chip.innerHTML = '<b>황산 취급 주의</b><span></span>';
      chip.lastChild.textContent = '황산(' + NAME.acidSub + ' · 강산) — 보안경 · 장갑 · 실험복, 병목 벽을 따라 천천히';
      $('stage').appendChild(chip);
    }
    var yc = clearLineY();
    if (yc > 560 && yc < 730) Y100 = Math.round(yc * 10) / 10;
    var mid = (TOP_LIQ + Y100) / 2;
    $('sLineL').setAttribute('d', 'M870 ' + Y100 + ' H1130');
    $('sLineB').setAttribute('d', 'M846 ' + TOP_LIQ + ' H864 M855 ' + TOP_LIQ + ' V' + Y100 + ' M846 ' + Y100 + ' H864');
    $('sLineT1').setAttribute('y', r1(mid - 8)); $('sLineT2').setAttribute('y', r1(mid + 26));
    $('sWall').setAttribute('d', 'M1028 486 C1034 500 1029 512 1027 522 C1024 542 1014 556 1010 574');
  }

  // ───────────────────────────── 그리기
  function drawTool() {
    var Tq = S.tool, lv = Tq.lv, m = '', hw, e;
    $('sT').setAttribute('transform', 'translate(' + r1(Tq.x) + ' ' + r1(Tq.y) + ')');
    $('sT').style.opacity = r2(S.toolA);
    if (lv < 114.4) {
      hw = hwAt(lv); e = Math.min(.9, hw * .3);
      m = 'M' + r2(16 - hw - .6) + ' ' + r2(lv - e) + ' Q16 ' + r2(lv + e) + ' ' + r2(16 + hw + .6) + ' ' + r2(lv - e);
    }
    $('sLiq').setAttribute('d', m ? m + ' L32 116 L0 116 Z' : '');
    $('sMen').setAttribute('d', m);
    $('sHang').setAttribute('d', Tq.hang > .02 ? PR.dropD(0, 512.5, 4.3 * Tq.hang) : '');
  }
  function drawPose(dt) {
    var vis = Math.max(0, Math.min(1, S.hand * (1 - S.hslide))), g = $('sPose');
    g.style.display = vis > .01 ? '' : 'none'; g.setAttribute('opacity', r2(vis));
    g.setAttribute('transform', 'translate(' + r1(S.tool.x - 300 * S.hslide) + ' ' + r1(S.tool.y) + ')');
    var want = S.tool.press === 'e' ? 'e' : 's', k = Math.min(1, dt * 9);
    ['s', 'e'].forEach(function (n) { S.pw[n] += ((n === want ? 1 : 0) - S.pw[n]) * k; $('sPose' + n).setAttribute('opacity', r2(S.pw[n])); });
  }

  function render(dt) {
    S.t += dt;
    drawTool(); drawPose(dt);

    // 실린더 기울이기(붓는 동안 들어 올리며 돈다)
    var lift = -100 * Math.min(1, Math.abs(S.cyRot) / 70);
    $('sCyGrp').setAttribute('transform', 'translate(0 ' + r1(lift) + ') rotate(' + r1(S.cyRot) + ' ' + CYX + ' 700)');

    // BOD병: 들기·기울이기
    $('sBodTf').setAttribute('transform', 'translate(' + r1(S.bx) + ' ' + r1(S.by) + ') rotate(' + r1(S.rot) + ' 1000 700)');

    var wl = r1(S.wl);
    $('sWater').setAttribute('y', wl); $('sWater').setAttribute('height', r1(800 - S.wl));
    $('sAmber').setAttribute('y', wl); $('sAmber').setAttribute('height', r1(800 - S.wl));
    $('sAmber').setAttribute('opacity', r2(S.amber));
    $('sSurf').setAttribute('d', S.wl > 481 ? 'M880 ' + wl + ' L1120 ' + wl : '');
    var yTop = r1((Y100 + 14) + (S.wl + 6 - (Y100 + 14)) * S.swirl);   // 섞는 동안에는 침전이 병 전체로 퍼진다
    $('sTurb').setAttribute('y', yTop); $('sTurb').setAttribute('height', r1(788 - yTop)); $('sTurb').style.opacity = r2(S.turb);
    $('sTurbS').setAttribute('y', r1(yTop - 22)); $('sTurbS').style.opacity = r2(S.turb * .5);
    $('sDark').setAttribute('y', yTop); $('sDark').setAttribute('height', r1(788 - yTop)); $('sDark').style.opacity = r2(S.dark * S.turb);
    $('sInk').style.opacity = r2(S.ink * .8);

    // 열어 둔 마개는 병을 들거나 기울여도 바닥에 그대로 있다(병 묶음 안에 있으므로 병의 변환을 되돌린다)
    $('sStop').setAttribute('transform', (S.seat ? '' : 'rotate(' + r1(-S.rot) + ' 1000 700) translate(' + r1(-S.bx) + ' ' + r1(-S.by) + ') ') + 'translate(' + r1(S.stopX) + ' ' + r1(S.stopY) + ') rotate(' + r1(S.stopR * 180) + ' 1000 486) translate(1000 526) scale(1 ' + (1 - .06 * S.squash).toFixed(3) + ') translate(-1000 -526)');
    $('sHoldL').setAttribute('transform', 'translate(' + r1(S.lh.x) + ' ' + r1(S.lh.y) + ') rotate(' + r1(S.lh.r) + ') scale(' + (-HOLD_S) + ' ' + HOLD_S + ')');
    $('sHold').style.opacity = r2(S.hold);
    $('sCyHand').style.opacity = r2(S.cyHand);

    $('sLine').style.opacity = r2(S.line);
    if (S.line > .01) $('sLineL').setAttribute('stroke-width', r2(2.5 + .5 * S.pulse));

    var a = S.tool, atBod = Math.abs(a.x - BODX) < 4;
    $('sWall').style.opacity = r2(S.wall * .95);
    $('sWall').setAttribute('stroke-dashoffset', r1(-(S.t * 60) % 17));
    if (a.flow > .02 && atBod) {
      $('sStream').setAttribute('d', 'M' + r1(a.x) + ' ' + r1(a.y + 508) + ' L' + r1(a.x) + ' ' + r1(S.wl + 4));
      $('sStream').style.opacity = r2(a.flow * .9);
      $('sStream').setAttribute('stroke-dashoffset', r1(-(S.t * 90) % 16));
    } else $('sStream').style.opacity = 0;

    var cyY = r1(cy(S.cylV));
    $('sCyLiq').setAttribute('y', cyY); $('sCyLiq').setAttribute('height', r1(766 - cy(S.cylV)));
    $('sCyLiq').style.opacity = S.cylV > .3 ? 1 : 0;

    var fy = r1(FLOOR - 4 - 68 * Math.min(1, S.flV / 200));
    $('sFlLiq').setAttribute('y', fy); $('sFlLiq').setAttribute('height', r1(FLOOR + 6 - fy));
    $('sFlLiq').style.opacity = S.flV > .3 ? 1 : 0;

    var po = $('sPour');
    if (S.pour > .02) {
      var f = pourMouth(lift), t = S.pourTo || [CYX, CY_TOP + 16], mx = (f[0] + t[0]) / 2, my = (f[1] + t[1]) / 2 - 14;
      po.setAttribute('d', 'M' + r1(f[0]) + ' ' + r1(f[1]) + ' Q' + r1(mx) + ' ' + r1(my) + ' ' + r1(t[0]) + ' ' + r1(t[1]));
      po.style.opacity = r2(S.pour);
      po.setAttribute('stroke-dashoffset', r1(-(S.t * 150) % 25));
    } else po.style.opacity = 0;

    var html = '';
    S.parts = S.parts.filter(function (p) { p.vy += 800 * dt; p.x += (p.vx || 0) * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0 && p.y < p.floor; });
    S.parts.forEach(function (p) { html += '<path d="' + PR.dropD(p.x, p.y, p.r) + '" fill="' + p.col + '" opacity="' + r1(Math.min(1, p.life * 2.5)) + '"/>'; });
    $('sParts').innerHTML = html;
  }

  /** (x, y) 를 (cx, cy) 둘레로 a 도 돌린 자리 */
  function rotPt(x, y, cx, cy, a) { var r = a * Math.PI / 180, dx = x - cx, dy = y - cy; return [cx + dx * Math.cos(r) - dy * Math.sin(r), cy + dx * Math.sin(r) + dy * Math.cos(r)]; }
  /** 지금 붓는 병의 입(병목 끝) 자리 — 병·실린더의 변환을 그대로 따른다 */
  function pourMouth(lift) {
    if (S.pourMode === 'cyl') { var p = rotPt(CYX, CY_TOP, CYX, 700, S.cyRot); return [p[0], p[1] + lift]; }
    var q = rotPt(1000, 479, 1000, 700, S.rot); return [q[0] + S.bx, q[1] + S.by];
  }

  function splash() {
    MG.fx('splash');
    for (var i = 0; i < 10; i++) {
      var sd = i % 2 ? 1 : -1;
      S.parts.push({ x: 1000 + sd * (40 + Math.random() * 8), y: 470, vx: sd * (60 + Math.random() * 110), vy: -(110 + Math.random() * 150), r: 3 + Math.random() * 3, life: 1, col: '#e6b25e', floor: 800 });
    }
  }

  // ───────────────────────────── 원자 동작
  var ACT = {
    /** 황산병에서 2 mL 빨아올리기(손이 왼쪽에서 들어와 병 위에 선다) */
    suck: function () {
      S.tool.x = ACX - 260; S.tool.y = CARRY_Y; S.tool.lv = LV0;
      S.toolA = 1;
      tween(S, 'hand', 1, .35, easeOut);
      return tween(S, 'hslide', 0, .7, easeBack)
        .then(function () { return Promise.all([tween(S.tool, 'x', ACX, .9, easeIO), tween(S.tool, 'y', 40, .9, easeIO)]); })
        .then(function () { return tween(S.tool, 'y', ACID_LV, .8, easeIO); })
        .then(function () { S.tool.press = 's'; return tween(S.tool, 'lv', BY0 + 2, .6, easeIO); })
        .then(function () { return tween(S.tool, 'lv', LV_OVER, 2, easeIO); })
        .then(function () { return tween(S.tool, 'lv', LV_MARK, .8, easeOut); })
        .then(function () { S.tool.press = ''; return wait(220); });
    },
    /** 입구 위로 옮겨 세우기 */
    moveToMouth: function () {
      return tween(S.tool, 'y', CARRY_Y, .8, easeIO)
        .then(function () { return tween(S.tool, 'x', BODX, 1.5, easeIO); })
        .then(function () { return tween(S.tool, 'y', BODY_Y, 1, easeIO); });
    },
    /** 병목 벽을 따라 2 mL 내보내기 */
    give: function () {
      S.tool.press = 'e';
      tween(S, 'wall', 1, .4);
      MG.later(function () { tween(S, 'ink', 1, 1.1); tween(S, 'dark', 1, 1.4, easeOut); tween(S, 'wl', TOP_LIQ + 6, 2.2); }, 500);
      return tween(S.tool, 'lv', LV_LAST, 2.2, easeIO)
        .then(function () { return tween(S.tool, 'lv', LV0, .4, easeOut); })
        .then(function () { S.tool.press = ''; S.tool.hang = 1; return tween(S.tool, 'hang', 0, .5, easeOut); })
        .then(function () { return tween(S, 'wall', 0, .6); });
    },
    /** 손·피펫 물러나기 */
    away: function () {
      return Promise.all([tween(S, 'hand', 0, .5, easeIO), tween(S.tool, 'y', CARRY_Y, .7, easeIO)])
        .then(function () { return tween(S, 'hslide', 1, .7, easeIO); })
        .then(function () { return tween(S, 'toolA', 0, .35); });
    },
    /** 마개 열기(빼서 왼쪽에 뒤집어 세움) */
    stopperOff: function () {
      S.seat = 0;
      return tween(S, 'stopY', -140, .9, easeIO)
        .then(function () { return Promise.all([tween(S, 'stopX', STOP_X, 1, easeIO), tween(S, 'stopR', 1, 1, easeIO)]); })
        .then(function () { return tween(S, 'stopY', 236, .8, easeIO); });
    },
    /** 마개 닫기 */
    stopperOn: function () {
      return tween(S, 'stopY', -140, .8, easeIO)
        .then(function () { return Promise.all([tween(S, 'stopX', 0, 1, easeIO), tween(S, 'stopR', 0, 1, easeIO)]); })
        .then(function () { return tween(S, 'stopY', 0, .9, easeIO); })
        .then(function () { S.seat = 1; S.wl = TOP_LIQ; splash(); return tween(S, 'squash', 1, .08, easeOut); })
        .then(function () { return tween(S, 'squash', 0, .14, easeOut); });
    },
    /** 병을 거꾸로 뒤집었다 세우기 */
    invert: function () {
      return tween(S, 'rot', 180, .95, easeIO)
        .then(function () { return wait(240); })
        .then(function () { return tween(S, 'rot', 0, .9, easeIO); })
        .then(function () { return wait(180); });
    }
  };

  // ───────────────────────────── 단계별 시작 상태(?step= 바로 가기)
  function settled() {
    put({ stopX: 0, stopY: 0, stopR: 0, seat: 1, wl: TOP_LIQ, turb: 1, swirl: 0, dark: 0, amber: 0, ink: 0, line: 1, bx: 0, by: 0, rot: 0, hold: 0, cyRot: 0 });
    S.lh = { x: 910, y: 610, r: 0 };
  }
  function opened() { settled(); put({ stopX: STOP_X, stopY: 236, stopR: 1, seat: 0 }); }
  function acidIn() { opened(); put({ dark: 1, ink: 0, wl: TOP_LIQ + 6 }); }
  function dissolved() { settled(); put({ dark: 0, turb: 0, amber: 1, wl: TOP_LIQ + 6, line: 0 }); }
  var SETUP = {
    P01: function () { settled(); },
    P02: function () { settled(); },
    P03: function () { opened(); },
    P04: function () { acidIn(); },
    P05: function () { dissolved(); },
    P06: function () { dissolved(); put({ cylV: 200, wl: 660, stopX: STOP_X, stopY: 236, stopR: 1, seat: 0 }); }
  };

  // ───────────────────────────── 단계 표
  var STEPS = [
    {
      id: 'P01', name: '맑은 층 확인', cam: 'bod',
      guide: '2분 넘게 세워 두었어요.\n황산을 넣어도 될까요?',
      ch: [
        { t: '맑아 보이면 양은 상관없어요', bad: '맑은 층이 100 mL 이상이어야\n황산을 넣을 수 있어요.' },
        { t: '맑은 층이 100 mL 이상이면 넣어요', ok: true },
        { t: '흔들어 침전을 다시 섞은 뒤 넣어요', bad: '흔들면 침전이 다시 떠올라\n맑은 층이 사라져요.' }
      ],
      setup: SETUP.P01,
      enter: function () { return tween(S, 'line', 1, .7, easeOut); },
      run: function () {
        tween(S, 'pulse', 1, .5, easeOut);
        return wait(500).then(function () {
          tween(S, 'chk', 1, .5, easeOut);
          say('맑은 층이 100 mL 넘게 생겼어요.\n이제 황산을 넣을 수 있어요.', 'ok');
          return wait(2100);
        }).then(function () { tween(S, 'chk', 0, .5); return tween(S, 'pulse', 0, .6); });
      }
    },
    {
      id: 'P02', name: '마개 열기', cam: 'neck',
      guide: '맑은 층이 100 mL 넘게 생겼어요.\n황산을 넣으려면 먼저?',
      ch: [
        { t: '마개를 열어 옆에 세워 둬요', ok: true },
        { t: '마개를 닫은 채 병 밖에서 부어요', bad: '마개가 닫혀 있으면\n황산이 들어가지 않아요.' },
        { t: '마개를 비스듬히 얹어 둬요', bad: '틈이 있으면 시료가 넘치고\n공기가 섞여요.' }
      ],
      setup: SETUP.P02,
      run: function () {
        MG.later(function () { say('마개를 열어 두어야\n병목으로 황산을 넣을 수 있어요.', 'ok'); }, 1300);
        return ACT.stopperOff().then(function () { return wait(1900); });
      }
    },
    {
      id: 'P03', name: '황산 2 mL', cam: 'acid',
      guide: '황산은 얼마나, 어떻게 넣을까요?',
      ch: [
        { t: '진한 황산을 20 mL 부어 넣어요', bad: '원문은 황산 2 mL예요.\n많이 넣으면 적정값이 틀려요.' },
        { t: '시료 속에 피펫 끝을 담가 1 mL 넣어요', bad: '황산은 병목으로 2 mL예요.\n피펫 끝을 시료에 담그지 않아요.' },
        { t: '3 M 황산 2 mL를 병목 벽을 따라 넣어요', ok: true }
      ],
      setup: SETUP.P03,
      run: function () {
        return ACT.suck()
          .then(function () { say('홀피펫으로 2 mL를 정확히 재요.\n표선에 맞추면 2 mL예요.', 'ok'); return wait(1300); })
          .then(function () { return Promise.all([camTo('mouth', 1.3), ACT.moveToMouth()]); })
          .then(function () {
            say('병목 안쪽 벽을 따라 천천히 넣어요.\n갈색 침전이 더 진해져요.', 'ok');
            return ACT.give();
          })
          .then(function () { return wait(1800); })
          .then(function () { return ACT.away(); });
      }
    },
    {
      id: 'P04', name: '마개 잡고 회전', cam: 'mix',
      guide: '황산을 넣자 갈색이 진해졌어요.\n마개를 닫고 어떻게 섞을까요?',
      ch: [
        { t: '마개를 손으로 꾹 잡고 뒤집어 가며 돌려요', ok: true },
        { t: '마개를 연 채로 흔들어 섞어요', bad: '마개 없이 흔들면 황산이 튀어요.\n마개부터 닫아요.' },
        { t: '그대로 두고 2분 더 기다려요', bad: '가만히 두면 침전이 녹지 않아요.\n병을 돌려야 해요.' }
      ],
      setup: SETUP.P04,
      run: function () {
        return Promise.all([tween(S, 'ink', 0, .8), ACT.stopperOn()])
          .then(function () { say('기포가 남지 않게 마개를 닫아요.', 'ok'); return wait(1300); })
          .then(function () { return Promise.all([tween(S, 'hold', 1, .45, easeOut), tween(S, 'line', 0, .6), tween(S, 'bx', -170, .9, easeIO), tween(S, 'by', -90, .9, easeIO)]); })
          .then(function () {
            say('뒤집기 전에 마개를 손으로 꾹 눌러 잡아요.\n마개가 빠지면 시료가 쏟아져요.', 'ok');
            return Promise.all([tween(S.lh, 'x', 1000, .8, easeIO), tween(S.lh, 'y', 452, .8, easeIO), tween(S.lh, 'r', -62, .8, easeIO)]);
          })
          .then(function () { return tween(S, 'swirl', 1, .7, easeOut); })
          .then(function () { return ACT.invert(); })
          .then(function () {
            tween(S, 'turb', 0, 2.2, easeIO); tween(S, 'dark', 0, 2.2, easeIO); tween(S, 'amber', 1, 2.4, easeIO);
            return ACT.invert();
          })
          .then(function () { return ACT.invert(); })
          .then(function () { return Promise.all([tween(S.lh, 'x', 910, .6, easeIO), tween(S.lh, 'y', 610, .6, easeIO), tween(S.lh, 'r', 0, .6, easeIO)]); })
          .then(function () { return Promise.all([tween(S, 'bx', 0, .9, easeIO), tween(S, 'by', 0, .9, easeIO), tween(S, 'hold', 0, .45)]); })
          .then(function () { say('갈색 침전이 다 녹아 맑은 황갈색이 됐어요.\n유리된 요오드예요.', 'ok'); return wait(2000); });
      }
    },
    {
      id: 'P05', name: '200 mL 취하기', cam: 'pour',
      guide: '맑은 황갈색 용액이 됐어요.\n200 mL는 어떻게 취할까요?',
      ch: [
        { t: 'BOD병째로 삼각플라스크에 부어요', bad: '시료량을 정확히 알아야 해요.\n200 mL를 재어야 해요.' },
        { t: '메스실린더에 200 mL까지 받아요', ok: true },
        { t: '비커에 눈대중으로 따라요', bad: '눈대중은 안 돼요.\n눈금이 있는 메스실린더로 재요.' }
      ],
      setup: SETUP.P05,
      run: function () {
        tween(S, 'line', 0, .5);
        return ACT.stopperOff().then(function () { return Promise.all([tween(S, 'hold', 1, .45, easeOut), tween(S, 'by', -230, 1, easeIO), tween(S, 'bx', 132, 1, easeIO)]); })
          .then(function () { return tween(S, 'rot', 80, 1.1, easeIO); })
          .then(function () {
            S.pourMode = 'bod'; S.pourTo = [1332, 484]; S.pour = 1;
            say('눈금 200 mL까지 받아요.', 'ok');
            return Promise.all([tween(S, 'vol', 200, 2.8, easeIO), tween(S, 'cylV', 200, 2.8, easeIO), tween(S, 'wl', 660, 2.8, easeIO)]);
          })
          .then(function () { S.cylV = 200; S.pour = 0; return tween(S, 'rot', 0, 1, easeIO); })
          .then(function () { return Promise.all([tween(S, 'bx', 0, 1, easeIO), tween(S, 'by', 0, .9, easeIO)]); })
          .then(function () { tween(S, 'hold', 0, .45); return wait(1500); });
      }
    },
    {
      id: 'P06', name: '삼각플라스크로', cam: 'flask',
      guide: '메스실린더에 200 mL를 맞췄어요.\n다음은?',
      ch: [
        { t: '메스실린더에 그대로 두고 적정해요', bad: '적정은 삼각플라스크에서 해요.\n흔들어 섞기가 어려워요.' },
        { t: '옮기며 증류수를 더 넣어요', bad: '물을 더 넣으면 시료량이 달라져\n용존산소 값이 틀려요.' },
        { t: '삼각플라스크로 옮겨요', ok: true }
      ],
      setup: SETUP.P06,
      run: function () {
        tween(S, 'cyHand', 1, .4, easeOut);
        return tween(S, 'cyRot', 70, 1.1, easeIO)
          .then(function () {
            S.pourMode = 'cyl'; S.pourTo = [1620, 552]; S.pour = 1;
            say('시료 200 mL를 삼각플라스크로 옮겨요.', 'ok');
            return Promise.all([tween(S, 'flV', 200, 2.4, easeIO), tween(S, 'cylV', 0, 2.4, easeIO)]);
          })
          .then(function () { S.pour = 0; return tween(S, 'cyRot', 0, 1, easeIO); })
          .then(function () { tween(S, 'cyHand', 0, .4); say('이제 적정할 준비가 됐어요.', 'ok'); return wait(1800); });
      }
    }
  ];

  // ───────────────────────────── 등록
  MG.scene({
    id: 'sulfuric',
    part: 7,
    docTitle: '황산 넣기 모션그래픽',
    brand: '용존산소 · ③ 황산 넣기',
    label: '황산 넣기 장면',
    defs: DEFS,
    svg: SVG,
    cams: {
      wide: [40, 60, 1800, 815],
      bod: [600, 330, 1300, 815],
      neck: [870, 350, 1170, 815],
      acid: [40, 260, 940, 800],
      mouth: [700, 140, 1300, 660],
      mix: [640, 230, 1160, 815],                                      // ④ 마개 닫고 회전: 두 손으로 든 병(bx -170 → 830)을 화면 가운데
      pour: [1030, 280, 1520, 815],
      flask: [1180, 360, 1800, 815]
    },
    home: 'wide',
    title: { x: 40, y: 160, h: '③ 황산 넣기', sub: '침전을 녹여 유리 요오드로 · 시료 200 mL 분취' },
    done: {
      label: '황산 넣기 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 황산 2 mL · 시료 200 mL'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 적정이에요.'; }
    },
    next: { k: '④', t: '적정 · 다음 파트', scene: 'titration' },
    steps: STEPS,
    fresh: fresh,
    mount: mount,
    render: render,
    flow: function () { return Math.max(S.pour || 0, (S.tool.flow || 0) * .5); },   // 물 흐르는 소리 크기(js/sound.js)
    outro: function () { tween(S, 'line', 0, .5); tween(S, 'chk', 0, .4); return camTo('wide', 1.6); },
    inspect: function () {
      return {
        seat: S.seat, stopX: r1(S.stopX), wl: r1(S.wl), turb: r2(S.turb), dark: r2(S.dark), amber: r2(S.amber), line: r2(S.line),
        hand: r2(S.hand), toolA: r2(S.toolA), tx: r1(S.tool.x), ty: r1(S.tool.y), lv: r2(S.tool.lv), press: S.tool.press,
        cylV: r1(S.cylV), flV: r1(S.flV), vol: r1(S.vol), cyRot: r1(S.cyRot), y100: Y100, lhx: r1(S.lh.x), lhy: r1(S.lh.y),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; })
      };
    }
  });
})(window.MG);
