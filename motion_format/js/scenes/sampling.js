/* ① 채수 장면 — 사이펀으로 BOD병에 시료 받기 (게임 st1_sampling.js D1a~D1h 와 같은 순서·같은 정답)
 *  - 엔진(js/engine.js)에 MG.scene({...}) 으로 등록한다. 카메라·자막·보기·진행은 엔진이 맡는다.
 *  - 여기에는 그림(SVG)·상태(S)·그리기(render)·단계(STEPS)·단계별 시작 상태(setup)만 있다.
 *  원본: motion_sampling (그림·문구·타이밍 그대로 옮김)
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, until = MG.until, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;

  // ───────────────────────────── 그림(엔진이 <defs> 와 <g id="scene"> 에 넣는다)
  var DEFS = [
    '<linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f6"/><stop offset="1" stop-color="#6fb6de"/></linearGradient>',
    '<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient>',
    '<linearGradient id="gTank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eceefa"/></linearGradient>',
    '<clipPath id="cBottle"><path id="bottleClipPath" d=""/></clipPath>',
    '<clipPath id="cWater"><path id="waterClip" d=""/></clipPath>',
    '<mask id="mPinch" maskUnits="userSpaceOnUse" x="-800" y="-600" width="3200" height="2100"><rect x="-800" y="-600" width="3200" height="2100" fill="#fff"/><rect id="pinchCut" x="-16" y="-20" width="32" height="40" fill="#000" opacity="0"/></mask>'
  ].join('\n');
  var SVG = [
    '<line x1="-800" y1="800" x2="2400" y2="800" stroke="#d6d9f0" stroke-width="3"/>',
    '',
    '<!-- 선반 + 물통 -->',
    '<g id="tankG" class="pop" style="--d:.05s">',
    '  <rect x="110" y="268" width="380" height="14" rx="7" fill="#cfd3ec"/>',
    '  <path d="M150 282 L150 330 L200 282 Z M450 282 L450 330 L400 282 Z" fill="#cfd3ec"/>',
    '  <g filter="url(#fSh)">',
    '    <rect x="150" y="62" width="270" height="206" rx="34" fill="url(#gTank)" stroke="#c4c8e8" stroke-width="3"/>',
    '    <path id="tankWater" d="M153 140 L417 140 L417 234 Q417 265 386 265 L184 265 Q153 265 153 234 Z" fill="url(#gWater)" opacity=".45"/>',
    '    <path id="tankSurf" d="M153 140 L417 140" stroke="#6fb6de" stroke-width="3" opacity=".6"/>',
    '    <rect x="230" y="38" width="110" height="32" rx="10" fill="#6e76c8"/>',
    '  </g>',
    '  <text x="285" y="118" class="sv-lbl" text-anchor="middle">증류수</text>',
    '  <text x="285" y="214" class="sv-sub" text-anchor="middle">사이펀 물통</text>',
    '  <rect x="418" y="220" width="40" height="24" rx="6" fill="#aab0d4"/>',
    '  <g id="lever"><rect x="436" y="203" width="74" height="16" rx="8"/><circle cx="440" cy="211" r="11" fill="#fff" stroke="#8d93c4" stroke-width="3"/><g id="lvHand" opacity="0" filter="url(#fShS)" transform="translate(514 211) scale(.85) translate(-500 -211)"><rect x="512" y="150" width="70" height="96" rx="24" fill="#fff" stroke="#c9cdec" stroke-width="3" transform="rotate(-25 547 198)"/><path d="M478 186 C500 176 528 182 532 204 C536 226 520 240 498 238 C482 236 470 226 470 210 C470 198 472 190 478 186 Z" class="skin"/><path d="M482 218 q7 6 14 0 M500 222 q7 6 14 0" fill="none" stroke="#dc9f7b" stroke-width="2.5" stroke-linecap="round"/></g></g>',
    '</g>',
    '',
    '<ellipse cx="1010" cy="806" rx="230" ry="12" fill="#3d4280" opacity=".08"/>',
    '<!-- 수조(뒤) -->',
    '<g id="basinBack" class="pop" style="--d:.35s">',
    '  <rect x="820" y="690" width="380" height="110" rx="16" fill="#e3e8f8" opacity=".85"/>',
    '  <rect id="basinWater" x="826" y="760" width="368" height="38" rx="10" fill="url(#gWater)" opacity=".75"/>',
    '  <ellipse id="ripL" cx="884" cy="760" rx="10" ry="2" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0"/><ellipse id="ripR" cx="1116" cy="760" rx="10" ry="2" fill="none" stroke="#ffffff" stroke-width="2.5" opacity="0"/>',
    '</g>',
    '',
    '<!-- BOD병: 물 -->',
    '<g id="bwG" class="pop" style="--d:.25s"><g id="bwFlip">',
    '  <g clip-path="url(#cBottle)"><path id="water" d="" fill="url(#gWater)"/><path id="surf" d="" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".8"/></g>',
    '  <ellipse id="dome" cx="1000" cy="478" rx="44" ry="0" fill="#bfe4f6" stroke="#7fbfe3" stroke-width="2"/>',
    '</g></g>',
    '',
    '<!-- 손(뒤: 엄지) -->',
    '<g id="handBack" class="hand" filter="url(#fShS)"><g class="hf"><g id="thumb"><path d="M-15 0 C-16 30 -13 60 -8 72 C-4 80 8 80 11 72 C16 60 17 30 16 0 Z" class="skin"/><ellipse cx="1.5" cy="66" rx="4.5" ry="6.5" fill="#fbe3d3"/></g></g></g>',
    '',
    '<!-- 호스 -->',
    '<g id="hoseG" class="pop" style="--d:.45s">',
    '<g id="hoseInner" mask="url(#mPinch)">',
    '  <path id="hoseOut" d="" fill="none" stroke="#c97b4f" stroke-width="26" stroke-linecap="round"/>',
    '  <path id="hoseIn" d="" fill="none" stroke="#eca274" stroke-width="18" stroke-linecap="round"/>',
    '  <path id="hoseHi" d="" fill="none" stroke="#f9d2b4" stroke-width="4" stroke-linecap="round" opacity=".9"/>',
    '  <path id="hoseFlow" d="" fill="none" stroke="#dff2fc" stroke-width="7" stroke-linecap="round" stroke-dasharray="0.1 6" pathLength="100" opacity="0"/>',
    '  <path id="stream" d="" fill="none" stroke="#8fcbec" stroke-width="9" stroke-linecap="round" stroke-dasharray="18 10" opacity="0"/>',
    '</g>',
    '<g id="pinchSeg" opacity="0"><path id="psOut" d="" fill="#c97b4f"/><path id="psIn" d="" fill="#eca274"/></g>',
    '</g>',
    '<g id="wetG" clip-path="url(#cWater)"><path id="hoseWet" d="" fill="none" stroke="#bfe4f6" stroke-width="26" stroke-linecap="round" opacity=".3" transform="translate(2 0)"/></g>',
    '',
    '<!-- BOD병: 유리·넘침·마개 -->',
    '<g id="bgG" class="pop" style="--d:.25s"><g id="bgFlip">',
    '  <g id="spillL" opacity="0"><path d="M952 478 L958 489 L958 520 C954 548 888 558 885 606" fill="none" stroke="#9fd3ef" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path class="sflow" d="M952 478 L958 489 L958 520 C954 548 888 558 885 606" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 18" opacity=".9"/></g>',
    '  <g id="spillR" opacity="0"><path d="M1048 478 L1042 489 L1042 520 C1046 548 1112 558 1115 606" fill="none" stroke="#9fd3ef" stroke-width="11" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/><path class="sflow" d="M1048 478 L1042 489 L1042 520 C1046 548 1112 558 1115 606" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 18" opacity=".9"/></g>',
    '  <path id="glass" d="" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/>',
    '  <path id="glassIn" d="" fill="none" stroke="#ffffff" stroke-width="2" opacity=".55" transform="translate(1000 630) scale(.962 .986) translate(-1000 -630)"/>',
    '  <ellipse cx="1000" cy="772" rx="100" ry="6" fill="none" stroke="#8f97cf" stroke-width="1.5" opacity=".35"/>',
    '  <path d="M904 640 L904 742" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>',
    '  <path d="M972 498 L972 520" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>',
    '  <path d="M962 485 Q1000 478 1038 485" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".9"/>',
    '  ' + (window.MGP ? window.MGP.bodLabel(1000, 706) : ''), // 병 몸통 글자표 BOD / 300 mL (js/props.js — ② 시약과 같이 씀)
    '  <g id="stopper" opacity="0">',
    '    <path d="M967 478 L1033 478 L1027 526 L973 526 Z" fill="#eef1fb" stroke="#8f97cf" stroke-width="3" opacity=".95"/>',
    '    <rect x="956" y="446" width="88" height="34" rx="14" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3"/>',
    '    <path d="M970 456 L990 456" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    '  </g>',
    '</g></g>',
    '',
    '<!-- 수조(앞 테) -->',
    '<g class="pop" style="--d:.35s">',
    '  <rect id="basinWaterF" x="826" y="760" width="368" height="38" rx="10" fill="url(#gWater)" opacity=".28"/>',
    '  <line id="basinSurf" x1="828" y1="760" x2="1192" y2="760" stroke="#ffffff" stroke-width="1.5" opacity=".85"/>',
    '  <g id="bottleRip" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".9"><path id="brL" d=""/><path id="brR" d=""/></g>',
    '  <rect x="820" y="690" width="380" height="110" rx="16" fill="none" stroke="#b9c0e4" stroke-width="3"/>',
    '  <rect x="820" y="784" width="380" height="16" rx="8" fill="#d5daf2" opacity=".7"/>',
    '</g>',
    '',
    '<!-- 손(앞) -->',
    '<g id="handFront" class="hand" filter="url(#fShS)"><g class="hf">',
    '  <rect x="20" y="-270" width="96" height="132" rx="28" fill="#ffffff" stroke="#c9cdec" stroke-width="3" transform="rotate(18 68 -150)"/>',
    '  <rect x="30" y="-170" width="92" height="20" rx="10" fill="#e0e3f3" transform="rotate(18 68 -150)"/>',
    '  <path d="M8 -150 C40 -166 100 -160 110 -124 C118 -96 104 -64 76 -60 C58 -57 40 -60 26 -66 C10 -74 2 -94 2 -116 C2 -134 0 -146 8 -150 Z" class="skin"/>',
    '  <path d="M34 -72 q9 7 18 0 M58 -68 q9 7 18 0 M82 -74 q8 6 15 -1" fill="none" stroke="#dc9f7b" stroke-width="3" stroke-linecap="round"/>',
    '  <g id="index"><path d="M-13 -100 C-14 -64 -12 -32 -8 -15 C-6 -6 8 -6 10 -15 C14 -32 17 -64 17 -100 Z" class="skin"/><ellipse cx="1.5" cy="-21" rx="4.5" ry="6.5" fill="#fbe3d3"/></g>',
    '  <g id="squeeze" opacity="0" stroke="#6e76c8" stroke-width="4" stroke-linecap="round" fill="none">',
    '    <path d="M-40 -6 l-16 -8"/><path d="M-42 10 l-17 6"/><path d="M40 -6 l16 -8"/><path d="M42 10 l17 6"/>',
    '  </g>',
    '</g></g>',
    '',
    '<g id="holdHands" opacity="0" filter="url(#fShS)">',
    '  <g>',
    '    <rect x="1140" y="380" width="140" height="86" rx="28" fill="#fff" stroke="#c9cdec" stroke-width="3"/>',
    '    <rect x="1136" y="386" width="16" height="74" rx="8" fill="#e0e3f3"/>',
    '    <path d="M1100 388 Q1150 382 1156 412 L1156 448 Q1150 470 1112 468 Q1088 464 1088 430 Q1088 394 1100 388 Z" class="skin"/>',
    '    <path d="M1108 394 L1056 395.5 C1046 395.5 1046 412.5 1056 412.5 L1108 414 Z" class="skin"/><path d="M1108 416 L1052 417.5 C1042 417.5 1042 434.5 1052 434.5 L1108 436 Z" class="skin"/><path d="M1106 439 L1062 440.4 C1052 440.4 1052 455.6 1062 455.6 L1106 457 Z" class="skin"/>',
    '    <path d="M1052 404 q0 0 0 0 M1060 396 v16 M1062 418 v16 M1068 440 v15" fill="none" stroke="#dc9f7b" stroke-width="2.5" stroke-linecap="round"/>',
    '  </g>',
    '  <g transform="translate(32.6 2) rotate(-20 1000 600)">',
    '    <rect x="952" y="578" width="98" height="52" rx="24" fill="#fff" stroke="#c9cdec" stroke-width="3"/>',
    '    <path d="M968 556 Q1000 546 1032 556 Q1044 576 1030 598 Q1000 606 970 598 Q956 576 968 556 Z" class="skin"/>',
    '    <path d="M986 572 L987.5 516 C987.5 502 1014.5 502 1014.5 516 L1016 572 Z" class="skin"/><ellipse cx="1001" cy="514" rx="5" ry="7" fill="#fbe3d3"/>',
    '  </g>',
    '</g>',
    '<!-- 튀는 물방울 -->',
    '<g id="parts"></g>',
    '',
    '<!-- 부피 표시 -->',
    '<g id="vol" opacity="0">',
    '  <text id="volN" x="1236" y="600" class="sv-num" text-anchor="end">0</text>',
    '  <text x="1246" y="600" class="sv-unit">mL</text>',
    '  <text id="volS" x="1246" y="634" class="sv-sub2" text-anchor="end">/ 300 mL</text>',
    '</g>',
    '',
    '<!-- 기포 확인 -->',
    '<g id="lens" opacity="0">',
    '  <circle cx="0" cy="0" r="62" fill="#ffffff" fill-opacity=".22" stroke="#6e76c8" stroke-width="7"/>',
    '  <path d="M-30 -30 A42 42 0 0 1 10 -42" stroke="#fff" stroke-width="7" stroke-linecap="round" fill="none"/>',
    '  <rect x="42" y="38" width="22" height="78" rx="11" fill="#6e76c8" transform="rotate(-45 53 77)"/>',
    '</g>',
    '<g id="okG" opacity="0" transform="translate(70 -60)">',
    '  <circle cx="1240" cy="400" r="46" fill="#ffffff" stroke="#2c7a5b" stroke-width="5" filter="url(#fShS)"/>',
    '  <path id="okPath" d="M1218 400 L1234 418 L1264 384" fill="none" stroke="#2c7a5b" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>',
    '  <text x="1300" y="412" class="sv-ok">기포 없음</text>',
    '</g>',
    '',
    '<!-- 부르는 말(콜아웃) -->',
    '<g id="callouts">',
    '  <g class="co" style="--d:1.1s"><path d="M420 110 L520 72 L640 72" pathLength="1"/><text x="530" y="60">증류수 물통</text></g>',
    '  <g class="co" style="--d:1.3s"><path d="M470 204 L560 160 L620 160" pathLength="1"/><text x="570" y="148">콕 (열림)</text></g>',
    '  <g class="co" style="--d:1.5s"><path d="M700 330 L760 250 L880 250" pathLength="1"/><text x="770" y="238">고무호스</text></g>',
    '  <g class="co" style="--d:1.7s"><path d="M1112 620 L1250 540 L1400 540" pathLength="1"/><text x="1260" y="528">BOD병 300 mL</text></g>',
    '  <g class="co" style="--d:1.9s"><path d="M1200 740 L1300 700 L1420 700" pathLength="1"/><text x="1310" y="688">수조</text></g>',
    '</g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = {
      t: 0, hoseA: 1, tipX: 1150, tipY: 650, pinch: 0, hand: 0, slide: 1,
      lever: 0, fill: 0, over: 0, basin: .25,
      stop: 0, stopDY: -170, seat: 0, lift: 0, flip: 0,
      lens: 0, lensX: 880, hold: 0, squash: 0, lvHand: 0, ok: 0, okDraw: 0, vol: 0,
      parts: []
    };
    var tg = $('tankG'); tg.style.opacity = ''; tg.style.transition = '';
  }
  /** 단계 바로 가기(?step=)용 — fresh() 위에 그 단계가 시작될 때의 값을 덮어쓴다 */
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  // ───────────────────────────── 고정 그림: BOD병 모양
  var BOTTLE = 'M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z';
  var hoseEls = [];
  function mount() {
    $('glass').setAttribute('d', BOTTLE);
    $('bottleClipPath').setAttribute('d', BOTTLE);
    $('glassIn').setAttribute('d', BOTTLE);
    hoseEls = ['hoseOut', 'hoseIn', 'hoseHi', 'hoseFlow'].map($);
  }
  /** 부피 비율(0~1) → 물 높이 y. 몸통 85 % · 어깨 13 % · 목 2 % (병 모양대로). 물이 찰 수 있는 아래 776 · 위 470 */
  function levelOf(v) {
    if (v <= .85) return 776 - (v / .85) * 164;
    if (v <= .98) return 612 - ((v - .85) / .13) * 92;
    return 520 - Math.min(1, (v - .98) / .02) * 50;
  }

  // ───────────────────────────── 호스 기하
  var P0 = [458, 232], P1 = [650, 330];
  function hoseCtl() {
    var p3y = Math.min(S.tipY - 120, 440);
    return [P0, P1, [S.p2x, S.p2y], [S.tipX, p3y]];
  }
  /** 호스 가운데 조절점이 끝을 살짝 늦게 따라온다(스프링 — 고무 호스의 2차 움직임) */
  function spring(dt) {
    var tx = S.tipX, ty = Math.min(S.tipY - 120, 440) - 140;
    if (S.p2x == null) { S.p2x = tx; S.p2y = ty; S.p2vx = 0; S.p2vy = 0; }
    var k = 90, c = 2 * Math.sqrt(k) * .55;
    S.p2vx += (k * (tx - S.p2x) - c * S.p2vx) * dt; S.p2vy += (k * (ty - S.p2y) - c * S.p2vy) * dt;
    S.p2x += S.p2vx * dt; S.p2y += S.p2vy * dt;
  }
  function bez(P, t) {
    var u = 1 - t;
    return [u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
            u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]];
  }
  function bezD(P, t) {
    var u = 1 - t;
    return [3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]),
            3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1])];
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function tipInBottle() { return Math.abs(S.tipX - 1000) < 30 && S.tipY > 500; }
  function flowing() { return S.lever < .5 && S.pinch < .5; }

  // ───────────────────────────── 그리기(엔진이 매 프레임 부른다 — viewBox·배경 시차·제목은 엔진 몫)
  function render(dt) {
    S.t += dt;
    spring(dt);

    // 호스
    var P = hoseCtl();
    var d = 'M' + P[0][0] + ' ' + P[0][1] + ' C' + P[1][0] + ' ' + P[1][1] + ' ' + r1(P[2][0]) + ' ' + r1(P[2][1]) + ' ' + r1(P[3][0]) + ' ' + r1(P[3][1]) + ' L' + r1(S.tipX) + ' ' + r1(S.tipY);
    hoseEls.forEach(function (el) { el.setAttribute('d', d); });
    $('hoseInner').setAttribute('opacity', r1(S.hoseA));
    var hi = 'M' + (P[0][0] + 4) + ' ' + (P[0][1] - 5) + ' C' + (P[1][0] + 4) + ' ' + (P[1][1] - 5) + ' ' + r1(P[2][0] - 5) + ' ' + r1(P[2][1]) + ' ' + r1(P[3][0] - 5) + ' ' + r1(P[3][1]);
    $('hoseHi').setAttribute('d', hi);
    var fl = flowing();
    var hf = $('hoseFlow');
    hf.style.opacity = fl ? .85 : 0;
    hf.setAttribute('stroke-dashoffset', r1(-(S.t * 22) % 7));

    // 호스 끝에서 수조로 떨어지는 물줄기
    var inB = tipInBottle();
    var st = $('stream');
    if (fl && !inB) {
      st.setAttribute('d', 'M' + r1(S.tipX) + ' ' + r1(S.tipY + 8) + ' L' + r1(S.tipX) + ' ' + r1(792 - S.basin * 40));
      st.style.opacity = .9;
      st.setAttribute('stroke-dashoffset', r1(-(S.t * 160) % 28));
    } else st.style.opacity = 0;

    // 물리: 채움 · 넘침 · 수조
    if (fl && inB && S.tipY > 700) {
      if (S.fill < 1) S.fill = Math.min(1, S.fill + .2 * dt);
      else S.over = Math.min(1, S.over + 1.1 * dt);
    } else S.over = Math.max(0, S.over - .7 * dt);
    if ((fl && !inB) || S.over > .1) S.basin = Math.min(.8, S.basin + .08 * dt);
    if (S.over > .1 && S.flip < .01) {
      S.dropT = (S.dropT || 0) + dt * 14 * S.over;
      while (S.dropT > 1) { S.dropT -= 1; var sd = Math.random() < .5 ? -1 : 1; S.parts.push({ x: 1000 + sd * (114 + Math.random() * 3), y: 606, vx: sd * (4 + Math.random() * 10), vy: 40 + Math.random() * 60, r: 3 + Math.random() * 2.5, life: .6 }); }
    }
    var rp = S.over > .1 ? (S.t * 1.6) % 1 : 0, ry = 798 - (18 + S.basin * 48);
    ['ripL', 'ripR'].forEach(function (id, j) { var e = $(id); e.setAttribute('cy', r1(ry)); e.setAttribute('rx', r1(10 + rp * 34)); e.setAttribute('ry', r1(2 + rp * 5)); e.style.opacity = S.over > .1 ? r1((1 - rp) * .8) : 0; });

    // 병 속 물
    var lvl = levelOf(S.fill);
    var amp = fl && inB ? 3.2 : 1.2, w = 'M880 ' + r1(lvl);
    for (var x = 880; x <= 1120; x += 16) w += ' L' + x + ' ' + r1(lvl + Math.sin(x * .045 + S.t * 3.4) * amp);
    w += ' L1120 800 L880 800 Z';
    $('water').setAttribute('d', S.fill > .002 ? w : '');
    $('surf').setAttribute('d', S.fill > .002 && S.fill < .995 ? w.split(' L1120 800')[0] : '');
    $('waterClip').setAttribute('d', S.fill > .002 && S.flip < .01 && S.lift > -1 ? w : '');
    $('hoseWet').setAttribute('d', d);
    var dome = S.fill >= 1 && S.seat < .5 ? Math.min(1, S.over * 1.4 + .35) : 0;
    $('dome').setAttribute('ry', r1(9 * dome));
    $('dome').style.opacity = dome > 0 ? 1 : 0;
    var so = S.over > .02 ? Math.min(1, S.over) : 0;
    ['spillL', 'spillR'].forEach(function (id) { var el = $(id); el.style.opacity = so; el.lastElementChild.setAttribute('stroke-dashoffset', r1(-(S.t * 90) % 32)); });

    // 수조 물
    var bh = 18 + S.basin * 48;
    $('basinWater').setAttribute('y', r1(798 - bh));
    $('basinWater').setAttribute('height', r1(bh));
    var by = 798 - bh, inBasin = S.lift > -2;
    $('basinWaterF').setAttribute('y', r1(by)); $('basinWaterF').setAttribute('height', r1(bh));
    $('basinSurf').setAttribute('y1', r1(by)); $('basinSurf').setAttribute('y2', r1(by));
    $('brL').setAttribute('d', inBasin ? 'M876 ' + r1(by + 1) + ' q14 -5 28 0' : '');
    $('brR').setAttribute('d', inBasin ? 'M1096 ' + r1(by + 1) + ' q14 -5 28 0' : '');
    // 물통 수위: 받은 만큼 내려감(최대 12)
    var ty = r1(140 + 12 * S.fill);
    $('tankWater').setAttribute('d', 'M153 ' + ty + ' L417 ' + ty + ' L417 234 Q417 265 386 265 L184 265 Q153 265 153 234 Z');
    $('tankSurf').setAttribute('d', 'M153 ' + ty + ' L417 ' + ty);

    // 마개
    var sp = $('stopper');
    sp.style.opacity = S.stop;
    sp.setAttribute('transform', 'translate(0 ' + r1(S.stopDY) + ') translate(1000 526) scale(1 ' + (1 - .06 * S.squash).toFixed(3) + ') translate(-1000 -526)');
    $('lvHand').setAttribute('opacity', r1(S.lvHand));

    // 병 들기·뒤집기
    var tf = 'translate(0 ' + r1(S.lift) + ') rotate(' + r1(S.flip * 180) + ' 1000 630)';
    $('bwFlip').setAttribute('transform', tf);
    $('bgFlip').setAttribute('transform', tf);

    // 손(호스 가운데를 엄지·검지로)
    var pt = bez(P, .8), dv = bezD(P, .8), ang = Math.atan2(dv[1], dv[0]) * 180 / Math.PI;
    var htf = 'translate(' + r1(pt[0] + S.slide * 140) + ' ' + r1(pt[1] - S.slide * 200) + ') rotate(' + r1(ang) + ') translate(0 ' + r1(-14 * (1 - S.pinch)) + ')';
    ['handBack', 'handFront'].forEach(function (id) { var el = $(id); el.style.opacity = S.hand; el.firstElementChild.setAttribute('transform', htf); });
    $('index').setAttribute('transform', 'rotate(' + r1(34 * (1 - S.pinch)) + ' 0 -92)');
    $('thumb').setAttribute('transform', 'translate(40 -58) rotate(' + r1(29.4 - 22 * (1 - S.pinch)) + ') scale(1 1.14)');
    $('squeeze').style.opacity = S.pinch > .9 ? (S.pinch - .9) * 10 : 0;
    var on = S.hand > .5 && S.slide < .05, L = Math.hypot(dv[0], dv[1]) || 1, ux = dv[0] / L, uy = dv[1] / L;
    $('pinchCut').setAttribute('opacity', on ? 1 : 0);
    var ptf = 'translate(' + r1(pt[0]) + ' ' + r1(pt[1]) + ') rotate(' + r1(ang) + ')';
    $('pinchCut').setAttribute('transform', ptf);
    $('pinchSeg').setAttribute('opacity', on ? 1 : 0);
    $('pinchSeg').setAttribute('transform', ptf);
    function waist(we, wc) { var c = 2 * wc - we; return 'M-16.5 ' + (-we) + ' Q0 ' + r1(-c) + ' 16.5 ' + (-we) + ' L16.5 ' + we + ' Q0 ' + r1(c) + ' -16.5 ' + we + ' Z'; }
    $('psOut').setAttribute('d', waist(13, 13 - 5.5 * S.pinch)); $('psIn').setAttribute('d', waist(9, 9 - 4.5 * S.pinch));

    // 콕 레버(가로 = 열림, 세로 = 잠김)
    var lv = $('lever');
    lv.setAttribute('transform', 'rotate(' + r1(-90 * S.lever) + ' 440 211)');
    lv.firstElementChild.setAttribute('fill', S.lever < .5 ? '#2c7a5b' : '#c0505a');

    // 부피
    $('vol').style.opacity = S.vol;
    $('volN').textContent = Math.round(S.fill * 300);
    $('volS').textContent = S.over > .3 ? '살짝 넘침' : '/ 300 mL';

    // 기포 확인
    var ln = $('lens');
    ln.style.opacity = S.lens;
    ln.setAttribute('transform', 'translate(' + r1(S.lensX) + ' 265)');
    var hd = $('holdHands'); hd.style.opacity = S.hold; hd.setAttribute('transform', tf + ' rotate(-180 1000 630) translate(0 260) translate(0 ' + r1(35 + (1 - S.hold) * 40) + ')');
    $('okG').style.opacity = S.ok;
    $('okPath').setAttribute('stroke-dashoffset', r1(1 - S.okDraw));

    // 튀는 물방울
    var g = $('parts'), html = '';
    S.parts = S.parts.filter(function (p) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0 && p.y < 800; });
    // 물방울 모양(위가 뾰족) — 동그란 점은 기포로 읽히므로 쓰지 않음
    S.parts.forEach(function (p) {
      var r = p.r, h = r * 1.6;
      html += '<path d="M' + r1(p.x) + ' ' + r1(p.y - h) + ' Q' + r1(p.x + r) + ' ' + r1(p.y) + ' ' + r1(p.x) + ' ' + r1(p.y + r) + ' Q' + r1(p.x - r) + ' ' + r1(p.y) + ' ' + r1(p.x) + ' ' + r1(p.y - h) + 'Z" fill="#8fcbec" opacity="' + r1(Math.min(1, p.life * 2.5)) + '"/>';
    });
    g.innerHTML = html;
  }

  function splash() {
    MG.fx('splash');
    for (var i = 0; i < 14; i++) {
      var side = i % 2 ? 1 : -1;
      S.parts.push({ x: 1000 + side * (40 + Math.random() * 6), y: 476, vx: side * (90 + Math.random() * 160), vy: -(160 + Math.random() * 220), r: 3 + Math.random() * 4, life: 1.2 });
    }
  }

  function tankFade(v) { var g = $('tankG'); g.style.transition = 'opacity .7s ease'; g.style.opacity = v ? '' : '0'; }

  // ───────────────────────────── 단계(게임 D1a~D1h 와 같은 정답·같은 함정)
  // setup = ?step=<id> 로 바로 들어올 때의 시작 상태(앞 단계들이 끝난 모습). fresh() 뒤에 불린다.
  var MOUTH = '입구에서 떨어뜨려 받으면\n공기가 섞여 기포가 생겨요.';
  var STEPS = [
    {
      id: 'D1a', name: '호스 눌러 막기', cam: 'hose',
      guide: '콕이 열려 호스로 물이 나와요.\n먼저 무엇을 할까요?',
      ch: [
        { t: '호스를 엄지·검지로 눌러 막기', ok: true },
        { t: '병 입구에 호스를 대고 그냥 받기', bad: MOUTH },
        { t: '콕부터 잠그기', bad: '콕은 병을 채우고\n호스를 뺀 뒤에 잠가요.' }
      ],
      setup: function () {},
      run: function () {
        return tween(S, 'hand', 1, .4, easeOut).then(function () { return tween(S, 'slide', 0, .8, easeBack); })
          .then(function () { return tween(S, 'pinch', 1, .45, easeIO); })
          .then(function () { say('눌러 막아야 옮기는 동안\n물이 새지 않아요.', 'ok'); return wait(1600); });
      }
    },
    {
      id: 'D1b', name: '호스 끝을 병 바닥까지', cam: 'mid',
      guide: '물을 막았어요.\n호스 끝은 어디에 둘까요?',
      ch: [
        { t: '호스 끝을 병 입구에만 걸치기', bad: MOUTH },
        { t: '호스 끝을 병 바닥까지 넣기', ok: true },
        { t: '손가락 먼저 풀기', bad: '바닥까지 넣은 뒤에 풀어요.\n지금 풀면 물이 쏟아져요.' }
      ],
      setup: function () { put({ basin: .8, hand: 1, slide: 0, pinch: 1 }); },
      run: function () {
        return Promise.all([tween(S, 'tipX', 1000, 1.1, easeIO), tween(S, 'tipY', 430, 1.1, easeIO)])
          .then(function () { tween(S, 'vol', 1, .5); return tween(S, 'tipY', 762, 1.4, easeIO); })
          .then(function () { say('바닥부터 채워야\n공기와 섞이지 않아요.', 'ok'); return wait(1500); });
      }
    },
    {
      id: 'D1c', name: '손가락 풀기', cam: 'mid',
      guide: '호스 끝이 병 바닥에 닿았어요.\n이제 물을 받으려면?',
      ch: [
        { t: '마개 끼우기', bad: '아직 물을 받지 않았어요.\n먼저 손가락을 풀어요.' },
        { t: '호스 끝을 물 위로 들기', bad: '끝이 물 밖으로 나오면\n떨어지며 공기가 섞여요.' },
        { t: '손가락 풀기', ok: true }
      ],
      setup: function () { put({ basin: .8, hand: 1, slide: 0, pinch: 1, tipX: 1000, tipY: 762, vol: 1 }); },
      run: function () {
        return tween(S, 'pinch', 0, .4, easeIO)
          .then(function () { tween(S, 'hand', 0, .6); tween(S, 'slide', 1, .8, easeIO); say('호스 끝이 잠긴 채 채워져\n공기와 닿지 않아요.', 'ok'); return until(function () { return S.fill >= .55; }); });
      }
    },
    {
      id: 'D1d', name: '살짝 넘칠 때까지', cam: 'mid',
      guide: '물이 바닥부터 차올라요.\n언제까지 받을까요?',
      ch: [
        { t: '지금 호스 빼기', guard: function () { return S.over < .4 ? { bad: '넘치기 전에 빼면 병이 덜 차고\n공기가 들어가요.' } : { info: '먼저 넘친 것을 확인해요.' }; } },
        { t: '살짝 넘친 것 확인', ok: true, guard: function () { return S.over < .4 ? { info: '아직 차는 중이에요.\n넘칠 때까지 지켜봐요.' } : null; } },
        { t: '콕 잠그기', bad: '넘친 뒤 호스를 빼고 나서\n콕을 잠가요.' }
      ],
      setup: function () { put({ basin: .8, tipX: 1000, tipY: 762, vol: 1, fill: .55 }); },
      demoWait: function () { return S.over >= .5; },
      run: function () { say('살짝 넘치게 받아야\n병 안에 공기가 남지 않아요.', 'ok'); return wait(1200); }
    },
    {
      id: 'D1e', name: '천천히 호스 빼기', cam: 'mid',
      guide: '병이 가득 차 넘치고 있어요.\n다음 동작은?',
      ch: [
        { t: '호스를 천천히 빼기', ok: true },
        { t: '마개 끼우기', bad: '호스가 아직 병 안에 있어요.' },
        { t: '호스를 확 잡아 빼기', bad: '확 빼면 물이 출렁여\n공기가 들어가요.' }
      ],
      setup: function () { put({ basin: .8, tipX: 1000, tipY: 762, vol: 1, fill: 1, over: 1 }); },
      run: function () {
        return tween(S, 'tipY', 430, 2.6, easeIO)
          .then(function () { return Promise.all([tween(S, 'tipX', 1150, 1, easeIO), tween(S, 'tipY', 650, 1, easeIO)]); })
          .then(function () { tween(S, 'vol', 0, .5); say('천천히 빼야\n수면이 흔들리지 않아요.', 'ok'); return wait(1000); });
      }
    },
    {
      id: 'D1f', name: '물통 콕 잠그기', cam: 'tank',
      guide: '호스를 병에서 꺼냈어요.\n다음 동작은?',
      ch: [
        { t: '마개 끼우기', bad: '호스에서 물이 계속 나와요.\n먼저 물을 멈춰요.' },
        { t: '호스를 병에 다시 넣기', bad: '다시 넣으면 출렁여\n기포가 생길 수 있어요.' },
        { t: '물통 콕 레버 잠그기', ok: true }
      ],
      setup: function () { put({ basin: .8, fill: 1 }); },
      run: function () {
        return tween(S, 'lvHand', 1, .3, easeOut)
          .then(function () { return tween(S, 'lever', 1, .7, easeBack); })
          .then(function () { say('콕을 잠가 물을 멈췄어요.\n이제 마개 차례예요.', 'ok'); return wait(1000); })
          .then(function () { tween(S, 'lvHand', 0, .4); return camTo('hose', 1.2); })
          .then(function () { return Promise.all([tween(S, 'tipX', 1290, 1, easeIO), tween(S, 'tipY', 600, 1, easeIO)]); })
          .then(function () { return wait(500); });
      }
    },
    {
      id: 'D1g', name: '마개를 수직으로', cam: 'neck',
      guide: '병이 가득 찬 채예요.\n마개는 어떻게 끼울까요?',
      ch: [
        { t: '물을 조금 따라 내고 끼우기', bad: '따라 내면 공기가 남아요.\n가득 찬 채로 끼워요.' },
        { t: '마개를 수직으로 끼우기', ok: true },
        { t: '마개를 비스듬히 끼우기', bad: '비스듬히 끼우면\n마개 밑에 공기가 갇혀요.' }
      ],
      setup: function () { put({ basin: .8, fill: 1, lever: 1, tipX: 1290, tipY: 600 }); },
      enter: function () { S.stopDY = -170; tween(S, 'vol', 0, .4); tween(S, 'hoseA', 0, .8); tankFade(0); return tween(S, 'stop', 1, .5); },
      run: function () {
        MG.later(function () { say('넘친 물이 밀려 나오며\n닫혔어요.', 'ok'); }, 850);
        return tween(S, 'stopDY', 0, 1.1, easeIO)
          .then(function () { S.seat = 1; S.over = .9; splash(); return tween(S, 'squash', 1, .08, easeOut); })
          .then(function () { return tween(S, 'squash', 0, .14, easeOut); })
          .then(function () { return wait(1600); });
      }
    },
    {
      id: 'D1h', name: '기포 확인', cam: 'flip',
      guide: '마개를 끼웠어요.\n마지막으로 할 일은?',
      ch: [
        { t: '세게 흔들어 보기', bad: '흔들지 말고\n눈으로만 확인해요.' },
        { t: '확인하지 않고 다음 자리로', bad: '기포가 있으면\n용존산소 값이 달라져요.' },
        { t: '병을 들어 기포 확인하기', ok: true }
      ],
      setup: function () {
        put({ basin: .8, fill: 1, lever: 1, tipX: 1290, tipY: 600, hoseA: 0, stop: 1, stopDY: 0, seat: 1 });
        $('tankG').style.opacity = '0'; // 마개 단계에서 물통이 물러난 모습
      },
      enter: function () { S.seat = 1; return tween(S, 'vol', 0, .4); },
      run: function () {
        return tween(S, 'hold', 1, .5, easeOut)
          .then(function () { var up = tween(S, 'lift', -260, 1, easeIO); return wait(350).then(function () { return Promise.all([up, tween(S, 'flip', 1, 1.3, easeIO)]); }); })
          .then(function () { return wait(250); })
          .then(function () { S.lensX = 940; tween(S, 'lens', 1, .3); return tween(S, 'lensX', 1060, 1.6, easeIO); })
          .then(function () { tween(S, 'lens', 0, .3); tween(S, 'ok', 1, .3); return tween(S, 'okDraw', 1, .5, easeOut); })
          .then(function () { say('기포가 없어야 녹아 있는\n산소량이 그대로예요.', 'ok'); return wait(1400); });
      }
    }
  ];

  // ───────────────────────────── 등록
  MG.scene({
    id: 'sampling',
    part: 4,
    docTitle: '채수 모션그래픽 시안',
    brand: '용존산소 · ① 채수',
    label: '채수 장면',
    defs: DEFS,
    svg: SVG,
    // 피사체 상자 [x0, y0, x1, y1]
    cams: {
      wide: [60, 20, 1500, 815],
      hose: [380, 20, 1300, 815],
      mid: [700, 190, 1300, 815],
      tank: [130, 30, 1300, 815],
      neck: [800, 290, 1200, 815],
      flip: [700, 130, 1480, 815]
    },
    home: 'wide',
    title: { x: 1040, y: 176, h: '① 채수', sub: '사이펀으로 BOD병에 시료 받기' },
    done: {
      label: '채수 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 기포 없이 300 mL'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 ② 시약 넣기.'; }
    },
    next: { k: '②', t: '시약 넣기 · 다음 파트', scene: 'reagent' },
    steps: STEPS,
    mount: mount,
    fresh: fresh,
    render: render,
    flow: function () { return flowing() && S.hoseA > .5 ? (tipInBottle() ? .6 : 1) : 0; },   // 물 흐르는 소리 크기(js/sound.js)
    /** 끝난 뒤 처음 모습으로 되돌리는 마무리 — 다 끝나면 엔진이 완료 제목·자막을 띄운다 */
    outro: function () {
      tween(S, 'ok', 0, .5); tween(S, 'hold', 0, .4); tween(S, 'hoseA', 1, 1.2); tankFade(1);
      return Promise.all([tween(S, 'flip', 0, 1.1, easeIO), camTo('wide', 1.6)])
        .then(function () { return tween(S, 'lift', 0, .8, easeIO); });
    },
    inspect: function () { return {
        // 검사용: 단계별 정답 자리(1부터) — 화면에는 쓰지 않는다
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }), fill: S.fill, over: S.over, lever: S.lever, pinch: S.pinch, tipX: S.tipX, tipY: S.tipY, stopDY: S.stopDY }; }
  });
})(window.MG);
