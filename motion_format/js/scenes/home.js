/* 파트 1 준비물(H01) — 게임 game/js/scenes/home.js 와 같은 정답·함정
 *  정답 = 실습복·검정 볼펜·신분증·수험표 (+ 계산기는 보고서용으로 허용)
 *  함정 = 스마트폰·수정액·빨간펜·연필
 *  고른 물건만 나타나 가방에 들어간다(미리 보이면 정답이 드러나므로).
 */
(function () {
  'use strict';
  var tween = MG.tween, wait = MG.wait, say = MG.say, $ = MG.el;
  var easeBack = MG.ease.back;

  var PHONE = '전자기기는 갖고만 있어도\n부정행위가 돼요.';
  var FLUID = '수정액은 안 돼요. 두 줄\n긋거나 수정테이프로.';
  var RED = '답안은 검정색으로만 써요.\n빨간펜은 0점일 수 있어요.';
  var PENCIL = '연필로 쓴 답안은\n0점 처리될 수 있어요.';

  // 물건 그림(가운데 0,0 · 약 130px 상자)
  var ITEM = [
    // 실습복
    '<path d="M-50 -52 L-18 -62 Q0 -44 18 -62 L50 -52 L68 -8 L44 2 L44 62 L-44 62 L-44 2 L-68 -8Z" fill="#fff" stroke="#8a90c8" stroke-width="4" stroke-linejoin="round"/>' +
    '<path d="M0 -46 L0 62" stroke="#c9cdec" stroke-width="3"/><circle cx="0" cy="-8" r="3.5" fill="#8a90c8"/><circle cx="0" cy="18" r="3.5" fill="#8a90c8"/>',
    // 검정 볼펜
    '<g transform="rotate(-35)"><rect x="-62" y="-8" width="104" height="16" rx="8" fill="#2a2d3a"/><path d="M42 -8 L64 0 L42 8Z" fill="#c9cdec"/><rect x="-50" y="-12" width="30" height="6" rx="3" fill="#5b5f78"/></g>',
    // 신분증
    '<rect x="-58" y="-38" width="116" height="76" rx="10" fill="#fff" stroke="#8a90c8" stroke-width="4"/><circle cx="-28" cy="-6" r="15" fill="#c9cdec"/><path d="M-46 24 Q-28 8 -10 24" fill="#c9cdec"/>' +
    '<rect x="2" y="-16" width="42" height="7" rx="3.5" fill="#c9cdec"/><rect x="2" y="0" width="32" height="7" rx="3.5" fill="#e0e3f3"/><rect x="2" y="16" width="38" height="7" rx="3.5" fill="#e0e3f3"/>',
    // 수험표
    '<rect x="-46" y="-60" width="92" height="120" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="4"/><rect x="-30" y="-42" width="34" height="40" rx="4" fill="#c9cdec"/>' +
    '<rect x="-30" y="12" width="60" height="7" rx="3.5" fill="#e0e3f3"/><rect x="-30" y="28" width="48" height="7" rx="3.5" fill="#e0e3f3"/><rect x="12" y="-40" width="20" height="7" rx="3.5" fill="#6e76c8"/>',
    // 계산기
    '<rect x="-40" y="-58" width="80" height="116" rx="12" fill="#5b5f78"/><rect x="-28" y="-46" width="56" height="24" rx="4" fill="#dfeadf"/>' +
    (function () { var s = ''; for (var r = 0; r < 4; r++) for (var c = 0; c < 3; c++) s += '<rect x="' + (-28 + c * 20) + '" y="' + (-12 + r * 17) + '" width="15" height="12" rx="3" fill="#e0e3f3"/>'; return s; })()
  ];
  var SLOT = [[660, 600, -8], [725, 586, 18], [795, 598, -4], [865, 590, 6], [935, 604, 10]];

  var SVG =
    '<ellipse cx="800" cy="760" rx="300" ry="22" fill="#3d4280" opacity=".08"/>' +
    '<rect x="380" y="748" width="840" height="14" rx="7" fill="#e0e3f3"/>' +
    '<path d="M700 540 Q700 440 800 440 Q900 440 900 540" fill="none" stroke="#5b5f78" stroke-width="16" stroke-linecap="round"/>' +
    '<rect x="610" y="520" width="380" height="232" rx="30" fill="#8a90c8" filter="url(#fSh)"/>' +
    '<g id="hItems">' + ITEM.map(function (d, k) { return '<g id="hIt' + k + '" opacity="0">' + d + '</g>'; }).join('') + '</g>' +
    '<rect x="610" y="612" width="380" height="140" rx="30" fill="#6e76c8"/>' +
    '<rect x="760" y="640" width="80" height="14" rx="7" fill="#4f57a8"/>';

  var S;
  function fresh() { S = { got: [0, 0, 0, 0, 0] }; }

  function render() {
    for (var k = 0; k < 5; k++) {
      var g = S.got[k], sl = SLOT[k], el = $('hIt' + k);
      var y = 300 + (sl[1] - 300) * g, sc = 1.1 - .45 * g;
      el.setAttribute('transform', 'translate(' + sl[0] + ' ' + y.toFixed(1) + ') rotate(' + (sl[2] * g).toFixed(1) + ') scale(' + sc.toFixed(3) + ')');
      el.setAttribute('opacity', Math.min(1, g * 5).toFixed(2));
    }
  }

  function step(k, id, name, guide, ch, okSay) {
    return {
      id: id, name: name, cam: 'desk', guide: guide, ch: ch,
      setup: function () { for (var i = 0; i < k; i++) S.got[i] = 1; },
      run: function () {
        return tween(S.got, k, 1, 1, easeBack).then(function () { say(okSay, 'ok'); return wait(1600); });
      }
    };
  }

  var STEPS = [
    step(0, 'H01a', '실습복', '시험 날 아침, 가방을 싸요.\n실험 때 꼭 챙길 차림은?',
      [{ t: '스마트폰', bad: PHONE }, { t: '실습복', ok: true }, { t: '연필', bad: PENCIL }],
      '실습복은 튀는 시약에서\n몸과 옷을 지켜 줘요.'),
    step(1, 'H01b', '검정 볼펜', '답안지와 보고서를 써요.\n무엇으로 쓸까요?',
      [{ t: '빨간펜', bad: RED }, { t: '연필', bad: PENCIL }, { t: '검정 볼펜', ok: true }],
      '답안은 검정색 필기구로\n써야 인정돼요.'),
    step(2, 'H01c', '신분증', '입실 전 감독위원에게\n무엇을 보여 줄까요?',
      [{ t: '신분증', ok: true }, { t: '스마트폰', bad: PHONE }, { t: '수정액', bad: FLUID }],
      '사진 있는 신분증으로\n본인을 확인해요.'),
    step(3, 'H01d', '수험표', '감독위원이 수험번호를\n확인해요. 무엇을 챙길까요?',
      [{ t: '수정액', bad: FLUID }, { t: '수험표', ok: true }, { t: '빨간펜', bad: RED }],
      '수험표로 수험번호와\n시험 자리를 확인해요.'),
    step(4, 'H01e', '계산기', '보고서 숫자를 정리해요.\n무엇을 더 넣을까요?',
      [{ t: '스마트폰', bad: PHONE }, { t: '수정액', bad: FLUID }, { t: '계산기', ok: true }],
      '허용된 공학용 계산기를\n초기화해서 써요.')
  ];

  MG.scene({
    id: 'home',
    part: 1,
    docTitle: '준비물 모션그래픽',
    brand: '실기 준비 · 1 준비물',
    label: '가방 싸기 장면',
    defs: '',
    svg: SVG,
    cams: { wide: [280, 110, 1420, 800], desk: [380, 220, 1220, 790] },
    home: 'wide',
    title: { x: 1060, y: 200, h: '1 준비물', sub: '시험 날 가방 싸기' },
    done: {
      label: '준비 끝',
      sub: function (miss) { return '실수 ' + miss + '번 · 실습복·검정 볼펜·신분증·수험표·계산기'; },
      say: function (miss) { return miss ? '잘했어요. 함정 물건을\n다시 확인해 봐요.' : '한 번도 틀리지 않았어요.\n이제 시험장으로 가요.'; }
    },
    next: { k: '2', t: '이동 · 다음 파트', scene: 'travel' },
    steps: STEPS,
    fresh: fresh,
    render: render,
    inspect: function () { return {
        // 검사용: 단계별 정답 자리(1부터) — 화면에는 쓰지 않는다
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }), got: S.got.join('') }; }
  });
})();
