/* 파트 6 구술평가(O01~O07) — 실기 구술 시험장: 평가위원 테이블 + 수험자 + 대기시료채취장치 도식 카드
 *  - 엔진(js/engine.js)의 MG.scene({...}) 으로 등록한다. 카메라·자막·3지선다·감점은 엔진이 맡는다.
 *  - 그림은 모두 코드(SVG)로 그린다 — 이 장면이 쓰는 그림 파일은 없다.
 *  - 카드 7장은 한 줄로 이어 붙인 띠(#oStrip)이고, 정답을 고르면 다음 카드로 미끄러져 넘어간다.
 *    카드마다 그 원리의 도식(설치 순서 · 삼방코크 · 여과지 · 건조탑·가스미터 · 관 길이 · 흡수액·세척액)이 들어 있다.
 *  - 카드를 볼 때는 장면 앞에 옅은 막(#oVeil)을 덮어 카드만 또렷하게 남긴다(면접 장면은 흐려짐).
 *
 *  ★ 2026-12-01 민부장님: 「구술평가는 대기시료 측정에 관한 거임 — 지금 용존산소 같은 건 나오지 않음」
 *    → 용존산소 원리 문항을 걷어 내고 **대기시료채취장치** 구술평가로 전면 교체했다.
 *  문항 내용(환경기능사 실기 구술평가 · 대기시료채취장치):
 *    ① 설치 순서: 시료채취관 → 여과지홀더 → 삼방코크(바이패스병) → 흡수병 → 건조탑(미스트트랩) → 흡인펌프 → 가스미터
 *    ② 삼방코크: 먼저 바이패스병(세척병) 방향으로 열어 배관 속 공기를 시료 가스로 치환한 뒤 흡수병으로 돌려 채취
 *    ③ 여과지: 입자상 물질 제거(여과 솜은 흐름에 밀려 빠지지 않게)
 *    ④ 건조탑·미스트트랩: 실리카겔 등으로 수분을 없애 펌프·가스미터 부식 방지 / 가스미터: 채취 시료량 측정
 *    ⑤ 관 길이: 들어오는 관(굴뚝 쪽)은 길게 바닥 가까이, 나가는 관(가스미터 쪽)은 짧게 위쪽
 *    ⑥⑦ 가스별 흡수액·세척액:
 *        암모니아  흡수 붕산용액(0.5 W/V%)   · 세척 황산용액(10%)
 *        염화수소  흡수 수산화나트륨(0.1 N)  · 세척 수산화나트륨(20 W/V%)
 *        황산화물  흡수 과산화수소수(1+9)    · 세척 과산화수소수(1+9)
 *        황화수소  흡수 아연아민착염용액      · 세척 수산화나트륨(20 W/V%)
 *  - 톤: menu.js 파트 6 아이콘(#3a3d55 · #5b5f78 · #c9cdec · #eef0fb)과 같은 라벤더·차콜 계열. 새 색을 만들지 않는다.
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // ───────────────────────────── 카드 띠 자리(그림 좌표)
  var CARD_W = 620, CARD_PITCH = 636, CARD_X0 = 880, CARD_Y0 = 208;
  var WIN_X = 872, WIN_Y = 206, WIN_W = 636, WIN_H = 432;

  // ───────────────────────────── 색·글자(장면 한 곳)
  var INK = '#34374e', SUB = '#5b5f78', ACC = '#6e76c8', ACC2 = '#4f57a8', SOFT = '#eef0fb', LINE = '#c9cdec';
  var GLASS = '#8a90c8', WATC = '#6fb6de', WARMC = '#c0505a', GRNC = '#2c7a5b';

  function R(x, y, w, h, r, fill, stroke, sw) {
    return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + r1(r) + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 2) + '"' : '') + '/>';
  }
  function T(x, y, s, size, wt, fill, anchor) {
    return '<text x="' + r1(x) + '" y="' + r1(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') +
      ' style="font-size:' + size + 'px;font-weight:' + wt + ';fill:' + fill + '">' + s + '</text>';
  }
  function LN(x1, y1, x2, y2, col, w, dash) {
    return '<path d="M' + r1(x1) + ' ' + r1(y1) + ' L' + r1(x2) + ' ' + r1(y2) + '" fill="none" stroke="' + col + '" stroke-width="' + (w || 2) + '"' +
      (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' stroke-linecap="round"/>';
  }
  /** 화살표(끝에 촉) */
  function ARR(x1, y1, x2, y2, col, w) {
    w = w || 2.5;
    var a = Math.atan2(y2 - y1, x2 - x1), h = 10;
    return LN(x1, y1, x2, y2, col, w) +
      '<path d="M' + r1(x2 - h * Math.cos(a - .45)) + ' ' + r1(y2 - h * Math.sin(a - .45)) + ' L' + r1(x2) + ' ' + r1(y2) +
      ' L' + r1(x2 - h * Math.cos(a + .45)) + ' ' + r1(y2 - h * Math.sin(a + .45)) + '" fill="none" stroke="' + col +
      '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function DOT(cx, cy, r, fill, stroke) {
    return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '"' : '') + '/>';
  }
  function CHK(x, y, col) {
    return '<path d="M' + r1(x) + ' ' + r1(y) + ' l6 7 l12 -15" fill="none" stroke="' + (col || GRNC) + '" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  // ───────────────────────────── defs(장면 고유 그라데이션·자르기)
  var DEFS = [
    '<linearGradient id="oGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient>',
    '<linearGradient id="oWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f6"/><stop offset="1" stop-color="#6fb6de"/></linearGradient>',
    '<linearGradient id="oGas" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe6f8"/><stop offset="1" stop-color="#bfe4f6"/></linearGradient>'
  ];

  // ───────────────────────────── 기구 글리프(카드 안에서 쓰는 작은 그림)
  /** 흡수병·바이패스병: 병(윗면 cx, 바닥 by) · 들어오는 관(길게)·나가는 관(짧게) */
  function impinger(cx, by, w, h, o) {
    o = o || {};
    var top = by - h, half = w / 2, liq = top + h * .42;
    var s = '<g clip-path="url(#' + (o.clip || 'oNone') + ')">';
    // 병 속 액
    s = R(cx - half, liq, w, by - liq - 3, 0, o.fill || '#cfe4f6', null) +
      '<path d="M' + r1(cx - half) + ' ' + r1(liq) + ' H' + r1(cx + half) + '" stroke="#9ec9e2" stroke-width="1.6"/>';
    // 유리
    s += '<path d="M' + r1(cx - half) + ' ' + r1(top + 12) + ' Q' + r1(cx - half) + ' ' + r1(top) + ' ' + r1(cx - half + 10) + ' ' + r1(top) +
      ' H' + r1(cx + half - 10) + ' Q' + r1(cx + half) + ' ' + r1(top) + ' ' + r1(cx + half) + ' ' + r1(top + 12) +
      ' V' + r1(by - 6) + ' Q' + r1(cx + half) + ' ' + r1(by) + ' ' + r1(cx + half - 8) + ' ' + r1(by) +
      ' H' + r1(cx - half + 8) + ' Q' + r1(cx - half) + ' ' + r1(by) + ' ' + r1(cx - half) + ' ' + r1(by - 6) + ' Z" fill="url(#oGlass)" stroke="' + GLASS + '" stroke-width="2.2"/>';
    // 마개
    s += R(cx - half + 6, top - 7, w - 12, 8, 3, '#d8dcef', GLASS, 1.8);
    if (o.tubes !== false) {
      // 들어오는 관(길게 — 바닥 가까이) · 나가는 관(짧게 — 위쪽)
      s += LN(cx - 12, top - 26, cx - 12, by - 12, o.inCol || ACC2, 3) +
        LN(cx + 12, top - 26, cx + 12, top + 22, o.outCol || '#9aa2cf', 3);
      s += T(cx - 12, top - 32, o.inT || '', 10.5, 700, o.inCol || ACC2, 'middle');
      s += T(cx + 12, top - 32, o.outT || '', 10.5, 700, o.outCol || '#8a90c8', 'middle');
    }
    return s;
  }
  /** 삼방코크: (cx, cy) 가운데 · 열린 쪽 = 'in'|'by'|'ab' — 가운데 마개가 열린 길을 향한다 */
  function cock3(cx, cy, open) {
    var s = '';
    // 세 갈래 관: 왼쪽(여과지에서) · 오른쪽(바이패스병) · 아래(흡수병)
    s += LN(cx - 34, cy, cx - 16, cy, '#b9bfe2', 7) + LN(cx + 16, cy, cx + 34, cy, '#b9bfe2', 7) +
      LN(cx, cy + 16, cx, cy + 34, '#b9bfe2', 7);
    s += DOT(cx, cy, 17, '#f4f5fd', ACC);
    // 가운데 마개(막대) — 열린 두 갈래를 잇는다
    var d = open === 'by' ? [cx - 12, cy, cx + 12, cy] : [cx - 12, cy, cx, cy + 12];
    s += LN(d[0], d[1], d[2], d[3], open === 'by' ? GRNC : ACC2, 6);
    s += DOT(cx, cy, 5, '#ffffff', ACC);
    return s;
  }
  /** 여과지 홀더 옆모습: (cx, cy) 가운데 · 여과지(세로 선) · 앞뒤 고정 테 */
  function filterHolder(cx, cy) {
    return R(cx - 16, cy - 40, 10, 80, 4, '#eef0fb', '#b9bfe2', 2) +
      R(cx + 6, cy - 40, 10, 80, 4, '#eef0fb', '#b9bfe2', 2) +
      '<path d="M' + r1(cx - 2) + ' ' + r1(cy - 34) + ' V' + r1(cy + 34) + '" stroke="' + WARMC + '" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>' +
      T(cx, cy - 50, '여과지', 12, 700, WARMC, 'middle');
  }
  /** 건조탑: (cx, by) 바닥 · w × h · 속에 실리카겔 알갱이 */
  function dryTower(cx, by, w, h) {
    var top = by - h, half = w / 2, s = '';
    s += '<rect x="' + r1(cx - half) + '" y="' + r1(top) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="10" fill="url(#oGlass)" stroke="' + GLASS + '" stroke-width="2.4"/>';
    for (var i = 0; i < 12; i++) {
      var gx = cx - half + 10 + (i % 3) * (w - 20) / 2.4, gy = top + 22 + Math.floor(i / 3) * (h - 30) / 3.2;
      s += DOT(gx, gy, 4.2, i % 3 === 0 ? '#9fc3e8' : '#c9d8ef');
    }
    s += R(cx - half + 4, top - 8, w - 8, 8, 3, '#d8dcef', GLASS, 1.6);
    return s;
  }
  /** 가스미터: (cx, cy) 가운데 · 눈금판 + 지침 + 적산 창 */
  function gasMeter(cx, cy, r) {
    var s = DOT(cx, cy, r, '#ffffff', ACC, ) ;
    s = '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '" fill="#ffffff" stroke="' + ACC + '" stroke-width="3"/>';
    for (var i = 0; i < 8; i++) {
      var a = Math.PI * (1 + i / 7), x1 = cx + Math.cos(a) * (r - 10), y1 = cy - Math.sin(a) * (r - 10) * -1;
      s += LN(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12), cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5), '#b9bfe2', 1.8);
    }
    s += LN(cx, cy, cx + r * .5, cy - r * .55, ACC2, 3);
    s += DOT(cx, cy, 3.4, ACC2);
    s += R(cx - r * .55, cy + r * .45, r * 1.1, r * .4, 4, '#f4f5fd', LINE, 1.4);
    return s;
  }
  /** 작은 병 글리프(카드 6·7) — 액 색만 다르게 */
  function vial2(cx, cy, col) {
    return R(cx - 11, cy - 12, 22, 24, 5, '#ffffff', LINE, 1.6) +
      R(cx - 9, cy + 1, 18, 10, 3, col, null) + R(cx - 6, cy - 16, 12, 5, 2, '#d8dcef', null);
  }

  /** 카드 한 장(620×428) — q = 문항 번호, title = 카드 제목, body = 도식, foot = 아래 한 줄 */
  function card(i, q, title, body, foot) {
    return '<g id="oC' + i + '" transform="translate(' + (CARD_X0 + i * CARD_PITCH) + ' ' + CARD_Y0 + ')">' +
      '<rect width="' + CARD_W + '" height="428" rx="18" fill="#fff" stroke="#e0e3f3" stroke-width="2"/>' +
      '<rect x="22" y="18" width="56" height="28" rx="9" fill="#eef0fb"/>' +
      T(50, 38, 'Q' + q, 15, 800, ACC2, 'middle') +
      T(92, 40, title, 24, 800, INK) +
      '<rect id="oBar' + i + '" x="22" y="58" width="576" height="3" rx="1.5" fill="#6e76c8" opacity="0"/>' +
      '<rect id="oOpaque' + i + '" x="22" y="72" width="576" height="266" rx="12" fill="#ffffff"/>' +
      body +
      '<rect x="22" y="346" width="576" height="62" rx="12" fill="#f4f5fd"/>' +
      '<text x="310" y="384" text-anchor="middle" style="font-size:19px;font-weight:700;fill:#4f57a8">' + foot + '</text>' +
      '</g>';
  }

  // ───────────────────────────── 카드 1 — 설치 순서(굴뚝 → 가스미터)
  function deviceBox(x, y, n, name, glyph) {
    return '<g>' + R(x, y, 100, 74, 12, '#f7f8fd', '#e0e3f3', 2) +
      DOT(x + 14, y + 14, 11, '#eef0fb') + T(x + 14, y + 18.5, String(n), 12.5, 800, ACC2, 'middle') +
      glyph(x + 50, y + 40) +
      T(x + 50, y + 65, name, 12.2, 700, INK, 'middle') + '</g>';
  }
  var GL = {
    probe: function (cx, cy) {
      return R(cx - 46, cy - 14, 8, 30, 2, '#eef0fb', '#b9bfe2', 1.8) +
        R(cx - 40, cy, 30, 7, 3, '#eef0fb', '#b9bfe2', 1.8) + LN(cx - 10, cy + 3.5, cx + 4, cy + 3.5, ACC, 3) +
        DOT(cx + 12, cy + 3.5, 2.6, ACC);
    },
    filter: function (cx, cy) {
      return '<circle cx="' + cx + '" cy="' + cy + '" r="13" fill="#eef0fb" stroke="#b9bfe2" stroke-width="1.8"/>' +
        '<path d="M' + (cx - 11) + ' ' + (cy - 8) + ' V' + (cy + 8) + '" stroke="' + WARMC + '" stroke-width="2.6" opacity=".75"/>' +
        DOT(cx - 8, cy + 5, 2.2, '#b9bfe2') + DOT(cx - 7, cy - 4, 1.8, '#b9bfe2') + DOT(cx + 7, cy + 2, 2, '#dfe6f8');
    },
    cock: function (cx, cy) {
      return LN(cx - 15, cy, cx + 15, cy, '#b9bfe2', 4) + LN(cx, cy, cx, cy + 15, '#b9bfe2', 4) +
        DOT(cx, cy, 8, '#f4f5fd', ACC) + LN(cx - 5, cy, cx + 5, cy, ACC2, 3);
    },
    impp: function (cx, cy) {
      return R(cx - 11, cy - 12, 22, 26, 5, '#ffffff', LINE, 1.6) + R(cx - 9, cy + 1, 18, 11, 3, '#cfe4f6', null) +
        LN(cx - 5, cy - 16, cx - 5, cy + 8, ACC2, 2) + LN(cx + 5, cy - 16, cx + 5, cy - 4, '#9aa2cf', 2);
    },
    tower: function (cx, cy) {
      var s = R(cx - 9, cy - 15, 18, 30, 5, '#eef0fb', '#b9bfe2', 1.8);
      for (var i = 0; i < 4; i++) s += DOT(cx - 4 + (i % 2) * 8, cy - 9 + Math.floor(i / 2) * 10, 2.6, '#9fc3e8');
      return s;
    },
    pump: function (cx, cy) {
      return R(cx - 15, cy - 11, 30, 24, 5, '#eef0fb', '#b9bfe2', 1.8) +
        DOT(cx, cy + 1, 7, '#ffffff', ACC) + LN(cx, cy + 1, cx + 5, cy - 3, ACC2, 2);
    },
    meter: function (cx, cy) {
      return DOT(cx, cy, 13, '#ffffff', ACC) + LN(cx, cy, cx + 6, cy - 7, ACC2, 2.4) + DOT(cx, cy, 2.6, ACC2);
    }
  };
  var CARD1 =
    // 굴뚝
    '<path d="M42 96 V168" stroke="#c9cdec" stroke-width="9" stroke-linecap="round" opacity=".85"/>' +
    T(42, 186, '굴뚝', 12, 700, SUB, 'middle') + ARR(52, 128, 88, 128, '#b9bfe2', 2.4) +
    // 1단(4개) · 2줄(3개)
    deviceBox(96, 88, 1, '시료채취관', GL.probe) +
    deviceBox(216, 88, 2, '여과지 홀더', GL.filter) +
    deviceBox(336, 88, 3, '삼방코크', GL.cock) +
    deviceBox(456, 88, 4, '흡수병', GL.impp) +
    ARR(198, 125, 214, 125, ACC2) + ARR(318, 125, 334, 125, ACC2) + ARR(438, 125, 454, 125, ACC2) +
    // 4 → 5 로 꺾여 내려간다
    '<path id="oFl1" d="M506 162 V188 H266 V208" fill="none" stroke="' + ACC + '" stroke-width="2.5" stroke-dasharray="7 6" stroke-linecap="round"/>' +
    '<path d="M266 212 l-5 -9 h10 z" fill="' + ACC + '"/>' +
    deviceBox(216, 214, 5, '건조탑', GL.tower) +
    deviceBox(336, 214, 6, '흡인펌프', GL.pump) +
    deviceBox(456, 214, 7, '가스미터', GL.meter) +
    ARR(318, 251, 334, 251, ACC2) + ARR(438, 251, 454, 251, ACC2) +
    // 흐름 설명
    T(30, 302, '굴뚝 쪽에서 들어와 가스미터로 나간다', 13, 700, SUB) +
    T(30, 324, '여과지·삼방코크·흡수병을 건너뛰면 시료가 아니에요', 12.2, 600, '#8a90c8');

  // ───────────────────────────── 카드 2 — 삼방코크(바이패스 먼저)
  function cockPanel(x0, open, step, title, sub) {
    var cx = x0 + 92, s = '';
    s += R(x0, 84, 268, 178, 14, open === 'by' ? '#f7faf8' : '#f7f8fd', open === 'by' ? '#c9e2d6' : '#e0e3f3', 2);
    s += DOT(x0 + 20, 104, 12, open === 'by' ? '#e5f2ea' : '#eef0fb') + T(x0 + 20, 108.5, step, 12.5, 800, open === 'by' ? GRNC : ACC2, 'middle');
    s += T(x0 + 40, 109, title, 13.6, 800, INK);
    // 여과지에서 들어오는 관
    s += LN(x0 + 12, 150, cx - 34, 150, '#b9bfe2', 6) + T(x0 + 10, 136, '여과지', 10.5, 700, SUB);
    // 코크
    s += cock3(cx, 150, open);
    // 흡수병(아래) · 바이패스병(오른쪽)
    s += impinger(cx, 232, 46, 50, { tubes: false, fill: open === 'ab' ? '#cfe4f6' : '#eef2f8' });
    s += T(cx, 250, '흡수병', 10.5, 700, open === 'ab' ? ACC2 : '#8a90c8', 'middle');
    s += impinger(cx + 96, 228, 42, 46, { tubes: false, fill: open === 'by' ? '#cfe4f6' : '#eef2f8' });
    s += T(cx + 96, 246, '바이패스병', 10.5, 700, open === 'by' ? ACC2 : '#8a90c8', 'middle');
    s += LN(cx + 34, 150, cx + 74, 150, '#b9bfe2', 6) + LN(cx + 74, 150, cx + 74, 182, '#b9bfe2', 6);
    // 지금 지나는 길(색)
    if (open === 'by') s += ARR(cx - 40, 150, cx + 62, 150, GRNC, 3) + '<path d="M' + (cx + 74) + ' 158 V178" stroke="' + GRNC + '" stroke-width="3" fill="none" stroke-dasharray="6 5"/>';
    else s += '<path d="M' + (cx - 46) + ' 150 H' + cx + ' V184" fill="none" stroke="' + ACC2 + '" stroke-width="3" stroke-dasharray="6 5"/>' +
      '<path d="M' + cx + ' 188 l-5 -9 h10 z" fill="' + ACC2 + '"/>';
    s += T(x0 + 134, 284, sub, 12.4, 600, SUB, 'middle');
    return s;
  }
  var CARD2 =
    cockPanel(24, 'by', '①', '바이패스로 열기', '배관 속 공기를 시료 가스로 바꿔요') +
    cockPanel(324, 'ab', '②', '흡수병으로 돌리기', '이제 시료를 받아요') +
    T(310, 320, '코크를 돌려 길을 바꾼다 — 세척병으로 한 번, 흡수병으로 한 번', 12.4, 600, '#8a90c8', 'middle');

  // ───────────────────────────── 카드 3 — 여과지
  var CARD3 =
    T(34, 118, '굴뚝 가스', 12.5, 700, SUB) +
    ARR(34, 154, 146, 154, '#b9bfe2', 3) +
    // 여과지 홀더(가로관) — 여과지(빨간 선) · 여과 솜
    R(146, 124, 206, 60, 12, 'url(#oGlass)', GLASS, 2.4) +
    LN(240, 130, 240, 178, WARMC, 4.5) +
    (function () {
      var s = '';
      for (var k = 0; k < 6; k++) s += '<circle id="oDust' + k + '" cx="' + (156 + k * 13) + '" cy="' + (138 + (k % 3) * 12) + '" r="' + (3.2 + (k % 2) * .9) + '" fill="#b9bfe2"/>';
      return s;
    })() +
    (function () {
      var s = '';
      for (var k = 0; k < 9; k++) s += DOT(254 + (k % 3) * 11, 134 + Math.floor(k / 3) * 11, 4.6, k % 2 ? '#dfe6f8' : '#eef2f8', '#c9cdec');
      return s;
    })() +
    ARR(352, 154, 430, 154, ACC, 3) + T(430, 140, '흡수병으로', 12.5, 700, ACC2) +
    T(240, 116, '여과지', 11.4, 700, WARMC, 'middle') +
    T(284, 200, '여과 솜', 11, 700, '#8a90c8') +
    // 설명
    R(34, 214, 236, 68, 12, '#fdf3f4', '#e8b8bd', 1.8) +
    T(152, 238, '입자상 물질(먼지)을 막아요', 12.8, 700, '#8a5a60', 'middle') +
    T(152, 258, '먼지가 흡수액에 들어가면 값이 틀려요', 11.2, 600, '#a06a70', 'middle') +
    R(288, 214, 302, 68, 12, '#f4f5fd', '#e0e3f3', 1.6) +
    T(304, 238, '여과 솜은 흐름에 밀려 빠지지 않게 채워요', 11.6, 700, INK) +
    T(304, 258, '여과지는 홀더 가운데에 똑바로 끼워요', 11.2, 600, SUB);

  // ───────────────────────────── 카드 4 — 건조탑 · 가스미터
  var CARD4 =
    // 건조탑
    dryTower(96, 258, 54, 128) +
    ARR(96, 96, 96, 122, '#b9bfe2', 3) +
    (function () {
      var s = '';
      for (var k = 0; k < 3; k++) s += '<circle id="oWtr' + k + '" cx="' + (96 + (k - 1) * 9) + '" cy="' + (104 + k * 6) + '" r="4" fill="#6fb6de"/>';
      return s;
    })() +
    T(96, 282, '건조탑 · 미스트트랩', 12.6, 700, INK, 'middle') + T(96, 302, '실리카겔로 수분 제거', 11.6, 600, SUB, 'middle') +
    // 사이 화살표
    ARR(140, 200, 244, 200, ACC, 3) + T(192, 188, '마른 가스', 12, 700, ACC2, 'middle') +
    // 가스미터
    gasMeter(352, 186, 62) + T(352, 282, '가스미터', 12.6, 700, INK, 'middle') +
    T(352, 302, '채취한 시료량(L)을 잰다', 11.6, 600, SUB, 'middle') +
    T(352, 160, '12.5 L', 15, 800, ACC2, 'middle') +
    // 오른쪽 설명
    R(452, 108, 140, 170, 14, '#f7f8fd', '#e0e3f3', 2) +
    T(522, 132, '왜 말리나요?', 12.6, 800, INK, 'middle') +
    CHK(468, 152, GRNC) + T(486, 160, '펌프 부식', 12, 700, SUB) +
    CHK(468, 184, GRNC) + T(486, 192, '가스미터 막힘', 12, 700, SUB) +
    CHK(468, 216, GRNC) + T(486, 224, '눈금 오차', 12, 700, SUB) +
    T(522, 254, '수분은 기구를 상하게 해요', 11.4, 600, '#8a90c8', 'middle');

  // ───────────────────────────── 카드 5 — 관 길이
  var CARD5 =
    (function () {
      var cx = 196, by = 296, half = 58, top = by - 142, liq = top + 86;
      var s = '<path d="M' + (cx - half) + ' ' + (top + 14) + ' Q' + (cx - half) + ' ' + top + ' ' + (cx - half + 12) + ' ' + top +
        ' H' + (cx + half - 12) + ' Q' + (cx + half) + ' ' + top + ' ' + (cx + half) + ' ' + (top + 14) +
        ' V' + (by - 8) + ' Q' + (cx + half) + ' ' + by + ' ' + (cx + half - 10) + ' ' + by +
        ' H' + (cx - half + 10) + ' Q' + (cx - half) + ' ' + by + ' ' + (cx - half) + ' ' + (by - 8) + ' Z" fill="url(#oGlass)" stroke="' + GLASS + '" stroke-width="2.6"/>';
      s += R(cx - half + 2, liq, half * 2 - 4, by - liq - 4, 0, '#cfe4f6', null) +
        '<path d="M' + (cx - half + 6) + ' ' + liq + ' H' + (cx + half - 6) + '" stroke="#9ec9e2" stroke-width="2"/>';
      s += R(cx - half + 6, top - 8, half * 2 - 12, 9, 3, '#d8dcef', GLASS, 1.8);
      // 들어오는 관(길게 — 바닥 가까이)
      s += '<path d="M' + (cx - 22) + ' ' + (top - 42) + ' V' + (by - 18) + '" stroke="' + ACC2 + '" stroke-width="4" fill="none" stroke-linecap="round"/>' +
        ARR(cx - 22, by - 32, cx - 22, by - 20, ACC2, 3);
      // 나가는 관(짧게 — 위쪽)
      s += '<path d="M' + (cx + 22) + ' ' + (top - 42) + ' V' + (top + 30) + '" stroke="#8a90c8" stroke-width="4" fill="none" stroke-linecap="round"/>';
      // 기포
      for (var k = 0; k < 5; k++) s += '<circle id="oBub' + k + '" cx="' + (cx - 22 + (k % 2 ? 12 : -4)) + '" cy="' + (by - 24 - k * 10) + '" r="' + (3 + (k % 3)) + '" fill="#ffffff" stroke="#9ec9e2" stroke-width="1.4"/>';
      return s;
    })() +
    // 이름표 — 관 바깥쪽으로 벌려 붙인다
    T(150, 100, '들어오는 관', 12.6, 800, ACC2, 'end') + T(150, 116, '굴뚝 쪽 · 길게', 11.4, 600, ACC2, 'end') +
    T(242, 100, '나가는 관', 12.6, 800, '#8a90c8') + T(242, 116, '가스미터 쪽 · 짧게', 11.4, 600, '#8a90c8') +
    // 오른쪽 설명
    R(330, 152, 262, 146, 14, '#f7f8fd', '#e0e3f3', 2) +
    CHK(346, 178, GRNC) + T(366, 186, '들어오는 관 = 바닥 가까이', 12.4, 700, INK) + T(366, 204, '가스가 액 속을 지나야 잡혀요', 11.4, 600, SUB) +
    CHK(346, 232, GRNC) + T(366, 240, '나가는 관 = 위쪽에 짧게', 12.4, 700, INK) + T(366, 258, '액이 딸려 나가지 않아요', 11.4, 600, SUB) +
    T(461, 286, '두 관을 바꿔 꽂으면 채취가 안 돼요', 11.4, 700, WARMC, 'middle');

  // ───────────────────────────── 카드 6·7 — 가스별 흡수액·세척액
  function gasRow(y, gas, sub, abs, wash) {
    return R(30, y, 132, 62, 12, '#f4f5fd', '#e0e3f3', 2) +
      T(96, y + 28, gas, 19, 800, INK, 'middle') + T(96, y + 48, sub, 11.6, 600, SUB, 'middle') +
      // 흡수액
      R(172, y, 200, 62, 12, '#f2f7fb', '#c3d8e8', 2) + vial2(190, y + 31, '#8fc4e0') +
      T(208, y + 22, '흡수병', 11.4, 800, '#3b6f8c') + T(208, y + 40, abs[0], 12.6, 700, INK) + T(208, y + 56, abs[1] || '', 11.4, 600, '#5b7c8f') +
      // 세척액
      R(384, y, 206, 62, 12, '#f6faf7', '#c9e2d6', 2) + vial2(402, y + 31, '#a9cdbd') +
      T(420, y + 22, '바이패스(세척)병', 11.4, 800, '#2c7a5b') + T(420, y + 40, wash[0], 12.6, 700, INK) + T(420, y + 56, wash[1] || '', 11.4, 600, '#4f7a68');
  }
  var CARD6 =
    gasRow(84, '암모니아', 'NH₃', ['붕산용액', '0.5 W/V%'], ['황산용액', '10 %']) +
    gasRow(178, '염화수소', 'HCl', ['수산화나트륨', '0.1 N'], ['수산화나트륨', '20 W/V%']) +
    T(30, 286, '흡수액은 잡을 액, 세척액은 앞단에서 씻는 액', 12.6, 600, '#8a90c8') +
    T(30, 310, '두 병의 액을 바꾸면 시료가 잡히지 않아요', 12.6, 700, WARMC);
  var CARD7 =
    gasRow(84, '황산화물', 'SO₂ · SO₃', ['과산화수소수', '1 + 9'], ['과산화수소수', '1 + 9']) +
    gasRow(178, '황화수소', 'H₂S', ['아연아민착염용액', ''], ['수산화나트륨', '20 W/V%']) +
    T(30, 286, '황산화물은 흡수·세척 모두 같은 과산화수소수', 12.6, 600, '#8a90c8') +
    T(30, 310, '황화수소만 아연아민착염용액 — 나머지와 달라요', 12.6, 700, WARMC);

  // ───────────────────────────── 카드 묶음
  var CARDS =
    card(0, 1, '설치 순서', CARD1, '굴뚝 → 여과지 → 삼방코크 → 흡수병 → 건조탑 → 펌프 → 가스미터') +
    card(1, 2, '삼방코크', CARD2, '바이패스로 공기를 바꾼 뒤 흡수병으로') +
    card(2, 3, '여과지', CARD3, '여과지는 입자상 물질을 걸러요') +
    card(3, 4, '건조탑 · 가스미터', CARD4, '수분을 없애고, 채취량은 가스미터로') +
    card(4, 5, '관 길이', CARD5, '들어오는 관은 길게 · 나가는 관은 짧게') +
    card(5, 6, '암모니아 · 염화수소', CARD6, '흡수액과 세척액을 바꾸지 않아요') +
    card(6, 7, '황산화물 · 황화수소', CARD7, '황화수소는 아연아민착염용액');

  // ───────────────────────────── 사람
  function person(id, x, sc, body, head, extra) {
    return '<g id="' + id + '" transform="translate(' + x + ' 740) scale(' + sc + ')">' +
      '<circle cx="0" cy="-92" r="17" fill="' + head + '"/>' +
      '<rect x="-16" y="-72" width="32" height="50" rx="14" fill="' + body + '"/>' +
      '<rect x="-13" y="-30" width="11" height="30" rx="5" fill="' + head + '"/>' +
      '<rect x="2" y="-30" width="11" height="30" rx="5" fill="' + head + '"/>' +
      (extra || '') + '</g>';
  }
  var SUPPLY = '<path d="M-8 -72 L0 -56 L8 -72" stroke="#c9cdec" stroke-width="2.5" fill="none"/><rect x="-6" y="-58" width="12" height="15" rx="2" fill="#eef0fb"/>';

  // ───────────────────────────── 장면 그림
  var SVG =
    '<rect x="-200" y="740" width="2200" height="16" rx="8" fill="#e0e3f3"/>' +
    person('oEx', 330, 1.55, '#5b5f78', '#3a3d55', SUPPLY) +
    // 평가 테이블(사람 뒤에 그려 허리 아래를 가린다) + 위원 명패
    '<g filter="url(#fSh)"><rect x="170" y="666" width="440" height="20" rx="10" fill="#8a90c8"/>' +
    '<rect x="192" y="686" width="396" height="54" rx="8" fill="#e0e3f3"/>' +
    '<rect x="300" y="700" width="180" height="26" rx="6" fill="#f4f5fd" stroke="#c9cdec" stroke-width="2"/>' +
    T(390, 719, '평가위원', 14, 700, ACC2, 'middle') + '</g>' +
    // 테이블 위: 평가표 · 마이크 · 질문 카드
    '<g transform="translate(236 664) rotate(-6)"><rect x="-42" y="-24" width="84" height="30" rx="5" fill="#fff" stroke="#c9cdec" stroke-width="2"/>' +
    '<rect x="-32" y="-16" width="34" height="4" rx="2" fill="#c9cdec"/><rect x="-32" y="-6" width="52" height="4" rx="2" fill="#e0e3f3"/>' +
    '<rect x="10" y="-18" width="16" height="4" rx="2" fill="#6e76c8"/></g>' +
    '<g transform="translate(486 664)"><rect x="-9" y="-6" width="18" height="5" rx="2.5" fill="#5b5f78"/>' +
    '<path d="M0 -6 L0 -26" stroke="#5b5f78" stroke-width="4" stroke-linecap="round"/>' +
    '<ellipse cx="0" cy="-32" rx="9" ry="12" fill="#3a3d55"/></g>' +
    '<g id="oAsk" transform="translate(566 668) rotate(-7)"><rect x="-30" y="-21" width="60" height="30" rx="4" fill="#fff" stroke="#8a90c8" stroke-width="2"/>' +
    '<text id="oAskN" x="0" y="-1" text-anchor="middle" style="font-size:15px;font-weight:800;fill:#4f57a8">Q1</text></g>' +
    person('oMe', 762, 1.55, '#ffffff', '#3a3d55',
      '<path d="M0 -70 L0 -20" stroke="#e0e3f3" stroke-width="2"/>' +
      '<rect x="-16" y="-72" width="32" height="50" rx="14" fill="none" stroke="#c9cdec" stroke-width="2.5"/>' +
      '<rect x="-13" y="-56" width="26" height="18" rx="3" fill="#fff" stroke="#6e76c8" stroke-width="1.6"/>' +
      T(0, -42, '12', 12, 800, '#1a1a1a', 'middle')) +
    // 카드를 볼 때 장면을 덮는 옅은 막
    '<rect id="oVeil" x="-800" y="-600" width="3200" height="2100" fill="#f7f8fd" opacity="0"/>' +
    // 원리 도식판(스탠드 + 흰 판 + 머리 + 카드 띠)
    '<path d="M1186 640 L1186 736" stroke="#c9cdec" stroke-width="14" stroke-linecap="round"/>' +
    '<rect x="1136" y="730" width="100" height="12" rx="6" fill="#c9cdec"/>' +
    '<g filter="url(#fSh)"><rect x="860" y="92" width="660" height="560" rx="26" fill="#fff" stroke="#d6d9f0" stroke-width="2"/></g>' +
    '<rect x="884" y="104" width="92" height="30" rx="10" fill="#eef0fb"/>' +
    T(930, 125, '원리 도식', 15, 800, ACC2, 'middle') +
    '<text id="oTitle" x="884" y="176" style="font-size:30px;font-weight:800;fill:#34374e">설치 순서</text>' +
    '<path d="M884 194 H1496" stroke="#e0e3f3" stroke-width="2"/>' +
    (function () { var s = '', i; for (i = 0; i < 7; i++) s += '<circle id="oDot' + i + '" cx="' + (1400 + i * 16) + '" cy="122" r="5" fill="#e0e3f3"/>'; return s; })() +
    '<g clip-path="url(#oWin)"><g id="oStrip">' + CARDS + '</g></g>' +
    // 판 위 머리글: 대기시료채취장치
    T(884, 82, '', 1, 400, '#fff');

  var DEFS_ALL = DEFS.concat([
    '<clipPath id="oWin"><rect x="' + WIN_X + '" y="' + WIN_Y + '" width="' + WIN_W + '" height="' + WIN_H + '" rx="14"/></clipPath>'
  ]).join('');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = { card: 0, ask: 0, veil: 0, tick: 0 };
  }

  function render(dt) {
    S.tick += dt;
    $('oStrip').setAttribute('transform', 'translate(' + r1(-S.card * CARD_PITCH) + ' 0)');
    for (var i = 0; i < 7; i++) {
      var w = Math.max(0, 1 - Math.abs(S.card - i));
      var b = $('oBar' + i); if (b) b.setAttribute('opacity', r2(w));
      var d = $('oDot' + i);
      if (d) { d.setAttribute('r', r1(5 + w * 2)); d.setAttribute('fill', w > .5 ? '#6e76c8' : '#e0e3f3'); }
    }
    $('oVeil').setAttribute('opacity', r2(S.veil * .72));
    $('oAsk').setAttribute('opacity', r2(.4 + .6 * S.ask));
    $('oAsk').setAttribute('transform', 'translate(566 ' + r1(668 + (1 - S.ask) * 10) + ') rotate(-7)');
    // 카드 1: 꺾여 내려가는 흐름 점선
    var f1 = $('oFl1'); if (f1) f1.setAttribute('stroke-dashoffset', r1(-(S.tick * 26) % 13));
    // 카드 3: 먼지가 여과지 앞에서 멈춘다
    for (var k = 0; k < 6; k++) {
      var du = $('oDust' + k); if (!du) continue;
      var p = ((S.tick * .22 + k / 6) % 1);
      du.setAttribute('cx', r1(120 + p * 96));
      du.setAttribute('opacity', r2(p > .9 ? (1 - p) / .1 : 1));
    }
    // 카드 4: 물방울이 건조탑으로 떨어진다
    for (var m = 0; m < 3; m++) {
      var wt = $('oWtr' + m); if (!wt) continue;
      var q = ((S.tick * .5 + m / 3) % 1);
      wt.setAttribute('cy', r1(96 + q * 30));
      wt.setAttribute('opacity', r2(q > .85 ? (1 - q) / .15 : 1));
    }
    // 카드 5: 기포가 액 속을 떠오른다
    for (var n = 0; n < 5; n++) {
      var bb = $('oBub' + n); if (!bb) continue;
      var r = ((S.tick * .32 + n / 5) % 1);
      bb.setAttribute('cy', r1(272 - r * 70));
      bb.setAttribute('opacity', r2(r > .85 ? (1 - r) / .15 : .95));
    }
  }

  // ───────────────────────────── 단계별 시작 상태(?step= 바로 가기)
  var SETUP = {
    O01: function () { S.card = 0; S.veil = 0; },
    O02: function () { S.card = 1; S.veil = 1; },
    O03: function () { S.card = 2; S.veil = 1; },
    O04: function () { S.card = 3; S.veil = 1; },
    O05: function () { S.card = 4; S.veil = 1; },
    O06: function () { S.card = 5; S.veil = 1; },
    O07: function () { S.card = 6; S.veil = 1; }
  };

  var TITLES = ['설치 순서', '삼방코크', '여과지', '건조탑 · 가스미터', '관 길이', '암모니아 · 염화수소', '황산화물 · 황화수소'];

  function ask(n) {
    $('oAskN').textContent = 'Q' + n;
    $('oTitle').textContent = TITLES[n - 1];
    tween(S, 'ask', 1, .35, easeBack);
    MG.later(function () { tween(S, 'ask', 0, .5, easeIO); }, 1200);
  }
  /** 카드를 i 번으로 넘긴다 */
  function to(i) { return tween(S, 'card', i, .85, easeIO); }

  /** 단계 하나 — pos 자리에 정답을 끼워 넣어 보기 3개를 만든다(정답이 늘 1번이 되지 않게) */
  function step(r) {
    var ch = r.wrong.map(function (w) { return { t: w[0], bad: w[1] }; });
    ch.splice(r.pos - 1, 0, { t: r.ok, ok: true });
    return {
      id: r.id, name: r.name, cam: r.cam, guide: r.guide, ch: ch,
      setup: SETUP[r.id], enter: function () { ask(r.n); }, run: r.run
    };
  }

  var RULES = [
    {
      id: 'O01', n: 1, name: '설치 순서', cam: 'talk', pos: 2,
      guide: '굴뚝에서 시료를 받을 때\n장치를 어떤 순서로 이어 붙일까요?',
      ok: '채취관→여과지→삼방코크→흡수병→건조탑→펌프→가스미터',
      wrong: [
        ['채취관→흡수병→여과지→펌프→가스미터', '여과지가 흡수병 뒤면\n먼지가 흡수액으로 들어가요.'],
        ['가스미터→펌프→흡수병→여과지→채취관', '거꾸로 놓으면 시료가 묻고\n채취량도 잴 수 없어요.']
      ],
      run: function () {
        var v = tween(S, 'veil', 1, .7, easeIO);
        return camTo('card', 1.1).then(function () {
          return to(0).then(function () {
            say('굴뚝 쪽에서 들어와 가스미터로 나가는\n한 줄기예요.', 'ok');
            return Promise.all([v, wait(1900)]);
          });
        });
      }
    },
    {
      id: 'O02', n: 2, name: '삼방코크', cam: 'card', pos: 3,
      guide: '삼방코크는 어느 쪽부터\n열어 둘까요?',
      ok: '바이패스병으로 열어 배관 공기를 시료 가스로 바꾼 뒤 흡수병으로 돌려요',
      wrong: [
        ['처음부터 흡수병으로 열어 두고 채취해요', '배관 속 공기가 흡수액에 들어가\n값이 낮게 나와요.'],
        ['삼방코크는 채취가 끝난 뒤에 열어요', '코크를 열지 않으면\n시료가 흡수액을 지나지 않아요.']
      ],
      run: function () {
        var v = tween(S, 'veil', 1, .7, easeIO);
        return to(1).then(function () {
          say('먼저 바이패스로 배관을 채운 뒤\n흡수병으로 돌려요.', 'ok');
          return Promise.all([v, wait(1900)]);
        });
      }
    },
    {
      id: 'O03', n: 3, name: '여과지', cam: 'card', pos: 1,
      guide: '여과지 홀더는\n무엇을 막을까요?',
      ok: '입자상 물질(먼지)을 걸러 흡수액으로 못 가게 해요',
      wrong: [
        ['수분을 없애 펌프를 지켜요', '수분은 건조탑·미스트트랩이\n맡아요.'],
        ['가스의 양을 재요', '양은 가스미터가 재요.\n여과지는 먼지를 걸러요.']
      ],
      run: function () {
        return to(2).then(function () {
          say('먼지가 흡수액에 들어가면\n시료가 아니게 돼요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O04', n: 4, name: '건조탑 · 가스미터', cam: 'card', pos: 3,
      guide: '흡수병을 지난 가스가\n건조탑을 거치는 까닭은?',
      ok: '수분을 없애 펌프·가스미터가 상하지 않게 해요',
      wrong: [
        ['가스를 차갑게 식혀 농도를 높여요', '건조탑은 수분만 없애요.\n농도는 흡수액이 정해요.'],
        ['남은 가스를 한 번 더 잡아요', '잡는 일은 흡수병이 해요.\n건조탑은 물만 빼요.']
      ],
      run: function () {
        return to(3).then(function () {
          say('물이 들어가면 펌프가 삭고\n가스미터 눈금도 틀려요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O05', n: 5, name: '관 길이', cam: 'card', pos: 1,
      guide: '흡수병의 두 관은\n어떻게 꽂을까요?',
      ok: '들어오는 관은 길게 바닥 가까이, 나가는 관은 짧게 위쪽',
      wrong: [
        ['들어오는 관은 짧게, 나가는 관은 길게', '가스가 액 속을 지나지 않아\n잡히지 않아요.'],
        ['두 관 모두 짧게 위쪽에 꽂아요', '가스가 액에 닿지 않고\n그냥 지나가요.']
      ],
      run: function () {
        return to(4).then(function () {
          say('가스가 액 속을 지나야\n시료가 잡혀요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O06', n: 6, name: '암모니아 · 염화수소', cam: 'card', pos: 2,
      guide: '암모니아를 채취할 때\n흡수병과 세척병에는?',
      ok: '흡수병 붕산용액(0.5 W/V%) · 세척병 황산용액(10%)',
      wrong: [
        ['흡수병 수산화나트륨(0.1 N) · 세척병 황산용액(10%)', '수산화나트륨은\n염화수소 흡수액이에요.'],
        ['흡수병 붕산용액 · 세척병 수산화나트륨(20 W/V%)', '암모니아 세척액은\n황산용액이에요.']
      ],
      run: function () {
        return to(5).then(function () {
          say('암모니아는 붕산에 잡고\n세척병은 황산으로 씻어요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O07', n: 7, name: '황산화물 · 황화수소', cam: 'card', pos: 3,
      guide: '황화수소를 채취할 때\n흡수액은 무엇일까요?',
      ok: '아연아민착염용액 (세척액은 수산화나트륨 20 W/V%)',
      wrong: [
        ['과산화수소수(1+9)', '과산화수소수는\n황산화물 흡수액이에요.'],
        ['수산화나트륨(0.1 N)', '그건 염화수소 흡수액이에요.\n황화수소는 아연아민착염이에요.']
      ],
      run: function () {
        return to(6).then(function () {
          say('황산화물은 과산화수소수,\n황화수소는 아연아민착염용액이에요.', 'ok');
          return wait(2100);
        });
      }
    }
  ];

  var STEPS = RULES.map(step);

  // ───────────────────────────── 등록
  MG.scene({
    id: 'oral',
    part: 6,
    docTitle: '대기시료채취 구술평가 모션그래픽',
    brand: '실기 구술 · ⑥ 대기시료 채취',
    label: '대기시료채취장치 구술평가 장면',
    defs: DEFS_ALL,
    svg: SVG,
    cams: {
      wide: [-60, 40, 1600, 815],       // 여는·끝 화면: 왼쪽 위 제목까지
      talk: [160, 460, 780, 740],       // 평가위원·수험자·테이블(도식판은 화면 밖)
      card: [852, 72, 1528, 664]        // 도식 카드
    },
    home: 'wide',
    title: { x: 60, y: 168, h: '⑥ 대기시료 채취 구술평가', sub: '채취장치 순서·역할·흡수액 답하기' },
    done: {
      label: '구술평가 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 대기시료 문항 7개'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 부분은\n카드로 다시 확인해 봐요.' : '한 번도 틀리지 않았어요.\n채취장치 순서가 머리에 남았어요.'; }
    },
    next: { k: '③', t: '황산 넣기 · 다음 파트' },
    steps: STEPS,
    fresh: fresh,
    render: render,
    mount: function () { document.getElementById('app').classList.add('sc-oral'); },
    outro: function () { tween(S, 'ask', 0, .4); tween(S, 'veil', 0, .8); return camTo('wide', 1.6); },
    inspect: function () {
      return {
        card: r2(S.card), veil: r2(S.veil),
        // 검사용: 단계별 정답 자리(1부터) — 화면에는 쓰지 않는다
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; })
      };
    }
  });
})(window.MG);
