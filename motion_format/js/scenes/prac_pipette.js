/* 손 연습 1 — 피펫 + 필러(A·S·E·끝방울). 계산은 js/practice/pipette_engine.js, 여기는 그림·조작·안내만.
 *  그림은 공용 창고 사본(img/lab/, 5 px/mm): AP05B 필러(실제 크기) · AP18 홀피펫 1 mL · EV06B 시약병 · EV02B BOD병(마개 뺀 것) · 손(손만 따로 층, 조작은 오른손): 집어 누르기(뒤 층·앞 층) HD36·37 A · HD38·39 S · HD40·41 E · HD31 끝방울 · HD32 옮기기 · 왼손(고무구 짜기) HD33 손바닥 · HD34 엄지 · HD35 네 손가락. 두 손은 모두 같은 크기(소매 끝 68 mm).
 *  자리표(단위 = 그림 px): 조립 원점 = 필러 그림 왼쪽 위. 피펫 가운데 x 191 · 끝 y 2171 · 표선 y 1046 · A(191,58) S(191,461) E(128,535) 끝 작은 공(44,531).
 *  피펫은 필러에 75 px 꽂는다. 고무구는 y 99~359, 가운데 (191,229).
 *  BOD병 입구 안으로 끝을 넣지 않는 것은 ②시약 넣기 장면(reagent.js)의 규칙을 따른다. */
