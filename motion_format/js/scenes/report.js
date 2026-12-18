/* 9 보고서 — 적정이 끝난 뒤 실습 노트(js/sheet.js)에 차례로 적고 용존산소(DO)를 계산한다
 *  - 엔진(js/engine.js)의 MG.scene({...}) 으로 등록한다. 카메라·자막·3지선다·감점은 엔진이 맡는다.
 *  - 순서: 적정 소요량 → 계산식 → 항목의 뜻·단위·시약 이름 → 계산 과정 → 답 → 대기시료채취 칸
 *    (실제 실기 답안지에 적는 항목과 같게 하되, 양식은 새로 짠 연습용이다 — 자리·글자는 js/sheet.js 한 곳)
 *  - 근거(원문): 수질오염공정시험기준 ES 04308.1 용존산소-적정법
 *      8.1  DO(mg/L) = a × f × (V₁/V₂) × 1000/(V₁ − R) × 0.2
 *      a = 5.00 mL · f = 1.00 · V₁ = 300 · V₂ = 200 · R = 2  →  5.03 mg/L  (a 는 ④ 적정의 종말점에서 읽은 값)
 *  - 글씨는 손글씨 글꼴(css/hand.css)을 왼쪽부터 드러내고 펜이 따라간다. S.w[i] = i 번째 답의 드러난 정도(0–1)
 *  - 끝나면 같은 양식에 펜으로 직접 써 보는 paper.html 로 이어진다.
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo, SHEET = window.SHEET;
  var easeIO = MG.ease.io, easeOut = MG.ease.out;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  var PHONE = window.innerWidth <= 560;
  var X0 = 620;                                          // 용지 왼쪽 자리(왼편은 제목)
  var NEXT_A = '4.60';                                   // 끝 화면에서 내주는 가상의 a(mL) → paper.html?a= 로 이어진다
  var V = SHEET.BASE, ANS = SHEET.ans(V), INKC = '#d0312d';
  /** 구역 이름 → 답 번호들 */
  function ids(s) { var r = []; ANS.forEach(function (a, i) { if (a.s === s) r.push(i); }); return r; }

  // ───────────────────────────── 카메라(용지 좌표로 적고 X0 을 더한다). 휴대폰은 용지 폭에 맞춰 세로로만 움직인다
  function box(a, b, c, d) { return PHONE ? [X0, b, X0 + 1000, d] : [X0 + a, b, X0 + c, d]; }
  var CAM = {
    wide: PHONE ? [X0, 0, X0 + 1000, 1320] : [10, -10, 1650, 1330],
    amt: box(0, 120, 1000, 400), eq: box(0, 270, 1000, 580), item: box(0, 390, 1000, 740),
    calc: box(0, 740, 1000, 1020), air: box(0, 1016, 1000, 1290),
    top: box(0, 110, 1000, 750), bot: box(0, 730, 1000, 1310)
  };
  var RO = null;   // 무대 크기 변화 감시(참조를 들고 있어야 관찰이 유지된다)

  var DEFS = '<filter id="pSh" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#3d4280" flood-opacity=".14"/></filter>' +
    ANS.map(function (a, i) { return '<clipPath id="pw' + i + '"><rect id="pwR' + i + '" x="0" y="' + (a.y - a.z) + '" width="0" height="' + a.z * 1.5 + '"/></clipPath>'; }).join('');
  var SVG = [
    '<rect x="-2600" y="-900" width="6800" height="3400" fill="url(#gBg)"/>',
    '<g id="pSheet" transform="translate(' + X0 + ' 0)">',
    '<rect id="pPaper" x="0" y="0" width="1000" height="1320" rx="18" fill="#ffffff" stroke="#d6d9f0" stroke-width="2.5" filter="url(#pSh)"/>',
    SHEET.svg(),
    '<rect id="pHi" x="0" y="0" width="0" height="0" rx="8" fill="#ffd24a" opacity="0"/>',
    ANS.map(function (a, i) { return '<g clip-path="url(#pw' + i + ')">' + SHEET.handSVG(a, INKC, 'pA' + i) + '</g>'; }).join(''),
    // 끝: 다음에 풀 가상의 a
    // 쥔 펜
    '<g id="pPen" opacity="0"><g transform="rotate(34) scale(.8)"><rect x="-7" y="-190" width="14" height="158" rx="7" fill="#4f57a8"/><rect x="-7" y="-196" width="14" height="20" rx="6" fill="#8a90c8"/><path d="M-7 -34 L7 -34 L1.6 -2 L-1.6 -2 Z" fill="#23263a"/></g></g>',
    '</g>',
    '<g id="pVa" opacity="0" transform="translate(' + (PHONE ? X0 + 150 : 60) + ' 760)"><rect width="' + (PHONE ? 700 : 500) + '" height="190" rx="24" fill="#4f57a8"/>' +
      '<text x="34" y="62" style="font-size:30px;font-weight:700;fill:#d9dcf5">이번에는 가상의 값으로</text>' +
      '<text x="34" y="142" style="font-size:62px;font-weight:800;fill:#fff">a = ' + NEXT_A + ' mL</text></g>'
  ].join('');

  // ───────────────────────────── 상태
  var S, LEN = [];
  function fresh() { S = { t: 0, w: ANS.map(function () { return 0; }), hi: 0, va: 0, pen: 0, on: -1 }; }
  function fill(list) { list.forEach(function (s) { ids(s).forEach(function (i) { S.w[i] = 1; }); }); }
  function measure() {
    ANS.forEach(function (a, i) {
      var n = 0; try { n = $('pA' + i).getComputedTextLength(); } catch (e) { /* 아직 배치 전 */ }
      LEN[i] = n || a.t.length * a.z * .42;
      $('pwR' + i).setAttribute('x', r1(a.m === 'middle' ? a.x - LEN[i] / 2 - 4 : a.x - 4));
    });
  }

  function render(dt) {
    S.t += dt;
    for (var i = 0; i < ANS.length; i++) $('pwR' + i).setAttribute('width', r1(S.w[i] * (LEN[i] + 10)));
    $('pPen').style.opacity = r2(S.pen);
    if (S.on >= 0) {
      var a = ANS[S.on], x = (a.m === 'middle' ? a.x - LEN[S.on] / 2 : a.x) + LEN[S.on] * S.w[S.on], k = S.w[S.on] * a.t.length * 3.6;
      $('pPen').setAttribute('transform', 'translate(' + r1(x + 2) + ' ' + r1(a.y - a.z * .26 + Math.sin(k) * a.z * .2) + ')');
    }
    $('pVa').style.opacity = r2(S.va);
    $('pHi').style.opacity = r2(S.hi * (.34 + .1 * Math.sin(S.t * 5.4)));
    // 휴대폰은 제목이 용지 위에 뜨므로 그동안 용지를 흐린다
    if (PHONE) { var to = parseFloat($('title').style.opacity) || 0; $('pSheet').style.opacity = r2(1 - .88 * to); }
  }

  // ───────────────────────────── 동작
  /** i 번째 답을 펜으로 적는다 */
  function write(i) {
    S.on = i; S.w[i] = 0;
    return tween(S.w, i, 1, .22 + ANS[i].t.length * .04, easeIO).then(function () { return wait(90); });
  }
  function writeAll(list) {
    if (MG.fx) MG.fx('write');
    tween(S, 'pen', 1, .2);
    return list.reduce(function (p, i) { return p.then(function () { if (MG.fx) MG.fx('write'); return write(i); }); }, Promise.resolve())
      .then(function () { return tween(S, 'pen', 0, .25); });
  }
  function hi(x, y, w, h) { var e = $('pHi'); e.setAttribute('x', x); e.setAttribute('y', y); e.setAttribute('width', w); e.setAttribute('height', h); return tween(S, 'hi', 1, .4, easeOut); }
  function hiOff() { return tween(S, 'hi', 0, .3); }

  function mount() {
    $('app').classList.add('sc-rep');
    measure();
    if (document.fonts && document.fonts.load) document.fonts.load("40px 'Nanum Pen Script'", '적정').then(measure, function () { /* 글꼴 없이도 진행 */ });
    function refit() { var n = $('sv').getAttribute('data-cam'); if (n && CAM[n]) MG.camTo(n, .06); }
    // 보기가 생겨 아래 띠가 접히면 무대 높이가 바뀐다 → 카메라를 다시 맞춘다
    var stage = document.getElementById('stage'), lw = stage.clientWidth, lh = stage.clientHeight;
    if (window.ResizeObserver) {
      RO = new ResizeObserver(function () {
        var w = stage.clientWidth, h = stage.clientHeight;
        if (Math.abs(w - lw) > 4 || Math.abs(h - lh) > 4) { lw = w; lh = h; refit(); }
      });
      RO.observe(stage);
    }
    [320, 800, 1500].forEach(function (ms) { setTimeout(refit, ms); });
  }

  var ORDER = ['a', 'eq', 'it', 'cal', 'res', 'dev'];
  function upTo(n) { return function () { fresh(); fill(ORDER.slice(0, n)); }; }

  // ───────────────────────────── 단계 표
  var STEPS = [
    {
      id: 'R01', name: '적정 소요량', cam: 'amt',
      guide: '적정이 끝났어요.\n무엇부터 적을까요?',
      ch: [
        { t: '종말점에서 읽은 적정 소요량부터 적어요', ok: true },
        { t: '계산해서 나온 DO 값부터 적어요', bad: 'DO는 적정 소요량으로 계산한 결과예요.\n계산에 쓸 값을 먼저 적어요.' },
        { t: '기억해 두었다가 나중에 한꺼번에 적어요', bad: '눈금은 읽은 그 자리에서 적어야\n착오가 없어요.' }
      ],
      setup: upTo(0),
      run: function () {
        say('빨간색 글자대로 적으면 돼요.\n먼저 종말점에서 읽은 눈금이에요.', 'ok');
        return writeAll(ids('a'))
          .then(function () { say('끝 눈금에서 처음 눈금을 빼면\n소요량 a = 5.00 mL예요.', 'ok'); return wait(1300); });
      }
    },
    {
      id: 'R02', name: '계산식 쓰기', cam: 'eq',
      guide: '용존산소 계산식이에요.\n어느 것이 맞을까요?',
      ch: [
        { t: 'a × f × V₁/V₂ × 1000/(V₁ − R) × 0.2', ok: true },
        { t: 'a × f × V₂/V₁ × 1000/(V₁ − R) × 0.2', bad: '200 mL만 적정했으니 300 mL로 되돌려야 해요.\nV₁/V₂ 예요.' },
        { t: 'a × f × V₁/V₂ × 1000/(V₁ + R) × 0.2', bad: '시약이 들어간 만큼 시료가 밀려났어요.\nV₁에서 R을 빼요.' }
      ],
      setup: upTo(1),
      run: function () {
        say('계산식을 기호로 먼저 써요.', 'ok');
        return writeAll(ids('eq')).then(function () { return wait(1500); });
      }
    },
    {
      id: 'R03', name: '항목 설명', cam: 'item',
      guide: '식에 들어간 항목도 설명해야 해요.\n어디까지 적을까요?',
      ch: [
        { t: '기호와 뜻만 적어요', bad: '단위가 빠지면 안 돼요.\nmL, mg 까지 적어요.' },
        { t: '뜻과 단위, 시약 이름까지 적어요', ok: true },
        { t: '값만 적어요', bad: '값은 계산 과정에 넣어요.\n여기에는 항목이 무엇인지 적어요.' }
      ],
      setup: upTo(2),
      run: function () {
        say('뜻과 단위를 적고,\n시약 이름도 줄이지 않고 써요.', 'ok');
        return writeAll(ids('it'))
          .then(function () { say('R은 넣은 시약 두 가지,\n1 mL씩 모두 2 mL예요.', 'ok'); return hi(58, 640, 884, 40); })
          .then(function () { return wait(1700); }).then(hiOff);
      }
    },
    {
      id: 'R04', name: '계산 과정', cam: 'calc',
      guide: '값을 식에 넣어 계산해요.\n결과는 얼마일까요?',
      ch: [
        { t: '5.03 mg/L', ok: true },
        { t: '50.3 mg/L', bad: '0.2를 2로 잘못 넣으면 이렇게 나와요.\n5.03 mg/L예요.' },
        { t: '0.503 mg/L', bad: '0.2를 0.02로 잘못 넣으면 이렇게 나와요.\n5.03 mg/L예요.' }
      ],
      setup: upTo(3),
      run: function () {
        var c = ids('cal');
        say('a 자리에 적정 소요량 5.00을 넣어요.', 'ok');
        return writeAll([c[0]])
          .then(function () { say('괄호부터 차례로 계산해요.', 'ok'); return writeAll([c[1], c[2]]); })
          .then(function () { return wait(1200); });
      }
    },
    {
      id: 'R05', name: '답 쓰기', cam: 'calc',
      guide: '계산 결과는 5.0336이에요.\n답은 어떻게 적을까요?',
      ch: [
        { t: '5.03 mg/L', ok: true },
        { t: '5.03 mg/mL', bad: 'mg/L는 시료 1 L에 든 산소의 양이에요.\nmg/mL로 적으면 1000배 커져요.' },
        { t: '5.0336 mg/L', bad: '소수 셋째 자리에서 반올림해\n둘째 자리까지 적어요.' }
      ],
      setup: upTo(4),
      run: function () {
        say('소수 셋째 자리에서 반올림해\n둘째 자리까지 적어요.', 'ok');
        return writeAll(ids('res')).then(function () { return hi(60, 948, 880, 54); })
          .then(function () { say('용존산소는 5.03 mg/L예요.', 'ok'); return wait(1500); }).then(hiOff);
      }
    },
    {
      id: 'R06', name: '채취장치 칸', cam: 'air',
      guide: '남은 칸은 채취장치 내용이에요.\n무엇을 적을까요?',
      ch: [
        { t: '흡수액 이름만 적고 농도는 빼요', bad: '농도까지 적어야 해요.\n붕산용액 0.5% 처럼 써요.' },
        { t: '장치 순서만 적고 나머지는 비워요', bad: '가상시료에 맞는 흡수액과\n바이패스병 용액도 적어요.' },
        { t: '장치 순서, 흡수액, 바이패스병 용액을 적어요', ok: true }
      ],
      setup: upTo(5),
      run: function () {
        say('굴뚝에서 멀어지는 쪽으로\n장치 순서를 적어요.', 'ok');
        return writeAll(ids('dev'))
          .then(function () { say('주어진 가상시료를 보고\n흡수액과 바이패스병 용액을 농도까지 적어요.', 'ok'); return writeAll(ids('gas')); })
          .then(function () { return wait(900); })
          .then(function () { say('빈칸 없이 다 적으면 완성이에요.', 'ok'); return wait(1500); });
      }
    }
  ];

  // ───────────────────────────── 등록
  MG.scene({
    id: 'report',
    part: 9,
    docTitle: '보고서 모션그래픽',
    brand: '용존산소 · ⑤ 보고서',
    label: '기록과 계산 장면',
    defs: DEFS,
    svg: SVG,
    cams: CAM,
    home: 'wide',
    title: PHONE ? { x: X0 + 150, y: 560, h: '⑤ 보고서', sub: '기록 · 계산' } : { x: 60, y: 560, h: '⑤ 보고서', sub: '적정 소요량 → 계산 → 기록 완성' },
    done: {
      label: '실험 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · DO 5.03 mg/L'; },
      say: function () { return 'a = ' + NEXT_A + ' mL일 때도 이렇게\n모든 내용을 적고 계산해야 해요.'; }
    },
    next: { k: '←', t: '처음으로', home: true },
    extra: { k: '✎', t: '펜으로 직접 써 보기', href: 'paper.html?a=' + NEXT_A, auto: 5000 },
    steps: STEPS,
    fresh: fresh,
    mount: mount,
    render: render,
    outro: function () {
      // 완성본을 위·아래로 크게 훑은 뒤 전체를 보여 준다
      say('완성한 답이에요.\n빨간색 글자대로 모두 적어요.', 'ok');
      return camTo('top', 1.3).then(function () { return wait(2100); })
        .then(function () { return camTo('bot', 1.6); }).then(function () { return wait(2100); })
        .then(function () { return camTo('wide', 1.4); })
        .then(function () { say('이번에는 가상의 a 값을 줄게요.', 'ok'); return tween(S, 'va', 1, .6, easeOut); })
        .then(function () { return wait(1400); });
    },
    inspect: function () {
      function min(s) { return r2(Math.min.apply(null, ids(s).map(function (i) { return S.w[i]; }))); }
      return { va: r2(S.va), a: min('a'), eq: min('eq'), item: min('it'), cal: min('cal'), res: min('res'), dev: min('dev'), gas: min('gas'),
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }) };
    }
  });
})(window.MG);
