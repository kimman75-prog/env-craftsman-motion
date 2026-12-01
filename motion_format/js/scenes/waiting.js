/* 파트 3 번호표·대기(W00·W01·W02) — 게임 game/js/scenes/waiting.js 와 같은 정답·함정
 *  W00 신분 확인(함정: 스마트폰 화면) · W01 비번호 받아 펴 보기(함정: 원하는 번호 고르기)
 *  W02 실험복 입기 → 등번호 가슴에 반듯하게(함정: 등번호 없이 들어가기)
 *  게임의 여러 동작 순서(seq)는 단계 하나에 3지선다 하나가 되게 W02a·W02b 로 나눴다.
 */
(function () {
  'use strict';
  var tween = MG.tween, wait = MG.wait, say = MG.say, $ = MG.el;
  var easeIO = MG.ease.io, easeBack = MG.ease.back;

  var G0 = 740, ME = 560, SUP = 1000;

  function person(id, x, body, head, extra) {
    return '<g id="' + id + '" transform="translate(' + x + ' ' + G0 + ') scale(1.5)">' +
      '<circle cx="0" cy="-92" r="17" fill="' + head + '"/>' +
      '<rect x="-16" y="-72" width="32" height="50" rx="14" fill="' + body + '"/>' +
      '<rect x="-13" y="-30" width="11" height="30" rx="5" fill="' + head + '"/><rect x="2" y="-30" width="11" height="30" rx="5" fill="' + head + '"/>' +
      (extra || '') + '</g>';
  }

  var SVG =
    '<rect x="-200" y="' + G0 + '" width="2000" height="16" rx="8" fill="#e0e3f3"/>' +
    // 감독위원(목걸이 명찰) + 책상
    person('wSup', SUP, '#5b5f78', '#3a3d55', '<path d="M-8 -72 L0 -56 L8 -72" stroke="#c9cdec" stroke-width="2.5" fill="none"/><rect x="-6" y="-58" width="12" height="15" rx="2" fill="#eef0fb"/>') +
    '<rect x="840" y="684" width="330" height="16" rx="8" fill="#8a90c8"/>' +
    '<rect x="860" y="700" width="290" height="40" rx="6" fill="#e0e3f3"/>' +
    // 문(실습장)
    '<rect x="1330" y="470" width="120" height="270" rx="10" fill="#c9cdec"/><circle cx="1350" cy="610" r="6" fill="#8a90c8"/>' +
    // 나(가방 멘 수험자) + 실험복·등번호(코드로 입힘)
    person('wMe', ME, '#4f57a8', '#3a3d55',
      '<rect x="12" y="-70" width="18" height="28" rx="6" fill="#8a90c8" id="wBag"/>' +
      '<g id="wCoat" opacity="0"><rect x="-18" y="-74" width="36" height="56" rx="14" fill="#fff" stroke="#c9cdec" stroke-width="2"/><path d="M0 -60 L0 -20" stroke="#e0e3f3" stroke-width="2"/>' +
      '<path d="M-9 -74 L0 -60 L9 -74" stroke="#c9cdec" stroke-width="2.5" fill="none"/></g>' +   // V 옷깃 = 앞모습
      '<g id="wBib" opacity="0"><rect x="-14" y="-58" width="28" height="20" rx="3" fill="#fff" stroke="#6e76c8" stroke-width="1.6"/>' +
      '<text id="wBibN" x="0" y="-43" text-anchor="middle" font-size="14" font-weight="800" fill="#1a1a1a"></text></g>') +
    '<line id="wArm" x1="0" y1="0" x2="0" y2="0" stroke="#4f57a8" stroke-width="13" stroke-linecap="round" opacity="0"/>' +
    // 신분증·수험표(손에서 책상으로)
    '<g id="wId" opacity="0"><rect x="-34" y="-22" width="68" height="44" rx="6" fill="#fff" stroke="#8a90c8" stroke-width="3"/>' +
    '<circle cx="-16" cy="-3" r="9" fill="#c9cdec"/><rect x="0" y="-10" width="24" height="5" rx="2.5" fill="#c9cdec"/><rect x="0" y="2" width="18" height="5" rx="2.5" fill="#e0e3f3"/>' +
    '<rect x="14" y="-34" width="40" height="56" rx="5" fill="#fff" stroke="#8a90c8" stroke-width="3"/><rect x="22" y="-26" width="14" height="16" rx="2" fill="#c9cdec"/></g>' +
    // 비번호 쪽지(접힌 → 펼침)
    '<g id="wSlip" opacity="0"><g id="wSlipIn"><rect x="-110" y="-70" width="220" height="140" rx="16" fill="#fff" stroke="#6e76c8" stroke-width="4"/>' +
    '<text x="0" y="-26" text-anchor="middle" font-size="22" font-weight="700" fill="#5b5f78">비번호</text>' +
    '<text id="wSlipN" x="0" y="44" text-anchor="middle" font-size="64" font-weight="800" fill="#1a1a1a"></text></g></g>';

  var S;
  function fresh() {
    S = { id: 0, idX: 0, slip: 0, open: 0, coat: 0, bib: 0,
      biNo: 100 + Math.floor(Math.random() * 900), bibNo: 1 + Math.floor(Math.random() * 20) };
  }

  function render() {
    // 신분증: 내 손(0) → 책상 위(1)
    var ix = ME + 40 + (SUP - 120 - ME - 40) * S.idX, iy = 676 - 60 * Math.sin(Math.PI * S.idX) - 8 * S.idX;
    var idg = $('wId'); idg.setAttribute('opacity', S.id.toFixed(2)); idg.setAttribute('transform', 'translate(' + ix.toFixed(1) + ' ' + iy.toFixed(1) + ')');
    // 비번호 쪽지: 감독위원(0) → 내 머리 위(1), 펼침 = 세로 크기
    // 쪽지: 감독위원(0) → 내 손 앞(1) · 팔을 뻗어 받는다
    var sx = SUP - 60 + (ME + 190 - SUP + 60) * S.slip, sy = 640 - 40 * S.slip, k = .3 + .7 * S.open;
    var arm = $('wArm'), a = Math.min(1, S.slip * 3);
    arm.setAttribute('x1', ME + 18); arm.setAttribute('y1', 640);
    arm.setAttribute('x2', (ME + 18 + 62 * a).toFixed(1)); arm.setAttribute('y2', (640 - 14 * a).toFixed(1));
    arm.setAttribute('opacity', (S.slip > .02 ? 1 : 0) * Math.min(1, S.slip * 5));
    var sg = $('wSlip'); sg.setAttribute('opacity', Math.min(1, S.slip * 4).toFixed(2));
    sg.setAttribute('transform', 'translate(' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ') scale(' + (.35 + .65 * S.open).toFixed(3) + ' ' + (.35 * k).toFixed(3) + ')');
    $('wSlipIn').setAttribute('transform', 'scale(1 ' + (1 / .35).toFixed(3) + ')');
    $('wSlipN').textContent = S.open > .6 ? S.biNo : '';
    $('wCoat').setAttribute('opacity', S.coat.toFixed(2));
    $('wBag').setAttribute('opacity', (1 - S.coat).toFixed(2));
    var bb = $('wBib'); bb.setAttribute('opacity', S.bib.toFixed(2));
    bb.setAttribute('transform', 'translate(0 ' + (-(1 - S.bib) * 24).toFixed(1) + ')');
    $('wBibN').textContent = S.bibNo;
  }

  var PHONE = '캡처 화면으로는\n본인 확인이 안 돼요.';
  var STEPS = [
    {
      id: 'W00', name: '신분 확인', cam: 'desk',
      guide: '대기실에 감독위원이 있어요.\n먼저 무엇을 할까요?',
      ch: [
        { t: '스마트폰 화면 보여 주기', bad: PHONE },
        { t: '신분증·수험표 내기', ok: true },
        { t: '비번호부터 달라고 하기', bad: '본인 확인이 먼저예요.\n번호는 그다음에 받아요.' }
      ],
      setup: function () {},
      run: function () {
        say('본인 확인을 받아야\n시험을 볼 수 있어요.', 'ok');
        return tween(S, 'id', 1, .3).then(function () { return tween(S, 'idX', 1, 1.1, easeIO); })
          .then(function () { return wait(900); })
          .then(function () { return tween(S, 'idX', 0, 1, easeIO); })
          .then(function () { return tween(S, 'id', 0, .3); });
      }
    },
    {
      id: 'W01', name: '비번호 받기', cam: 'desk',
      guide: '감독위원이 비번호를\n나눠 줘요. 어떻게 할까요?',
      ch: [
        { t: '원하는 번호 고르기', bad: '비번호는 무작위로 받아요.\n직접 고르지 않아요.' },
        { t: '접힌 채 주머니에 넣기', bad: '펴 보지 않으면\n내 번호를 몰라요.' },
        { t: '받아서 펴고 번호 기억', ok: true }
      ],
      setup: function () {},
      run: function () {
        say('답안에 쓸 번호라\n꼭 기억해 두어요.', 'ok');
        return tween(S, 'slip', 1, 1.2, easeIO).then(function () { return tween(S, 'open', 1, .6, easeBack); })
          .then(function () { return wait(1800); })
          .then(function () { return tween(S, 'slip', 0, .3).then(function () { S.open = 0; }); });
      }
    },
    {
      id: 'W02a', name: '실험복 입기', cam: 'me',
      guide: '번호를 받았어요.\n이제 무엇부터 할까요?',
      ch: [
        { t: '실험복 입기', ok: true },
        { t: '실험복은 안에서 입기', bad: '대기실에서 입고\n들어가요.' },
        { t: '가방 멘 채 실습장 가기', bad: '개인 짐은 대기실에 두고\n들어가요.' }
      ],
      setup: function () {},
      run: function () {
        say('튀는 시약에서 몸을\n지키려고 입어요.', 'ok');
        return tween(S, 'coat', 1, 1).then(function () { return wait(1400); });
      }
    },
    {
      id: 'W02b', name: '등번호 달기', cam: 'me',
      guide: '실험복을 입었어요.\n등번호는 어떻게 할까요?',
      ch: [
        { t: '주머니에 넣어 두기', bad: '주머니 속 번호는\n아무도 못 봐요.' },
        { t: '가슴에 반듯하게 달기', ok: true },
        { t: '등번호 없이 들어가기', bad: '등번호를 달아야\n실습장에 들어가요.' }
      ],
      setup: function () { S.coat = 1; },
      run: function () {
        say('감독위원이 등번호로\n나를 알아봐요.', 'ok');
        return tween(S, 'bib', 1, .8, easeBack).then(function () { return wait(1500); });
      }
    }
  ];

  MG.scene({
    id: 'waiting',
    part: 3,
    docTitle: '번호표·대기 모션그래픽',
    brand: '실기 준비 · 3 번호표·대기',
    label: '대기실 장면',
    defs: '',
    svg: SVG,
    cams: { wide: [60, 140, 1540, 800], desk: [380, 330, 1240, 800], me: [300, 420, 820, 790] },
    home: 'wide',
    title: { x: 820, y: 250, h: '3 번호표·대기', sub: '신분 확인 → 비번호 → 등번호' },
    done: {
      label: '입장 준비 끝',
      sub: function (miss) { return '실수 ' + miss + '번 · 비번호 ' + S.biNo + ' · 등번호 ' + S.bibNo; },
      say: function (miss) { return miss ? '잘했어요. 틀린 보기는\n다시 확인해 봐요.' : '한 번도 틀리지 않았어요.\n이제 실습장으로 가요.'; }
    },
    next: { k: '4', t: '물 받기 ① · 다음 파트', scene: 'sampling' },
    steps: STEPS,
    fresh: fresh,
    render: render,
    inspect: function () { return {
        // 검사용: 단계별 정답 자리(1부터) — 화면에는 쓰지 않는다
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }), coat: S.coat, bib: S.bib, biNo: S.biNo, bibNo: S.bibNo }; }
  });
})();
