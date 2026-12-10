/* 펜 실습 노트 — 태블릿을 세로로 세워 펜으로 쓰는 연습장(paper.html)
 *  - 양식·모범답안은 js/sheet.js 한 곳. 여기에는 필기(획)·지우개·저장·문제 만들기·겹쳐 보기만 있다.
 *  - 획은 용지 좌표(1000 × 1320)로 기억해 화면 크기가 바뀌어도 그대로다: {p:[x,y,굵기, …]}
 *  - 펜이 한 번이라도 닿으면 손가락·손바닥은 그리지 않고 종이만 움직인다(손바닥 막기). 펜이 없으면 손가락으로 쓴다.
 *  - 쓰는 방법 둘: 따라 쓰기(trace, 빨간 본보기 위에 겹쳐 쓴다) · 빈칸에 쓰기(blank, 쓰고 나서 모범답안으로 채점). 쓴 것은 방법마다 따로 남는다.
 *    주소로 바로 열기(홈페이지용): paper.html?mode=trace · ?mode=blank · &a=4.60(가상의 a)
 *  - 쓰던 내용은 이 기기(localStorage 'lab2d_paper')에만 남는다.
 */
(function () {
  'use strict';
  var S = window.SHEET, $ = function (i) { return document.getElementById(i); };
  var ink = $('ink'), g = ink.getContext('2d', { desynchronized: true }) || ink.getContext('2d'), sheet = $('sheet'), desk = $('desk');
  var KEY = 'lab2d_paper', strokes = [], redo = [], v, penSeen = false, finger = true, big = false, tool = 'pen', mode = 'blank', marks = [0, 0, 0, 0, 0], k = 1;
  var INK = '#1d2a6b';

  // 실험 화면 위에 겹쳐 열리므로, 돌아가기는 그 틀을 닫는다
  var IN = window.__PQ !== undefined || /[?&]in=1/.test(location.search);
  if (IN) $('mBack').addEventListener('click', function (e) { e.preventDefault(); parent.postMessage('pen-shut', '*'); });

  // ───────────────────────────── 문제
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function fresh() {
    var a = Math.round((3.4 + Math.random() * 3.4) * 20) / 20, b = pick([0, 0, 0, .2, .5]);
    return { b0: b, a: a, f: pick([.98, 1, 1, 1.02]), V1: 300, V2: 200, R: 2, gas: pick(Object.keys(S.GAS)) };
  }
  /** 실험 끝 화면에서 건네준 가상의 a(paper.html?a=4.60). 없으면 눈금을 그림에서 읽는 문제 */
  var QS = window.__PQ || location.search, QM = /[?&]mode=(trace|blank)/.exec(QS), Q = /[?&]a=(\d+(?:\.\d+)?)/.exec(QS), GA = Q && +Q[1] > 0 && +Q[1] <= 20 ? +Q[1] : 0;
  function load() {
    try { var o = JSON.parse(localStorage.getItem(key()) || 'null'); if (o && o.v && (!GA || (o.v.given && o.v.a === GA)) && S.GAS[o.v.gas] && Array.isArray(o.s)) { v = o.v; strokes = o.s; if (Array.isArray(o.m)) marks = o.m; if (o.pen) { penSeen = true; finger = false; } return true; } } catch (e) { /* 저장 못 읽음 */ }
    v = Object.assign({}, S.BASE, GA ? { a: GA, given: 1 } : {}); return false;
  }
  function key() { return KEY + (mode === 'trace' ? '_trace' : ''); }
  var saveT = 0;
  function saveNow() { clearTimeout(saveT); saveT = 0; try { localStorage.setItem(key(), JSON.stringify({ v: v, s: strokes, m: marks, pen: penSeen })); } catch (e) { /* 저장 막힘·가득 참 */ } }
  function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); }

  /** 뷰렛 확대 그림: 끝 눈금 둘레 1.6 mL */
  function burette() {
    var end = v.b0 + v.a, top = Math.floor((end - .75) * 10) / 10, P = 230, y = function (m) { return 26 + (m - top) * P; }, h = '', ly = y(end);
    h += '<defs><linearGradient id="bl" x2="1"><stop stop-color="#cfe6f6"/><stop offset="1" stop-color="#9ccbe8"/></linearGradient></defs>';
    h += '<rect x="86" y="-20" width="88" height="460" fill="#fff"/><path d="M86 ' + (ly - 13) + ' Q130 ' + (ly + 13) + ' 174 ' + (ly - 13) + ' V440 H86Z" fill="url(#bl)"/><path d="M86 ' + (ly - 13) + ' Q130 ' + (ly + 13) + ' 174 ' + (ly - 13) + '" fill="none" stroke="#2f7fae" stroke-width="3.4"/>';
    for (var i = 0; i <= 17; i++) { var m = Math.round((top + i * .1) * 10) / 10, yy = y(m), n = Math.round(m * 10), w = n % 10 === 0 ? 50 : n % 5 === 0 ? 36 : 24; if (yy > 410) break; if (m < -.001) continue;
      h += '<path d="M174 ' + yy + 'H' + (174 - w) + '" stroke="#34374e" stroke-width="' + (n % 10 === 0 ? 3 : 2) + '"/>'; if (n % 5 === 0) h += '<text x="186" y="' + (yy + 7) + '" font-size="20" font-weight="' + (n % 10 === 0 ? 800 : 600) + '" fill="#34374e">' + m.toFixed(1) + '</text>'; }
    h += '<path d="M86 -20V440M174 -20V440" stroke="#8f97cf" stroke-width="5"/>';
    // 눈높이
    h += '<path d="M20 ' + ly + 'H80" stroke="#c0505a" stroke-width="2.4" stroke-dasharray="6 5"/><path d="M6 ' + ly + 'q12 -13 25 0q-13 13 -25 0z" fill="#fff" stroke="#34374e" stroke-width="2.4"/><circle cx="18.5" cy="' + ly + '" r="4" fill="#34374e"/>';
    $('bur').innerHTML = h;
  }
  function given() {
    burette();
    $('qH').innerHTML = v.given ? 'a = ' + v.a.toFixed(2) + ' mL예요.<br>모든 내용을 적고 계산하세요' : '뷰렛 눈금을 읽고<br>노트를 완성하세요';
    $('given').innerHTML = [['처음 눈금', v.b0.toFixed(2) + ' mL'], ['끝 눈금', v.given || mode === 'trace' ? (v.b0 + v.a).toFixed(2) + ' mL' : '그림에서 읽기'], ['표준용액 역가', v.f.toFixed(2)], ['전체 시료', v.V1 + ' mL'], ['적정한 시료', v.V2 + ' mL'], ['넣은 시약', '1 mL씩 2가지'], ['가상시료', v.gas]]
      .map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    $('model').innerHTML = S.ans(v).map(function (a) { return S.handSVG(a, '#d0312d'); }).join('');
  }

  // ───────────────────────────── 그리기
  function size() {
    var w = desk.clientWidth - 16, h = desk.clientHeight - 16, fit = Math.min(w, Math.max(h * S.W / S.H, w > h ? 0 : w));
    if (w > h) fit = Math.min(w, 900);                      // 가로로 두면 폭을 넉넉히 쓰고 위아래로 움직인다
    sheet.style.width = fit * (big ? 1.5 : 1) + 'px';
    var r = sheet.clientWidth, d = Math.min(window.devicePixelRatio || 1, big ? 1.5 : 2);
    ink.width = Math.round(r * d); ink.height = Math.round(r * S.H / S.W * d); k = ink.width / S.W;
    paint();
  }
  function seg(c, p, i) {   // i 번째 점까지의 한 마디(가운데 점끼리 잇는 곡선)
    var x = p[i], y = p[i + 1], w = p[i + 2];
    c.lineWidth = w; c.beginPath();
    if (i === 0) { c.moveTo(x, y); c.lineTo(x + .01, y); }
    else {
      var x1 = p[i - 3], y1 = p[i - 2], a = i > 3 ? (p[i - 6] + x1) / 2 : x1, b = i > 3 ? (p[i - 5] + y1) / 2 : y1;
      c.moveTo(a, b); c.quadraticCurveTo(x1, y1, (x1 + x) / 2, (y1 + y) / 2);
    }
    c.stroke();
  }
  function setup(c, s) { c.setTransform(s, 0, 0, s, 0, 0); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; }
  function drawAll(c) { strokes.forEach(function (q) { for (var i = 0; i < q.p.length; i += 3) seg(c, q.p, i); tail(c, q.p); }); }
  function tail(c, p) { var n = p.length; if (n < 6) return; c.lineWidth = p[n - 1]; c.beginPath(); c.moveTo((p[n - 6] + p[n - 3]) / 2, (p[n - 5] + p[n - 2]) / 2); c.lineTo(p[n - 3], p[n - 2]); c.stroke(); }
  function paint() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ink.width, ink.height); setup(g, k); drawAll(g); ui(); }
  function ui() { $('bUn').disabled = !strokes.length && !hist.length; $('bRe').disabled = !redo.length; }

  // ───────────────────────────── 획 · 지우개 · 되돌리기(동작 단위)
  var hist = [];   // {t:'add', s} | {t:'del', l:[[자리, 획]…]}
  function push(h) { hist.push(h); redo = []; if (hist.length > 300) hist.shift(); save(); ui(); }
  function undo() {
    var h = hist.pop();
    if (!h) { if (!strokes.length) return; var s = strokes.pop(); redo.push({ t: 'add', s: s }); }
    else { if (h.t === 'add') strokes.splice(strokes.indexOf(h.s), 1); else h.l.slice().reverse().forEach(function (x) { strokes.splice(x[0], 0, x[1]); }); redo.push(h); }
    paint(); save();
  }
  function again() {
    var h = redo.pop(); if (!h) return;
    if (h.t === 'add') strokes.push(h.s); else h.l.forEach(function (x) { strokes.splice(strokes.indexOf(x[1]), 1); });
    hist.push(h); paint(); save();
  }
  function rub(x, y, out) {
    var R = 15, hit = false;
    for (var i = strokes.length - 1; i >= 0; i--) {
      var p = strokes[i].p;
      for (var j = 0; j < p.length; j += 3) {
        var ax = p[j], ay = p[j + 1], bx = j + 3 < p.length ? p[j + 3] : ax, by = j + 3 < p.length ? p[j + 4] : ay, dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
        if (Math.hypot(ax + t * dx - x, ay + t * dy - y) < R) { out.push([i, strokes[i]]); strokes.splice(i, 1); hit = true; break; }
      }
    }
    if (hit) paint();
  }

  // ───────────────────────────── 펜 입력
  var cur = null, gone = null, id = null, rect = null, pan = null, last = null;
  function pt(e) { return [(e.clientX - rect.left) * S.W / rect.width, (e.clientY - rect.top) * S.H / rect.height]; }
  function width(e) { var p = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : .5; return Math.round((1.2 + p * 2.48) * 10) / 10; }
  ink.addEventListener('pointerdown', function (e) {
    shut();
    if (e.pointerType === 'pen' && !penSeen) { penSeen = true; finger = false; paintMore(); if (cur && id !== e.pointerId) { strokes.splice(strokes.indexOf(cur), 1); cur = null; id = null; paint(); } }   // 펜보다 먼저 닿은 손바닥 자국은 지운다
    if (e.pointerType === 'touch' && !finger) { if (!pan) pan = { i: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    if (id !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); id = e.pointerId; try { ink.setPointerCapture(id); } catch (x) { /* 무시 */ }
    rect = ink.getBoundingClientRect();
    var q = pt(e);
    if (tool === 'er' || (e.buttons & 32) || (e.buttons & 2)) { gone = []; last = q; rub(q[0], q[1], gone); return; }   // 펜 옆 단추·뒤 지우개도 지우개로
    setup(g, k); cur = { p: [r1(q[0]), r1(q[1]), width(e)] }; strokes.push(cur); seg(g, cur.p, 0);
  });
  function r1(n) { return Math.round(n * 10) / 10; }
  ink.addEventListener('pointermove', function (e) {
    if (pan && e.pointerId === pan.i) { desk.scrollBy(pan.x - e.clientX, pan.y - e.clientY); pan.x = e.clientX; pan.y = e.clientY; return; }
    if (e.pointerId !== id) return;
    e.preventDefault();
    var l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (!l.length) l = [e];
    l.forEach(function (c) {
      var q = pt(c);
      if (gone) {   // 빨리 휘둘러도 지나간 자리를 빠뜨리지 않게 사이를 채운다
        var m = Math.max(1, Math.ceil(Math.hypot(q[0] - last[0], q[1] - last[1]) / 12));
        for (var j = 1; j <= m; j++) rub(last[0] + (q[0] - last[0]) * j / m, last[1] + (q[1] - last[1]) * j / m, gone);
        last = q; return;
      }
      var p = cur.p, n = p.length; if (Math.hypot(q[0] - p[n - 3], q[1] - p[n - 2]) < .9) return;
      p.push(r1(q[0]), r1(q[1]), r1(p[n - 1] * .6 + width(c) * .4)); seg(g, p, n);
    });
  });
  function up(e) {
    if (pan && e.pointerId === pan.i) pan = null;
    if (e.pointerId !== id) return;
    id = null;
    if (gone) { if (gone.length) push({ t: 'del', l: gone }); gone = null; return; }
    if (cur) { tail(g, cur.p); push({ t: 'add', s: cur }); cur = null; }
  }
  ink.addEventListener('pointerup', up); ink.addEventListener('pointercancel', up);
  ink.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  // ───────────────────────────── 단추
  var nT = 0;
  function note(s, ms) { var n = $('note'); n.textContent = s; n.classList.add('on'); clearTimeout(nT); nT = setTimeout(function () { n.classList.remove('on'); }, ms || 2600); }
  function shut() { $('more').hidden = true; $('bMore').setAttribute('aria-expanded', 'false'); }
  function setTool(t) { if (mode === 'blank' && document.body.classList.contains('ans')) showAns(false); tool = t; [['bPen', 'pen'], ['bEr', 'er']].forEach(function (b) { $(b[0]).classList.toggle('on', b[1] === t); $(b[0]).setAttribute('aria-pressed', b[1] === t); }); }
  function paintMore() { $('mTouch').lastElementChild.textContent = finger ? '켬' : '끔'; $('mTouch').setAttribute('aria-pressed', finger); $('mZoom').lastElementChild.textContent = big ? '켬' : '끔'; }
  var MK = ['채점', '○', '△', '✕'], MP = [['적정 소요량', 960, 152], ['계산식', 960, 340], ['항목 설명', 960, 560], ['계산 과정과 답', 960, 870], ['채취장치', 960, 1160]];
  function score() { var o = marks.filter(function (m) { return m === 1; }).length, d = marks.filter(Boolean).length; return d < 5 ? '동그라미를 눌러 스스로 채점해 보세요 (' + d + '/5)' : '5개 가운데 ' + o + '개를 맞혔어요'; }
  function drawMarks() {
    $('marks').innerHTML = '';
    MP.forEach(function (m, i) {
      var b = document.createElement('button'); b.type = 'button'; b.style.left = m[1] / 10 + '%'; b.style.top = m[2] / 13.2 + '%'; b.dataset.v = marks[i];
      b.textContent = marks[i] ? MK[marks[i]] : '?'; b.setAttribute('aria-label', m[0] + ' 채점: ' + MK[marks[i]]);
      b.onclick = function () { marks[i] = (marks[i] + 1) % 4; drawMarks(); save(); note(score(), 3200); };
      $('marks').appendChild(b);
    });
  }
  function showAns(on) { document.body.classList.toggle('ans', on); $('bAns').classList.toggle('on', on); $('bAns').setAttribute('aria-pressed', on); if (on) { drawMarks(); note(score(), 3600); } }
  $('bPen').onclick = function () { setTool('pen'); }; $('bEr').onclick = function () { setTool('er'); };
  $('bUn').onclick = undo; $('bRe').onclick = again;
  /** 쓰는 방법 바꾸기. 쓴 것은 방법마다 따로 두고, 새로 시작하는 쪽은 지금 문제를 이어받는다 */
  function setMode(m) {
    var b = document.body.classList;
    if (m !== mode) {
      if (b.contains('ans')) showAns(false);
      saveNow(); var now = v; mode = m; strokes = []; hist = []; redo = []; marks = [0, 0, 0, 0, 0];
      if (!load() || !strokes.length) v = now;
    }
    b.toggle('trace', m === 'trace'); red(m === 'trace');
    $('ansT').textContent = m === 'trace' ? '빨간 글자' : '모범답안'; $('mMode').textContent = m === 'trace' ? '빈칸에 쓰기로 바꾸기' : '따라 쓰기로 바꾸기';
    given(); paint();
  }
  function red(on) { document.body.classList.toggle('red', on); $('bAns').classList.toggle('on', on); $('bAns').setAttribute('aria-pressed', on); }
  function start(m) { setMode(m); try { localStorage.setItem(KEY + '_mode', m); } catch (e) { /* 저장 막힘 */ } $('q').hidden = true; note(m === 'trace' ? '빨간색 글자대로 따라 써 보세요.' : '빈칸에 새로 적어 보세요. 다 쓰면 모범답안을 눌러요.', 3600); }
  $('bQ').onclick = function () { shut(); $('q').hidden = false; $(mode === 'trace' ? 'qTr' : 'qGo').focus(); };
  $('qGo').onclick = function () { start('blank'); }; $('qTr').onclick = function () { start('trace'); };
  $('mMode').onclick = function () { shut(); start(mode === 'trace' ? 'blank' : 'trace'); };
  $('bAns').onclick = function () { shut(); if (mode === 'trace') red(!document.body.classList.contains('red')); else showAns(!document.body.classList.contains('ans')); };
  $('bMore').onclick = function () { var m = $('more'); m.hidden = !m.hidden; $('bMore').setAttribute('aria-expanded', !m.hidden); };
  function wipe() { strokes = []; hist = []; redo = []; marks = [0, 0, 0, 0, 0]; if (mode === 'blank') showAns(false); paint(); save(); }
  $('mNew').onclick = function () { shut(); if (strokes.length && !arm(this, '지우고 새 문제 받기')) return; v = fresh(); given(); wipe(); $('q').hidden = false; };
  $('mClr').onclick = function () {
    if (!strokes.length) { shut(); return; }
    shut(); var l = strokes.map(function (s, i) { return [0, s]; }); strokes = []; push({ t: 'del', l: l.reverse() }); paint(); note('모두 지웠어요. 되돌리기를 누르면 살아나요.');
  };
  /** 한 번 더 눌러야 실행(쓴 것이 사라지는 단추) */
  function arm(b, t) { if (b.dataset.arm) { delete b.dataset.arm; b.textContent = '새 문제로 다시'; return true; } $('more').hidden = false; b.dataset.arm = 1; b.textContent = t; setTimeout(function () { delete b.dataset.arm; b.textContent = '새 문제로 다시'; }, 3500); return false; }
  $('mTouch').onclick = function () { finger = !finger; paintMore(); note(finger ? '손가락으로도 써져요.' : '펜으로만 써져요. 손가락은 종이를 움직여요.'); shut(); };
  $('mZoom').onclick = function () { big = !big; paintMore(); shut(); size(); };
  $('mSave').onclick = function () {
    shut();
    var c = document.createElement('canvas'), z = 2, x; c.width = S.W * z; c.height = S.H * z; x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.setTransform(z, 0, 0, z, 0, 0); S.draw(x, getComputedStyle($('form')).fontFamily); setup(x, z); drawAll(x);
    var d = new Date(), n = '용존산소_실습노트_' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '.png';
    c.toBlob(function (b) {
      var C = window.claude && window.claude.use;
      if (C) { C.call(window.claude, 'downloads').then(function (w) { if (!w) throw 0; return w.save({ filename: n, data: b }); }).then(function () { note('저장했어요.'); }, function () { note('이 화면에서는 저장할 수 없어요. 화면 캡처를 이용하세요.', 3600); }); return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = n; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 9000); note('그림으로 저장했어요.');
    }, 'image/png');
  };
  document.addEventListener('keydown', function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) again(); else undo(); } if (e.key === 'Escape') { $('q').hidden = true; shut(); } });

  // ───────────────────────────── 시작
  $('form').innerHTML = S.svg();
  if (QM) mode = QM[1]; else try { if (localStorage.getItem(KEY + '_mode') === 'trace') mode = 'trace'; } catch (e) { /* 저장 못 읽음 */ }
  var had = load(); setMode(mode); paintMore(); size();
  if (had && strokes.length) { $('q').hidden = true; note('쓰던 노트를 이어서 열었어요.'); } else if (QM) start(mode);
  if (!IN && window.self !== window.top) $('mBack').hidden = true;   // 홈페이지 안에 넣어 쓸 때
  if (window.ResizeObserver) { var ro = new ResizeObserver(size); ro.observe(desk); } else window.addEventListener('resize', size);
  window.__paper = { state: function () { return { strokes: strokes.length, v: v, finger: finger, pen: penSeen, marks: marks, tool: tool, mode: mode }; } };
})();
