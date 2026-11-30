/* 채수 모션그래픽 시안 — 사이펀으로 BOD병에 시료 받기 (게임 st1_sampling.js D1a~D1h 와 같은 순서·같은 정답)
 *  - 장면은 SVG 하나, 카메라는 viewBox 를 부드럽게 옮긴다(모션그래픽).
 *  - 상태(S) → 매 프레임 render() 가 그림에 옮긴다. 움직임은 tween() 과 간단한 물리(채움·넘침·수조).
 *  - 점검 진입점: window.__mg (읽기 전용 값 보기)
 */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var sv = $('sv');

  // ───────────────────────────── 이징 · 트윈
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function easeSB(t) { var c1 = .6, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function easeBack(t) { var c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  var tweens = [];
  function tween(o, k, to, sec, ez) {
    tweens = tweens.filter(function (w) { if (w.o === o && w.k === k) { w.res(); return false; } return true; });
    return new Promise(function (res) {
      tweens.push({ o: o, k: k, a: o[k], b: to, d: Math.max(1, sec * 1000), t0: performance.now(), e: ez || easeIO, res: res });
    });
  }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function until(fn) { return new Promise(function (r) { (function chk() { if (fn()) r(); else setTimeout(chk, 60); })(); }); }

  // ───────────────────────────── 카메라
  // 피사체 상자 [x0, y0, x1, y1] — 무대 크기에 맞춰 viewBox 를 계산하고, 아래 자막 띠는 비워 둔다
  var CAM = {
    wide: [60, 20, 1500, 815],
    hose: [380, 20, 1300, 815],
    mid: [700, 190, 1300, 815],
    tank: [130, 30, 1300, 815],
    neck: [800, 290, 1200, 815],
    flip: [700, 130, 1480, 815]
  };
  var stageEl = document.getElementById('stage'), camName = 'wide';
  function fit(box) {
    var W = stageEl.clientWidth || 1600, H = stageEl.clientHeight || 900;
    var fs = parseFloat(getComputedStyle(document.getElementById('capT')).fontSize) || 26;
    var band = fs * 1.5 * 2 + H * .032 + 40;
    var bw = box[2] - box[0], bh = box[3] - box[1];
    var k = Math.min(W * .92 / bw, (H - band) * .9 / bh);
    var vw = W / k, vh = H / k, top = (H - band) / k;
    return [(box[0] + box[2]) / 2 - vw / 2, (box[1] + box[3]) / 2 - top / 2, vw, vh];
  }
  var cam = { x: 0, y: 0, w: 1600, h: 900 };
  function camSet(name) { camName = name; sv.setAttribute('data-cam', name); var c = fit(CAM[name]); cam.x = c[0]; cam.y = c[1]; cam.w = c[2]; cam.h = c[3]; }
  function camTo(name, sec) {
    camName = name; sv.setAttribute('data-cam', name);
    var c = fit(CAM[name]);
    var dist = Math.hypot(c[0] + c[2] / 2 - cam.x - cam.w / 2, c[1] + c[3] / 2 - cam.y - cam.h / 2) + Math.abs(c[2] - cam.w) * .5;
    if (sec == null) sec = Math.max(.8, Math.min(1.6, .8 + dist / 1500));
    var ez = c[2] < cam.w * .95 ? easeSB : easeIO;
    return Promise.all([tween(cam, 'x', c[0], sec, ez), tween(cam, 'y', c[1], sec, ez), tween(cam, 'w', c[2], sec, ez), tween(cam, 'h', c[3], sec, ez)]);
  }
  window.addEventListener('resize', function () {
    tweens = tweens.filter(function (w) { if (w.o === cam) { w.res(); return false; } return true; });
    camSet(camName);
  });

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = {
      t: 0, hoseA: 1, tipX: 1150, tipY: 650, pinch: 0, hand: 0, slide: 1,
      lever: 0, fill: 0, over: 0, basin: .25,
      stop: 0, stopDY: -170, seat: 0, lift: 0, flip: 0,
      lens: 0, lensX: 880, hold: 0, squash: 0, lvHand: 0, ok: 0, okDraw: 0, vol: 0, title: 0,
      parts: []
    };
  }

  // ───────────────────────────── 고정 그림: BOD병 모양
  var BOTTLE = 'M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z';
  $('glass').setAttribute('d', BOTTLE);
  $('bottleClipPath').setAttribute('d', BOTTLE);
  $('glassIn').setAttribute('d', BOTTLE);
  var Y_BOT = 776, Y_TOP = 470; // 물이 찰 수 있는 아래·위(목 위까지)
  /** 부피 비율(0~1) → 물 높이 y. 몸통 85 % · 어깨 13 % · 목 2 % (병 모양대로) */
  function levelOf(v) {
    if (v <= .85) return 776 - (v / .85) * 164;
    if (v <= .98) return 612 - ((v - .85) / .13) * 92;
    return 520 - Math.min(1, (v - .98) / .02) * 50;
  }

  // ───────────────────────────── 호스 기하
  var P0 = [458, 232], P1 = [650, 330];
  function hoseCtl() {
    var p3y = Math.min(S.tipY - 120, 440);
    return [P0, P1, [S.p2x, S.p2y], [S.tipX, p3y]];
  }
  /** 호스 가운데 조절점이 끝을 살짝 늦게 따라온다(스프링 — 고무 호스의 2차 움직임) */
  function spring(dt) {
    var tx = S.tipX, ty = Math.min(S.tipY - 120, 440) - 140;
    if (S.p2x == null) { S.p2x = tx; S.p2y = ty; S.p2vx = 0; S.p2vy = 0; }
    var k = 90, c = 2 * Math.sqrt(k) * .55;
    S.p2vx += (k * (tx - S.p2x) - c * S.p2vx) * dt; S.p2vy += (k * (ty - S.p2y) - c * S.p2vy) * dt;
    S.p2x += S.p2vx * dt; S.p2y += S.p2vy * dt;
  }
  function bez(P, t) {
    var u = 1 - t;
    return [u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0],
            u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]];
  }
  function bezD(P, t) {
    var u = 1 - t;
    return [3 * u * u * (P[1][0] - P[0][0]) + 6 * u * t * (P[2][0] - P[1][0]) + 3 * t * t * (P[3][0] - P[2][0]),
            3 * u * u * (P[1][1] - P[0][1]) + 6 * u * t * (P[2][1] - P[1][1]) + 3 * t * t * (P[3][1] - P[2][1])];
  }
  function r1(v) { return Math.round(v * 10) / 10; }
  function tipInBottle() { return Math.abs(S.tipX - 1000) < 30 && S.tipY > 500; }
  function flowing() { return S.lever < .5 && S.pinch < .5; }

  // ───────────────────────────── 그리기
  var hoseEls = ['hoseOut', 'hoseIn', 'hoseHi', 'hoseFlow'].map($);
  function render(dt) {
    sv.setAttribute('viewBox', r1(cam.x) + ' ' + r1(cam.y) + ' ' + r1(cam.w) + ' ' + r1(cam.h));
    // 시차: 장식 원은 카메라의 30 %, 점무늬는 60 %만 움직인 것처럼
    var ccx = cam.x + cam.w / 2 - 800, ccy = cam.y + cam.h / 2 - 450;
    $('bgPar').setAttribute('transform', 'translate(' + r1(ccx * .7) + ' ' + r1(ccy * .7) + ')');
    $('bgDots').setAttribute('transform', 'translate(' + r1((ccx * .4) % 28) + ' ' + r1((ccy * .4) % 28) + ')');
    spring(dt);

    // 호스
    var P = hoseCtl();
    var d = 'M' + P[0][0] + ' ' + P[0][1] + ' C' + P[1][0] + ' ' + P[1][1] + ' ' + r1(P[2][0]) + ' ' + r1(P[2][1]) + ' ' + r1(P[3][0]) + ' ' + r1(P[3][1]) + ' L' + r1(S.tipX) + ' ' + r1(S.tipY);
    hoseEls.forEach(function (el) { el.setAttribute('d', d); });
    $('hoseInner').setAttribute('opacity', r1(S.hoseA));
    var hi = 'M' + (P[0][0] + 4) + ' ' + (P[0][1] - 5) + ' C' + (P[1][0] + 4) + ' ' + (P[1][1] - 5) + ' ' + r1(P[2][0] - 5) + ' ' + r1(P[2][1]) + ' ' + r1(P[3][0] - 5) + ' ' + r1(P[3][1]);
    $('hoseHi').setAttribute('d', hi);
    var fl = flowing();
    var hf = $('hoseFlow');
    hf.style.opacity = fl ? .85 : 0;
    hf.setAttribute('stroke-dashoffset', r1(-(S.t * 22) % 7));

    // 호스 끝에서 수조로 떨어지는 물줄기
    var inB = tipInBottle();
    var st = $('stream');
    if (fl && !inB) {
      st.setAttribute('d', 'M' + r1(S.tipX) + ' ' + r1(S.tipY + 8) + ' L' + r1(S.tipX) + ' ' + r1(792 - S.basin * 40));
      st.style.opacity = .9;
      st.setAttribute('stroke-dashoffset', r1(-(S.t * 160) % 28));
    } else st.style.opacity = 0;

    // 물리: 채움 · 넘침 · 수조
    if (fl && inB && S.tipY > 700) {
      if (S.fill < 1) S.fill = Math.min(1, S.fill + .2 * dt);
      else S.over = Math.min(1, S.over + 1.1 * dt);
    } else S.over = Math.max(0, S.over - .7 * dt);
    if ((fl && !inB) || S.over > .1) S.basin = Math.min(.8, S.basin + .08 * dt);
    if (S.over > .1 && S.flip < .01) {
      S.dropT = (S.dropT || 0) + dt * 14 * S.over;
      while (S.dropT > 1) { S.dropT -= 1; var sd = Math.random() < .5 ? -1 : 1; S.parts.push({ x: 1000 + sd * (114 + Math.random() * 3), y: 606, vx: sd * (4 + Math.random() * 10), vy: 40 + Math.random() * 60, r: 3 + Math.random() * 2.5, life: .6 }); }
    }
    var rp = S.over > .1 ? (S.t * 1.6) % 1 : 0, ry = 798 - (18 + S.basin * 48);
    ['ripL', 'ripR'].forEach(function (id, j) { var e = $(id); e.setAttribute('cy', r1(ry)); e.setAttribute('rx', r1(10 + rp * 34)); e.setAttribute('ry', r1(2 + rp * 5)); e.style.opacity = S.over > .1 ? r1((1 - rp) * .8) : 0; });

    // 병 속 물
    var lvl = levelOf(S.fill);
    var amp = fl && inB ? 3.2 : 1.2, w = 'M880 ' + r1(lvl);
    for (var x = 880; x <= 1120; x += 16) w += ' L' + x + ' ' + r1(lvl + Math.sin(x * .045 + S.t * 3.4) * amp);
    w += ' L1120 800 L880 800 Z';
    $('water').setAttribute('d', S.fill > .002 ? w : '');
    $('surf').setAttribute('d', S.fill > .002 && S.fill < .995 ? w.split(' L1120 800')[0] : '');
    $('waterClip').setAttribute('d', S.fill > .002 && S.flip < .01 && S.lift > -1 ? w : '');
    $('hoseWet').setAttribute('d', d);
    var dome = S.fill >= 1 && S.seat < .5 ? Math.min(1, S.over * 1.4 + .35) : 0;
    $('dome').setAttribute('ry', r1(9 * dome));
    $('dome').style.opacity = dome > 0 ? 1 : 0;
    var so = S.over > .02 ? Math.min(1, S.over) : 0;
    ['spillL', 'spillR'].forEach(function (id) { var el = $(id); el.style.opacity = so; el.lastElementChild.setAttribute('stroke-dashoffset', r1(-(S.t * 90) % 32)); });

    // 수조 물
    var bh = 18 + S.basin * 48;
    $('basinWater').setAttribute('y', r1(798 - bh));
    $('basinWater').setAttribute('height', r1(bh));
    var by = 798 - bh, inBasin = S.lift > -2;
    $('basinWaterF').setAttribute('y', r1(by)); $('basinWaterF').setAttribute('height', r1(bh));
    $('basinSurf').setAttribute('y1', r1(by)); $('basinSurf').setAttribute('y2', r1(by));
    $('brL').setAttribute('d', inBasin ? 'M876 ' + r1(by + 1) + ' q14 -5 28 0' : '');
    $('brR').setAttribute('d', inBasin ? 'M1096 ' + r1(by + 1) + ' q14 -5 28 0' : '');
    // 물통 수위: 받은 만큼 내려감(최대 12)
    var ty = r1(140 + 12 * S.fill);
    $('tankWater').setAttribute('d', 'M153 ' + ty + ' L417 ' + ty + ' L417 234 Q417 265 386 265 L184 265 Q153 265 153 234 Z');
    $('tankSurf').setAttribute('d', 'M153 ' + ty + ' L417 ' + ty);

    // 마개
    var sp = $('stopper');
    sp.style.opacity = S.stop;
    sp.setAttribute('transform', 'translate(0 ' + r1(S.stopDY) + ') translate(1000 526) scale(1 ' + (1 - .06 * S.squash).toFixed(3) + ') translate(-1000 -526)');
    $('lvHand').setAttribute('opacity', r1(S.lvHand));

    // 병 들기·뒤집기
    var tf = 'translate(0 ' + r1(S.lift) + ') rotate(' + r1(S.flip * 180) + ' 1000 630)';
    $('bwFlip').setAttribute('transform', tf);
    $('bgFlip').setAttribute('transform', tf);

    // 손(호스 가운데를 엄지·검지로)
    var pt = bez(P, .8), dv = bezD(P, .8), ang = Math.atan2(dv[1], dv[0]) * 180 / Math.PI;
    var htf = 'translate(' + r1(pt[0] + S.slide * 140) + ' ' + r1(pt[1] - S.slide * 200) + ') rotate(' + r1(ang) + ') translate(0 ' + r1(-14 * (1 - S.pinch)) + ')';
    ['handBack', 'handFront'].forEach(function (id) { var el = $(id); el.style.opacity = S.hand; el.firstElementChild.setAttribute('transform', htf); });
    $('index').setAttribute('transform', 'rotate(' + r1(34 * (1 - S.pinch)) + ' 0 -92)');
    $('thumb').setAttribute('transform', 'translate(40 -58) rotate(' + r1(29.4 - 22 * (1 - S.pinch)) + ') scale(1 1.14)');
    $('squeeze').style.opacity = S.pinch > .9 ? (S.pinch - .9) * 10 : 0;
    var on = S.hand > .5 && S.slide < .05, L = Math.hypot(dv[0], dv[1]) || 1, ux = dv[0] / L, uy = dv[1] / L;
    $('pinchCut').setAttribute('opacity', on ? 1 : 0);
    var ptf = 'translate(' + r1(pt[0]) + ' ' + r1(pt[1]) + ') rotate(' + r1(ang) + ')';
    $('pinchCut').setAttribute('transform', ptf);
    $('pinchSeg').setAttribute('opacity', on ? 1 : 0);
    $('pinchSeg').setAttribute('transform', ptf);
    function waist(we, wc) { var c = 2 * wc - we; return 'M-16.5 ' + (-we) + ' Q0 ' + r1(-c) + ' 16.5 ' + (-we) + ' L16.5 ' + we + ' Q0 ' + r1(c) + ' -16.5 ' + we + ' Z'; }
    $('psOut').setAttribute('d', waist(13, 13 - 5.5 * S.pinch)); $('psIn').setAttribute('d', waist(9, 9 - 4.5 * S.pinch));

    // 콕 레버(가로 = 열림, 세로 = 잠김)
    var lv = $('lever');
    lv.setAttribute('transform', 'rotate(' + r1(-90 * S.lever) + ' 440 211)');
    lv.firstElementChild.setAttribute('fill', S.lever < .5 ? '#2c7a5b' : '#c0505a');

    // 부피
    $('vol').style.opacity = S.vol;
    $('volN').textContent = Math.round(S.fill * 300);
    $('volS').textContent = S.over > .3 ? '살짝 넘침' : '/ 300 mL';

    // 기포 확인
    var ln = $('lens');
    ln.style.opacity = S.lens;
    ln.setAttribute('transform', 'translate(' + r1(S.lensX) + ' 265)');
    var hd = $('holdHands'); hd.style.opacity = S.hold; hd.setAttribute('transform', tf + ' rotate(-180 1000 630) translate(0 260) translate(0 ' + r1(35 + (1 - S.hold) * 40) + ')');
    $('okG').style.opacity = S.ok;
    $('okPath').setAttribute('stroke-dashoffset', r1(1 - S.okDraw));
    $('title').style.opacity = S.title;

    // 튀는 물방울
    var g = $('parts'), html = '';
    S.parts = S.parts.filter(function (p) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0 && p.y < 800; });
    // 물방울 모양(위가 뾰족) — 동그란 점은 기포로 읽히므로 쓰지 않음
    S.parts.forEach(function (p) {
      var r = p.r, h = r * 1.6;
      html += '<path d="M' + r1(p.x) + ' ' + r1(p.y - h) + ' Q' + r1(p.x + r) + ' ' + r1(p.y) + ' ' + r1(p.x) + ' ' + r1(p.y + r) + ' Q' + r1(p.x - r) + ' ' + r1(p.y) + ' ' + r1(p.x) + ' ' + r1(p.y - h) + 'Z" fill="#8fcbec" opacity="' + r1(Math.min(1, p.life * 2.5)) + '"/>';
    });
    g.innerHTML = html;
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    S.t += dt;
    tweens = tweens.filter(function (w) {
      var k = Math.min(1, (now - w.t0) / w.d);
      w.o[w.k] = w.a + (w.b - w.a) * w.e(k);
      if (k >= 1) { w.res(); return false; }
      return true;
    });
    render(dt);
    requestAnimationFrame(frame);
  }

  function splash() {
    for (var i = 0; i < 14; i++) {
      var side = i % 2 ? 1 : -1;
      S.parts.push({ x: 1000 + side * (40 + Math.random() * 6), y: 476, vx: side * (90 + Math.random() * 160), vy: -(160 + Math.random() * 220), r: 3 + Math.random() * 4, life: 1.2 });
    }
  }

  function tankFade(v) { var g = $('tankG'); g.style.transition = 'opacity .7s ease'; g.style.opacity = v ? '' : '0'; }

  // ───────────────────────────── 자막
  var capT = $('capT'), capTimer = null;
  function say(text, tone) {
    clearTimeout(capTimer);
    capT.classList.remove('on');
    capTimer = setTimeout(function () {
      capT.textContent = text;
      capT.className = 'on' + (tone ? ' ' + tone : '');
    }, 180);
  }

  // ───────────────────────────── 단계(게임 D1a~D1h 와 같은 정답·같은 함정)
  var MOUTH = '입구에서 떨어뜨려 받으면\n공기가 섞여 기포가 생겨요.';
  var STEPS = [
    {
      id: 'D1a', name: '호스 눌러 막기', cam: 'hose',
      guide: '콕이 열려 호스로 물이 나와요.\n먼저 무엇을 할까요?',
      ch: [
        { t: '호스를 엄지·검지로 눌러 막기', ok: true },
        { t: '병 입구에 호스를 대고 그냥 받기', bad: MOUTH },
        { t: '콕부터 잠그기', bad: '콕은 병을 채우고\n호스를 뺀 뒤에 잠가요.' }
      ],
      run: function () {
        return tween(S, 'hand', 1, .4, easeOut).then(function () { return tween(S, 'slide', 0, .8, easeBack); })
          .then(function () { return tween(S, 'pinch', 1, .45, easeIO); })
          .then(function () { say('눌러 막아야 옮기는 동안\n물이 새지 않아요.', 'ok'); return wait(1600); });
      }
    },
    {
      id: 'D1b', name: '호스 끝을 병 바닥까지', cam: 'mid',
      guide: '물을 막았어요.\n호스 끝은 어디에 둘까요?',
      ch: [
        { t: '호스 끝을 병 입구에만 걸치기', bad: MOUTH },
        { t: '호스 끝을 병 바닥까지 넣기', ok: true },
        { t: '손가락 먼저 풀기', bad: '바닥까지 넣은 뒤에 풀어요.\n지금 풀면 물이 쏟아져요.' }
      ],
      run: function () {
        return Promise.all([tween(S, 'tipX', 1000, 1.1, easeIO), tween(S, 'tipY', 430, 1.1, easeIO)])
          .then(function () { tween(S, 'vol', 1, .5); return tween(S, 'tipY', 762, 1.4, easeIO); })
          .then(function () { say('바닥부터 채워야\n공기와 섞이지 않아요.', 'ok'); return wait(1500); });
      }
    },
    {
      id: 'D1c', name: '손가락 풀기', cam: 'mid',
      guide: '호스 끝이 병 바닥에 닿았어요.\n이제 물을 받으려면?',
      ch: [
        { t: '마개 끼우기', bad: '아직 물을 받지 않았어요.\n먼저 손가락을 풀어요.' },
        { t: '호스 끝을 물 위로 들기', bad: '끝이 물 밖으로 나오면\n떨어지며 공기가 섞여요.' },
        { t: '손가락 풀기', ok: true }
      ],
      run: function () {
        return tween(S, 'pinch', 0, .4, easeIO)
          .then(function () { tween(S, 'hand', 0, .6); tween(S, 'slide', 1, .8, easeIO); say('호스 끝이 잠긴 채 채워져\n공기와 닿지 않아요.', 'ok'); return until(function () { return S.fill >= .55; }); });
      }
    },
    {
      id: 'D1d', name: '살짝 넘칠 때까지', cam: 'mid',
      guide: '물이 바닥부터 차올라요.\n언제까지 받을까요?',
      ch: [
        { t: '지금 호스 빼기', guard: function () { return S.over < .4 ? { bad: '넘치기 전에 빼면 병이 덜 차고\n공기가 들어가요.' } : { info: '먼저 넘친 것을 확인해요.' }; } },
        { t: '살짝 넘친 것 확인', ok: true, guard: function () { return S.over < .4 ? { info: '아직 차는 중이에요.\n넘칠 때까지 지켜봐요.' } : null; } },
        { t: '콕 잠그기', bad: '넘친 뒤 호스를 빼고 나서\n콕을 잠가요.' }
      ],
      demoWait: function () { return S.over >= .5; },
      run: function () { say('살짝 넘치게 받아야\n병 안에 공기가 남지 않아요.', 'ok'); return wait(1200); }
    },
    {
      id: 'D1e', name: '천천히 호스 빼기', cam: 'mid',
      guide: '병이 가득 차 넘치고 있어요.\n다음 동작은?',
      ch: [
        { t: '호스를 천천히 빼기', ok: true },
        { t: '마개 끼우기', bad: '호스가 아직 병 안에 있어요.' },
        { t: '호스를 확 잡아 빼기', bad: '확 빼면 물이 출렁여\n공기가 들어가요.' }
      ],
      run: function () {
        return tween(S, 'tipY', 430, 2.6, easeIO)
          .then(function () { return Promise.all([tween(S, 'tipX', 1150, 1, easeIO), tween(S, 'tipY', 650, 1, easeIO)]); })
          .then(function () { tween(S, 'vol', 0, .5); say('천천히 빼야\n수면이 흔들리지 않아요.', 'ok'); return wait(1000); });
      }
    },
    {
      id: 'D1f', name: '물통 콕 잠그기', cam: 'tank',
      guide: '호스를 병에서 꺼냈어요.\n다음 동작은?',
      ch: [
        { t: '마개 끼우기', bad: '호스에서 물이 계속 나와요.\n먼저 물을 멈춰요.' },
        { t: '호스를 병에 다시 넣기', bad: '다시 넣으면 출렁여\n기포가 생길 수 있어요.' },
        { t: '물통 콕 레버 잠그기', ok: true }
      ],
      run: function () {
        return tween(S, 'lvHand', 1, .3, easeOut)
          .then(function () { return tween(S, 'lever', 1, .7, easeBack); })
          .then(function () { say('콕을 잠가 물을 멈췄어요.\n이제 마개 차례예요.', 'ok'); return wait(1000); })
          .then(function () { tween(S, 'lvHand', 0, .4); return camTo('hose', 1.2); })
          .then(function () { return Promise.all([tween(S, 'tipX', 1290, 1, easeIO), tween(S, 'tipY', 600, 1, easeIO)]); })
          .then(function () { return wait(500); });
      }
    },
    {
      id: 'D1g', name: '마개를 수직으로', cam: 'neck',
      guide: '병이 가득 찬 채예요.\n마개는 어떻게 끼울까요?',
      ch: [
        { t: '물을 조금 따라 내고 끼우기', bad: '따라 내면 공기가 남아요.\n가득 찬 채로 끼워요.' },
        { t: '마개를 수직으로 끼우기', ok: true },
        { t: '마개를 비스듬히 끼우기', bad: '비스듬히 끼우면\n마개 밑에 공기가 갇혀요.' }
      ],
      enter: function () { S.stopDY = -170; tween(S, 'vol', 0, .4); tween(S, 'hoseA', 0, .8); tankFade(0); return tween(S, 'stop', 1, .5); },
      run: function () {
        var my = runId;
        setTimeout(function () { if (my === runId) say('넘친 물이 밀려 나오며\n닫혔어요.', 'ok'); }, 850);
        return tween(S, 'stopDY', 0, 1.1, easeIO)
          .then(function () { S.seat = 1; S.over = .9; splash(); return tween(S, 'squash', 1, .08, easeOut); })
          .then(function () { return tween(S, 'squash', 0, .14, easeOut); })
          .then(function () { return wait(1600); });
      }
    },
    {
      id: 'D1h', name: '기포 확인', cam: 'flip',
      guide: '마개를 끼웠어요.\n마지막으로 할 일은?',
      ch: [
        { t: '세게 흔들어 보기', bad: '흔들지 말고\n눈으로만 확인해요.' },
        { t: '확인하지 않고 다음 자리로', bad: '기포가 있으면\n용존산소 값이 달라져요.' },
        { t: '병을 들어 기포 확인하기', ok: true }
      ],
      enter: function () { S.seat = 1; return tween(S, 'vol', 0, .4); },
      run: function () {
        return tween(S, 'hold', 1, .5, easeOut)
          .then(function () { var up = tween(S, 'lift', -260, 1, easeIO); return wait(350).then(function () { return Promise.all([up, tween(S, 'flip', 1, 1.3, easeIO)]); }); })
          .then(function () { return wait(250); })
          .then(function () { S.lensX = 940; tween(S, 'lens', 1, .3); return tween(S, 'lensX', 1060, 1.6, easeIO); })
          .then(function () { tween(S, 'lens', 0, .3); tween(S, 'ok', 1, .3); return tween(S, 'okDraw', 1, .5, easeOut); })
          .then(function () { say('기포가 없어야 녹아 있는\n산소량이 그대로예요.', 'ok'); return wait(1400); });
      }
    }
  ];

  // ───────────────────────────── 진행
  var prog = $('prog'), chBox = $('choices'), miss = 0, idx = -1, busy = false, demo = false, runId = 0;
  STEPS.forEach(function () { prog.appendChild(document.createElement('li')); });

  function setProg() {
    Array.prototype.forEach.call(prog.children, function (li, i) { li.className = i < idx ? 'done' : (i === idx ? 'now' : ''); });
  }
  function showChoices(step) {
    chBox.innerHTML = '';
    step.ch.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ch';
      b.style.setProperty('--d', (i * .08) + 's');
      b.innerHTML = '<span class="ch-k">' + (i + 1) + '</span><span class="ch-t"></span>';
      b.lastChild.textContent = c.t;
      b.addEventListener('click', function () { pick(i); });
      chBox.appendChild(b);
      requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('in'); }); });
    });
  }
  function buttons() { return Array.prototype.slice.call(chBox.children); }

  /** 보기를 기다리는 동안 카메라가 6 초에 1.5 % 천천히 다가감(정지 화면 방지) */
  function breathe() {
    var z = .985, c0 = { x: cam.x, y: cam.y, w: cam.w, h: cam.h };
    tween(cam, 'w', c0.w * z, 6, easeIO); tween(cam, 'h', c0.h * z, 6, easeIO);
    tween(cam, 'x', c0.x + c0.w * (1 - z) / 2, 6, easeIO); tween(cam, 'y', c0.y + c0.h * (1 - z) / 2, 6, easeIO);
  }
  function go(i) {
    var my = runId;
    idx = i; setProg();
    if (i >= STEPS.length) { finish(); return; }
    var st = STEPS[i];
    $('stepName').textContent = '단계 ' + (i + 1) + ' / ' + STEPS.length;
    busy = true;
    Promise.all([camTo(st.cam), st.enter ? st.enter() : null]).then(function () {
      if (my !== runId) return;
      say(st.guide);
      showChoices(st);
      busy = false;
      breathe();
      if (demo) autoPick(my);
    });
  }

  var backT = null;
  function guideBack() {
    var bk = idx, m1 = runId;
    clearTimeout(backT);
    backT = setTimeout(function () { if (m1 === runId && idx === bk && !busy) say(STEPS[bk].guide); }, 2800);
  }
  function pick(i) {
    if (busy || idx < 0 || idx >= STEPS.length) return;
    var st = STEPS[idx], c = st.ch[i], b = buttons()[i];
    if (!c || !b) return;
    var r = c.guard ? c.guard() : null;
    if (r && r.info) { say(r.info); guideBack(); return; }
    if ((r && r.bad) || c.bad) {
      miss++; $('miss').textContent = '실수 ' + miss;
      $('miss').classList.remove('bump'); void $('miss').offsetWidth; $('miss').classList.add('bump');
      b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong');
      say((r && r.bad) || c.bad, 'bad');
      guideBack();
      return;
    }
    busy = true;
    var my = runId;
    buttons().forEach(function (x, j) { x.disabled = true; if (j !== i) x.classList.add('dim'); });
    b.classList.add('right');
    capT.classList.add('dim');
    st.run().then(function () { if (my === runId) go(idx + 1); });
  }

  function autoPick(my) {
    var st = STEPS[idx], k = -1;
    st.ch.forEach(function (c, j) { if (c.ok) k = j; });
    wait(1700).then(function () { return st.demoWait ? until(st.demoWait) : null; }).then(function () {
      if (my === runId && demo && !busy) pick(k);
    });
  }

  function finish() {
    busy = true;
    $('stepName').textContent = '채수 완료';
    chBox.innerHTML = '';
    tween(S, 'ok', 0, .5); tween(S, 'hold', 0, .4); tween(S, 'hoseA', 1, 1.2); tankFade(1);
    Promise.all([tween(S, 'flip', 0, 1.1, easeIO), camTo('wide', 1.6)])
      .then(function () { return tween(S, 'lift', 0, .8, easeIO); })
      .then(function () {
        $('title').querySelector('.sv-title').textContent = '채수 완료';
        $('title').querySelector('.sv-tsub').textContent = '실수 ' + miss + '번 · 기포 없이 300 mL';
        tween(S, 'title', 1, .8);
        say(miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 ② 시약 넣기.', 'ok');
        demo = false; $('btnDemo').classList.remove('on');
        var c0 = { x: cam.x, y: cam.y, w: cam.w, h: cam.h }, z = .97;
        tween(cam, 'w', c0.w * z, 4, easeOut); tween(cam, 'h', c0.h * z, 4, easeOut);
        tween(cam, 'x', c0.x + c0.w * (1 - z) / 2, 4, easeOut); tween(cam, 'y', c0.y + c0.h * (1 - z) / 2, 4, easeOut);
        Array.prototype.forEach.call(prog.children, function (li, i) { setTimeout(function () { li.classList.add('shine'); }, i * 60); });
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'ch ch-one';
        b.innerHTML = '<span class="ch-k">②</span><span class="ch-t">시약 넣기 · 다음 시안</span>';
        b.disabled = true;
        chBox.appendChild(b);
        requestAnimationFrame(function () { requestAnimationFrame(function () { b.classList.add('in'); }); });
      });
  }

  function start() {
    runId++;
    tweens.forEach(function (w) { w.res(); }); tweens = [];
    fresh(); miss = 0; idx = -1; busy = true;
    var tg = $('tankG'); tg.style.opacity = ''; tg.style.transition = '';
    $('miss').textContent = '실수 0';
    $('stepName').textContent = '';
    chBox.innerHTML = '';
    capT.className = '';
    $('title').querySelector('.sv-title').textContent = '① 채수';
    $('title').querySelector('.sv-tsub').textContent = '사이펀으로 BOD병에 시료 받기';
    camSet('wide');
    var app = $('app'), my = runId;
    app.classList.remove('go'); sv.classList.remove('callout-on', 'callout-off');
    void sv.getBoundingClientRect();
    requestAnimationFrame(function () {
      app.classList.add('go');
      sv.classList.add('callout-on');
      tween(S, 'title', 1, .9);
      setProg();
      wait(3400).then(function () {
        if (my !== runId) return;
        sv.classList.add('callout-off');
        tween(S, 'title', 0, .6);
        go(0);
      });
    });
  }

  // ───────────────────────────── 입력
  document.addEventListener('keydown', function (e) {
    if (e.repeat) return;
    if (e.key >= '1' && e.key <= '3') pick(+e.key - 1);
  });
  $('btnRe').addEventListener('click', function () { demo = false; $('btnDemo').classList.remove('on'); start(); });
  $('btnDemo').addEventListener('click', function () {
    demo = !demo;
    $('btnDemo').classList.toggle('on', demo);
    if (demo) { if (idx >= STEPS.length || idx < 0) start(); else if (!busy) autoPick(runId); }
  });

  Object.defineProperty(window, '__mg', { value: { state: function () { return { step: idx, id: STEPS[idx] ? STEPS[idx].id : 'end', miss: miss, busy: busy, fill: S.fill, over: S.over, lever: S.lever, pinch: S.pinch, tipX: S.tipX, tipY: S.tipY, stopDY: S.stopDY }; } } });

  fresh();
  requestAnimationFrame(frame);
  start();
})();
