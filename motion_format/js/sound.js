/* 말소리 · 효과음 · 빠르기
 *  - 말소리: 기기에 든 한국어 음성(브라우저 speechSynthesis)이 자막을 읽는다. 음성이 없으면 조용히 자막만.
 *  - 효과음: 소리 파일 없이 Web Audio 로 만든다. 어떤 동작에 어떤 소리를 낼지는 아래 MAP 표 한 곳.
 *      표의 이름은 장면이 움직이는 상태 값(tween 의 키) — 엔진이 tween 을 시작할 때 MGSound.on() 을 부른다.
 *      [소리, 0 또는 1] 이면 그 값으로 갈 때만, [소리] 면 늘.
 *  - 물 흐르는 소리: 장면의 flow() 가 0–1 로 알려 주면 그 크기로 이어서 낸다.
 *  - 켜고 끔·빠르기는 localStorage 'lab2d_sound' 에 남는다. 주소 ?speed=1 · ?mute 로 그때만 바꿀 수 있다(검사·녹화용).
 */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), KEY = 'lab2d_sound', SPEEDS = [1, 1.5, 2];
  var set = { voice: true, fx: true, speed: 1.5 };
  try { var o = JSON.parse(localStorage.getItem(KEY) || '{}'); ['voice', 'fx'].forEach(function (k) { if (typeof o[k] === 'boolean') set[k] = o[k]; }); if (SPEEDS.indexOf(o.speed) >= 0) set.speed = o.speed; } catch (e) { /* 저장을 못 읽으면 기본값 */ }
  if (parseFloat(q.get('speed')) > 0) set.speed = Math.min(4, parseFloat(q.get('speed')));
  if (q.has('mute')) set.voice = set.fx = false;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { /* 저장 막힘 */ } }

  // ───────────────────────────── 효과음
  var C = null, out = null, noise = null, water = null;
  function ctx() {
    if (C) return C;
    var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    try { C = new A(); } catch (e) { return null; }
    out = C.createGain(); out.gain.value = .55; out.connect(C.destination);
    noise = C.createBuffer(1, C.sampleRate * 2, C.sampleRate);
    var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return C;
  }
  function env(g, t, a, d, v) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  /** 음 하나: f → f2 로 미끄러지는 음 */
  function tone(f, f2, d, v, type, at) {
    var t = C.currentTime + (at || 0), s = C.createOscillator(), g = C.createGain();
    s.type = type || 'sine'; s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f2, t + d);
    env(g, t, .006, d, v); s.connect(g); g.connect(out); s.start(t); s.stop(t + d + .05);
  }
  /** 바람·물·마찰: 걸러 낸 잡음 */
  function hiss(f, f2, qv, d, v, at, a) {
    var t = C.currentTime + (at || 0), s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain();
    s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = qv; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d);
    env(g, t, a || .01, d, v); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + d + (a || 0) + .06);
  }
  var FX = {
    tap: function () { tone(620, 430, .06, .16); },
    right: function () { tone(784, 784, .16, .2, 'triangle'); tone(1175, 1175, .34, .2, 'triangle', .09); },
    wrong: function () { tone(220, 165, .2, .2, 'triangle'); tone(165, 123, .28, .2, 'triangle', .13); },
    title: function () { [523, 659, 784].forEach(function (f, i) { tone(f, f, .5, .12, 'triangle', i * .09); }); },
    done: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, f, .6, .15, 'triangle', i * .1); }); },
    whoosh: function () { hiss(350, 1300, 1.1, .3, .12, 0, .12); },
    pop: function () { tone(420, 840, .09, .16); },
    soft: function () { hiss(700, 420, .8, .11, .14, 0, .03); },
    click: function () { hiss(3200, 2200, 2, .035, .5); tone(300, 190, .06, .22, 'triangle', .02); },
    clunk: function () { tone(1900, 1500, .12, .12); tone(330, 190, .13, .3, 'triangle'); hiss(2600, 1400, 3, .05, .25); },
    glass: function () { tone(2350, 2300, .3, .08); tone(3520, 3480, .2, .05, 'sine', .01); },
    squeak: function () { tone(520, 760, .12, .05, 'sawtooth'); },
    puff: function () { hiss(900, 350, .8, .24, .3, 0, .04); },
    suck: function () { hiss(350, 1100, 1.6, .5, .14, 0, .1); },
    drop: function () { var f = 900 + Math.random() * 350; tone(f, f * 1.75, .07, .13); },
    splash: function () { hiss(1600, 600, .7, .4, .4); for (var i = 0; i < 4; i++) tone(700 + Math.random() * 700, 1500 + Math.random() * 500, .07, .08, 'sine', .08 + i * .07); },
    slosh: function () { hiss(420, 900, 1.2, .28, .24, 0, .1); hiss(850, 380, 1.2, .3, .2, .34, .1); },
    ding: function () { tone(1319, 1319, .5, .13, 'triangle'); tone(1976, 1976, .6, .09, 'sine', .05); },
    write: function () { for (var i = 0; i < 4; i++) hiss(3200 + Math.random() * 1500, 2300, 1.4, .07, .13, i * .1, .02); },
    stamp: function () { tone(170, 70, .16, .5); hiss(900, 300, .8, .07, .5); },
    step: function () { for (var i = 0; i < 6; i++) { tone(150, 85, .07, .2, 'sine', i * .24); hiss(1300, 700, 1, .04, .08, i * .24); } },
    bus: function () { tone(62, 88, 1.3, .26, 'sawtooth'); hiss(260, 420, .8, 1.2, .16, 0, .3); }
  };
  var lastAt = {};
  function fx(n) {
    if (!set.fx || !FX[n] || !ctx() || C.state !== 'running') return;
    var t = C.currentTime; if (t - (lastAt[n] || -9) < (n === 'drop' ? .09 : .05)) return;   // 같은 소리가 한꺼번에 겹치지 않게
    lastAt[n] = t; FX[n]();
  }

  // 동작(상태 값 이름) → 소리
  var BASE = {
    hand: ['soft', 1], stHand: ['soft', 1], cyHand: ['soft', 1], hold: ['soft', 1],
    lever: ['click'], cock: ['click'], squash: ['clunk', 1], stopX: ['glass'],
    flip: ['slosh'], swirl: ['slosh', 1], puff: ['puff', 1], pinch: ['squeak', 1],
    lens: ['pop', 1], tipLens: ['pop', 1], read: ['pop', 1], men: ['pop', 1], zero: ['ding', 1],
    ok: ['ding', 1], chk: ['ding', 1], ep: ['ding', 1], tick: ['ding', 1], res: ['pop', 1], hang: ['drop', 1]
  };
  var MAP = {
    home: { 0: ['pop', 1], 1: ['pop', 1], 2: ['pop', 1], 3: ['pop', 1], 4: ['pop', 1] },
    travel: { wx: ['step'], bx: ['bus'] },
    waiting: { slip: ['soft', 1], id: ['soft', 1], open: ['write', 1], coat: ['soft', 1], bib: ['pop', 1] },
    oral: { card: ['whoosh'] },
    sulfuric: { rot: ['slosh'], chk: ['ding', 1] },
    report: { pen: ['soft', 1], a: ['write', 1], type: ['pop', 1], c1: ['write', 1], c2: ['write', 1], c3: ['write', 1], c4: ['write', 1],
      f1: ['write', 1], f2: ['write', 1], f3: ['write', 1], f4: ['write', 1], f5: ['write', 1], eq: ['write', 1], res: ['ding', 1], res3: ['ding', 1], note: ['write', 1], stamp: ['stamp', 1] }
  };
  function on(scene, k, from, to) {
    if (from === to) return;
    var m = (MAP[scene] || {})[k] || BASE[k];
    if (m && (m.length < 2 || m[1] === to)) fx(m[0]);
  }
  /** 물 흐르는 소리 크기(0–1) — 엔진이 매 프레임 부른다 */
  var lv = -1;
  function flow(v) {
    v = set.fx ? Math.round(Math.max(0, Math.min(1, v || 0)) * 10) / 10 : 0;
    if (v === lv || !C || C.state !== 'running') return;
    lv = v;
    if (!water) {
      if (!v) return;
      var s = C.createBufferSource(), b = C.createBiquadFilter(), l = C.createOscillator(), lg = C.createGain();
      water = C.createGain(); water.gain.value = 0; s.buffer = noise; s.loop = true;
      b.type = 'bandpass'; b.frequency.value = 850; b.Q.value = .9; l.frequency.value = 5.3; lg.gain.value = 260;
      l.connect(lg); lg.connect(b.frequency); s.connect(b); b.connect(water); water.connect(out); s.start(); l.start();
    }
    water.gain.setTargetAtTime(v * .13, C.currentTime, .09);
  }

  // ───────────────────────────── 말소리
  var SS = window.speechSynthesis, talkEnd = 0, talking = null, dead = 0;
  function koVoice() {
    var v = SS ? SS.getVoices() : [], ko = v.filter(function (x) { return /^ko/i.test(x.lang); });
    return { none: v.length > 0 && !ko.length, v: ko.filter(function (x) { return /google|natural|online/i.test(x.name); })[0] || ko[0] || null };
  }
  function canTalk() { return !!SS && dead < 2 && !koVoice().none; }
  /** 화면 글 → 읽는 말(단위·기호) */
  function spoken(t) {
    return t.replace(/\n/g, ' ').replace(/mg\/L/g, '밀리그램 퍼 리터').replace(/mL/g, '밀리리터').replace(/\bBOD병/g, '비오디병').replace(/\bBOD\b/g, '비오디').replace(/\bDO\b/g, '디오')
      .replace(/(\d)\s*N\b/g, '$1 노르말').replace(/(\d)\s*M\b/g, '$1 몰').replace(/(\d+)\/(\d+)을/g, '$2분의 $1을').replace(/(\d)\s*×\s*/g, '$1 곱하기 ')
      .replace(/([A-Z])\([^)]*\)/g, '$1').replace(/[①-⑨]/g, function (c) { return ' ' + '일이삼사오육칠팔구'[c.charCodeAt(0) - 9312] + '번 '; }).replace(/\s*=\s*/g, ', ').replace(/[·—→]/g, ', ').replace(/[「」]/g, '').replace(/V₁/g, '브이 일').replace(/V₂/g, '브이 이').replace(/\s+/g, ' ').trim();
  }
  function hush() { talkEnd = 0; talking = null; if (SS) try { SS.cancel(); } catch (e) { /* 없음 */ } }
  function talk(text) {
    hush();
    if (!set.voice || !canTalk()) return;
    var s = spoken(text || ''); if (!s) return;
    var u = new SpeechSynthesisUtterance(s), v = koVoice().v, rate = set.speed > 1.5 ? 1.35 : set.speed > 1 ? 1.18 : 1;
    u.lang = 'ko-KR'; if (v) u.voice = v; u.rate = rate; u.volume = 1;
    talking = u; talkEnd = performance.now() + 700;          // 0.7초 안에 시작하지 않으면 기다리지 않는다
    u.onstart = function () { dead = 0; if (talking === u) talkEnd = performance.now() + Math.min(9000, 900 + s.length * 210 / rate); };   // 끝남 신호가 오지 않는 기기 대비 상한
    u.onend = function () { if (talking === u) { talkEnd = 0; talking = null; } };
    u.onerror = function (e) { if (talking === u) { talkEnd = 0; talking = null; } if (/synthesis|unavailable/.test(e.error || '')) dead++; };
    try { SS.speak(u); } catch (e) { talkEnd = 0; }
  }
  function speaking() { return performance.now() < talkEnd; }

  // ───────────────────────────── 단추: 넓은 화면 = 위 띠, 좁은 화면 = 아래 도구 줄
  var box = document.createElement('div'), B = {};
  box.className = 'snd';
  [['voice', '말소리'], ['fx', '효과음'], ['speed', '']].forEach(function (d) {
    var b = B[d[0]] = document.createElement('button');
    b.type = 'button'; b.className = 'tl'; b.id = 'snd-' + d[0]; b.textContent = d[1];
    b.addEventListener('click', function () {
      if (d[0] === 'speed') { var i = SPEEDS.indexOf(set.speed); set.speed = SPEEDS[(i + 1) % SPEEDS.length]; }
      else set[d[0]] = !set[d[0]];
      if (d[0] === 'voice') { if (set.voice) talk('말소리를 켰어요.'); else hush(); }
      if (d[0] === 'fx' && set.fx) fx('right');
      save(); paint();
    });
    box.appendChild(b);
  });
  function paint() {
    ['voice', 'fx'].forEach(function (k) { B[k].classList.toggle('on', set[k]); B[k].setAttribute('aria-pressed', set[k]); });
    B.voice.hidden = !canTalk();
    B.speed.textContent = set.speed + '배속'; B.speed.setAttribute('aria-label', '빠르기 ' + set.speed + '배, 누르면 바뀜');
    document.documentElement.style.setProperty('--pace', (1 / set.speed).toFixed(3));   // css 의 등장 시간도 같이 빨라진다
  }
  var mq = window.matchMedia('(max-width: 820px)');
  function place() { var t = document.querySelector(mq.matches ? '#bar .tools' : '#top .meta'); if (t) t.insertBefore(box, t.firstChild); }
  place(); paint();
  if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);
  if (SS && SS.addEventListener) SS.addEventListener('voiceschanged', paint);

  // 브라우저는 처음 한 번 눌러야 소리를 허락한다
  function wake() { if (set.fx && ctx() && C.state === 'suspended') C.resume(); }
  ['pointerdown', 'keydown'].forEach(function (e) { window.addEventListener(e, wake, true); });
  wake();
  document.addEventListener('visibilitychange', function () { if (document.hidden) { hush(); if (C) C.suspend(); } else if (C) C.resume(); });
  window.addEventListener('pagehide', hush);

  window.MGSound = { fx: fx, on: on, flow: flow, talk: talk, hush: hush, speaking: speaking, set: set, spoken: spoken, names: Object.keys(FX) };
})();
