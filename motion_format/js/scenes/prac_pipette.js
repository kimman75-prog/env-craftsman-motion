/* 손 연습 1 — 피펫 + 필러(A·S·E·끝방울). 계산은 js/practice/pipette_engine.js, 여기는 그림·조작·안내만.
 *  그림은 공용 창고 사본(img/lab/, 5 px/mm): AP05 필러 · AP18 홀피펫 1 mL · EV06 시약병 · EV02 BOD병 · HD01~HD05 손(손만 따로 층).
 *  자리표(단위 = 그림 px): 조립 원점 = 필러 그림 왼쪽 위. 피펫 가운데 x 174 · 끝 y 2075 · 표선 y 950 · A(174,53) S(174,355) E(117,422) 끝 작은 공(40,418).
 *  BOD병 입구 안으로 끝을 넣지 않는 것은 ②시약 넣기 장면(reagent.js)의 규칙을 따른다. */
(function (MG) {
  'use strict';
  var Sim = window.LabEngine.Pipette, C = Sim.C;
  var DIR = 'img/lab/';
  var TIPX = 174, TIPY = 2075, MARKY = 950;
  var RACK = { x: 790, y: -110 };
  // 그릇: 가운데 x · 입구 y · 입구 안 반폭 · 바깥 반폭 · 액면 y · 끝이 닿는 바닥 y (바닥 = 0)
  var BOT = { cx: 260, mouth: -955, inner: 52, outer: 215, surf: -650, bottom: -80 };
  var BOD = { cx: 1500, mouth: -690, inner: 42, outer: 185, surf: -465, bottom: -60 };

  var MIS = {
    noAir: { g: '공기 빼기', m: '공기를 먼저 빼야 해요.\nA를 길게 눌러 고무구를 납작하게.' },
    noAirDry: { g: '공기 빼기', m: '공기를 먼저 빼야 해요.\nA를 길게 눌러 고무구를 납작하게.' },
    dryS: { g: '액 속에서 빨기', m: '끝이 액 밖이라 공기가 들어가요.\n끝을 시약 속에 담그고 S.' },
    overflow: { g: '필러에 안 들이기', m: '액이 필러 안까지 올라갔어요.\n필러가 상해요. 「처음부터」를 눌러요.' },
    markOff: { g: '표선 맞추기', m: '표선에 맞지 않은 채 옮겼어요.\n메니스커스 아랫면을 표선에 맞춰요.' },
    eyeOff: { g: '눈높이', m: '눈높이가 어긋난 채 맞췄어요.\n눈금과 같은 높이에서 봐요.' },
    inside: { g: '입구 밖에서 내보내기', m: 'BOD병 입구 안으로 넣지 않아요.\n입구 바로 위에서 내보내요.' },
    spill: { g: '흘리지 않기', m: '병 밖으로 흘렸어요.\nBOD병 입구 바로 위에서 눌러요.' },
    backToSupply: { g: '시약 되돌리지 않기', m: '시약병 위에서 다 내리면 액이 돌아가요.\n표선까지만 맞춰요.' },
    blowEarly: { g: '끝방울 순서', m: '아직 액이 남았어요.\nE로 다 내보낸 다음에 눌러요.' },
    dropLeft: { g: '끝방울', m: '끝에 방울이 남았어요.\n옆관 끝 작은 공을 눌러요.' },
    underMark: { g: '표선 맞추기', m: '표선 아래로 내려갔어요.\nS로 다시 올려 맞춰요.' }
  };

  function img(id, x, y, w, ht, extra) {
    return '<image href="' + DIR + id + '.png" x="' + x + '" y="' + y + '" width="' + w + '" height="' + ht + '" ' + (extra || '') + '/>';
  }
  var HAND = {   // 손 층: 그림 크기와 조립 그림에 놓는 자리(assets.json anchor)
    A: { id: 'HD01', w: 1651, h: 2261, dx: -689, dy: 93 - 290, clip: true },
    S: { id: 'HD02', w: 828, h: 2390, dx: -56, dy: -1 },
    E: { id: 'HD03', w: 956, h: 2375, dx: -85, dy: -16 },
    B: { id: 'HD04', w: 938, h: 2295, dx: -63, dy: -2 },
    H: { id: 'HD05', w: 972, h: 2407, dx: -64, dy: -8 }
  };
  var LIQ = '#ef9fbc';
  /** 양(mL) → 피펫 안 액면 y(피펫 그림 좌표 0~1500). 배 부분은 천천히, 줄기는 빨리 오른다 */
  function levelY(v) {
    var P = [[0, 1496], [0.12, 725], [0.88, 525], [C.MARK, 375], [C.TOP, 0]];
    for (var i = 1; i < P.length; i++) if (v <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
    return 0;
  }
  /** 피펫 + 액 + 필러 + 손 한 덩어리(조립 좌표). p = id 앞머리 */
  function rig(p) {
    var bulbClip = '<clipPath id="' + p + 'cb"><rect x="0" y="92" width="290" height="170"/></clipPath>' +
      '<clipPath id="' + p + 'cn"><path d="M0 0H290V92H0ZM0 262H290V660H0Z"/></clipPath>' +
      '<clipPath id="' + p + 'cl"><path d="M164 575 H184 V1100 L189 1130 V1275 L184 1300 V1960 L177 2072 H171 L164 1960 V1300 L159 1275 V1130 L164 1100 Z"/></clipPath>' +
      // HD01 은 오른손(A를 집는 손)만 쓴다. 왼손 부분은 그림이 어긋나 있어 가린다
      '<clipPath id="' + p + 'cr"><path d="M780 0H1651V1400H1210L1080 600V445H900L816 330V190H780Z"/></clipPath>';
    var s = '<defs>' + bulbClip + '</defs>' + img('AP18', 157, 575, 35, 1500) +
      '<g clip-path="url(#' + p + 'cl)"><rect class="liq" x="150" y="2072" width="50" height="0" fill="' + LIQ + '" opacity=".85"/></g>' +
      '<path d="M157 ' + MARKY + ' H192" stroke="#d64545" stroke-width="5"/>' +
      '<path class="drop" d="M174 2072 q-13 22 0 30 q13 -8 0 -30z" fill="' + LIQ + '" stroke="#c96a8c" stroke-width="2" opacity="0"/>' +
      img('AP05', 0, 0, 272, 650, 'clip-path="url(#' + p + 'cn)"') +
      '<g class="bulb">' + img('AP05', 0, 0, 272, 650, 'clip-path="url(#' + p + 'cb)"') + '</g>';
    Object.keys(HAND).forEach(function (k) {
      var H = HAND[k];
      s += '<g class="hd hd-' + k + '" transform="translate(' + H.dx + ' ' + H.dy + ')" style="display:none">' +
        img(H.id, 0, 0, H.w, H.h, H.clip ? 'clip-path="url(#' + p + 'cr)"' : '') + '</g>';
    });
    // 손가락이 A 를 가리므로 밖에 이름표를 둔다
    s += '<g class="sqz" opacity="0"><path d="M40 -20 L170 50" stroke="#4f57a8" stroke-width="7"/><circle cx="30" cy="-26" r="40" fill="#fff" stroke="#4f57a8" stroke-width="7"/>' +
      '<text x="30" y="-9" text-anchor="middle" style="font-size:50px;font-weight:800;fill:#34374e">A</text></g>';
    s += '<g class="sqz2" opacity="0" stroke="#4f57a8" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M5 176 H60 M40 156 L62 176 L40 196"/><path d="M343 176 H288 M308 156 L286 176 L308 196"/></g>';
    return s;
  }
  function parts(g) {
    var o = { g: g, liq: g.querySelector('.liq'), drop: g.querySelector('.drop'), bulb: g.querySelector('.bulb'), sqz: g.querySelector('.sqz'), sqz2: g.querySelector('.sqz2'), hd: {} };
    Object.keys(HAND).forEach(function (k) { o.hd[k] = g.querySelector('.hd-' + k); });
    return o;
  }

  // ───────────────────────────── 상태
  var U = window.PracUI, ui, sim, tip, el = {}, flags, pose = 'H', drag = null, view;

  function fresh() {
    sim = new Sim({ eye: Math.random() < .5 ? 1 : -1 });
    tip = { x: RACK.x, y: RACK.y };
    flags = { air: false, adjusted: false, moved: false, done: false };
    pose = 'H'; drag = null;
  }

  function where() {
    var x = tip.x, y = tip.y;
    if (Math.abs(x - BOT.cx) <= BOT.inner + 8) {
      if (y > BOT.surf + 10) return 'supply';
      if (y > BOT.mouth - 300) return 'supplyAir';
    }
    if (Math.abs(x - BOD.cx) <= 75) {
      if (y > BOD.mouth + 6 && Math.abs(x - BOD.cx) <= BOD.inner + 8) return 'targetInside';
      if (y <= BOD.mouth + 6 && y > BOD.mouth - 300) return 'target';
    }
    if (Math.abs(x - RACK.x) < 90 && y > -350) return 'rack';
    return 'air';
  }
  var WHERE = { supply: '끝: 시약 속', supplyAir: '끝: 시약병 위 공중', target: '끝: BOD병 입구 위', targetInside: '끝: BOD병 안(넣으면 안 돼요)', rack: '끝: 피펫꽂이', air: '끝: 공중' };

  /** 끝을 (x, y)로 — 병 벽과 입구를 뚫지 않게 */
  function moveTip(x, y) {
    x = Math.max(60, Math.min(1700, x));
    y = Math.max(-1420, Math.min(-40, y));
    [BOT, BOD].forEach(function (V) {
      var inNeck = tip.y > V.mouth && Math.abs(tip.x - V.cx) <= V.inner;
      if (inNeck) {                                  // 병 안: 곧게 빼야 옆으로 간다
        if (y > V.mouth - 10) x = Math.max(V.cx - 34, Math.min(V.cx + 34, x));
        y = Math.min(y, V.bottom);
      } else if (y > V.mouth - 6 && Math.abs(x - V.cx) < V.outer) {
        if (Math.abs(x - V.cx) <= V.inner + 30 && tip.y <= V.mouth + 2) x = Math.max(V.cx - 30, Math.min(V.cx + 30, x));
        else y = V.mouth - 6;
      }
    });
    tip.x = x; tip.y = y;
  }

  /** 상태에 맞는 다음 할 일 */
  function next() {
    var w = sim.where;
    if (sim.overflowed) return { t: '필러에 액이 들어갔어요.\n「처음부터」를 눌러요.' };
    if (flags.done) return { t: '' };
    if (sim.delivered > .02 && sim.level === 0 && !sim.drop) return { t: '다 넣었어요.\n피펫을 가운데 꽂이에 끌어다 놓아요.', k: 'drag' };
    if (sim.delivered > .02 && sim.level === 0 && sim.drop) {
      return w === 'target' ? { t: '끝에 한 방울 남았어요.\n옆관 끝 작은 공(끝방울)을 눌러요.', k: 'blow' } : { t: '끝을 BOD병 입구 위에 대고\n끝방울을 내보내요.', k: 'drag' };
    }
    if (flags.adjusted && sim.level > 0) {
      return w === 'target' ? { t: 'E를 길게 눌러\n액을 끝까지 내보내요.', k: 'e' } : { t: '피펫을 끌어\nBOD병 입구 바로 위에 대요.', k: 'drag' };
    }
    if (sim.filled) {
      if (sim.level < C.MARK - C.TOL) return { t: '표선 아래로 내려갔어요.\n끝을 담그고 S로 다시 올려요.', k: w === 'supply' ? 's' : 'drag' };
      if (sim.eye !== 0) return { t: '눈을 표선과 같은 높이로.\n「눈금」 창에서 「수평」을 눌러요.', k: 'eye' };
      if (!sim.atMark()) return { t: 'E를 살짝살짝 눌러\n아랫면을 표선(1 mL)에 맞춰요.', k: 'e' };
    }
    if (sim.sq < .9 && sim.level === 0 && !flags.air) return { t: 'A를 길게 눌러\n고무구의 공기를 빼요.', k: 'a' };
    if (w !== 'supply') return { t: '피펫을 끌어\n끝을 왼쪽 시약병 속에 담가요.', k: 'drag' };
    if (sim.sq <= .02) return { t: '고무구가 다 부풀었어요.\nA로 다시 공기를 빼요.', k: 'a' };
    return { t: 'S를 길게 눌러\n표선보다 조금 위까지 올려요.', k: 's' };
  }

  function act(code) { if (MIS[code]) ui.mistake(code); }

  /** 끝이 새 자리로 갈 때의 검사 */
  function entered(w, before) {
    if (w === 'targetInside') act('inside');
    if (before === 'supply' || before === 'supplyAir') {
      if (w !== 'supply' && w !== 'supplyAir' && sim.level > 0) {
        if (!sim.atMark()) act('markOff');
        if (sim.eye !== 0) act('eyeOff');
        if (sim.atMark() && sim.eye === 0) { if (!flags.adjusted) ui.ok('표선을 잘 맞췄어요.'); flags.adjusted = true; }
        if (!flags.moved) { flags.moved = true; flags.firstMark = sim.atMark(); flags.firstEye = sim.eye === 0; flags.firstLevel = sim.level; }
      }
    }
    if (w === 'rack' && before !== 'rack') {
      if (sim.delivered > .02 && sim.level === 0 && !sim.drop) finish();
      else if (sim.delivered > .02 && sim.drop) act('dropLeft');
    }
  }

  function finish() {
    if (flags.done) return;
    flags.done = true;
    var e = ui.errs;
    function row(g, codes, good, badText) {
      var bad = codes.filter(function (c) { return e[c]; });
      return { g: g, ok: !bad.length, t: bad.length ? (badText || MIS[bad[0]].m.replace('\n', ' ')) : good };
    }
    var amount = sim.delivered, amountOk = Math.abs(amount - C.MARK) <= C.TOL + .005;
    var rows = [
      row('공기 빼기', ['noAir', 'noAirDry'], 'A로 공기를 먼저 뺐어요.'),
      row('액 속에서 빨기', ['dryS'], '끝을 담근 채 S를 눌렀어요.'),
      row('표선 맞추기', ['markOff', 'underMark'], '아랫면을 표선에 맞췄어요.'),
      row('눈높이', ['eyeOff'], '수평으로 보고 맞췄어요.'),
      row('내보내는 자리', ['inside', 'spill', 'backToSupply'], '입구 바로 위에서 내보냈어요.'),
      row('끝방울', ['dropLeft', 'blowEarly'], '끝방울까지 내보냈어요.'),
      { g: '넣은 양', ok: amountOk, t: amount.toFixed(2) + ' mL (목표 1.00 mL)' }
    ];
    ui.say('연습이 끝났어요.', 'ok', 2000);
    ui.summary('피펫 연습 결과', rows, '넣은 양은 연습용 계산 값이에요(실험값 아님). 표선은 ±' + C.TOL.toFixed(2) + ' mL 안이면 맞춘 것으로 봤어요. 시험 배점이 아니에요.');
  }

  // ───────────────────────────── 매 프레임
  function loop(dt) {
    var H = ui.held, w = where(), before = sim.where;
    if (w !== before) { sim.where = w; entered(w, before); }
    if (!flags.done && !ui.summaryShown()) {
      var down = { a: H.a || H.ka, s: H.s || H.ks, e: H.e || H.ke };
      var ev = sim.step(dt, down, w);
      ev.forEach(function (c) {
        if (c === 'emptied') { ui.holdUntil = 0; } else act(c);
      });
      if (down.e && sim.filled && !flags.adjusted && (w === 'supply' || w === 'supplyAir') && sim.level < C.MARK - C.TOL) act('underMark');
      if (down.s) { flags.adjusted = false; }
      if (down.a && sim.sq >= .95) flags.air = true;
      pose = down.a ? 'A' : down.s ? 'S' : down.e ? 'E' : H.blow || H.kb ? 'B' : 'H';
    }
    draw();
  }

  function paint(P) {
    var y = levelY(sim.level) + 575;
    U.set(P.liq, 'y', y.toFixed(1)); U.set(P.liq, 'height', Math.max(0, 2075 - y).toFixed(1));
    U.set(P.drop, 'opacity', sim.drop && sim.level === 0 ? '1' : '0');
    var k = 1 - .32 * sim.sq;
    U.set(P.bulb, 'transform', 'translate(' + (174 * (1 - k)).toFixed(1) + ' 0) scale(' + k.toFixed(3) + ' 1)');
    U.set(P.sqz, 'opacity', pose === 'A' ? '1' : '0');
    U.set(P.sqz2, 'opacity', pose === 'A' ? '1' : '0');
    Object.keys(HAND).forEach(function (n) { U.set(P.hd[n], 'style', n === pose ? '' : 'display:none'); });
  }

  var viewTop = -2400;
  function draw() {
    var w = sim.where, n = next();
    // 피펫이 올라가면 화면을 넓혀 필러까지 보이게
    var want = Math.min(-2400, tip.y - TIPY - 60);
    viewTop += (want - viewTop) * .15;
    U.set(el.svg, 'viewBox', '0 ' + Math.round(viewTop) + ' 1750 ' + Math.round(100 - viewTop));
    U.set(el.rig, 'transform', 'translate(' + (tip.x - TIPX).toFixed(1) + ' ' + (tip.y - TIPY).toFixed(1) + ')');
    paint(el.P); paint(el.H);
    U.set(el.handView, 'viewBox', pose === 'A' ? '-30 -200 530 780' : '-60 -10 500 750');
    U.text(el.badge, WHERE[w]);
    el.badge.style.color = w === 'targetInside' ? 'var(--bad)' : '';
    var pouring = ui.held.e || ui.held.ke || ui.held.kb || ui.held.blow;
    U.set(el.stream, 'd', pouring && (sim.level > 0) && w !== 'supply' ? 'M' + tip.x + ' ' + (tip.y + 6) + ' v' + 70 : '');
    // 눈금 창: 표선 고정, 아랫면이 오르내린다(1 mL = 520). 눈높이가 어긋나면 어긋나 보인다
    var app = Sim.apparent(sim.level, sim.eye), my = 150 - (app - C.MARK) * 520;
    var yy = Math.max(-40, Math.min(330, my));
    U.set(el.men, 'd', 'M62 ' + (yy - 13).toFixed(1) + ' Q100 ' + (yy + 13).toFixed(1) + ' 138 ' + (yy - 13).toFixed(1) + ' V330 H62 Z');
    U.set(el.men, 'opacity', sim.level > 0 ? '.85' : '0');
    U.text(el.zoomNote, sim.level <= 0 ? '피펫이 비어 있어요' : my > 300 ? '액면은 표선보다 한참 아래' : my < 0 ? '액면은 표선보다 위' : '');
    var ey = 150 - sim.eye * 95;
    U.set(el.eye, 'transform', 'translate(196 ' + ey + ')');
    U.set(el.sight, 'd', 'M182 ' + ey + ' L100 150 L40 ' + (150 + sim.eye * 70));
    ui.eyeBtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-eye') === sim.eye); });
    // 안내
    var guide = ui.tab === 'guide';
    if (!flags.done && !ui.summaryShown()) ui.say(guide ? n.t : sim.overflowed ? n.t : '혼자 해 보세요.\n1 mL를 덜어 BOD병에 넣고 꽂이에 꽂아요.');
    var k = guide && !flags.done ? n.k : '';
    ['a', 's', 'e', 'blow'].forEach(function (x) {
      el.btn[x].classList.toggle('next', k === x);
      U.set(el.ring[x], 'class', 'ring' + (k === x ? ' next' : ''));
      U.set(el.ring[x], 'opacity', (ui.held[x] || ui.held['k' + x[0]] || k === x) ? '1' : '0');
    });
    ui.views.querySelector('.pr-eye').classList.toggle('next', k === 'eye');
    ui.stage.classList.toggle('next', k === 'drag');
  }

  // ───────────────────────────── 화면 만들기
  function cap(x, y, t, sub) {
    return '<rect x="' + (x - 120) + '" y="' + y + '" width="240" height="' + (sub ? 160 : 100) + '" rx="22" fill="#fff" stroke="#c9cdec" stroke-width="4"/>' +
      '<text x="' + x + '" y="' + (y + 68) + '" text-anchor="middle" style="font-size:56px;font-weight:800;fill:#34374e">' + t + '</text>' +
      (sub ? '<text x="' + x + '" y="' + (y + 130) + '" text-anchor="middle" style="font-size:44px;font-weight:700;fill:#666a85">' + sub + '</text>' : '');
  }
  function stageSVG() {
    var bx = BOT.cx - 215, dx = BOD.cx - 185;
    return '<svg viewBox="0 -2400 1750 2500" preserveAspectRatio="xMidYMax meet" role="img" aria-label="시약병, 피펫꽂이, BOD병">' +
      '<rect x="-2000" y="0" width="5400" height="100" fill="#e6e8f6"/>' +
      // 피펫꽂이(코드 그림)
      '<rect x="' + (RACK.x - 170) + '" y="-60" width="340" height="60" rx="18" fill="#dfe3f6" stroke="#8f97cf" stroke-width="6"/>' +
      '<rect x="' + (RACK.x + 110) + '" y="-1150" width="34" height="1100" rx="12" fill="#c9cdec" stroke="#8f97cf" stroke-width="5"/>' +
      '<rect x="' + (RACK.x - 40) + '" y="-1150" width="180" height="40" rx="16" fill="#8a90c8"/>' +
      '<text x="' + RACK.x + '" y="72" text-anchor="middle" style="font-size:52px;font-weight:700;fill:#666a85">피펫꽂이</text>' +
      // 시약병: 마개는 빼 둠(그림의 마개 부분을 가림)
      '<g transform="translate(' + bx + ' -1098)"><defs><clipPath id="ppBt"><rect x="0" y="128" width="430" height="970"/></clipPath></defs>' +
      img('EV06', 0, 0, 430, 1098, 'clip-path="url(#ppBt)"') +
      '<path d="M140 175 L292 175 L286 292 L146 292 Z" fill="#9a4a0c"/>' +
      '<ellipse cx="215" cy="145" rx="88" ry="14" fill="#5c2b05"/>' +
      '<text x="215" y="680" text-anchor="middle" style="font-size:58px;font-weight:800;fill:#34374e">황산망간</text>' +
      '<text x="215" y="760" text-anchor="middle" style="font-size:42px;font-weight:700;fill:#666a85">MnSO₄</text></g>' +
      '<g transform="translate(' + dx + ' -825)"><defs><clipPath id="ppBd"><rect x="0" y="126" width="370" height="700"/></clipPath></defs>' +
      img('EV02', 0, 0, 370, 825, 'clip-path="url(#ppBd)"') +
      '<path d="M128 166 L242 166 L240 244 L130 244 Z" fill="#edeffc"/><ellipse cx="185" cy="138" rx="62" ry="11" fill="#dfe3f6" stroke="#2c2f6e" stroke-width="4"/>' +
      '<text x="185" y="440" text-anchor="middle" style="font-size:60px;font-weight:800;fill:#34374e">BOD</text></g>' +
      '<g id="ppRig">' + rig('s') + '</g>' +
      '<path id="ppStream" d="" stroke="' + LIQ + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="18 16" fill="none"/>' +
      '</svg>';
  }
  function handSVG() {
    var hit = [['a', 174, 53], ['s', 174, 355], ['e', 117, 422], ['blow', 40, 418]];
    return '<svg id="ppHand" viewBox="-60 -10 500 750" role="img" aria-label="필러를 쥔 손"><g id="ppH">' + rig('h') + '</g>' +
      hit.map(function (p) { return '<circle class="ring" data-ring="' + p[0] + '" cx="' + p[1] + '" cy="' + p[2] + '" r="30" opacity="0"/>'; }).join('') +
      hit.map(function (p) { return '<circle data-valve="' + p[0] + '" data-hold cx="' + p[1] + '" cy="' + p[2] + '" r="33" fill="#000" opacity="0" style="cursor:pointer;touch-action:none"/>'; }).join('') +
      '</svg>';
  }
  function zoomSVG() {
    return '<svg viewBox="0 0 220 300" role="img" aria-label="표선 확대">' +
      '<defs><clipPath id="ppZc"><rect x="62" y="0" width="76" height="300"/></clipPath></defs>' +
      '<rect x="62" y="0" width="76" height="300" fill="#f4f5fd"/>' +
      '<g clip-path="url(#ppZc)"><path id="ppMen" d="" fill="' + LIQ + '" stroke="#a9456c" stroke-width="3"/></g>' +
      '<path d="M62 0 V300 M138 0 V300" stroke="#8f97cf" stroke-width="5"/>' +
      '<path d="M46 150 H154" stroke="#d64545" stroke-width="3"/>' +
      '<text x="8" y="143" style="font-size:17px;font-weight:800;fill:#d64545">표선</text>' +
      '<path id="ppSight" d="" stroke="#4f57a8" stroke-width="2" stroke-dasharray="6 5" fill="none"/>' +
      '<g id="ppEye"><ellipse cx="0" cy="0" rx="17" ry="11" fill="#fff" stroke="#34374e" stroke-width="2.5"/><circle cx="-4" cy="0" r="6" fill="#4f57a8"/></g>' +
      '<text id="ppNote" x="100" y="290" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#666a85;paint-order:stroke;stroke:#fff;stroke-width:5px"></text></svg>';
  }

  function build() {
    ui = U.make({
      name: 'pipette', tabs: [{ id: 'guide', t: '따라 하기' }, { id: 'alone', t: '혼자 해 보기' }], mistakes: MIS,
      onTab: function () { ui.reset(); fresh(); }, loop: loop
    });
    ui.stage.innerHTML = stageSVG() + '<span class="pr-badge"></span><span class="pr-hint">화면을 끌면 피펫이 움직여요</span>';
    ui.views.innerHTML =
      '<div class="pr-view"><h3>손 모양</h3><div class="pr-fig">' + handSVG() + '</div></div>' +
      '<div class="pr-view"><h3>눈금 · 눈높이</h3><div class="pr-fig">' + zoomSVG() + '</div><div class="pr-eye">' +
      '<button type="button" data-eye="1">위에서</button><button type="button" data-eye="0">수평</button><button type="button" data-eye="-1">아래서</button></div></div>';
    ui.ctl.innerHTML = '<div class="pr-valves">' +
      '<button type="button" class="pr-btn" data-hold data-k="a"><b>A</b>공기 빼기<small>길게</small></button>' +
      '<button type="button" class="pr-btn" data-hold data-k="s"><b>S</b>빨아올리기<small>길게</small></button>' +
      '<button type="button" class="pr-btn" data-hold data-k="e"><b>E</b>내보내기<small>길게</small></button>' +
      '<button type="button" class="pr-btn" data-hold data-k="blow"><b>●</b>끝방울<small>옆관 끝 공</small></button></div>';
    el = {
      svg: ui.stage.querySelector('svg'), rig: ui.stage.querySelector('#ppRig'), stream: ui.stage.querySelector('#ppStream'), badge: ui.stage.querySelector('.pr-badge'),
      handView: ui.views.querySelector('#ppHand'), men: ui.views.querySelector('#ppMen'), eye: ui.views.querySelector('#ppEye'),
      sight: ui.views.querySelector('#ppSight'), zoomNote: ui.views.querySelector('#ppNote'), btn: {}, ring: {}
    };
    el.P = parts(el.rig); el.H = parts(ui.views.querySelector('#ppH'));
    function blowNow() { sim.blow(sim.where).forEach(function (c) { if (c === 'blown') { if (sim.where === 'target') ui.ok('끝방울까지 들어갔어요.'); } else if (c !== 'noDrop') act(c); }); }
    ['a', 's', 'e', 'blow'].forEach(function (k) {
      el.btn[k] = ui.ctl.querySelector('[data-k="' + k + '"]');
      el.ring[k] = ui.views.querySelector('[data-ring="' + k + '"]');
      var down = k === 'blow' ? blowNow : null;
      ui.hold(el.btn[k], k, down);
      ui.hold(ui.views.querySelector('[data-valve="' + k + '"]'), k, down);
    });
    ui.eyeBtns = Array.prototype.slice.call(ui.views.querySelectorAll('[data-eye]'));
    ui.eyeBtns.forEach(function (b) { b.addEventListener('click', function () { sim.eye = +b.getAttribute('data-eye'); }); });
    // 끌기: 화면 어디를 끌어도 피펫이 그만큼 움직인다(손가락이 끝을 가리지 않게)
    var svg = ui.stage.querySelector('svg');
    svg.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { svg.setPointerCapture(e.pointerId); } catch (x) {}
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, k: 1 / svg.getScreenCTM().a, ox: tip.x, oy: tip.y };
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id || flags.done) return;
      var tx = drag.ox + (e.clientX - drag.x) * drag.k, ty = drag.oy + (e.clientY - drag.y) * drag.k;
      var n = Math.max(1, Math.ceil(Math.hypot(tx - tip.x, ty - tip.y) / 30)), sx = tip.x, sy = tip.y;
      for (var i = 1; i <= n; i++) {                 // 잘게 나눠 옮겨야 벽을 건너뛰지 않는다
        moveTip(sx + (tx - sx) * i / n, sy + (ty - sy) * i / n);
        var w = where(), b = sim.where;
        if (w !== b) { sim.where = w; entered(w, b); }
      }
    });
    ['pointerup', 'pointercancel'].forEach(function (t) { svg.addEventListener(t, function () { drag = null; }); });
    // 자판: A S E B
    var KEY = { KeyA: 'ka', KeyS: 'ks', KeyE: 'ke', KeyB: 'kb' };
    document.addEventListener('keydown', function (e) { var k = KEY[e.code]; if (k && !e.repeat) { ui.held[k] = true; ui.active = {}; if (k === 'kb') blowNow(); } });
    document.addEventListener('keyup', function (e) { var k = KEY[e.code]; if (k) ui.held[k] = false; });
    ui.stat();
    ui.start();
  }

  MG.scene({
    id: 'prac_pipette',
    docTitle: '피펫 연습 · 환경기능사 실기',
    brand: '손 연습 · 피펫',
    label: '피펫 연습',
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
      return sim ? { level: sim.level, sq: sim.sq, drop: sim.drop, delivered: sim.delivered, eye: sim.eye, where: sim.where, errs: ui.errs, tip: [tip.x, tip.y], done: flags.done, tab: ui.tab } : {};
    }
  });
  // 시작 화면에서 쓰는 이름
  window.MGPrac = window.MGPrac || [];
  window.MGPrac.push({ id: 'prac_pipette', t: '피펫 연습', s: '필러 A·S·E 쓰기' });
})(window.MG);
