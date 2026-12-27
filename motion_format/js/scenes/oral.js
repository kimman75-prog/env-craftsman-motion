/* 파트 6 실기 구성평가(O01~O03) — 실기 시험장: 평가위원 테이블 + 수험자 + 대기시료채취장치 도식 카드
 *  - 엔진(js/engine.js)의 MG.scene({...}) 으로 등록한다. 카메라·자막·3지선다·감점은 엔진이 맡는다.
 *  - 그림은 모두 코드(SVG)로 그린다 — 이 장면이 쓰는 그림 파일은 없다.
 *  - 카드 7장은 한 줄로 이어 붙인 띠(#oStrip)이고, 정답을 고르면 다음 카드로 미끄러져 넘어간다.
 *    카드마다 그 원리의 도식(연결 순서 · 삼방콕 · 여과재 · 가스건조탑·가스미터 · 대롱 길이 · 흡수액·바이패스액)이 들어 있다.
 *  - 카드를 볼 때는 장면 앞에 옅은 막(#oVeil)을 덮어 카드만 또렷하게 남긴다(면접 장면은 흐려짐).
 *
 *  ★ 2026-12-01 민부장님: 「구술평가는 대기시료 측정에 관한 거임 — 지금 용존산소 같은 건 나오지 않음」 → 대기시료채취장치 평가로 교체.
 *  ★ 2026-12-02 책(2022 Win-Q 환경기능사 실기 · 대기시료측정, D:\DB\3_book\env-craftsman\air-video\대기시료측정_스크립트.txt) 기준으로 바로잡음.
 *    용어: 여과재 · 삼방콕 · 바이패스병/바이패스액 · 가스건조탑(미스트트랩) · 흡인펌프 · 가스미터
 *    ★ 2026-12-02 부장님 「이렇게 어렵게 안 나온다」 → 책의 출제 두 가지만 남겼다. 모두 아래 판의 항목을 끌어 칸에 순서대로 놓는다(끌어놓기).
 *    ① 연결 순서(일반형, 8칸): 채취관 → 여과재 → 삼방콕 → 바이패스병 → 흡수병 → 가스건조탑 → 흡인펌프 → 가스미터 (굴뚝에서 멀어지는 방향)
 *    ②③ 흡수액·바이패스액(칸 4개씩): 암모니아 붕산 0.5% · 황산 10% / 염화수소 수산화나트륨 0.1N · 20% / 황산화물 과산화수소수(1+9) 둘 다 / 황화수소 아연아민착염용액 · 수산화나트륨 20%
 *    (뺀 4문항 — 삼방콕·여과재·가스건조탑·대롱 길이 — 은 깃 기록 8fb5876 에 있다)
 *  - 톤: menu.js 파트 6 아이콘(#3a3d55 · #5b5f78 · #c9cdec · #eef0fb)과 같은 라벤더·차콜 계열. 새 색을 만들지 않는다.
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  var RO = null;   // 무대 크기 감시(참조를 들고 있어야 관찰이 유지된다)
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // ───────────────────────────── 카드 띠 자리(그림 좌표)
  // 폰 세로(폭 ≤560px)에서는 칠판 받침대를 없애고 카드를 세로로 VX 만큼 키워 위아래 빈 곳을 줄인다 — 배치는 모니터와 같고 위아래 간격만 넓어진다(로드할 때 한 번 정함)
  var PHONE = window.innerWidth <= 560, VX = PHONE ? 224 : 0;
  var CARD_W = 620, CARD_H = 428 + VX, CARD_PITCH = 636, CARD_X0 = 880, CARD_Y0 = 208;
  var WIN_X = 872, WIN_Y = 206, WIN_W = 636, WIN_H = 432 + VX;
  var BOARD_W = 660, BOARD_H = 560 + VX, BOARD_R = 1520;   // 칠판 흰 판
  var FS = 1.1;   // 카드 안 글자 키우기 배율(부장님 2026-12-02 「한 10% 정도」)

  // ───────────────────────────── 색·글자(장면 한 곳)
  var INK = '#34374e', SUB = '#5b5f78', ACC = '#6e76c8', ACC2 = '#4f57a8', SOFT = '#eef0fb', LINE = '#c9cdec';
  var GLASS = '#8a90c8', WATC = '#6fb6de', WARMC = '#c0505a', GRNC = '#2c7a5b';

  function R(x, y, w, h, r, fill, stroke, sw) {
    return '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" rx="' + r1(r) + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 2) + '"' : '') + '/>';
  }
  function T(x, y, s, size, wt, fill, anchor) {
    return '<text x="' + r1(x) + '" y="' + r1(y) + '"' + (anchor ? ' text-anchor="' + anchor + '"' : '') +
      ' style="font-size:' + r1(size * FS) + 'px;font-weight:' + wt + ';fill:' + fill + '">' + s + '</text>';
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
      '<path d="M' + r1(cx - 2) + ' ' + r1(cy - 34) + ' V' + r1(cy + 34) + '" stroke="' + WARMC + '" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>';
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

  /** 카드 한 장(620×428, 폰은 세로로 VX 더) — q = 문항 번호, title = 카드 제목, body = 도식, foot = 아래 한 줄 */
  function card(i, q, title, body, foot) {
    return '<g id="oC' + i + '" transform="translate(' + (CARD_X0 + i * CARD_PITCH) + ' ' + CARD_Y0 + ')">' +
      '<rect width="' + CARD_W + '" height="' + CARD_H + '" rx="18" fill="#fff" stroke="#e0e3f3" stroke-width="2"/>' +
      '<rect x="22" y="18" width="56" height="28" rx="9" fill="#eef0fb"/>' +
      T(50, 38.5, 'Q' + q, 17, 800, ACC2, 'middle') +
      '<rect id="oBar' + i + '" x="22" y="58" width="576" height="3" rx="1.5" fill="#6e76c8" opacity="0"/>' +
      '<rect id="oOpaque' + i + '" x="22" y="72" width="576" height="' + (266 + VX) + '" rx="12" fill="#ffffff"/>' +
      body +
      '<rect x="22" y="' + (346 + VX) + '" width="576" height="62" rx="12" fill="#f4f5fd"/>' +
      '<text x="310" y="' + (384 + VX) + '" text-anchor="middle" style="font-size:' + r1(19 * FS) + 'px;font-weight:700;fill:#4f57a8">' + foot + '</text>' +
      '</g>';
  }

  // ───────────────────────────── 카드 1 — 설치 순서(굴뚝 → 가스미터)
  function deviceBox(x, y, n, name, glyph) {
    return '<g>' + R(x, y, 100, 74, 12, '#f7f8fd', '#e0e3f3', 2) +
      DOT(x + 14, y + 14, 11, '#eef0fb') + T(x + 14, y + 19.5, String(n), 15, 800, ACC2, 'middle') +
      glyph(x + 50, y + 40) +
      T(x + 50, y + 66, name, 17, 700, INK, 'middle') + '</g>';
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
  // 끌어놓기 칸: 빈 점선 칸(oSl_) + 놓으면 나타나는 내용(oCt_) + 놓을 자리 감지용 투명 상자(oHt_). 한 칸의 키: a1~a8(연결 순서) · b0~b3(암모니아·염화수소) · c0~c3(황산화물·황화수소)
  var CEN = {};
  function slotG(key, x, y, w, h, ph, content) {
    CEN[key] = [x + w / 2, y + h / 2];
    return '<g id="oSl_' + key + '"><rect id="oSlR_' + key + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="12" fill="#fafbff" stroke="#b9bfe2" stroke-width="2" stroke-dasharray="7 6"/>' + (ph || '') + '</g>' +
      '<g id="oCt_' + key + '" opacity="0">' + content + '</g>' +
      '<rect id="oHt_' + key + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="#fff" fill-opacity="0"/>';
  }
  var DEVS = [['채취관', GL.probe], ['여과재', GL.filter], ['삼방콕', GL.cock], ['바이패스병', GL.impp], ['흡수병', GL.impp], ['가스건조탑', GL.tower], ['흡인펌프', GL.pump], ['가스미터', GL.meter]];
  var R1 = PHONE ? 137 : 88, R2 = PHONE ? 367 : 214;   // 카드 1 의 윗줄·아랫줄 높이(폰은 간격을 넓힘)
  var DEV_XY = [[96, R1], [216, R1], [336, R1], [456, R1], [96, R2], [216, R2], [336, R2], [456, R2]];
  function devSlot(i) {
    var x = DEV_XY[i][0], y = DEV_XY[i][1];
    return slotG('a' + (i + 1), x, y, 100, 74, T(x + 50, y + 49, String(i + 1), 30, 800, '#c9cdec', 'middle'), deviceBox(x, y, i + 1, DEVS[i][0], DEVS[i][1]));
  }
  var CARD1 =
    // 굴뚝
    '<path d="M42 ' + (R1 + 8) + ' V' + (R1 + 80) + '" stroke="#c9cdec" stroke-width="9" stroke-linecap="round" opacity=".85"/>' +
    T(42, R1 + 100, '굴뚝', 17, 700, SUB, 'middle') + ARR(52, R1 + 40, 88, R1 + 40, '#b9bfe2', 2.4) +
    // 1단(4개) · 2줄(3개)
    DEVS.map(function (d, i) { return devSlot(i); }).join('') +
    ARR(198, R1 + 37, 214, R1 + 37, ACC2) + ARR(318, R1 + 37, 334, R1 + 37, ACC2) + ARR(438, R1 + 37, 454, R1 + 37, ACC2) +
    // 4 → 5 로 꺾여 내려간다
    '<path id="oFl1" d="M506 ' + (R1 + 74) + ' V' + Math.round((R1 + 74 + R2) / 2) + ' H146 V' + (R2 - 6) + '" fill="none" stroke="' + ACC + '" stroke-width="2.5" stroke-dasharray="7 6" stroke-linecap="round"/>' +
    '<path d="M146 ' + (R2 - 2) + ' l-5 -9 h10 z" fill="' + ACC + '"/>' +
    ARR(198, R2 + 37, 214, R2 + 37, ACC2) + ARR(318, R2 + 37, 334, R2 + 37, ACC2) + ARR(438, R2 + 37, 454, R2 + 37, ACC2);

  // ───────────────────────────── 카드 6·7 — 가스별 흡수액·바이패스액
  function cell(x, y, w, abs, bg, bd, vc) {
    var one = !abs[1];
    return R(x, y, w, 70, 12, bg, bd, 2) + vial2(x + 18, y + 35, vc) + T(x + 36, y + 31 + (one ? 8 : 0), abs[0], 18, 700, INK) + T(x + 36, y + 56, abs[1] || '', 17, 600, '#5b7c8f');
  }
  var PH = function (x, y, w) { return T(x + w / 2, y + 42, '여기에', 17, 700, '#b9bfe2', 'middle'); };
  function gasRow(q, j, y, gas, abs, wash) {
    return R(30, y, 132, 70, 12, '#f4f5fd', '#e0e3f3', 2) + T(96, y + 43, gas, 20, 800, INK, 'middle') +
      slotG(q + j, 172, y, 200, 70, PH(172, y, 200), cell(172, y, 200, abs, '#f2f7fb', '#c3d8e8', '#8fc4e0')) +
      slotG(q + (j + 1), 384, y, 206, 70, PH(384, y, 206), cell(384, y, 206, wash, '#f6faf7', '#c9e2d6', '#a9cdbd'));
  }
  var GY1 = PHONE ? 167 : 108, GY2 = PHONE ? 357 : 190;   // 가스 두 줄의 높이(폰은 간격을 넓힘)
  function gasHead() { return T(272, GY1 - 10, '흡수병', 18, 800, '#3b6f8c', 'middle') + T(487, GY1 - 10, '바이패스병', 18, 800, '#2c7a5b', 'middle'); }
  var CARD6 = gasHead() +
    gasRow('b', 0, GY1, '암모니아', ['붕산용액', '0.5%'], ['황산용액', '10%']) +
    gasRow('b', 2, GY2, '염화수소', ['수산화나트륨', '0.1\u00a0N'], ['수산화나트륨', '20%']);
  var CARD7 = gasHead() +
    gasRow('c', 0, GY1, '황산화물', ['과산화수소수', '1+9'], ['과산화수소수', '1+9']) +
    gasRow('c', 2, GY2, '황화수소', ['아연아민착염용액', ''], ['수산화나트륨', '20%']);

  // ───────────────────────────── 카드 묶음
  var CARDS =
    card(0, 1, '연결 순서', CARD1, '굴뚝에서 멀어지는 방향으로 놓는다') +
    card(1, 2, '암모니아 · 염화수소', CARD6, '흡수액과 바이패스액은 달라요') +
    card(2, 3, '황산화물 · 황화수소', CARD7, '황산화물만 흡수액과 바이패스액이 같다');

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
    (PHONE ? '' : '<path d="M1186 640 L1186 736" stroke="#c9cdec" stroke-width="14" stroke-linecap="round"/>' +
      '<rect x="1136" y="730" width="100" height="12" rx="6" fill="#c9cdec"/>') +
    '<g filter="url(#fSh)"><rect x="860" y="92" width="' + BOARD_W + '" height="' + BOARD_H + '" rx="26" fill="#fff" stroke="#d6d9f0" stroke-width="2"/></g>' +
    '<rect x="884" y="104" width="92" height="30" rx="10" fill="#eef0fb"/>' +
    T(930, 125, '원리 도식', 15, 800, ACC2, 'middle') +
    '<text id="oTitle" x="884" y="176" style="font-size:30px;font-weight:800;fill:#34374e">연결 순서</text>' +
    '<path d="M884 194 H' + (BOARD_R - 24) + '" stroke="#e0e3f3" stroke-width="2"/>' +
    (function () { var s = '', i; for (i = 0; i < 3; i++) s += '<circle id="oDot' + i + '" cx="' + (BOARD_R - 24 - (2 - i) * 16) + '" cy="122" r="5" fill="#e0e3f3"/>'; return s; })() +
    '<g clip-path="url(#oWin)"><g id="oStrip">' + CARDS + '</g></g>' +
    // 판 위 머리글: 대기시료채취장치
    T(884, 82, '', 1, 400, '#fff');

  var DEFS_ALL = DEFS.concat([
    '<clipPath id="oWin"><rect x="' + WIN_X + '" y="' + WIN_Y + '" width="' + WIN_W + '" height="' + WIN_H + '" rx="14"/></clipPath>'
  ]).join('');

  // ───────────────────────────── 상태
  var S;
  var KEYS = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8', 'b0', 'b1', 'b2', 'b3', 'c0', 'c1', 'c2', 'c3'];
  function fresh() {
    S = { card: 0, ask: 0, veil: 0, tick: 0, fill: {}, act: '' };
    KEYS.forEach(function (k) { S.fill[k] = 0; });
  }

  function render(dt) {
    S.tick += dt;
    $('oStrip').setAttribute('transform', 'translate(' + r1(-S.card * CARD_PITCH) + ' 0)');
    for (var i = 0; i < 3; i++) {
      var w = Math.max(0, 1 - Math.abs(S.card - i));
      var b = $('oBar' + i); if (b) b.setAttribute('opacity', r2(w));
      var d = $('oDot' + i);
      if (d) { d.setAttribute('r', r1(5 + w * 2)); d.setAttribute('fill', w > .5 ? '#6e76c8' : '#e0e3f3'); }
    }
    // 끌어놓기 칸: 놓으면 점선 칸이 사라지고 내용이 톡 나타난다 · 지금 놓을 칸은 진하게 깜빡
    KEYS.forEach(function (k) {
      var ct = $('oCt_' + k); if (!ct) return;
      var v = S.fill[k] || 0, c = CEN[k], sc = .86 + .14 * v, act = S.act === k, rr = $('oSlR_' + k);
      ct.setAttribute('opacity', r2(Math.min(1, v * 1.6)));
      ct.setAttribute('transform', 'translate(' + r1(c[0]) + ' ' + r1(c[1]) + ') scale(' + r2(sc) + ') translate(' + r1(-c[0]) + ' ' + r1(-c[1]) + ')');
      $('oSl_' + k).setAttribute('opacity', r2(Math.max(0, 1 - v * 2)));
      rr.setAttribute('stroke', act ? '#4f57a8' : '#b9bfe2'); rr.setAttribute('fill', act ? '#f1f2fd' : '#fafbff');
      rr.setAttribute('stroke-width', act ? r1(3 + Math.sin(S.tick * 6) * .8) : 2);
    });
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
    O01: function () { S.card = 0; S.veil = 1; },
    O02: function () { S.card = 1; S.veil = 1; },
    O03: function () { S.card = 2; S.veil = 1; }
  };

  var TITLES = ['연결 순서', '암모니아 · 염화수소', '황산화물 · 황화수소'];

  function ask(n) {
    $('oAskN').textContent = 'Q' + n;
    $('oTitle').textContent = TITLES[n - 1];
    tween(S, 'ask', 1, .35, easeBack);
    MG.later(function () { tween(S, 'ask', 0, .5, easeIO); }, 1200);
  }
  /** 카드를 i 번으로 넘긴다 */
  function to(i) { return tween(S, 'card', i, .85, easeIO); }


  // ───────────────────────────── 끌어놓기 단계(책: 연결순서는 장치 이름 종이를 순서대로 나열 · 흡수액/바이패스액은 칸에 물질명·농도까지)
  //  아래 띠에 섞인 항목이 놓이고, 번호 순서대로 한 칸씩 활성화된다. 끌어서 그 칸에 놓거나, 짧게 눌러도 지금 칸에 놓인다.
  var TS = 0, PLACED = 0, DEMO_FN = null;
  /** 은/는: 받침이 있으면 은 (% = 퍼센트 → 는 · N = 엔 → 은 · 9 = 구 → 는) */
  function eun(w) {
    var c = w.charAt(w.length - 1), k = c.charCodeAt(0);
    if (c === '%' || c === '9') return '는'; if (c === 'N') return '은';
    return (k >= 0xAC00 && k <= 0xD7A3 && (k - 0xAC00) % 28) ? '은' : '는';
  }
  function dropTray(cfg) {
    return function (box, api) {
      var sess = ++TS, placed = 0, chips = [], wrap = document.createElement('div');
      PLACED = 0; S.act = cfg.slots[0].key; wrap.className = 'o-tray';
      function slotAt(x, y) {
        for (var i = 0; i < cfg.slots.length; i++) {
          var h = $('oHt_' + cfg.slots[i].key); if (!h) continue; var r = h.getBoundingClientRect();
          if (x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12) return i;
        }
        return -1;
      }
      function place(b) {
        if (sess !== TS || placed >= cfg.slots.length || b.classList.contains('gone')) return;
        var sl = cfg.slots[placed], label = b.getAttribute('data-n');
        if (label !== sl.accept) {
          b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
          api.bad(cfg.wrong(label, placed)); return;
        }
        b.classList.add('gone'); tween(S.fill, sl.key, 1, .5, easeBack);
        placed++; PLACED = placed; S.act = placed < cfg.slots.length ? cfg.slots[placed].key : '';
        if (placed < cfg.slots.length) cfg.next(placed);
        api.ok(cfg.ok(placed - 1));
        if (placed >= cfg.slots.length) MG.later(function () { api.done(); }, 900);
      }
      function wire(b) {
        b.addEventListener('pointerdown', function (e) {
          if (sess !== TS) return; e.preventDefault();
          var sx = e.clientX, sy = e.clientY, ghost = null, moved = false;
          try { b.setPointerCapture(e.pointerId); } catch (_) { }
          function mv(ev) {
            if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 6) {
              moved = true; ghost = document.createElement('div'); ghost.className = 'o-chip o-ghost'; ghost.textContent = b.textContent;
              document.body.appendChild(ghost); b.classList.add('drag');
            }
            if (ghost) { ghost.style.left = (ev.clientX - ghost.offsetWidth / 2) + 'px'; ghost.style.top = (ev.clientY - ghost.offsetHeight - 8) + 'px'; }
          }
          function up(ev) {
            b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
            if (ghost) ghost.remove(); b.classList.remove('drag');
            if (!moved) { place(b); return; }                       // 짧게 누름 = 지금 칸에 놓기
            var hit = slotAt(ev.clientX, ev.clientY);
            if (hit < 0) return;                                      // 칸 밖 = 제자리로
            if (hit !== placed) { api.info('지금은 ' + cfg.slots[placed].name + ' 칸이에요.\n순서대로 놓아요.'); return; }
            place(b);
          }
          b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
        });
      }
      cfg.chips.forEach(function (label) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'o-chip'; b.textContent = label; b.setAttribute('data-n', label);
        wrap.appendChild(b); chips.push(b); wire(b);
      });
      box.appendChild(wrap);
      DEMO_FN = function () {   // 시연 보기: 순서대로 하나씩 놓는다
        var i = 0;
        (function nxt() {
          if (sess !== TS || i >= cfg.slots.length) return;
          var need = cfg.slots[i].accept, b = chips.filter(function (c) { return !c.classList.contains('gone') && c.getAttribute('data-n') === need; })[0];
          MG.later(function () { if (sess !== TS) return; if (b) place(b); i++; nxt(); }, i ? 900 : 300);
        })();
      };
    };
  }
  function trayStep(r) {
    var o = {
      id: r.id, name: r.name, cam: 'card', guide: r.guide0, ch: [], setup: SETUP[r.id],
      enter: function () { o.guide = r.guide0; ask(r.n); S.act = r.cfg.slots[0].key; return Promise.all([to(r.card), tween(S, 'veil', 1, .7, easeIO)]); },
      run: function () { S.act = ''; say(r.done, 'ok'); return wait(r.wait || 1900); },
      demoTray: function () { if (DEMO_FN) DEMO_FN(); }
    };
    r.cfg.next = function (k) { o.guide = r.next(k); };
    o.tray = dropTray(r.cfg);
    return o;
  }

  // O01 — 장치 이름 8개를 1~8번 칸에 순서대로(책 「장치 이름이 적힌 종이를 순서대로 나열」)
  var NAMES1 = DEVS.map(function (d) { return d[0]; });
  var HINT1 = ['굴뚝 가스를 맨 먼저 받는 관', '먼지를 먼저 걸러 내는 장치', '가스 길을 고르는 밸브', '배관 속 공기를 먼저 바꿔 주는 병', '시료 가스를 액에 붙잡는 병', '수분을 없애는 장치', '가스를 끌어당기는 장치', '가스의 총량을 재는 마지막 장치'];
  var OK1 = ['채취관 — 굴뚝 가스를 받아들여요', '여과재 — 입자상 물질을 걸러요', '삼방콕 — 흡수병·바이패스병 길을 골라요', '바이패스병 — 배관 공기를 시료로 바꿔요',
    '흡수병 — 오염 가스를 액에 붙잡아요', '가스건조탑 — 수분과 잔류 가스를 없애요', '흡인펌프 — 가스를 끌어당겨요', '가스미터 — 총 가스량을 재요'];
  var ST1 = trayStep({
    id: 'O01', n: 1, name: '연결 순서', card: 0,
    guide0: '굴뚝에서 멀어지는 쪽으로\n장치를 1번 칸부터 놓아요',
    next: function (k) { return (k + 1) + '번 칸에 놓아요'; },
    done: '굴뚝에서 멀어지는 쪽으로\n차례대로 이어요.',
    cfg: {
      slots: NAMES1.map(function (nm, i) { return { key: 'a' + (i + 1), accept: nm, name: (i + 1) + '번' }; }),
      chips: ['가스건조탑', '여과재', '흡인펌프', '채취관', '흡수병', '가스미터', '삼방콕', '바이패스병'],
      wrong: function (label, k) { return label + eun(label) + ' ' + (NAMES1.indexOf(label) + 1) + '번 칸이에요.\n지금은 ' + (k + 1) + '번 칸: ' + HINT1[k]; },
      ok: function (k) { return OK1[k]; }
    }
  });

  // O02·O03 — 가스별 흡수액·바이패스액을 칸에(책 「흡수액과 바이패스액은 물질 이름과 농도까지」)
  function liquidStep(id, n, card, gases, accepts, own, chips, done, wait_) {
    var desc = [gases[0] + ' 흡수액', gases[0] + ' 바이패스액', gases[1] + ' 흡수액', gases[1] + ' 바이패스액'], pre = id === 'O02' ? 'b' : 'c';
    return trayStep({
      id: id, n: n, name: gases[0] + ' · ' + gases[1], card: card,
      guide0: gases[0] + '·' + gases[1] + '의 액을\n칸에 순서대로 놓아요',
      next: function (k) { return desc[k] + ' 칸에 놓아요'; },
      done: done, wait: wait_,
      cfg: {
        slots: accepts.map(function (a, i) { return { key: pre + i, accept: a, name: desc[i] }; }),
        chips: chips,
        wrong: function (label, k) { return label + eun(label) + ' ' + own[label] + '이에요.\n지금은 ' + desc[k] + ' 칸이에요.'; },
        ok: function (k) { return desc[k] + '은 ' + accepts[k]; }
      }
    });
  }
  var ST2 = liquidStep('O02', 2, 1, ['암모니아', '염화수소'], ['붕산용액 0.5%', '황산용액 10%', '수산화나트륨 0.1N', '수산화나트륨 20%'],
    { '붕산용액 0.5%': '암모니아 흡수액', '황산용액 10%': '암모니아 바이패스액', '수산화나트륨 0.1N': '염화수소 흡수액', '수산화나트륨 20%': '염화수소 바이패스액' },
    ['수산화나트륨 20%', '붕산용액 0.5%', '수산화나트륨 0.1N', '황산용액 10%'], '암모니아는 붕산에 잡고\n바이패스병은 황산이에요.', 1900);
  var ST3 = liquidStep('O03', 3, 2, ['황산화물', '황화수소'], ['과산화수소수 1+9', '과산화수소수 1+9', '아연아민착염용액', '수산화나트륨 20%'],
    { '과산화수소수 1+9': '황산화물 흡수액·바이패스액', '아연아민착염용액': '황화수소 흡수액', '수산화나트륨 20%': '황화수소 바이패스액' },
    ['아연아민착염용액', '과산화수소수 1+9', '수산화나트륨 20%', '과산화수소수 1+9'], '황산화물은 과산화수소수,\n황화수소는 아연아민착염용액이에요.', 2100);

  var STEPS = [ST1, ST2, ST3];

  // ───────────────────────────── 카메라 상자
  var CAMS = {
    wide: [-60, 40, 1600, 815],       // 여는·끝 화면: 왼쪽 위 제목까지
    talk: [160, 460, 780, 740],       // 평가위원·수험자·테이블(도식판은 화면 밖)
    card: PHONE ? [884, 12, 1496, 878, 1] : [884, 96, 1496, 654]        // 도식 카드(폰: 칠판을 아래로 키우고, 위에 빈 84 를 더해 위 여백은 그대로 · 높이 100% 사용)
  };

  // ───────────────────────────── 등록
  MG.scene({
    id: 'oral',
    part: 6,
    docTitle: '실기 구성평가 모션그래픽',
    brand: '⑥ 실기 구성평가',
    label: '실기 구성평가 장면',
    defs: DEFS_ALL,
    svg: SVG,
    cams: CAMS,
    home: 'wide',
    title: { x: 60, y: 168, h: '⑥ 실기 구성평가', sub: '등번호를 부르면 나가서 · 장치 순서와 흡수액을 놓아요' },
    done: {
      label: '실기 구성평가 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 대기시료 문항 3개'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 부분은\n카드로 다시 확인해 봐요.' : '한 번도 틀리지 않았어요.\n채취장치 순서가 머리에 남았어요.'; }
    },
    next: { k: '③', t: '황산 넣기 · 다음 파트', scene: 'sulfuric' },
    steps: STEPS,
    fresh: fresh,
    render: render,
    mount: function () {
      document.getElementById('app').classList.add('sc-oral');
      // 보기 단추가 생겨 아래 띠가 접히면(휴대폰) 무대 높이가 줄어드는데 엔진은 창 크기가 바뀔 때만 카메라를 다시 맞춘다
      // → viewBox 가 무대보다 세로로 길어져 카드가 작게 들어간다(배율 0.56 → 0.43). 9 보고서와 같은 방식으로 무대 크기를 감시해 다시 맞춘다.
      var stage = document.getElementById('stage'), lw = stage.clientWidth, lh = stage.clientHeight;
      function refit() { var n = document.getElementById('sv').getAttribute('data-cam'); if (n) camTo(n, .06); }
      if (RO) RO.disconnect();
      if (window.ResizeObserver) {
        RO = new ResizeObserver(function () {
          var w = stage.clientWidth, h = stage.clientHeight;
          if (Math.abs(w - lw) > 4 || Math.abs(h - lh) > 4) { lw = w; lh = h; refit(); }
        });
        RO.observe(stage);
      }
      [320, 800, 1500].forEach(function (ms) { setTimeout(refit, ms); });   // 보기가 생기며 띠가 접히는 순간은 관찰이 놓칠 때가 있다
    },
    outro: function () { tween(S, 'ask', 0, .4); tween(S, 'veil', 0, .8); return camTo('wide', 1.6); },
    inspect: function () {
      return {
        card: r2(S.card), veil: r2(S.veil), placed: PLACED, act: S.act,
        // 검사용: 단계별 정답 자리(1부터) — 화면에는 쓰지 않는다
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; })
      };
    }
  });
})(window.MG);
