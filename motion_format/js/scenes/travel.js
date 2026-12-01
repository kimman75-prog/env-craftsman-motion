/* 파트 2 이동(T01·T02) — 게임 game/js/scenes/travel.js 의 흐름(집 앞 길 → 버스 정류장 → 시험장 정문 → 건물 입구 → 대기실)
 *  게임은 걷기만 있어 고르는 동작이 없다. 여기서는 흐름 + 시험 일반 규칙(늦으면 입실 불가,
 *  실험실은 감독위원이 부를 때, 대기실에서 번호표 — 다음 파트 W01)만으로 보기를 만든다.
 */
(function () {
  'use strict';
  var tween = MG.tween, wait = MG.wait, say = MG.say, $ = MG.el;
  var easeIO = MG.ease.io, easeOut = MG.ease.out;

  var GROUND = 740;
  var WIN = '';
  for (var r = 0; r < 3; r++) for (var c = 0; c < 4; c++) {
    if (r === 2 && (c === 1 || c === 2)) continue;   // 문 자리
    WIN += '<rect x="' + (1225 + c * 66) + '" y="' + (470 + r * 78) + '" width="40" height="44" rx="6" fill="#eef0fb"/>';
  }

  var SVG =
    // 길
    '<rect x="-200" y="' + GROUND + '" width="2000" height="16" rx="8" fill="#e0e3f3"/>' +
    '<rect x="-200" y="' + (GROUND + 34) + '" width="2000" height="6" rx="3" fill="#eef0fb"/>' +
    // 집
    '<g filter="url(#fSh)"><rect x="130" y="560" width="200" height="180" rx="14" fill="#fff" stroke="#c9cdec" stroke-width="3"/>' +
    '<path d="M110 572 L230 470 L350 572Z" fill="#8a90c8"/>' +
    '<rect x="208" y="650" width="48" height="90" rx="6" fill="#c9cdec"/><rect x="152" y="600" width="40" height="38" rx="6" fill="#eef0fb"/></g>' +
    // 버스 정류장(글자 없음)
    '<rect x="716" y="540" width="10" height="200" rx="5" fill="#5b5f78"/>' +
    '<rect x="680" y="510" width="82" height="58" rx="12" fill="#6e76c8"/>' +
    '<rect x="694" y="526" width="54" height="10" rx="5" fill="#eef0fb"/><rect x="694" y="544" width="36" height="8" rx="4" fill="#c9cdec"/>' +
    // 학교: 정문 기둥 + 건물
    '<rect x="1080" y="640" width="22" height="100" rx="6" fill="#8a90c8"/><rect x="1150" y="640" width="22" height="100" rx="6" fill="#8a90c8"/>' +
    '<g filter="url(#fSh)"><rect x="1200" y="440" width="300" height="300" rx="16" fill="#fff" stroke="#c9cdec" stroke-width="3"/>' +
    '<rect x="1200" y="430" width="300" height="26" rx="10" fill="#8a90c8"/>' + WIN +
    '<rect id="tDoor" x="1300" y="640" width="100" height="100" rx="8" fill="#c9cdec"/></g>' +
    // 버스
    '<g id="tBus"><rect x="0" y="0" width="240" height="96" rx="20" fill="#6e76c8"/>' +
    '<rect x="16" y="14" width="44" height="38" rx="8" fill="#eef0fb"/><rect x="70" y="14" width="44" height="38" rx="8" fill="#eef0fb"/>' +
    '<rect x="124" y="14" width="44" height="38" rx="8" fill="#eef0fb"/><rect x="186" y="14" width="40" height="66" rx="8" fill="#e0e3f3"/>' +
    '<circle cx="52" cy="96" r="17" fill="#3a3d55"/><circle cx="192" cy="96" r="17" fill="#3a3d55"/></g>' +
    // 수험자(실루엣)
    '<g id="tWalker"><circle cx="0" cy="-92" r="17" fill="#3a3d55"/>' +
    '<rect x="-16" y="-72" width="32" height="50" rx="14" fill="#4f57a8"/>' +
    '<rect x="-13" y="-30" width="11" height="30" rx="5" fill="#3a3d55"/><rect x="2" y="-30" width="11" height="30" rx="5" fill="#3a3d55"/>' +
    '<rect x="12" y="-70" width="18" height="28" rx="6" fill="#8a90c8"/></g>';

  var S;
  function fresh() { S = { wx: 260, wv: 1, bx: -400, door: 0 }; }

  function render() {
    var bob = S.wv ? -Math.abs(Math.sin(S.wx / 16)) * 5 : 0;
    var w = $('tWalker');
    w.setAttribute('transform', 'translate(' + S.wx.toFixed(1) + ' ' + (GROUND + bob).toFixed(1) + ')');
    w.setAttribute('opacity', S.wv.toFixed(2));
    $('tBus').setAttribute('transform', 'translate(' + S.bx.toFixed(1) + ' ' + (GROUND - 114) + ')');
    $('tDoor').setAttribute('fill', S.door ? '#6e76c8' : '#c9cdec');   // 정답 전에는 문을 강조하지 않음
  }

  var STEPS = [
    {
      id: 'T01', name: '일찍 출발', cam: 'street',
      guide: '준비물을 다 챙겼어요.\n시험장엔 어떻게 갈까요?',
      ch: [
        { t: '시간을 넉넉히 두고 출발', ok: true },
        { t: '시작 시각에 딱 맞춰 출발', bad: '입실 시간이 지나면\n시험장에 못 들어가요.' },
        { t: '가방은 두고 가볍게 출발', bad: '신분증·수험표가 없으면\n시험을 볼 수 없어요.' }
      ],
      setup: function () {},
      run: function () {
        say('일찍 나서야 길이 막혀도\n늦지 않아요.', 'ok');
        return tween(S, 'wx', 650, 1.6, easeIO)
          .then(function () { return tween(S, 'bx', 444, 1.4, easeOut); })   // 버스 문(로컬 186~226)이 사람 앞에 · 기둥은 버스 밖
          .then(function () { return tween(S, 'wv', 0, .5); })
          .then(function () { return tween(S, 'bx', 1900, 2.2, easeIO); })
          .then(function () { return wait(400); });
      }
    },
    {
      id: 'T02', name: '대기실로', cam: 'gate',
      guide: '시험장 학교에 왔어요.\n어디로 갈까요?',
      ch: [
        { t: '실험실로 바로 들어가기', bad: '실험실은 감독위원이\n부를 때 들어가요.' },
        { t: '운동장에서 기다리기', bad: '안내된 대기실에서\n기다려야 해요.' },
        { t: '건물에 들어가 대기실로', ok: true }
      ],
      enter: function () { S.wx = 1010; S.bx = 1900; return tween(S, 'wv', 1, .4); },
      setup: function () { S.wx = 1010; S.wv = 1; S.bx = 1900; },
      run: function () {
        say('대기실에서 번호표를\n받고 차례를 기다려요.', 'ok');
        S.door = 1;
        return tween(S, 'wx', 1350, 1.8, easeIO)
          .then(function () { return tween(S, 'wv', 0, .4); })
          .then(function () { return wait(1200); });
      }
    }
  ];

  MG.scene({
    id: 'travel',
    part: 2,
    docTitle: '이동 모션그래픽',
    brand: '실기 준비 · 2 이동',
    label: '시험장 가는 길 장면',
    defs: '',
    svg: SVG,
    cams: { wide: [60, 140, 1540, 800], street: [80, 380, 900, 800], gate: [880, 380, 1560, 800] },
    home: 'wide',
    title: { x: 765, y: 260, h: '2 이동', sub: '집에서 시험장 대기실까지' },
    done: {
      label: '도착',
      sub: function (miss) { return '실수 ' + miss + '번 · 집에서 대기실까지'; },
      say: function (miss) { return miss ? '잘 왔어요. 틀린 보기는\n다시 확인해 봐요.' : '한 번도 틀리지 않았어요.\n대기실에서 기다려요.'; }
    },
    next: { k: '3', t: '번호표·대기 · 다음 파트', scene: 'waiting' },
    steps: STEPS,
    fresh: fresh,
    render: render,
    /** 끝 화면: 학교 문 앞에 다시 세워 도착을 보여 준다 */
    outro: function () { S.wx = 1350; S.door = 1; tween(S, 'wv', 1, .5); return MG.camTo('wide', 1.6); },
    inspect: function () { return {
        // 검사용: 단계별 정답 자리(1부터) — 화면에는 쓰지 않는다
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }), wx: Math.round(S.wx), wv: +S.wv.toFixed(2), bx: Math.round(S.bx) }; }
  });
})();
