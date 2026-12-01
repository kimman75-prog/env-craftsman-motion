/* 9 보고서 — 적정 결과로 용존산소(DO)를 계산해 기록지에 적고 최종 보고한다
 *  - 엔진(js/engine.js)의 MG.scene({...}) 으로 등록한다. 카메라·자막·3지선다·감점은 엔진이 맡는다.
 *  - 문항 근거(원문): 수질오염공정시험기준 ES 04308.1 용존산소-적정법
 *      7.2.1 황산망간용액 1 mL + 알칼리성 요오드칼륨-아지드화나트륨용액 1 mL  → R = 2 mL
 *      7.2.5 BOD병의 용액 200 mL를 정확히 취하여 적정 (V₁ = 300 mL 병, V₂ = 200 mL)
 *      8.1  DO(mg/L) = a × f × (V₁/V₂) × 1000/(V₁ − R) × 0.2
 *           a = 적정에 소비된 0.025 N 티오황산나트륨용액(mL) · f = 역가
 *           V₁ = 전체 시료량 · V₂ = 적정에 사용한 시료량 · R = 시약 첨가량
 *           0.2 = 0.025 N 티오황산나트륨용액 1 mL에 상당하는 산소량(mg)
 *      8.2  포화율은 수온·염소이온농도의 포화량(표 2)과 대기압으로 따로 계산한다.
 *    a = 5.00 mL · f = 1.00 · V₁ = 300 · V₂ = 200 · R = 2  →  5.00 × 1.00 × 1.5 × 1000/298 × 0.2 = 5.03 mg/L
 *    (④ 적정의 간이 계산 a × 0.2 × 1000/V₂ = 5.0 mg/L 에 시료량·시약 보정을 더한 값)
 *  - 톤: ⑧ 적정과 같다. 기구는 그리지 않고 **종이(보고서 양식)·글자·도장**만 코드(SVG)로 그린다. 그림 파일 0장.
 *  - 기하: 용지 x 300–1200 · y 24–904. 칸의 값은 S 의 0–1 값으로만 채워진다(?step= 바로 가기도 같은 값으로 세운다).
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // ───────────────────────────── 자리(여기 한 곳)
  var SH = { x: 300, y: 24, w: 900, h: 880 };          // 용지
  var C1 = 336, C2 = 760, CW = 380, CW2 = 396;         // 현장 기록 두 칸
  var CHX = [336, 544, 752, 960], CHW = 196;           // 조건 칩 4개
  var FULL = 820;                                       // 용지 안쪽 폭(336–1156)

  // ───────────────────────────── 카메라 자리(좁은 화면은 용지 폭에 맞춰 따로)
  // 엔진은 CAM[name] 을 그때그때 읽는다 → 창 폭이 바뀌면 이 표를 갈아끼우고 MG.camSet 으로 다시 맞춘다.
  var DESK = {
    wide: [270, 20, 1230, 890],
    head: [180, 70, 1380, 330],
    cond: [180, 350, 1380, 560],
    arow: [180, 500, 1380, 680],
    calc: [180, 560, 1380, 800],
    res: [180, 640, 1380, 820]
  };
  // 휴대폰(≤560px): 배율이 용지 폭에 맞춰져 세로로 움직여도 용지가 다 보인다 → 카메라는 용지 하나로 고정
  var PHONE = {
    wide: [300, 24, 1200, 904],
    head: [300, 24, 1200, 904],
    cond: [300, 24, 1200, 904],
    arow: [300, 24, 1200, 904],
    calc: [300, 24, 1200, 904],
    res: [300, 24, 1200, 904]
  };
  var CAM = {};
  var RO = null;   // 무대 크기 변화 감시(참조를 들고 있어야 관찰이 유지된다)
  function useCams() {
    var src = window.innerWidth <= 560 ? PHONE : DESK;
    Object.keys(src).forEach(function (k) { CAM[k] = src[k].slice(); });
  }
  useCams();

  // ───────────────────────────── 조각
  function field(id, x, y, lab, val, w) {
    return '<g id="' + id + '">' +
      '<text x="' + x + '" y="' + y + '" class="p-lab">' + lab + '</text>' +
      '<rect x="' + x + '" y="' + (y + 30) + '" width="' + w + '" height="1.8" fill="#e6e8f6"/>' +
      '<text id="' + id + 'V" x="' + x + '" y="' + (y + 24) + '" class="p-val">' + val + '</text>' +
      '</g>';
  }
  /** 조건 칩 — 빈 칸일 때는 점선 상자만 보이고, 채워지면 상자가 실선이 되며 값이 들어온다 */
  function chip(id, x, y, w, lab, val) {
    return '<rect id="' + id + '" x="' + x + '" y="' + y + '" width="' + w + '" height="62" rx="12" fill="#fbfbfe" stroke="#e0e3f3" stroke-width="2" stroke-dasharray="6 6"/>' +
      '<text id="' + id + 'L" x="' + (x + 14) + '" y="' + (y + 23) + '" class="p-chip-l">' + lab + '</text>' +
      '<text id="' + id + 'V" x="' + (x + 14) + '" y="' + (y + 47) + '" class="p-chip-v">' + val + '</text>';
  }
  function tex(x, y, s, cls, id) {
    return '<text x="' + x + '" y="' + y + '" class="' + cls + '"' + (id ? ' id="' + id + '"' : '') + '>' + s + '</text>';
  }

  // ───────────────────────────── defs
  var DEFS = [
    '<filter id="pSh" x="-20%" y="-10%" width="140%" height="130%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#3d4280" flood-opacity=".14"/></filter>',
    '<filter id="pShS" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#3d4280" flood-opacity=".16"/></filter>',
    '<clipPath id="pCvClip"><rect id="pCvR" x="404" y="578" width="0" height="44"/></clipPath>',
    '<clipPath id="pTypeClip"><rect id="pTypeR" x="330" y="688" width="0" height="36"/></clipPath>'
  ].join('\n');

  // ───────────────────────────── 장면 그림
  var SVG = [
    // 바닥
    '<rect x="-900" y="904" width="3400" height="5" fill="#e6e8f6"/>',
    '<rect x="-900" y="909" width="3400" height="420" fill="#f5f6fd"/>',

    // ── 용지
    '<g id="pSheet">',
    '<rect id="pPaper" x="300" y="24" width="900" height="880" rx="20" fill="#ffffff" stroke="#d6d9f0" stroke-width="2.5" filter="url(#pSh)"/>',
    '<path id="pTop" d="M320 24 H1180 A20 20 0 0 1 1200 44 V33 H300 V44 A20 20 0 0 1 320 24 Z" fill="#8a90c8"/>',
    '<rect x="318" y="24" width="864" height="9" rx="4.5" fill="#8a90c8"/>',

    // 머리
    tex(336, 88, '환경기능사 실기 · 수질오염공정시험기준 ES 04308.1', 'p-kick'),
    tex(336, 132, '용존산소 측정 결과 보고서', 'p-h1'),
    '<g id="pTag"><rect x="1006" y="64" width="150" height="34" rx="10" fill="#eef0fb" stroke="#c9cdec" stroke-width="1.8"/>',
    tex(1081, 86, '작성 중', 'p-tag', 'pTagOn'),
    tex(1081, 86, '완료', 'p-tag-ok', 'pTagOk'),
    '</g>',
    '<rect x="336" y="150" width="820" height="2" fill="#e9ebf7"/>',

    // 01 시료 · 현장 기록
    tex(336, 178, '01', 'p-no'), tex(376, 178, '시료 · 현장 기록', 'p-sec'),
    field('pFTime', C1, 208, '채취 일시', '2026. 12. 01.  09:20', CW),
    field('pFSpot', C2, 208, '채취 장소', '○○천 하류', CW2),
    field('pFWarm', C1, 266, '수온', '18.2 ℃', CW),
    field('pFAir', C2, 266, '기압', '762 mmHg', CW2),
    '<g id="pFNote">',
    tex(336, 332, '특이사항', 'p-lab'),
    tex(336, 356, '기포 없이 채수 · 종말점 청색 → 무색 확인', 'p-note-v'),
    '<rect x="336" y="364" width="820" height="1.8" fill="#e6e8f6"/>',
    '</g>',

    // 02 적정 조건 · 결과
    tex(336, 390, '02', 'p-no'), tex(376, 390, '적정 조건 · 결과', 'p-sec'),
    chip('pC1', CHX[0], 408, CHW, '표준용액', '0.025 N Na₂S₂O₃'),
    chip('pC2', CHX[1], 408, CHW, '역가 f', '1.00'),
    chip('pC3', CHX[2], 408, CHW, '전체 시료량 V₁', '300 mL'),
    chip('pC4', CHX[3], 408, CHW, '적정 시료량 V₂', '200 mL'),

    // 시약 첨가량 R
    '<rect id="pRBox" x="336" y="480" width="820" height="54" rx="12" fill="#fbfbfe" stroke="#e0e3f3" stroke-width="2" stroke-dasharray="6 6"/>',
    tex(352, 513, '시약 첨가량 R — 황산망간 1 mL + 알칼리성 요오드칼륨·아지드화나트륨 1 mL', 'p-chip-l', 'pRL'),
    tex(970, 514, '2 mL', 'p-chip-v', 'pRV'),

    // 적정 소비량 a
    '<g id="pACard">',
    '<rect x="336" y="544" width="820" height="76" rx="14" fill="#eef0fb" stroke="#c9cdec" stroke-width="2"/>',
    '<g transform="translate(358 550)">',
    ' <rect x="0" y="0" width="22" height="42" rx="5" fill="#f4f5fd" stroke="#8f97cf" stroke-width="2"/>',
    ' <rect x="3" y="10" width="16" height="29" fill="#dfe8f8"/>',
    ' <path d="M0 6 H8 M0 14 H6 M0 22 H8 M0 30 H6 M0 38 H8" stroke="#8f97cf" stroke-width="1.6" stroke-linecap="round"/>',
    ' <rect x="-2" y="42" width="26" height="8" rx="3" fill="#8a90c8"/>',
    ' <path d="M6 50 L8 60 L14 60 L16 50 Z" fill="#f4f5fd" stroke="#8f97cf" stroke-width="1.6"/>',
    '</g>',
    tex(402, 576, '적정 소비량 a', 'p-acard-l'),
    '<rect id="pAPh" x="404" y="586" width="172" height="30" rx="8" fill="none" stroke="#b9bfe4" stroke-width="2" stroke-dasharray="7 6"/>',
    '<g clip-path="url(#pCvClip)">' + tex(404, 614, '5.00 mL', 'p-big') + '</g>',
    tex(660, 592, '④ 적정 · 최종 눈금 5.00 mL', 'p-small'),
    '<g id="pATick" opacity="0"><circle cx="1116" cy="582" r="18" fill="#eaf6f0" stroke="#a9cdbd" stroke-width="2"/>' +
    '<path d="M1108 582 L1114 589 L1125 575" fill="none" stroke="#2c7a5b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>',
    '</g>',

    // 03 계산
    tex(336, 646, '03', 'p-no'), tex(376, 646, '계산', 'p-sec'),
    '<g id="pEqPh">',
    '<rect x="336" y="658" width="820" height="104" rx="12" fill="none" stroke="#e2e5f3" stroke-width="2" stroke-dasharray="8 7"/>',
    tex(746, 718, '계산식', 'p-ph'),
    '</g>',
    '<g id="pEq" opacity="0">',
    '<rect id="pHi" x="0" y="0" width="0" height="0" rx="8" fill="#e4e9fb" opacity="0"/>',
    '<text x="336" y="680" class="p-eq"><tspan>DO = a × f × (V₁/V₂) × </tspan>' +
    '<tspan id="pF1Term" class="p-eq-hl">1000/(V₁ − R)</tspan><tspan> × 0.2</tspan></text>',
    '</g>',
    '<g clip-path="url(#pTypeClip)"><text x="336" y="714" class="p-eq2">= 5.00 × 1.00 × (300/200) × (1000/298) × 0.2</text></g>',
    '<g id="pRes3" opacity="0">' + tex(336, 752, '= 5.03 mg/L', 'p-res3') + '</g>',
    '<g id="pNote02" opacity="0">',
    '<rect x="724" y="722" width="432" height="44" rx="11" fill="#f8f9fe" stroke="#e0e3f3" stroke-width="1.8"/>',
    tex(740, 741, '0.2 mg O₂ / 1 mL', 'p-note-b'),
    tex(740, 758, '0.025 N 티오황산나트륨용액 1 mL에 상당하는 산소량', 'p-note-s'),
    '</g>',

    // 04 최종 보고
    tex(336, 786, '04', 'p-no'), tex(376, 786, '최종 보고', 'p-sec'),
    '<rect id="pResBox" x="336" y="798" width="820" height="74" rx="14" fill="#fbfbfe" stroke="#c9cdec" stroke-width="2" stroke-dasharray="7 6"/>',
    '<g id="pResIn" opacity="0">',
    tex(356, 820, '측정 결과', 'p-small'),
    tex(356, 854, 'DO = 5.03 mg/L', 'p-big-res'),
    tex(800, 826, '시약 보정 V₁/(V₁ − R) 포함', 'p-note-s2'),
    tex(800, 846, '간이식(④)으로는 5.0 mg/L', 'p-note-s2'),
    '</g>',

    // 확인 도장
    '<g id="pStamp" opacity="0" transform="translate(1112 852) rotate(-9)">',
    '<circle r="32" fill="#fff" fill-opacity=".55" stroke="#c0505a" stroke-width="3"/>',
    '<circle r="25" fill="none" stroke="#c0505a" stroke-width="1.4" opacity=".7"/>',
    tex(0, 7, '확인', 'p-stamp'),
    '</g>',
    '<circle id="pLand" cx="1112" cy="852" r="32" fill="none" stroke="#c0505a" stroke-width="2" opacity="0"/>',

    // 쥔 펜(값을 적을 때만)
    '<g id="pPen" opacity="0">',
    '<g transform="translate(0 0) rotate(-38)">',
    ' <rect x="-5" y="-132" width="10" height="112" rx="5" fill="#6e76c8"/>',
    ' <rect x="-5" y="-140" width="10" height="12" rx="4" fill="#8a90c8"/>',
    ' <path d="M-5 -20 L5 -20 L0 4 Z" fill="#34374e"/>',
    '</g></g>',

    // 끝 화면의 완료 배지(제목·부제는 엔진이 이 위에 그린다) — 02 눈금을 덮고 03·04는 남긴다
    '<g id="pBadge" opacity="0">',
    '<rect x="336" y="372" width="820" height="252" rx="22" fill="#ffffff" fill-opacity=".98" stroke="#d6d9f0" stroke-width="2.5" filter="url(#pShS)"/>',
    '<rect x="360" y="372" width="772" height="8" rx="4" fill="#8a90c8"/>',
    '<g transform="translate(1104 412)"><circle r="19" fill="#eaf6f0" stroke="#a9cdbd" stroke-width="2"/>' +
    '<path d="M-8 0 L-2 7 L9 -7" fill="none" stroke="#2c7a5b" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>',
    tex(424, 572, '준비물 → 채수 → 시약 → 황산 → 적정 → 보고서', 'p-badge-note'),
    '</g>',
    '</g>'
  ].join('\n');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = {
      t: 0, a: 0, tick: 0, c1: 0, c2: 0, c3: 0, c4: 0, rv: 0,
      eq: 0, hi: 0, type: 0, res3: 0, note: 0,
      res: 0, f1: 0, f2: 0, f3: 0, f4: 0, f5: 0,
      stamp: 0, land: 0, stat: 0, pen: 0, penV: 0, glow: 0, badge: 0
    };
  }
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }

  // ───────────────────────────── 그리기
  function op(id, v) { var e = $(id); if (e) e.style.opacity = r2(Math.max(0, Math.min(1, v))); }
  function drop(id, v, dy) {
    var e = $(id); if (!e) return;
    e.style.opacity = r2(Math.max(0, Math.min(1, v * 1.7)));
    e.setAttribute('transform', 'translate(0 ' + r1((1 - v) * dy) + ')');
  }
  /** 칩 하나: 칸 번호(id)의 값(v)이 0–1 로 차오를 때 상자·라벨·값을 함께 바꾼다 */
  function chipIn(boxId, labId, valId, v) {
    var e = $(boxId); if (!e) return;
    e.setAttribute('fill', v > .5 ? '#f8f9fe' : '#fbfbfe');
    e.setAttribute('stroke-dasharray', v > .5 ? 'none' : '6 6');
    op(labId, .55 + .45 * v);
    op(valId, Math.min(1, v * 1.6));
    $(valId).setAttribute('transform', 'translate(0 ' + r1((1 - v) * 7) + ')');
  }

  function render(dt) {
    S.t += dt;

    // 적정 소비량 a — 빈칸이 사라지고 값이 적힌다
    var a = S.a;
    $('pCvR').setAttribute('width', r1(172 * a));
    $('pAPh').style.opacity = r2(Math.max(0, 1 - a * 1.8));
    op('pATick', S.tick);

    // 조건 칩 — 빈 칸은 점선, 채워지면 실선 + 값
    chipIn('pC1', 'pC1L', 'pC1V', S.c1); chipIn('pC2', 'pC2L', 'pC2V', S.c2);
    chipIn('pC3', 'pC3L', 'pC3V', S.c3); chipIn('pC4', 'pC4L', 'pC4V', S.c4);
    chipIn('pRBox', 'pRL', 'pRV', S.rv);

    // 계산식 — 보정항 강조(천천히 숨쉬듯)
    op('pEqPh', 1 - S.eq);
    op('pEq', S.eq);
    var hi = S.hi * (.6 + .4 * Math.sin(S.t * 5.4));
    $('pHi').style.opacity = r2(Math.max(0, hi));
    $('pTypeR').setAttribute('width', r1(640 * S.type));
    op('pRes3', S.res3);
    $('pRes3').setAttribute('transform', 'translate(0 ' + r1((1 - S.res3) * 8) + ')');
    drop('pNote02', S.note, 8);

    // 최종 보고
    op('pResIn', S.res);
    $('pResBox').setAttribute('fill', S.res > .5 ? '#eef0fb' : '#fbfbfe');
    $('pResBox').setAttribute('stroke', S.res > .5 ? '#6e76c8' : '#c9cdec');
    $('pResBox').setAttribute('stroke-dasharray', S.res > .5 ? 'none' : '7 6');
    $('pResBox').setAttribute('stroke-width', S.res > .5 ? '2.6' : '2');

    // 현장 기록
    drop('pFTimeV', S.f1, 7); drop('pFSpotV', S.f2, 7); drop('pFWarmV', S.f3, 7); drop('pFAirV', S.f4, 7);
    op('pFNote', S.f5);

    // 도장 — 위에서 '탁' 내리찍고 잔물결
    var st = S.stamp;
    $('pStamp').setAttribute('transform', 'translate(1112 852) rotate(-9) scale(' + r2(1.9 - 0.9 * st) + ')');
    op('pStamp', Math.min(1, st * 2.4));
    $('pLand').setAttribute('r', r1(32 + 26 * (1 - S.land)));
    op('pLand', S.land * .5);

    // 작성 중 → 완료
    op('pTagOn', 1 - S.stat); op('pTagOk', S.stat);
    op('pBadge', S.badge);

    // 펜
    op('pPen', S.penV);    if (S.penV > .01) {
      $('pPen').setAttribute('transform', 'translate(' + r1(410 + 158 * S.pen) + ' ' + r1(612 + 2 * Math.sin(S.t * 9)) + ')');
    }
  }

  // ───────────────────────────── 동작
  function mount() {
    $('app').classList.add('sc-rep');
    function refit() {
      // camSet 은 돌고 있는 카메라 트윈을 끊지 못해 곷바로 덮어쓴다 → 아주 짧은 camTo 로 같은 자리에 다시 맞춘다
      var n = $('sv').getAttribute('data-cam');
      if (n && CAM[n]) MG.camTo(n, .06);
    }
    useCams();
    window.addEventListener('resize', function () {
      useCams();
      refit();
    });
    // 보기 단추가 생겨 아래 띠가 두 줄로 접히면 무대 높이가 바뀌는데, 엔진은 창 크기가 바뀔 때만
    // 카메라를 다시 맞춘다 → 그대로 두면 viewBox 비율이 무대와 어긋나 그림이 작게 들어간다(휴대폰).
    var stage = document.getElementById('stage'), lw = stage.clientWidth, lh = stage.clientHeight;
    if (window.ResizeObserver) {
      RO = new ResizeObserver(function () {
        var w = stage.clientWidth, h = stage.clientHeight;
        if (Math.abs(w - lw) > 4 || Math.abs(h - lh) > 4) { lw = w; lh = h; refit(); }
      });
      RO.observe(stage);
    }
    // 보기가 생기면서 아래 띠가 접히는 순간은 관찰이 놓칠 때가 있다 → 첫 1.5초는 몇 번 더 맞춰 둔다
    [320, 800, 1500].forEach(function (ms) { setTimeout(refit, ms); });
    // 계산식에서 보정항(1000/(V₁ − R)) 자리를 재서 강조 상자를 맞춘다
    try {
      var b = $('pF1Term').getBBox();
      var hi = $('pHi');
      hi.setAttribute('x', r1(b.x - 6));
      hi.setAttribute('y', r1(b.y - 5));
      hi.setAttribute('width', r1(b.width + 12));
      hi.setAttribute('height', r1(b.height + 10));
    } catch (e) { /* 글자가 아직 배치되지 않았으면 강조 없이 둔다 */ }
  }

  // ───────────────────────────── 단계별 시작 상태(?step= 바로 가기)
  function base() { fresh(); put({}); }
  var SETUP = {
    R01: function () { base(); },
    R02: function () { base(); put({ a: 1, tick: 1 }); },
    R03: function () { base(); put({ a: 1, tick: 1, c1: 1, c2: 1, c3: 1, c4: 1 }); },
    R04: function () { base(); put({ a: 1, tick: 1, c1: 1, c2: 1, c3: 1, c4: 1, rv: 1, eq: 1 }); },
    R05: function () { base(); put({ a: 1, tick: 1, c1: 1, c2: 1, c3: 1, c4: 1, rv: 1, eq: 1, type: 1, res3: 1, note: 1 }); },
    R06: function () { base(); put({ a: 1, tick: 1, c1: 1, c2: 1, c3: 1, c4: 1, rv: 1, eq: 1, type: 1, res3: 1, note: 1, res: 1 }); }
  };

  // ───────────────────────────── 단계 표
  var STEPS = [
    {
      id: 'R01', name: '적정량 적기', cam: 'arow',
      guide: '적정이 끝났어요. 보고서에 무엇부터\n적을까요?',
      ch: [
        { t: '적정에 쓴 양 a = 5.00 mL부터 적어요', ok: true },
        { t: '계산해서 나온 DO 값부터 적어요', bad: 'DO는 a·f·V로 계산한 결과예요.\n계산에 쓴 값을 먼저 적어요.' },
        { t: '기억나는 대로 나중에 한꺼번에 적어요', bad: '적정 직후에 읽은 눈금을 그때 적어야\n착오가 없어요.' }
      ],
      setup: SETUP.R01,
      run: function () {
        say('④ 적정에서 읽은 최종 눈금 5.00 mL를 그대로 옮겨 적어요.', 'ok');
        S.penV = 1;
        return wait(420)
          .then(function () { return Promise.all([tween(S, 'a', 1, 1.9, easeIO), tween(S, 'pen', 1, 1.9, easeIO)]); })
          .then(function () { tween(S, 'penV', 0, .3); return tween(S, 'tick', 1, .45, easeBack); })
          .then(function () { say('적정량 a = 5.00 mL — 기록의 출발점이에요.', 'ok'); return wait(1100); });
      }
    },
    {
      id: 'R02', name: '조건 적기', cam: 'cond',
      guide: '계산에 쓸 값을 옮겨 적어요.\n적정에 쓴 시료량 V₂는 얼마일까요?',
      ch: [
        { t: 'BOD병에 채운 300 mL 전부', bad: '300 mL는 병에 채운 전체 양(V₁)이에요.\n적정에는 그중 200 mL만 썼어요.' },
        { t: '분취해 적정한 200 mL', ok: true },
        { t: '시약 2 mL를 뺀 198 mL', bad: '198 mL가 아니라 200 mL를 적정했어요.\n시약만큼은 식에서 따로 보정해요.' }
      ],
      setup: SETUP.R02,
      run: function () {
        say('표준용액·역가·시료량을 차례로 적어요.', 'ok');
        return wait(350)
          .then(function () { tween(S, 'c1', 1, .45, easeOut); return wait(260); })
          .then(function () { tween(S, 'c2', 1, .45, easeOut); return wait(260); })
          .then(function () { tween(S, 'c3', 1, .45, easeOut); return wait(300); })
          .then(function () { return tween(S, 'c4', 1, .55, easeBack); })
          .then(function () { say('V₁ = 300 mL, V₂ = 200 mL — 두 값이 다 계산에 들어가요.', 'ok'); return wait(1200); });
      }
    },
    {
      id: 'R03', name: '시약 보정', cam: 'calc',
      guide: '병에는 시약 2 mL가 들어갔어요.\n계산에 어떻게 넣을까요?',
      ch: [
        { t: '시료가 묽어진 만큼 V₁/(V₁ − R)로 보정해요', ok: true },
        { t: '시약은 적정에 영향이 없으니 빼고 계산해요', bad: '시약 2 mL만큼 시료가 줄어\nDO가 조금 낮게 나와요. 원문은 보정식을 써요.' },
        { t: '시약량을 더해 V₂ + R로 놓아요', bad: '시약이 든 만큼 시료는 줄어든 거예요.\n더하지 않고 300/298로 나눠 보정해요.' }
      ],
      setup: SETUP.R03,
      run: function () {
        say('황산망간 1 mL + 알칼리성 시약 1 mL — 합쳐 2 mL예요.', 'ok');
        return wait(400)
          .then(function () { return tween(S, 'rv', 1, .6, easeOut); })
          .then(function () { return tween(S, 'eq', 1, .9, easeOut); })
          .then(function () {
            say('시약 2 mL만큼 시료는 298 mL어치 —\n300/298을 곱해 보정해요.', 'ok');
            return tween(S, 'hi', 1, .6, easeOut).then(function () { return wait(1700); });
          })
          .then(function () { return tween(S, 'hi', 0, .5, easeIO); });
      }
    },
    {
      id: 'R04', name: '식에 대입', cam: 'calc',
      guide: '값을 식에 넣어 계산해요.\n결과는 얼마일까요?',
      ch: [
        { t: '5.03 mg/L', ok: true },
        { t: '50.3 mg/L', bad: '1000/V₂(=5)를 한 번 더 곱했어요.\n5.03 mg/L예요.' },
        { t: '0.503 mg/L', bad: 'mg/L로 맞추려면 1000을 곱해요.\n그래서 5.03 mg/L예요.' }
      ],
      setup: SETUP.R04,
      run: function () {
        say('식을 그대로 따라가며 값을 넣어 봐요.', 'ok');
        return wait(350)
          .then(function () { return tween(S, 'type', 1, 2.3, easeIO); })
          .then(function () { return tween(S, 'res3', 1, .6, easeBack); })
          .then(function () { say('0.2는 0.025 N 티오황산나트륨용액\n1 mL에 상당하는 산소량이에요.', 'ok'); return tween(S, 'note', 1, .5, easeOut); })
          .then(function () { say('DO = 5.03 mg/L 예요.', 'ok'); return wait(1500); });
      }
    },
    {
      id: 'R05', name: '결과 적기', cam: 'res',
      guide: '계산 결과가 나왔어요.\n결과 칸에 어떻게 적을까요?',
      ch: [
        { t: 'DO = 5.03 mg/L — 단위는 mg/L', ok: true },
        { t: 'DO = 5.03 mg O₂/mL — 시료 1 mL당', bad: 'mg/L는 시료 1 L에 든 산소의 mg이에요.\n1 mL당으로 적으면 1000배 작아져요.' },
        { t: 'DO = 5.03 % — 포화율로 적어요', bad: '%는 수온·기압의 포화량과 견줘\n따로 계산하는 값이에요.' }
      ],
      setup: SETUP.R05,
      run: function () {
        say('단위는 mg/L — 소수 둘째 자리까지 적어요.', 'ok');
        return wait(350)
          .then(function () { return tween(S, 'res', 1, .7, easeOut); })
          .then(function () { say('④의 간이식은 5.0 mg/L였죠.\n시료량·시약 보정을 넣으면 5.03 mg/L예요.', 'ok'); return wait(1900); });
      }
    },
    {
      id: 'R06', name: '현장 기록·확인', cam: 'head',
      guide: '결과와 함께 적어 둘 기록은\n무엇일까요?',
      ch: [
        { t: '채취 일시·수온·기압을 함께 적어요', ok: true },
        { t: '결과만 있으면 나머지는 필요 없어요', bad: '수온·기압이 있어야 포화율을 계산하고\n다른 측정과 견줄 수 있어요.' },
        { t: '특이사항은 빼고 숫자만 적어요', bad: '기포·색 같은 특이사항도\n결과를 해석하는 기록이에요.' }
      ],
      setup: SETUP.R06,
      run: function () {
        say('채취 일시와 장소, 수온·기압을 적어요.', 'ok');
        return wait(350)
          .then(function () { tween(S, 'f1', 1, .5, easeOut); return wait(280); })
          .then(function () { tween(S, 'f2', 1, .5, easeOut); return wait(280); })
          .then(function () { tween(S, 'f3', 1, .5, easeOut); return wait(280); })
          .then(function () { tween(S, 'f4', 1, .5, easeOut); return wait(320); })
          .then(function () { return tween(S, 'f5', 1, .6, easeOut); })
          .then(function () { say('기포 없이 채수했고, 종말점은 청색 → 무색이었어요.', 'ok'); return camTo('res', 1.3); })
          .then(function () { return tween(S, 'stamp', 1, .5, easeBack); })
          .then(function () { S.land = 1; tween(S, 'land', 0, .7, easeOut); tween(S, 'stat', 1, .4); return wait(500); })
          .then(function () { say('확인 도장까지 — 보고서가 완성됐어요.', 'ok'); return wait(1400); });
      }
    }
  ];

  // ───────────────────────────── 등록
  MG.scene({
    id: 'report',
    part: 9,
    docTitle: '보고서 모션그래픽',
    brand: '용존산소 · ⑤ 보고서',
    label: '보고서 장면',
    defs: DEFS,
    svg: SVG,
    cams: CAM,
    home: 'wide',
    title: { x: 424, y: 470, h: '⑤ 보고서', sub: '결과 계산 · 기록 · 최종 보고' },
    done: {
      label: '실험 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · DO 5.03 mg/L'; },
      say: function (miss) {
        return miss ? '틀린 동작은 다시 하며 익혔어요.\n준비물부터 보고서까지 모두 마쳤어요!'
          : '한 번도 틀리지 않았어요.\n준비물부터 보고서까지 모두 마쳤어요!';
      }
    },
    next: { k: '←', t: '처음으로', home: true },
    steps: STEPS,
    fresh: fresh,
    mount: mount,
    render: render,
    outro: function () {
      return camTo('wide', 1.5).then(function () { return tween(S, 'badge', 1, .8, easeOut); });
    },
    inspect: function () {
      return {
        a: r2(S.a), tick: r2(S.tick), c1: r2(S.c1), c2: r2(S.c2), c3: r2(S.c3), c4: r2(S.c4),
        rv: r2(S.rv), eq: r2(S.eq), type: r2(S.type), res3: r2(S.res3), note: r2(S.note),
        res: r2(S.res), f1: r2(S.f1), f2: r2(S.f2), f3: r2(S.f3), f4: r2(S.f4), f5: r2(S.f5),
        stamp: r2(S.stamp), stat: r2(S.stat),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; })
      };
    }
  });
})(window.MG);
