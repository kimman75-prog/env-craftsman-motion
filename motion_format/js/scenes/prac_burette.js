/* 손 연습 2 — 뷰렛. 계산은 js/practice/burette_engine.js, 여기는 그림·조작·안내만.
 *  그림(창고 사본 img/lab/): EV01 스탠드(그림 속 짧은 뷰렛은 가림) + 정본 뷰렛 EV09 를 집게에 끼움 · EV05 깔때기 · AP07 비커 · EV03 삼각플라스크
 *  · 오른손(코크, 오른쪽에서) HD52 뒤 층·HD53 앞 층(엄지) · 왼손(플라스크 목, 왼쪽에서) HD54 뒤 층·HD55 앞 층.
 *    층 순서: 손 뒤 층 → 뷰렛·플라스크 → (코크 손잡이) → 손 앞 층.
 *  적정 순서·종말점 규칙은 ⑧ 적정 장면(titration.js · ES 04308.1)을 따른다. 종말점 값은 연습용 무작위 값이다.
 *  자리(5 px/mm, 화면 좌표 = EV01 그림 px): EV09 는 (1093, -790)에 놓는다. EV09 안에서 눈금 0 y=300 · 1 mL=57.7 · 손잡이 (100, 3360) · 끝 y 3750. */
(function (MG) {
  'use strict';
  var Sim = window.LabEngine.Burette, C = Sim.C;
  var DIR = 'img/lab/', CX = 1193, BX = 1093, BY = -790, Y0 = BY + 300, PX = 57.7, TIP = BY + 3750, KNOB = { x: CX, y: BY + 3360 };
  var FL = { x: 976, y: 2915 };       // 삼각플라스크 그림 왼쪽 위
  var THIO = '#8fc7ee';

  var MIS = {
    cockOpenPour: { g: '코크 잠금 확인', m: '코크가 열려 있어 그대로 흘러요.\n코크를 먼저 잠가요.' },
    noRinse: { g: '씻기', m: '뷰렛을 먼저 씻어요.\n티오황산나트륨 조금으로.' },
    noFunnel: { g: '깔때기로 채우기', m: '깔때기를 꽂고 부어요.' },
    overflow: { g: '넘치지 않게', m: '뷰렛이 넘쳤어요.\n0 위 조금까지만 채워요.' },
    funnelOn: { g: '깔때기 빼기', m: '깔때기를 둔 채로는 안 돼요.\n남은 방울이 떨어져 눈금이 변해요.' },
    bubble: { g: '끝의 기포', m: '끝에 공기가 남았어요.\n코크를 활짝 열어 빼요.' },
    belowZero: { g: '0 맞추기', m: '0보다 내려갔어요.\n깔때기로 다시 채워요.' },
    noShake: { g: '흔들기', m: '흔들지 않으면 색이 뭉쳐요.\n「흔들기」를 켜요.' },
    starchEarly: { g: '전분 넣는 때', m: '전분이 너무 일러요.\n담황색이 됐을 때 넣어요.' },
    noStarch: { g: '전분 넣는 때', m: '전분 없이 종말점을 지났어요.\n담황색일 때 전분을 넣어요.' },
    gush: { g: '끝 무렵 속도', m: '종말점이 가까워요.\n한 방울씩 넣어요.' },
    over: { g: '종말점', m: '종말점을 지나쳤어요.' },
    eyeOff: { g: '눈높이', m: '눈높이가 어긋났어요.\n「수평」으로 보고 읽어요.' },
    readErr: { g: '눈금 읽기', m: '눈금이 달라요. 0.1 칸 사이를\n어림해 다시 읽어요.' }
  };

  var U = window.PracUI, ui, sim, el = {}, F, view = null, drops = [], streamT = 0, dialDrag = false, q;

  function fresh() {
    sim = new Sim();
    F = { closed: false, poured: 0, rinsed: false, funnel: false, zeroed: false, ended: false, done: false, tries: 0, confirmedEnd: false, overNoted: 0, filledOnce: false };
    drops = []; view = null;
    q = { v: 0, n: 0, right: 0 };
    if (ui && ui.tab === 'read') quiz();
    else sim.eye = Math.random() < .5 ? 1 : -1;
    if (el.input) el.input.value = '';
  }
  function quiz() {
    q.v = Math.round(Math.random() * 2500) / 100; q.n++; q.answered = false;
    sim.v = q.v; sim.cock = 0; sim.bubble = false;
    sim.eye = [1, 0, -1][Math.floor(Math.random() * 3)];
    if (el.input) el.input.value = '';
    ui.holdUntil = 0;
  }

  /** 지금 할 일 — t: 안내, k: 짚어 줄 것 */
  function next() {
    var m = Sim.mode(sim.cock), v = sim.v;
    if (F.done) return { t: '' };
    if (!F.closed) return { t: '코크가 조금 열려 있어요.\n손잡이를 돌려 잠가요.', k: 'dial' };
    if (!F.rinsed) {
      if (F.poured < 3) return { t: '씻기: 「붓기」를 눌러\n티오황산나트륨을 조금 넣어요.', k: 'pour' };
      if (!sim.empty()) return { t: '코크를 열어\n씻은 용액을 비커로 다 빼요.', k: 'dial' };
    }
    if (F.zeroed) {
      if (F.ended) return { t: '끝 눈금을 읽어요.\n수평으로 보고, 0.01 자리까지 적어요.', k: sim.eye ? 'eye' : 'read' };
      var c = sim.color().phase;
      if (c === 'clear') return { t: m ? '무색이 됐어요.\n바로 코크를 잠가요.' : '종말점이에요.\n「종말점! 적정 끝」을 눌러요.', k: m ? 'dial' : 'ok' };
      if (!sim.shake) return { t: '「흔들기」를 켜고 적정해요.', k: 'shake' };
      if (c === 'pale' && !sim.starch) return { t: '담황색이 됐어요.\n코크를 잠그고 전분 1 mL를 넣어요.', k: 'starch' };
      if (c === 'blue') return { t: '청색이에요. 한 방울씩 넣어\n무색이 되면 잠가요.', k: 'dial' };
      return { t: '코크를 천천히 열어\n담황색이 될 때까지 넣어요.', k: 'dial' };
    }
    if (m && sim.bubble && !F.funnel) return { t: '활짝 연 채로 잠깐.\n끝의 공기가 빠져요.' };
    var needFill = sim.empty() || (v > C.ZERO_TOL) || (!F.filledOnce);
    if (needFill && !F.funnel && !(F.filledOnce && v <= C.ZERO_TOL)) {
      if (m) return { t: '코크를 잠가요.', k: 'dial' };
      return { t: F.filledOnce ? '0보다 내려갔어요.\n깔때기를 다시 꽂아요.' : '깔때기를 꽂아요.', k: 'funnel' };
    }
    if (F.funnel) {
      if (m) return { t: '코크를 잠가요.', k: 'dial' };
      if (v > -2) return { t: '「붓기」를 눌러\n0 눈금보다 2 mL쯤 위까지 채워요.', k: 'pour' };
      return { t: '다 채웠어요.\n깔때기를 빼요.', k: 'funnel' };
    }
    if (sim.bubble) return { t: '끝(코크 아래)에 공기가 있어요.\n코크를 활짝 열었다 잠가요.', k: 'dial' };
    if (v < -C.ZERO_TOL) return { t: m ? '0에 가까워지면 천천히,\n0.00에서 잠가요.' : '코크를 조금 열어\n0.00까지 내려요.', k: 'dial' };
    if (m) return { t: '0.00이에요. 코크를 잠가요.', k: 'dial' };
    if (sim.eye) return { t: '눈을 눈금과 같은 높이로.\n「수평」을 눌러요.', k: 'eye' };
    return { t: '0.00에 맞았어요.\n「0.00 맞춤 확인」을 눌러요.', k: 'ok' };
  }

  // ───────────────────────────── 조작
  function pourDown() {
    if (ui.tab === 'read') return;
    if (Sim.mode(sim.cock)) ui.mistake('cockOpenPour');
    if (F.rinsed && !F.funnel) ui.mistake('noFunnel');
    if (!F.rinsed && F.funnel) ui.mistake('noRinse');
    if (F.zeroed) ui.say('적정 중에는 더 붓지 않아요.', 'bad', 1800);
  }
  function funnelClick() {
    if (F.zeroed) return;
    if (!F.funnel && !F.rinsed) { ui.mistake('noRinse'); if (ui.tab === 'guide') return; }
    F.funnel = !F.funnel; ui.holdUntil = 0;
  }
  function starchClick() {
    if (F.ended) return;
    if (!F.zeroed) { ui.say('전분은 적정하다가 담황색일 때 넣어요.', 'bad', 2200); return; }
    var r = sim.addStarch()[0];
    if (r === 'starchOk') ui.ok('전분 1 mL를 넣어 청색이 됐어요.');
    else if (r === 'starchTwice') ui.say('전분은 이미 넣었어요.', 'bad', 1500);
    else ui.mistake(r);
  }
  function okClick() {
    if (ui.tab === 'read' || F.done || F.ended) return;
    if (!F.zeroed) {
      if (!F.rinsed) { ui.mistake('noRinse'); return; }
      if (F.funnel) { ui.mistake('funnelOn'); return; }
      if (sim.v > C.ZERO_TOL) { ui.mistake('belowZero'); return; }
      if (sim.v < -C.ZERO_TOL) { ui.say('아직 0보다 위예요.\n코크로 조금 더 내려요.', 'bad', 2000); return; }
      if (Sim.mode(sim.cock)) { ui.say('코크를 잠그고 확인해요.', 'bad', 2000); return; }
      if (sim.bubble) ui.mistake('bubble');
      if (sim.eye) ui.mistake('eyeOff');
      F.zeroed = true; sim.start = sim.v; sim.added = 0; sim.mixed = 0;
      ui.ok('0.00 확인. 삼각플라스크(시료 200 mL)를 받쳤어요.');
      return;
    }
    if (Sim.mode(sim.cock)) { ui.say('코크를 먼저 잠가요.', 'bad', 1800); return; }
    if (sim.added < sim.end - 1e-6) { ui.say('아직 색이 남았어요.\n무색이 될 때까지 넣어요.', 'bad', 2200); return; }
    if (!sim.starch) ui.mistake('noStarch');
    if (sim.over() > .1) { MIS.over.m = '종말점을 ' + sim.over().toFixed(2) + ' mL 지나쳤어요.\n끝 무렵은 한 방울씩 넣어요.'; ui.mistake('over'); }
    else ui.ok(sim.over() < .001 ? '딱 종말점에서 멈췄어요.' : '종말점에서 잘 멈췄어요.');
    F.ended = true; sim.eye = Math.random() < .5 ? 1 : -1; el.input.value = '';
  }
  function readClick() {
    var raw = el.input.value.trim().replace(',', '.'), x = Number(raw);
    if (!raw || !isFinite(x)) { ui.say('숫자로 적어 주세요. 예: 5.25', 'bad', 1800); return; }
    var truth = Math.round(sim.v * 100) / 100, good = Sim.checkRead(x, truth);
    el.input.blur();
    if (ui.tab === 'read') {
      if (q.answered) return;
      q.answered = true;
      var seen = Sim.apparent(sim.v, sim.eye).toFixed(2);
      if (good) { q.right++; ui.ok('맞았어요! ' + truth.toFixed(2) + ' mL' + (sim.eye ? '\n(눈높이는 「수평」이 정확해요)' : '')); }
      else {
        ui.say('정답은 ' + truth.toFixed(2) + ' mL예요.' + (sim.eye ? '\n' + (sim.eye > 0 ? '위' : '아래') + '에서 보면 ' + seen + '처럼 보여요.' : ''), 'bad', 60000);
      }
      ui.count = q.n - q.right - 0; ui.stat();
      return;
    }
    if (!F.ended || F.done) return;
    if (sim.eye) ui.mistake('eyeOff');
    F.tries++;
    if (!good && F.tries < 2) { ui.mistake('readErr'); return; }
    if (!good) { ui.errs.readErr = (ui.errs.readErr || 0) + 1; }
    F.answer = x; F.good = good;
    finish();
  }
  function finish() {
    F.done = true;
    var e = ui.errs, truth = sim.v.toFixed(2);
    function row(g, codes, goodText) {
      var bad = codes.filter(function (c) { return e[c]; });
      return { g: g, ok: !bad.length, t: bad.length ? MIS[bad[0]].m.replace('\n', ' ') : goodText };
    }
    var rows = [
      row('코크 잠금', ['cockOpenPour'], '잠근 것을 확인하고 부었어요.'),
      row('씻고 채우기', ['noRinse', 'noFunnel', 'overflow'], '씻은 뒤 깔때기로 채웠어요.'),
      row('깔때기 빼기', ['funnelOn'], '깔때기를 빼고 맞췄어요.'),
      row('끝의 기포', ['bubble'], '기포를 빼고 0을 맞췄어요.'),
      row('0 맞추기', ['belowZero'], '0.00에 맞췄어요.'),
      row('흔들기', ['noShake'], '흔들며 넣었어요.'),
      row('전분 넣는 때', ['starchEarly', 'noStarch'], '담황색일 때 넣었어요.'),
      { g: '종말점', ok: !e.over && !e.gush, t: sim.over() > .1 ? sim.over().toFixed(2) + ' mL 지나쳤어요.' : e.gush ? MIS.gush.m.replace('\n', ' ') : '지나친 양 ' + sim.over().toFixed(2) + ' mL' },
      row('눈높이', ['eyeOff'], '수평으로 읽었어요.'),
      { g: '눈금 읽기', ok: !e.readErr, t: '적은 값 ' + F.answer.toFixed(2) + ' mL / 실제 눈금 ' + truth + ' mL' }
    ];
    ui.say('연습이 끝났어요.', 'ok', 2000);
    ui.summary('뷰렛 연습 결과', rows, '종말점(' + sim.end.toFixed(2) + ' mL)은 연습용 무작위 값이에요(실험값 아님). 읽기는 ±' + C.READ_TOL.toFixed(2) + ' mL 안이면 맞은 것으로 봤어요. 시험 배점이 아니에요.');
  }

  // ───────────────────────────── 매 프레임
  function yOf(v) { return Y0 + v * PX; }
  function mixC(a, b, t) {
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }).join(',') + ')';
  }
  function flaskFill(c) {
    if (c.phase === 'clear') return 'rgb(240,247,255)';
    if (c.phase === 'blue') return mixC([190, 200, 240], [44, 52, 140], c.t);
    if (c.phase === 'pale') return mixC([255, 250, 214], [247, 222, 110], Math.min(1, c.t / .25));
    return mixC([247, 222, 110], [190, 112, 26], Math.min(1, (c.t - .25) / .75));
  }

  function loop(dt) {
    var pouring = false;
    if (ui.tab !== 'read' && !F.done && !ui.summaryShown()) {
      if ((ui.held.pour || ui.held.kp) && !F.zeroed) {
        pouring = true;
        var before = sim.v;
        sim.pour(dt, F.rinsed || F.funnel ? 7 : 4).forEach(function (c) { if (MIS[c]) ui.mistake(c); });
        if (!F.rinsed) F.poured += Math.max(0, before - sim.v);
      }
      var r = sim.step(dt, F.zeroed);
      r.ev.forEach(function (c) { ui.mistake(c); });
      for (var i = 0; i < r.drops; i++) drops.push(0);
      streamT = r.out > 0 && Sim.mode(sim.cock) >= 2 ? .12 : Math.max(0, streamT - dt);
      if (!F.closed && !Sim.mode(sim.cock)) F.closed = true;
      if (!F.rinsed && F.poured >= 3 && sim.empty()) { F.rinsed = true; ui.ok('씻기를 마쳤어요. (1~2번 씻어요)'); }
      if (F.funnel && sim.v <= -0.3) F.filledOnce = true;
      if (F.filledOnce && !F.zeroed && r.out > 0 && sim.v > C.ZERO_TOL) ui.mistake('belowZero');
      if (F.zeroed && !F.ended && Sim.mode(sim.cock) === 3 && sim.added > sim.end * .7) ui.mistake('gush');
    }
    drops = drops.map(function (t) { return t + dt; }).filter(function (t) { return t < .35; });
    draw(dt, pouring);
  }

  function setView(dt, phase) {
    var V = { all: [0, -1280, 1542, 5080], top: [350, -1300, 1650, 1700], low: [450, 2050, 1450, 1900] }[phase];
    if (!view) view = V.slice();
    var k = Math.min(1, dt * 5);
    view = view.map(function (v, i) { return v + (V[i] - v) * k; });
    U.set(el.svg, 'viewBox', view.map(function (v) { return Math.round(v); }).join(' '));
  }

  function draw(dt, pouring) {
    var m = Sim.mode(sim.cock), n = ui.tab === 'read' ? { t: '' } : next(), v = sim.v, read = ui.tab === 'read';
    var lowStep = F.zeroed || (F.closed && !F.funnel && n.k === 'dial') || !F.closed || m > 0;
    setView(dt, read || F.done ? 'all' : F.funnel && !m ? 'top' : lowStep ? 'low' : 'all');
    // 관 속 액
    var low = BY + 3448, top = Math.min(low, yOf(v));
    U.set(el.liq, 'y', top.toFixed(1)); U.set(el.liq, 'height', Math.max(0, low - top).toFixed(1));
    var has = !sim.empty();
    U.set(el.tipLiq, 'opacity', has ? '1' : '0');
    U.set(el.tipLiq, 'clip-path', sim.bubble ? 'url(#pbAir)' : 'none');
    U.set(el.bub, 'opacity', has && sim.bubble && !read ? '1' : '0');
    U.set(el.men, 'd', has && v < 49.8 ? 'M' + (BX + 74) + ' ' + (yOf(v) - 6).toFixed(1) + ' Q' + CX + ' ' + (yOf(v) + 6).toFixed(1) + ' ' + (BX + 127) + ' ' + (yOf(v) - 6).toFixed(1) : '');
    // 코크 손잡이: 잠김 = 가로(관과 직각), 열림 = 세로
    U.set(el.handle, 'transform', 'rotate(' + sim.cock.toFixed(1) + ' ' + KNOB.x + ' ' + KNOB.y + ')');
    // 오른손은 코크를 다룰 때(돌리는 중 · 열려 있음 · 적정 중) 손잡이를 잡는다
    U.set(el.cockHand, 'style', !read && !F.funnel && (dialDrag || m > 0 || F.zeroed || !F.closed) ? '' : 'display:none');
    U.set(el.cockBack, 'style', !read && !F.funnel && (dialDrag || m > 0 || F.zeroed || !F.closed) ? '' : 'display:none');
    U.set(el.funnel, 'opacity', F.funnel ? '1' : '0');
    U.set(el.pour, 'd', pouring ? 'M' + CX + ' ' + (BY - 420) + ' V' + (F.funnel ? BY - 180 : BY + 20) : '');
    // 나가는 액
    var bottom = F.zeroed ? FL.y + 690 : 3640;
    U.set(el.stream, 'd', streamT > 0 ? 'M' + CX + ' ' + TIP + ' V' + bottom : '');
    U.set(el.stream, 'stroke-width', m === 3 ? '24' : '10');
    U.set(el.drops, 'd', drops.map(function (t) { var y = TIP + 20 + (bottom - TIP) * Math.pow(t / .35, 2); return 'M' + CX + ' ' + y.toFixed(0) + ' q-20 28 0 40 q20 -12 0 -40z'; }).join(''));
    // 받는 그릇
    U.set(el.beaker, 'style', F.zeroed || read ? 'display:none' : '');
    U.set(el.flask, 'style', F.zeroed ? '' : 'display:none');
    var wob = F.zeroed && sim.shake && !F.done ? Math.sin(performance.now() / 90) * 2.2 : 0;
    U.set(el.flask, 'transform', 'rotate(' + wob.toFixed(2) + ' ' + CX + ' ' + (FL.y + 60) + ')');
    U.set(el.shakeHand, 'style', sim.shake && F.zeroed ? '' : 'display:none');
    U.set(el.shakeBack, 'style', sim.shake && F.zeroed ? '' : 'display:none');
    var col = sim.color(), fill = flaskFill(col);
    U.set(el.fliq, 'fill', fill); U.set(el.vliq, 'fill', F.zeroed ? fill : 'none');
    // 흔들지 않으면 떨어진 자리에 색이 다르게 뭉친다
    var lag = F.zeroed ? Math.min(1, (sim.added - sim.mixed) / .4) : 0;
    var blot = col.phase === 'blue' ? '#eef4ff' : '#fff6c4';
    [el.blot, el.vblot].forEach(function (b) { U.set(b, 'opacity', (lag * .95).toFixed(2)); U.set(b, 'fill', blot); });
    U.text(el.fnote, !F.zeroed ? '0.00 확인 뒤에 받쳐요' : col.phase === 'clear' ? '무색' : col.phase === 'blue' ? (col.t < .45 ? '옅은 청색' : '청색') : col.phase === 'pale' ? '담황색' : '황갈색');
    U.set(el.vshake, 'opacity', sim.shake && F.zeroed ? '1' : '0');
    // 눈금 확대
    drawZoom();
    // 조작부
    var L = ['잠김', '한 방울씩', '천천히', '콸콸'][m];
    U.text(el.mode, '코크: ' + L);
    U.set(el.lever, 'transform', 'rotate(' + sim.cock.toFixed(1) + ' 60 60)');
    U.set(el.dialSvg, 'aria-valuenow', String(Math.round(sim.cock)));
    U.text(el.bFunnel, F.funnel ? '깔때기 빼기' : '깔때기 꽂기');
    el.bShake.setAttribute('aria-pressed', sim.shake);
    U.text(el.bShake, sim.shake ? '흔들기 멈춤' : '흔들기');
    U.text(el.bOk, F.zeroed ? '종말점! 적정 끝' : '0.00 맞춤 확인');
    el.readRow.hidden = !(read || (F.ended && !F.done));
    el.grid.classList.toggle('reading', !el.readRow.hidden);
    ['pour', 'funnel', 'starch', 'shake', 'ok', 'close'].forEach(function (k) { el.b[k].hidden = read || (F.ended && !F.done); });
    el.dial.hidden = read || (F.ended && !F.done);
    el.newq.hidden = !read;
    U.text(el.badge, read ? '눈금 읽기 ' + q.n + '번 · 맞힌 수 ' + q.right : F.zeroed ? '적정 중' : '뷰렛 준비');
    ui.eyeBtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-eye') === sim.eye); });
    // 안내
    var guide = ui.tab === 'guide';
    if (read) { if (!q.answered) ui.say('아랫면의 눈금을 읽어 적어요.\n0.1 칸 사이까지 어림해요.'); }
    else if (!F.done) ui.say(guide ? n.t : F.ended ? '끝 눈금을 읽어 적어요.' : '혼자 해 보세요.\n씻기부터 종말점, 눈금 읽기까지.');
    var k = guide && !F.done ? n.k : '';
    el.dial.classList.toggle('next', k === 'dial');
    ['pour', 'funnel', 'starch', 'shake', 'ok'].forEach(function (x) { el.b[x].classList.toggle('next', k === x); });
    el.readRow.classList.toggle('next', k === 'read');
    ui.views.querySelector('.pr-eye').classList.toggle('next', k === 'eye');
  }

  function drawZoom() {
    var v = sim.v, app = Sim.apparent(v, sim.eye), s = '';
    var has = !sim.empty() && v < 49.6;
    // 창 가운데 = 지금 액면. 1 mL = 130
    var c = has ? Math.round(v * 2) / 2 : 0;
    function y(val) { return 150 + (val - c) * 130; }
    for (var i = Math.ceil((c - 1.3) * 10); i <= (c + 1.3) * 10; i++) {
      var val = i / 10; if (val < 0 || val > 50) continue;
      var whole = i % 10 === 0, half = i % 5 === 0, yy = y(val).toFixed(1);
      s += 'M' + (whole ? 62 : half ? 80 : 96) + ' ' + yy + 'H116';
    }
    U.set(el.ticks, 'd', s);
    var nums = '';
    for (var k = Math.ceil(c - 1.1); k <= c + 1.1; k++) if (k >= 0 && k <= 50) nums += '<text x="54" y="' + (y(k) + 7).toFixed(1) + '" text-anchor="end" style="font-size:21px;font-weight:800;fill:#34374e">' + k + '</text>';
    if (el.nums.__h !== nums) { el.nums.__h = nums; el.nums.innerHTML = nums; }
    var my = y(app);
    U.set(el.zmen, 'd', has ? 'M62 ' + (my - 14).toFixed(1) + ' Q105 ' + (my + 14).toFixed(1) + ' 148 ' + (my - 14).toFixed(1) + ' V310 H62 Z' : '');
    var ey = my - sim.eye * 90;
    ey = Math.max(16, Math.min(284, ey));
    U.set(el.eye, 'transform', 'translate(196 ' + ey.toFixed(1) + ')');
    U.set(el.sight, 'd', has ? 'M182 ' + ey.toFixed(1) + ' L105 ' + my.toFixed(1) : '');
    U.text(el.znote, has ? '' : sim.empty() ? '뷰렛이 비어 있어요' : '눈금 아래예요');
  }

  // ───────────────────────────── 화면 만들기
  function img(id, x, y, w, h, extra) { return '<image href="' + DIR + id + '.png" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ' + (extra || '') + '/>'; }
  var FLIQ = 'M40 560 L10 680 Q10 752 217 764 Q425 752 425 680 L395 560 Q217 586 40 560 Z';

  function stageSVG() {
    var ev = function (clip, extra) { return img('EV01', 0, 0, 1542, 4000, 'clip-path="url(#' + clip + ')" ' + (extra || '')); };
    var R = function (x, y, w, h) { return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z'; };
    var s = '<svg viewBox="0 -1280 1542 5080" preserveAspectRatio="xMidYMid meet" role="img" aria-label="뷰렛과 스탠드"><defs>' +
      // 스탠드: 그림 속 짧은 뷰렛 자리를 뺀다
      '<clipPath id="pbStand"><path clip-rule="evenodd" d="M0 0H1542V4000H0Z' + R(1080, 0, 230, 1170) + R(1134, 1170, 118, 660) + R(1080, 1830, 230, 660) + R(960, 2490, 460, 730) + '"/></clipPath>' +
      // 집게 손가락 두 쪽은 가는 관에 닿게 안으로 조금 당겨 다시 그린다
      '<clipPath id="pbJawL"><path d="' + R(1080, 1172, 70, 146) + R(1080, 1682, 70, 146) + '"/></clipPath>' +
      '<clipPath id="pbJawR"><path d="' + R(1240, 1172, 130, 146) + R(1240, 1682, 130, 146) + '"/></clipPath>' +
      '<clipPath id="pbBur"><path clip-rule="evenodd" d="M0 0H201V3750H0Z' + R(0, 3330, 66, 62) + R(135, 3330, 66, 62) + '"/></clipPath>' +
      '<clipPath id="pbAir"><rect x="0" y="' + (BY + 3560) + '" width="3000" height="300"/></clipPath>' +
      // 소매 끝의 직선 잘림은 흐리게
      '<linearGradient id="pbG23" gradientUnits="userSpaceOnUse" x1="772" y1="1080" x2="542" y2="860"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>' +
      '<mask id="pbM23" maskUnits="userSpaceOnUse" x="0" y="0" width="802" height="1086"><rect width="802" height="1086" fill="url(#pbG23)"/></mask>' +
      '<linearGradient id="pbG24" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="204" y2="0"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>' +
      '<mask id="pbM24" maskUnits="userSpaceOnUse" x="0" y="0" width="884" height="917"><rect width="884" height="917" fill="url(#pbG24)"/></mask></defs>' +
      ev('pbStand') + '<g transform="translate(14 0)">' + ev('pbJawL') + '</g><g transform="translate(-14 0)">' + ev('pbJawR') + '</g>' +
      // 코크 손의 뒤 층(손바닥·손가락): 뷰렛과 손잡이 뒤, 앞 층과 함께 보이고 숨김
      '<g id="pbCockBack" style="display:none;pointer-events:none"><g transform="translate(' + (BX - 55) + ' ' + (BY + 3004) + ')">' + img('HD52', 0, 0, 802, 1086, 'mask="url(#pbM23)"') + '</g></g>' +
      '<g transform="translate(' + BX + ' ' + BY + ')">' + img('EV09', 0, 0, 201, 3750, 'clip-path="url(#pbBur)"') + '</g>';
    // 액(눈금이 비치게 곱하기)
    s += '<g fill="' + THIO + '" opacity=".75" style="mix-blend-mode:multiply"><rect id="pbLiq" x="' + (BX + 73) + '" y="' + Y0 + '" width="55" height="0"/>' +
      '<g id="pbTip"><path d="M' + (BX + 87) + ' ' + (BY + 3450) + 'h27v110l-11 170h-5l-11-170z"/></g></g>' +
      '<path id="pbMen" d="" fill="none" stroke="#2f6f9f" stroke-width="4"/>' +
      '<g id="pbBub"><ellipse cx="' + CX + '" cy="' + (BY + 3505) + '" rx="12" ry="48" fill="#fff" stroke="#c0505a" stroke-width="6"/></g>' +
      // 돌아가는 손잡이
      '<g id="pbHandle"><rect x="' + (CX - 100) + '" y="' + (KNOB.y - 24) + '" width="200" height="48" rx="14" fill="#6e76c8" stroke="#2c2f6e" stroke-width="5"/></g>';
    s += '<g id="pbFunnel" transform="translate(1005 ' + (BY - 445) + ')">' + img('EV05', 0, 0, 375, 514) + '</g>' +
      '<path id="pbPour" d="" stroke="' + THIO + '" stroke-width="22" stroke-linecap="round" fill="none"/>' +
      '<path id="pbStream" d="" stroke="' + THIO + '" stroke-linecap="round" fill="none"/>' +
      '<path id="pbDrops" d="" fill="' + THIO + '" stroke="#2f6f9f" stroke-width="4"/>' +
      '<g id="pbBeaker">' + img('AP07', 988, 3230, 410, 475) + '<text x="1193" y="3800" text-anchor="middle" style="font-size:64px;font-weight:700;fill:#666a85">비커</text></g>' +
      '<g id="pbFlask"><g transform="translate(' + FL.x + ' ' + FL.y + ')">' +
      '<g id="pbShakeBack" transform="translate(-506 36)" style="display:none">' + img('HD54', 0, 0, 884, 917, 'mask="url(#pbM24)"') + '</g>' + img('EV03', 0, 0, 435, 780) +
      '<g style="mix-blend-mode:multiply"><path id="pbFliq" d="' + FLIQ + '" fill="#be701a" opacity=".86"/></g><ellipse id="pbBlot" cx="217" cy="610" rx="95" ry="55" opacity="0"/>' +
      '<g id="pbShakeHand" transform="translate(-506 36)" style="display:none">' + img('HD55', 0, 0, 884, 917) + '</g></g></g>' +
      '<g id="pbCockHand" style="pointer-events:none"><g transform="translate(' + (BX - 55) + ' ' + (BY + 3004) + ')">' + img('HD53', 0, 0, 802, 1086) + '</g></g>';
    return s + '</svg>';
  }
  function zoomSVG() {
    return '<svg viewBox="0 0 220 300" role="img" aria-label="뷰렛 눈금 확대"><defs><clipPath id="pbZc"><rect x="62" y="0" width="86" height="300"/></clipPath></defs>' +
      '<rect x="62" y="0" width="86" height="300" fill="#f4f5fd"/>' +
      '<g clip-path="url(#pbZc)"><path id="pbZmen" d="" fill="' + THIO + '" fill-opacity=".7" stroke="#2f6f9f" stroke-width="2.5"/></g>' +
      '<path id="pbTicks" d="" stroke="#2c2f6e" stroke-width="1.6"/><g id="pbNums"></g>' +
      '<path d="M62 0 V300 M148 0 V300" stroke="#8f97cf" stroke-width="4"/>' +
      '<path id="pbSight" d="" stroke="#4f57a8" stroke-width="2" stroke-dasharray="6 5" fill="none"/>' +
      '<g id="pbEye"><ellipse rx="17" ry="11" fill="#fff" stroke="#34374e" stroke-width="2.5"/><circle cx="-4" r="6" fill="#4f57a8"/></g>' +
      '<text id="pbZnote" x="105" y="34" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#666a85"></text></svg>';
  }
  function flaskSVG() {
    return '<svg viewBox="-20 -20 475 890" role="img" aria-label="삼각플라스크 색">' + img('EV03', 0, 0, 435, 780) +
      '<g style="mix-blend-mode:multiply"><path id="pbVliq" d="' + FLIQ + '" fill="none" opacity=".86"/></g><ellipse id="pbVblot" cx="217" cy="615" rx="95" ry="55" opacity="0"/>' +
      '<path id="pbVshake" d="M20 250 q-30 60 0 120 M415 250 q30 60 0 120" stroke="#4f57a8" stroke-width="10" fill="none" stroke-linecap="round" opacity="0"/>' +
      '<text id="pbFnote" x="217" y="845" text-anchor="middle" style="font-size:48px;font-weight:800;fill:#34374e"></text></svg>';
  }
  function dialSVG() {
    var t = '';
    [[0, '잠김'], [25, '1'], [53, '2'], [80, '3']].forEach(function (d) {
      var a = d[0] * Math.PI / 180;
      t += '<text x="' + (60 + (d[0] ? 49 : 51) * Math.cos(a)).toFixed(1) + '" y="' + (60 + 49 * Math.sin(a) + 4).toFixed(1) + '" text-anchor="middle" style="font-size:12px;font-weight:800;fill:#666a85">' + d[1] + '</text>';
    });
    return '<svg viewBox="0 0 126 122" role="slider" tabindex="0" aria-label="코크 돌리기" aria-valuemin="0" aria-valuemax="90">' +
      '<circle cx="60" cy="60" r="40" fill="#eef0fb" stroke="#c9cdec" stroke-width="3"/>' + t +
      '<g id="pbLever"><rect x="22" y="51" width="76" height="18" rx="9" fill="#6e76c8" stroke="#2c2f6e" stroke-width="2.5"/><circle cx="90" cy="60" r="5" fill="#ffcf4d"/></g>' +
      '<circle cx="60" cy="60" r="8" fill="#fff" stroke="#2c2f6e" stroke-width="2.5"/></svg>';
  }

  function setCock(a) { sim.cock = Math.max(0, Math.min(90, a)); ui.holdUntil = Math.min(ui.holdUntil, performance.now() + 900); }

  function build() {
    ui = U.make({
      name: 'burette', tabs: [{ id: 'guide', t: '따라 하기' }, { id: 'alone', t: '혼자 해 보기' }, { id: 'read', t: '눈금 읽기' }], mistakes: MIS,
      onTab: function () { ui.reset(); fresh(); }, loop: loop
    });
    ui.stage.innerHTML = stageSVG() + '<span class="pr-badge"></span>';
    ui.views.innerHTML =
      '<div class="pr-view"><h3>눈금 · 눈높이</h3><div class="pr-fig">' + zoomSVG() + '</div><div class="pr-eye">' +
      '<button type="button" data-eye="1">위에서</button><button type="button" data-eye="0">수평</button><button type="button" data-eye="-1">아래서</button></div></div>' +
      '<div class="pr-view"><h3>플라스크 색</h3><div class="pr-fig">' + flaskSVG() + '</div></div>';
    ui.ctl.innerHTML = '<div class="pr-dial">' + dialSVG() + '<b></b></div>' +
      '<div class="pr-grid">' +
      '<button type="button" class="pr-btn" data-k="pour" data-hold>붓기<small>길게 · 티오황산</small></button>' +
      '<button type="button" class="pr-btn" data-k="funnel">깔때기 꽂기</button>' +
      '<button type="button" class="pr-btn" data-k="close">코크 잠그기</button>' +
      '<button type="button" class="pr-btn" data-k="starch">전분 1 mL</button>' +
      '<button type="button" class="pr-btn" data-k="shake" aria-pressed="false">흔들기</button>' +
      '<button type="button" class="pr-btn pri" data-k="ok">0.00 맞춤 확인</button>' +
      '<div class="pr-read" hidden><input type="text" inputmode="decimal" aria-label="읽은 눈금" placeholder="예: 5.25" autocomplete="off"><span>mL</span><button type="button" class="pr-btn pri" data-k="read">확인</button></div>' +
      '<button type="button" class="pr-btn" data-k="newq" hidden style="grid-column:1/-1">새 문제</button></div>';
    var $ = function (s) { return ui.root.querySelector(s); };
    el = {
      svg: ui.stage.querySelector('svg'), badge: ui.stage.querySelector('.pr-badge'), liq: $('#pbLiq'), tipLiq: $('#pbTip'), bub: $('#pbBub'), men: $('#pbMen'),
      handle: $('#pbHandle'), cockHand: $('#pbCockHand'), cockBack: $('#pbCockBack'), shakeHand: $('#pbShakeHand'), shakeBack: $('#pbShakeBack'), funnel: $('#pbFunnel'), pour: $('#pbPour'), stream: $('#pbStream'), drops: $('#pbDrops'),
      beaker: $('#pbBeaker'), flask: $('#pbFlask'), fliq: $('#pbFliq'), blot: $('#pbBlot'), vliq: $('#pbVliq'), vblot: $('#pbVblot'), vshake: $('#pbVshake'), fnote: $('#pbFnote'),
      ticks: $('#pbTicks'), nums: $('#pbNums'), zmen: $('#pbZmen'), eye: $('#pbEye'), sight: $('#pbSight'), znote: $('#pbZnote'),
      dial: $('.pr-dial'), dialSvg: $('.pr-dial svg'), lever: $('#pbLever'), mode: $('.pr-dial b'), grid: $('.pr-grid'), readRow: $('.pr-read'), input: $('.pr-read input'), b: {}
    };
    ['pour', 'funnel', 'close', 'starch', 'shake', 'ok', 'read', 'newq'].forEach(function (k) { el.b[k] = $('[data-k="' + k + '"]'); });
    el.bFunnel = el.b.funnel; el.bShake = el.b.shake; el.bOk = el.b.ok; el.newq = el.b.newq;
    ui.hold(el.b.pour, 'pour', pourDown);
    el.b.funnel.onclick = funnelClick;
    el.b.close.onclick = function () { setCock(0); };
    el.b.starch.onclick = starchClick;
    el.b.shake.onclick = function () { sim.shake = !sim.shake; };
    el.b.ok.onclick = okClick;
    el.b.read.onclick = readClick;
    el.b.newq.onclick = quiz;
    el.input.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') readClick(); });
    ui.eyeBtns = Array.prototype.slice.call(ui.views.querySelectorAll('[data-eye]'));
    ui.eyeBtns.forEach(function (b) { b.addEventListener('click', function () { sim.eye = +b.getAttribute('data-eye'); }); });
    // 코크: 돌린 만큼 열리고, 손을 떼도 그 각도에 남는다
    var d = el.dialSvg, last = 0;
    function ang(e) { var r = d.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; }
    d.addEventListener('pointerdown', function (e) { e.preventDefault(); try { d.setPointerCapture(e.pointerId); } catch (x) {} dialDrag = true; last = ang(e); ui.active = {}; });
    d.addEventListener('pointermove', function (e) {
      if (!dialDrag) return;
      var a = ang(e), dd = a - last; if (dd > 180) dd -= 360; if (dd < -180) dd += 360;
      last = a; setCock(sim.cock + dd);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { d.addEventListener(t, function () { dialDrag = false; }); });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setCock(sim.cock + 7); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setCock(sim.cock - 7); }
    });
    ui.stat();
    ui.start();
  }

  MG.scene({
    id: 'prac_burette',
    docTitle: '뷰렛 연습 · 환경기능사 실기',
    brand: '손 연습 · 뷰렛',
    label: '뷰렛 연습',
    defs: '', svg: '',
    cams: { wide: [60, 140, 1540, 800] },
    home: 'wide',
    title: { x: -2000, y: -2000, h: '', sub: '' },
    done: { label: ' ', sub: function () { return ''; }, say: function () { return ui ? ui.msgText : ''; } },
    steps: [],
    mount: build,
    fresh: function () { fresh(); },
    render: function () {},
    inspect: function () {
      return sim ? { v: sim.v, cock: sim.cock, bubble: sim.bubble, added: sim.added, mixed: sim.mixed, end: sim.end, starch: sim.starch, shake: sim.shake, eye: sim.eye, flags: F, errs: ui.errs, tab: ui.tab, color: sim.color().phase } : {};
    }
  });
  window.MGPrac = window.MGPrac || [];
  window.MGPrac.push({ id: 'prac_burette', t: '뷰렛 연습', s: '씻기 · 채우기 · 적정 · 읽기' });
})(window.MG);