(function (MG) {
  'use strict';
  var Sim = window.LabEngine.Pipette, C = Sim.C;
  var DIR = 'img/lab/';
  var PX = 17, PY = 96;                        // 피펫 그림 좌표 → 조립 좌표
  var TIPX = 174 + PX, TIPY = 2075 + PY, MARKY = 950;   // MARKY 는 피펫 그림 좌표
  var BALL = { x: 191, y: 229 }, SQZ = .22;    // 고무구 가운데 · 다 짰을 때 가로로 줄어드는 비율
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
  // 손 층. 손을 바꿀 때는 여기의 id · w · h(그림 크기) · anchor(assets.json 의 x_px, y_px)만 바꾼다.
  var HAND = {
    // front = 엄지·손가락 층. 뒤 층은 피펫과 필러 뒤, 앞 층은 필러 앞이라 누르는 버튼이 엄지에 가려진다
    A: { id: 'HD36', front: 'HD37', w: 699, h: 928, anchor: [-65, 18] },
    S: { id: 'HD38', front: 'HD39', w: 668, h: 713, anchor: [-39, -417] },
    E: { id: 'HD40', front: 'HD41', w: 791, h: 789, anchor: [-77, -329] },
    B: { id: 'HD31', w: 812, h: 1986, anchor: [15, -167] },
    H: { id: 'HD32', w: 679, h: 1682, anchor: [-24, -246] }
  };
  // 왼손: A 를 누르는 동안만. 손바닥은 필러 뒤, 엄지와 네 손가락은 고무구 앞. 크기는 바꾸지 않고 자리만 GRIP 만큼 움직인다.
  var LEFT = { w: 819, h: 868, anchor: [452, -101] }, GRIP = 28;
  /* 그림 id 별 화면 보정. 창고 그림과 사본은 고치지 않는다.
   *  sleeve: 팔 방향 (.65,.76) 위의 거리 t0 → t1 에서 소매를 흐리게 끊는다(그림 px). d 가 있으면 비어 있는 소매 속을 흰색으로 채운다. */
  var FIX = {
    HD36: { sleeve: { t0: 756, t1: 913 } },
    HD38: { sleeve: { t0: 678, t1: 778 } },
    HD40: { sleeve: { t0: 758, t1: 885 } },
    HD33: { sleeve: { d2: [-.8, .6], t0: 748, t1: 910 } },
    HD31: { sleeve: { k: 0.865, d: 'M600 932 L622 930 L636 936 L1000 1295 V1600 H680 L381 1265 L379 1250 L390 1232 L444 1208 L606 945Z', t0: 1081, t1: 1280 } },
    HD32: { sleeve: { k: 0.699, d: 'M674 1108 L696 1107 L712 1114 L1150 1590 V2000 H723 L367 1492 L365 1470 L375 1450 L444 1430 L678 1125Z', t0: 1000, t1: 1181 } }
  };
  function hand(p, k) {
    var H = k === 'L' ? { id: 'HD33', w: LEFT.w, h: LEFT.h, anchor: LEFT.anchor } : HAND[k], S = (FIX[H.id] || {}).sleeve, id = p + k, defs = '', body = '';
    if (S) {
      var u = S.d2 || [.65, .76], ox = u[0] < 0 ? H.w : 0;   // 왼손 소매는 왼쪽 아래로(그림 오른쪽 끝에서 잰다)
      defs += '<linearGradient id="' + id + 'g" gradientUnits="userSpaceOnUse" x1="' + (ox + u[0] * S.t0) + '" y1="' + u[1] * S.t0 + '" x2="' + (ox + u[0] * S.t1) + '" y2="' + u[1] * S.t1 + '">' +
        '<stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>' +
        '<mask id="' + id + 'm" maskUnits="userSpaceOnUse" x="-200" y="-200" width="2400" height="2800"><rect x="-200" y="-200" width="2400" height="2800" fill="url(#' + id + 'g)"/></mask>';
      if (S.d) body += '<path class="sleeve" transform="scale(' + S.k + ')" d="' + S.d + '" fill="#fff"/>';
    }
    body += img(H.id, 0, 0, H.w, H.h);
    var out = '<g class="hd hd-' + k + '" transform="translate(' + -H.anchor[0] + ' ' + -H.anchor[1] + ')" style="display:none">' +
      '<defs>' + defs + '</defs><g' + (S ? ' mask="url(#' + id + 'm)"' : '') + '>' + body + '</g></g>';
    return out;
  }
  /** 왼손 앞 층. 공 아래 필러(연결부·옆관·몸통)는 손 위에 다시 그려 E 가 가려지지 않게 한다. */
  function leftFront(p) {
    var x = -LEFT.anchor[0], y = -LEFT.anchor[1];
    return '<g class="lf" style="display:none"><g class="gripR">' + img('HD35', x, y, LEFT.w, LEFT.h) + '</g><g class="gripL">' + img('HD34', x, y, LEFT.w, LEFT.h) + '</g>' +
      '<clipPath id="' + p + 'lo"><rect x="0" y="359" width="328" height="387"/></clipPath>' + img('AP05B', 0, 0, 328, 746, 'clip-path="url(#' + p + 'lo)"') + '</g>';
  }
  var LIQ = '#ef9fbc';
  /** 양(mL) → 피펫 안 액면 y(피펫 그림 좌표 0~1500). 배 부분은 천천히, 줄기는 빨리 오른다 */
  function levelY(v) {
    var P = [[0, 1496], [0.12, 725], [0.88, 525], [C.MARK, 375], [C.TOP, 0]];
    for (var i = 1; i < P.length; i++) if (v <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]);
    return 0;
  }
  /** 피펫 관 + 액(조립 좌표). p = id 앞머리. 병 앞면이 관만 덮을 수 있게 필러·손과 나눈다 */
  function tube(p) {
    return '<g transform="translate(' + PX + ' ' + PY + ')"><defs><clipPath id="' + p + 'cl"><path d="M164 575 H184 V1100 L189 1130 V1275 L184 1300 V1960 L177 2072 H171 L164 1960 V1300 L159 1275 V1130 L164 1100 Z"/></clipPath></defs>' +
      img('AP18', 157, 575, 35, 1500) +
      '<g clip-path="url(#' + p + 'cl)"><rect class="liq" x="150" y="2072" width="50" height="0" fill="' + LIQ + '" opacity=".85"/></g>' +
      '<path d="M157 ' + MARKY + ' H192" stroke="#d64545" stroke-width="5"/>' +
      '<path class="drop" d="M174 2072 q-13 22 0 30 q13 -8 0 -30z" fill="' + LIQ + '" stroke="#c96a8c" stroke-width="2" opacity="0"/></g>';
  }
  function frontHand(k) {
    var H = HAND[k];
    return '<g class="hd-' + k + '" style="display:none">' + img(H.front, -H.anchor[0], -H.anchor[1], H.w, H.h) + '</g>';
  }
  /** 피펫 뒤에 놓이는 손: 왼 손바닥(A) · 집어 누르는 오른손의 뒤 층 */
  function behind(p) {
    return '<g class="lb" style="display:none"><g class="gripL">' + hand(p, 'L').replace(' style="display:none"', '') + '</g></g>' +
      Object.keys(HAND).map(function (k) { return HAND[k].front ? hand(p, k) : ''; }).join('');
  }
  /** 필러 + 앞에 놓이는 손. 층: 필러 → 오른손(앞 층) → 왼 엄지·손가락(A) */
  function top(p) {
    return '<defs><clipPath id="' + p + 'cb"><rect x="0" y="99" width="328" height="260"/></clipPath>' +
      '<clipPath id="' + p + 'cn"><path d="M0 0H328V99H0ZM0 359H328V746H0Z"/></clipPath></defs>' +
      img('AP05B', 0, 0, 328, 746, 'clip-path="url(#' + p + 'cn)"') +
      '<g class="bulb">' + img('AP05B', 0, 0, 328, 746, 'clip-path="url(#' + p + 'cb)"') + '</g>' +
      Object.keys(HAND).map(function (k) { return HAND[k].front ? frontHand(k) : hand(p, k); }).join('') + leftFront(p);
  }
  function parts(g) {
    var o = { g: g, liq: g.querySelector('.liq'), drop: g.querySelector('.drop'), bulb: g.querySelector('.bulb'), hd: {} };
    Object.keys(HAND).forEach(function (k) { o.hd[k] = [].slice.call(g.querySelectorAll('.hd-' + k)); });
    o.left = [g.querySelector('.lb'), g.querySelector('.lf')];
    o.gripL = g.querySelectorAll('.gripL'); o.gripR = g.querySelector('.gripR');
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
    var k = 1 - SQZ * sim.sq;
    function narrow(f) { return 'translate(' + (BALL.x * (1 - f)).toFixed(1) + ' 0) scale(' + f.toFixed(3) + ' 1)'; }
    U.set(P.bulb, 'transform', narrow(pose === 'A' ? k * 1.03 : k));   // 손 밑으로 조금 넓게 그려 틈이 없게
    var d = (GRIP * sim.sq).toFixed(1);
    [].forEach.call(P.gripL, function (e) { U.set(e, 'transform', 'translate(' + d + ' 0)'); });
    U.set(P.gripR, 'transform', 'translate(-' + d + ' 0)');
    P.left.forEach(function (e) { U.set(e, 'style', pose === 'A' ? '' : 'display:none'); });
    Object.keys(HAND).forEach(function (n) { P.hd[n].forEach(function (e) { U.set(e, 'style', n === pose ? '' : 'display:none'); }); });
  }

  /* 화면에 다 담을 범위: 그릇 세 개(x 0~1750) + 지금 자리의 손과 소매(필러 원점 기준 REACH). 부드럽게 따라간다. */
  var REACH = { l: -345, r: 730 }, view3 = { t: -2400, l: 0, r: 1750 };
  function follow(k, want) { view3[k] += (want - view3[k]) * .15; if (Math.abs(want - view3[k]) < .5) view3[k] = want; return Math.round(view3[k]); }
  function draw() {
    var w = sim.where, n = next();
    // 피펫을 옮기면 화면을 넓혀 필러·손·소매까지 보이게
    var rx = tip.x - TIPX, vt = follow('t', Math.min(-2400, tip.y - TIPY - 90)), vl = follow('l', Math.min(0, rx + REACH.l)), vr = follow('r', Math.max(1750, rx + REACH.r));
    U.set(el.svg, 'viewBox', vl + ' ' + vt + ' ' + (vr - vl) + ' ' + (100 - vt));
    var at = 'translate(' + (tip.x - TIPX).toFixed(1) + ' ' + (tip.y - TIPY).toFixed(1) + ')';
    U.set(el.tube, 'transform', at); U.set(el.rigBack, 'transform', at); U.set(el.rig, 'transform', at);
    // 끝이 입구 안으로 들어갔을 때만 병 앞면을 피펫 위에 덮는다(밖에서는 피펫이 병 위)
    [[el.frontBot, BOT], [el.frontBod, BOD]].forEach(function (f) {
      U.set(f[0], 'style', tip.y > f[1].mouth && Math.abs(tip.x - f[1].cx) <= f[1].inner ? '' : 'display:none');
    });
    paint(el.P); paint(el.H);
    U.set(el.handView, 'viewBox', pose === 'A' ? '-345 -60 1075 900' : pose === 'B' || pose === 'H' ? '-40 -50 860 1330' : '-30 -50 800 1130');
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
      U.set(el.ring[x], 'opacity', k === x && !ui.held[x] && !ui.held['k' + x[0]] ? '1' : '0');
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
  /** 마개를 뺀 병. 뒤(전체)를 그리고, 끝이 들어가면 같은 그림의 앞면을 피펫 위에 덮는다:
   *  유리는 반투명(속의 피펫이 비침), 입구 앞쪽 테와 라벨은 불투명. cx·m·rx·ry = 입구 타원(그림 px) */
  function bottle(o) {
    var T = 'translate(' + o.x + ' ' + o.y + ')';
    var under = 'M0 ' + o.m + ' H' + (o.cx - o.rx) + ' A' + o.rx + ' ' + o.ry + ' 0 0 0 ' + (o.cx + o.rx) + ' ' + o.m + ' H' + o.w;
    var lip = under + ' V' + (o.m + 33) + ' H0Z';
    var body = img(o.img, 0, 0, o.w, o.h);
    var defs = '<defs><clipPath id="' + o.id + 'f"><path d="' + under + ' V' + o.h + ' H0Z"/></clipPath>' +
      '<clipPath id="' + o.id + 'l"><path d="' + lip + '"/>' + (o.label || '') + '</clipPath></defs>';
    return {
      back: '<g transform="' + T + '">' + defs + body + o.text + '</g>',
      front: '<g id="' + o.id + '" class="bfront" transform="' + T + '" style="display:none;pointer-events:none">' +
        '<g clip-path="url(#' + o.id + 'f)"><g opacity=".55">' + body + '</g></g><g clip-path="url(#' + o.id + 'l)">' + body + '</g>' + o.text + '</g>'
    };
  }
  function stageSVG() {
    var B = bottle({ id: 'ppBt', img: 'EV06B', x: BOT.cx - 215, y: -1098, w: 430, h: 1098, cx: 215, m: 141, rx: 80, ry: 12, label: '<rect x="40" y="532" width="350" height="308" rx="22"/>',
      text: '<text x="215" y="680" text-anchor="middle" style="font-size:58px;font-weight:800;fill:#34374e">황산망간</text>' +
        '<text x="215" y="760" text-anchor="middle" style="font-size:42px;font-weight:700;fill:#666a85">MnSO₄</text>' });
    var D = bottle({ id: 'ppBd', img: 'EV02B', x: BOD.cx - 185, y: -825, w: 370, h: 825, cx: 184.5, m: 140, rx: 68, ry: 12,
      text: '<text x="185" y="440" text-anchor="middle" style="font-size:60px;font-weight:800;fill:#34374e">BOD</text>' });
    return '<svg viewBox="0 -2400 1750 2500" preserveAspectRatio="xMidYMax meet" role="img" aria-label="시약병, 피펫꽂이, BOD병">' +
      '<rect x="-2000" y="0" width="5400" height="100" fill="#e6e8f6"/>' +
      // 피펫꽂이(코드 그림)
      '<rect x="' + (RACK.x - 170) + '" y="-60" width="340" height="60" rx="18" fill="#dfe3f6" stroke="#8f97cf" stroke-width="6"/>' +
      '<rect x="' + (RACK.x + 110) + '" y="-1150" width="34" height="1100" rx="12" fill="#c9cdec" stroke="#8f97cf" stroke-width="5"/>' +
      '<rect x="' + (RACK.x - 40) + '" y="-1150" width="180" height="40" rx="16" fill="#8a90c8"/>' +
      '<text x="' + RACK.x + '" y="72" text-anchor="middle" style="font-size:52px;font-weight:700;fill:#666a85">피펫꽂이</text>' +
      B.back + D.back + '<g id="ppRigBack">' + behind('s') + '</g><g id="ppTube">' + tube('s') + '</g>' + B.front + D.front +
      '<g id="ppRig">' + top('s') + '</g>' +
      '<path id="ppStream" d="" stroke="' + LIQ + '" stroke-width="12" stroke-linecap="round" stroke-dasharray="18 16" fill="none"/>' +
      '</svg>';
  }
  function handSVG() {
    var hit = [['a', 191, 58], ['s', 191, 461], ['e', 128, 535], ['blow', 44, 531]];
    return '<svg id="ppHand" viewBox="-30 -50 800 1130" role="img" aria-label="필러를 쥔 손"><g id="ppH">' + behind('h') + tube('h') + top('h') + '</g>' +
      hit.map(function (p) { return '<circle class="ring" data-ring="' + p[0] + '" cx="' + p[1] + '" cy="' + p[2] + '" r="30" opacity="0"/>'; }).join('') +
      hit.map(function (p) { return '<circle data-valve="' + p[0] + '" data-hold cx="' + p[1] + '" cy="' + p[2] + '" r="46" fill="#000" opacity="0" style="cursor:pointer;touch-action:none"/>'; }).join('') +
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
      handView: ui.views.querySelector('#ppHand'), svg: ui.stage.querySelector('svg'), rig: ui.stage.querySelector('#ppRig'), tube: ui.stage.querySelector('#ppTube'), rigBack: ui.stage.querySelector('#ppRigBack'), frontBot: ui.stage.querySelector('#ppBt'), frontBod: ui.stage.querySelector('#ppBd'), stream: ui.stage.querySelector('#ppStream'), badge: ui.stage.querySelector('.pr-badge'),
      men: ui.views.querySelector('#ppMen'), eye: ui.views.querySelector('#ppEye'),
      sight: ui.views.querySelector('#ppSight'), zoomNote: ui.views.querySelector('#ppNote'), btn: {}, ring: {}
    };
    el.P = parts(ui.stage.querySelector('svg')); el.H = parts(ui.views.querySelector('#ppH'));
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
