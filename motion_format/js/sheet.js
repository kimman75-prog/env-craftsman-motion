/* 실습 노트 양식 — ⑤ 보고서 장면(js/scenes/report.js)과 펜 실습 노트(paper.html)가 같이 쓴다.
 *  - 실제 시험 답안지를 본뜬 것이 아니라 「적는 항목」만 같게 하고 배치·문구·표는 새로 짠 연습용 양식이다(시험 기관 이름·표지는 넣지 않는다).
 *  - 글자·선 자리는 prims() 한 곳, 모범답안 자리는 ans() 한 곳. 단위는 용지 좌표(1000 × 1320).
 *  - 계산식 근거: 수질오염공정시험기준 ES 04308.1  DO = a × f × (V₁/V₂) × 1000/(V₁ − R) × 0.2
 */
(function () {
  'use strict';
  var W = 1000, H = 1320, INK = '#23263a', SUB = '#5b5f78', LINE = '#b9bfe2', SOFT = '#eef0fb', ACC = '#4f57a8';
  // 시료채취장치 순서(책: 굴뚝에서 멀어지는 쪽으로) — 칸 수는 이 목록을 따른다
  //  적는 칸은 여덟(⑥ 구성평가 장면의 장치 이름·순서와 같게)
  var DEV = ['채취관', '여과재', '삼방콕', '바이패스병', '흡수병', '가스건조탑', '흡인펌프', '가스미터'];
  var GAS = {
    '암모니아': ['붕산용액 0.5%', '황산용액 10%'],
    '염화수소': ['수산화나트륨 0.1 N', '수산화나트륨 20%'],
    '황산화물': ['과산화수소수 1+9', '과산화수소수 1+9'],
    '황화수소': ['아연아민착염용액', '수산화나트륨 20%']
  };
  var COL = [56, 156, 826, 944], ROW0 = 462, ROWH = 44;

  function calc(v) { return v.a * v.f * (v.V1 / v.V2) * (1000 / (v.V1 - v.R)) * .2; }

  /** 인쇄된 부분: [r 상자 x y w h 둥글기 채움 선 굵기 점선] · [l 선 x1 y1 x2 y2 색 굵기] · [t 글자 x y 글 크기 굵기 색 맞춤] · [c 원 x y r 선] */
  function prims() {
    var p = [];
    function r(x, y, w, h, q, f, s, sw, d) { p.push(['r', x, y, w, h, q, f, s, sw, d]); }
    function l(a, b, c, d, s, w) { p.push(['l', a, b, c, d, s || LINE, w || 1.6]); }
    function t(x, y, s, z, w, c, m) { p.push(['t', x, y, s, z, w || 700, c || INK, m || 'start']); }
    function head(y, n, s, sub) { r(56, y - 25, 32, 32, 9, ACC); t(72, y - 2, n, 20, 800, '#fff', 'middle'); t(100, y, s, 24, 800); if (sub) t(944, y - 1, sub, 16, 500, SUB, 'end'); }

    r(0, 0, W, 122, 0, ACC); t(56, 66, '용존산소 실습 노트', 40, 800, '#fff');
    t(57, 98, '눈금을 읽고, 식을 세우고, 계산까지 혼자 해 보기', 18, 500, '#d9dcf5');
    t(730, 92, '날짜', 16, 700, '#d9dcf5'); l(774, 96, 944, 96, '#d9dcf5', 2);

    r(56, 140, 888, 122, 16, SOFT);
    r(76, 154, 32, 32, 9, ACC); t(92, 177, '1', 20, 800, '#fff', 'middle'); t(120, 179, '뷰렛에서 읽은 값', 24, 800);
    t(312, 178, '0.025 N 티오황산나트륨용액', 16, 500, SUB);
    [['처음 눈금', 78, 162, 112], ['끝 눈금', 336, 404, 112], ['쓴 양 a', 586, 660, 124]].forEach(function (f) {
      t(f[1], 236, f[0], 18, 700); l(f[2], 242, f[2] + f[3], 242, '#8a90c8', 2); t(f[2] + f[3] + 8, 236, 'mL', 18, 700);
    });
    // 작은 뷰렛 그림
    r(884, 150, 20, 84, 4, '#fff', '#8f97cf', 2.4); r(887, 178, 14, 54, 2, '#a9d3ec');
    [162, 174, 186, 198, 210, 222].forEach(function (y, i) { l(884, y, i % 2 ? 892 : 896, y, '#8f97cf', 1.6); });
    r(880, 234, 28, 7, 3, '#8f97cf'); l(894, 241, 894, 253, '#8f97cf', 3.4);

    head(304, '2', '식 세우기', '기호로 써 보기');
    t(64, 354, 'DO (mg/L)  =', 24, 700); l(214, 368, 944, 368);

    head(416, '3', '기호 풀이', '단위와 시약 이름까지');
    r(56, 430, 888, 32, 0, SOFT);
    t(106, 452, '기호', 16, 700, SUB, 'middle'); t(172, 452, '무슨 값일까요', 16, 700, SUB); t(885, 452, '단위', 16, 700, SUB, 'middle');
    for (var i = 0; i <= 6; i++) l(56, ROW0 + i * ROWH, 944, ROW0 + i * ROWH, i === 6 ? '#8a90c8' : LINE, i === 6 ? 2 : 1.4);
    l(56, 430, 944, 430, '#8a90c8', 2);
    COL.slice(1, 3).forEach(function (x) { l(x, 430, x, ROW0 + 6 * ROWH, LINE, 1.4); });

    head(770, '4', '값 넣어 계산하기', '한 줄씩 차례로');
    [826, 876, 926].forEach(function (y) { l(56, y, 944, y, '#d6d9f0', 1.4); });
    r(56, 944, 888, 62, 14, '#fff', '#6e76c8', 2.6); t(80, 984, '결과', 24, 800, ACC); t(146, 983, '용존산소', 20, 700); l(250, 990, 470, 990, '#8a90c8', 2); t(482, 983, 'mg/L', 22, 700);

    head(1052, '5', '가스 채취장치 잇기', '굴뚝에서 펌프 쪽으로');
    var n = DEV.length, g = 8, bw = (888 - g * (n - 1)) / n;
    for (i = 0; i < n; i++) { r(56 + i * (bw + g), 1070, bw, 76, 10, '#fff', LINE, 1.8); t(56 + i * (bw + g) + 9, 1088, i + 1, 14, 800, ACC); }
    for (i = 0; i < n - 1; i++) { var ax = 56 + (i + 1) * (bw + g) - g / 2; r(ax - 9, 1099, 18, 18, 9, ACC); l(ax - 2, 1104, ax + 3, 1108, '#fff', 2); l(ax + 3, 1108, ax - 2, 1112, '#fff', 2); }
    ['측정할 가스', '흡수병에는', '바이패스병에는'].forEach(function (s, k) { r(56 + k * 300, 1162, 288, 96, 12, '#fff', LINE, 1.8); t(70 + k * 300, 1186, s, 16, 700, SUB); });
    t(500, 1294, '혼자 연습하는 학습 자료예요. 시험에서 쓰는 용지가 아니에요.', 15, 500, '#8a90c8', 'middle');
    return p;
  }

  /** 모범답안(손글씨): {s 구역, x, y, z 크기, t 글, m 맞춤}. V_1 처럼 쓰면 아래첨자 */
  function ans(v) {
    var d = calc(v), g = GAS[v.gas], o = [], n = DEV.length, bw = (888 - 8 * (n - 1)) / n;
    function a(s, x, y, z, t, m) { o.push({ s: s, x: x, y: y, z: z, t: t, m: m || 'start' }); }
    a('a', 218, 236, 40, v.b0.toFixed(2), 'middle'); a('a', 460, 236, 40, (v.b0 + v.a).toFixed(2), 'middle'); a('a', 722, 236, 42, v.a.toFixed(2), 'middle');
    a('eq', 230, 356, 44, 'a × f × (V_1/V_2) × 1000/(V_1 - R) × 0.2');
    [['a', '적정에 소비된 0.025 N 티오황산나트륨용액의 양', 'mL'], ['f', '0.025 N 티오황산나트륨용액의 역가(농도계수)', '없음'],
      ['V_1', '전체 시료의 양', 'mL'], ['V_2', '적정에 사용한 시료의 양', 'mL'],
      ['R', '황산망간용액 + 알칼리성 요오드화포타슘-아자이드화소듐용액 첨가량', 'mL'],
      ['0.2', '0.025 N 티오황산나트륨용액 1 mL에 상당하는 산소의 양', 'mg']].forEach(function (r, i) {
      var y = ROW0 + i * ROWH + 32;
      a('it', 106, y, 34, r[0], 'middle'); a('it', 172, y, 29, r[1]); a('it', 885, y, 30, r[2], 'middle');
    });
    a('cal', 64, 816, 38, '= ' + v.a.toFixed(2) + ' × ' + v.f.toFixed(2) + ' × (' + v.V1 + '/' + v.V2 + ') × 1000/(' + v.V1 + ' - ' + v.R + ') × 0.2');
    a('cal', 64, 866, 38, '= ' + v.a.toFixed(2) + ' × ' + v.f.toFixed(2) + ' × ' + (v.V1 / v.V2) + ' × ' + (1000 / (v.V1 - v.R)).toFixed(4) + ' × 0.2');
    a('cal', 64, 916, 38, '= ' + d.toFixed(4));
    a('res', 360, 984, 46, d.toFixed(2), 'middle');
    DEV.forEach(function (t, i) { a('dev', 56 + i * (bw + 8) + bw / 2, 1124, n > 6 ? 20 : 25, t, 'middle'); });
    a('gas', 200, 1236, 36, v.gas, 'middle'); a('gas', 500, 1236, 34, g[0], 'middle'); a('gas', 800, 1236, 34, g[1], 'middle');
    return o;
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  /** 'V_1/V_2' → [['V',0],['1',1],['/V',0],['2',1]] */
  function segs(t) { var r = [], m, re = /([^_]+)|_(.)/g; while ((m = re.exec(t))) r.push(m[2] ? [m[2], 1] : [m[1], 0]); return r; }
  var HAND = "'Nanum Pen Script','Noto Sans KR',cursive";
  function handSVG(o, color, id) {
    var down = 0, s = segs(o.t).map(function (g) {
      var dy = g[1] ? o.z * .14 : 0, r = '<tspan dy="' + (dy - down).toFixed(1) + '"' + (g[1] ? ' font-size="' + (o.z * .68).toFixed(1) + '"' : '') + '>' + esc(g[0]) + '</tspan>'; down = dy; return r;
    }).join('');
    return '<text' + (id ? ' id="' + id + '"' : '') + ' x="' + o.x + '" y="' + o.y + '" text-anchor="' + o.m + '" style="font-family:' + HAND + ';font-size:' + o.z + 'px;font-weight:400;fill:' + color + ';white-space:pre">' + s + '</text>';
  }
  function svg() {
    return prims().map(function (p) {
      if (p[0] === 'r') return '<rect x="' + p[1] + '" y="' + p[2] + '" width="' + p[3] + '" height="' + p[4] + '" rx="' + p[5] + '" fill="' + (p[6] || 'none') + '"' + (p[7] ? ' stroke="' + p[7] + '" stroke-width="' + p[8] + '"' : '') + '/>';
      if (p[0] === 'l') return '<path d="M' + p[1] + ' ' + p[2] + 'L' + p[3] + ' ' + p[4] + '" stroke="' + p[5] + '" stroke-width="' + p[6] + '" fill="none"/>';
      if (p[0] === 'c') return '<circle cx="' + p[1] + '" cy="' + p[2] + '" r="' + p[3] + '" fill="none" stroke="' + p[4] + '" stroke-width="1.8" stroke-dasharray="5 5"/>';
      return '<text x="' + p[1] + '" y="' + p[2] + '" text-anchor="' + p[7] + '" style="font-size:' + p[4] + 'px;font-weight:' + p[5] + ';fill:' + p[6] + ';white-space:pre">' + esc(p[3]) + '</text>';
    }).join('');
  }
  /** 저장할 그림에 양식을 그린다 */
  function draw(g, font) {
    prims().forEach(function (p) {
      g.beginPath(); g.setLineDash([]);
      if (p[0] === 'r') { if (g.roundRect) g.roundRect(p[1], p[2], p[3], p[4], p[5]); else g.rect(p[1], p[2], p[3], p[4]); if (p[6]) { g.fillStyle = p[6]; g.fill(); } if (p[7]) { g.strokeStyle = p[7]; g.lineWidth = p[8]; g.stroke(); } }
      else if (p[0] === 'l') { g.moveTo(p[1], p[2]); g.lineTo(p[3], p[4]); g.strokeStyle = p[5]; g.lineWidth = p[6]; g.stroke(); }
      else if (p[0] === 'c') { g.arc(p[1], p[2], p[3], 0, 7); g.setLineDash([5, 5]); g.strokeStyle = p[4]; g.lineWidth = 1.8; g.stroke(); g.setLineDash([]); }
      else { g.font = p[5] + ' ' + p[4] + 'px ' + font; g.fillStyle = p[6]; g.textAlign = p[7] === 'middle' ? 'center' : p[7]; g.textBaseline = 'alphabetic'; g.fillText(p[3], p[1], p[2]); }
    });
  }
  window.SHEET = { W: W, H: H, DEV: DEV, GAS: GAS, calc: calc, ans: ans, svg: svg, handSVG: handSVG, draw: draw, segs: segs,
    BASE: { b0: 0, a: 5, f: 1, V1: 300, V2: 200, R: 2, gas: '암모니아' } };
})();
