/* 시작 화면 · 박스 메뉴 · 진행 순서(큐)
 *  원본: menu_mockups/b.html + js/mock.js (확정 시안 B). 엔진과는 window.MGFlow 로만 만난다.
 *   MGFlow.pick(q, scenes)       처음에 열 장면(?run 첫 파트 · 주소 없으면 시작 화면) — 없으면 null
 *   MGFlow.boot(SC, scenes)      장면이 정해진 직후: 시작 화면이면 화면을 세운다
 *   MGFlow.after(SC, demo, sc)   장면이 끝났을 때: 「다음」 단추 정보 {k,t,search,auto} 또는 null
 *  주소: ?run=4,5,7 파트 번호 순서 · ?unlock 처음 한 번은 순서대로 잠금 풀기 · ?demo 시연 보기
 *  저장: localStorage 'lab2d_practice_done' (1–3 파트를 마치면 「실험 진행」「골라서 진행」이 열린다)
 */
(function () {
  'use strict';
  var KEY = 'lab2d_practice_done';
  var q = new URLSearchParams(location.search);
  var scenes = [];

  var NAMES = { 1: '준비물', 2: '이동', 3: '번호표·대기', 4: '물 받기', 5: '시약 넣기', 6: '실기 구성평가', 7: '황산 넣기', 8: '적정', 9: '보고서' };

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(v) { try { if (v === undefined) return localStorage.getItem(KEY); localStorage.setItem(KEY, v); } catch (e) { return null; } return null; }
  function unlocked() { return q.has('unlock') || !!store(); }
  function demoOn() { return q.has('demo') && q.get('demo') !== '0'; }
  function hasPart(n) { for (var i = 0; i < scenes.length; i++) if (scenes[i].part === n) return true; return false; }
  function sceneOfPart(n) { for (var i = 0; i < scenes.length; i++) if (scenes[i].part === n) return scenes[i]; return null; }
  function range(a, b) { var r = []; for (var i = a; i <= b; i++) r.push(i); return r; }

  /** ?run=4,5,7 → [4,5,7] (숫자만, 중복 뺌) */
  function runParts() {
    if (!q.has('run')) return null;
    var out = [];
    q.get('run').split(',').forEach(function (s) { var n = parseInt(s, 10); if (n >= 0 && n <= 9 && out.indexOf(n) < 0) out.push(n); });
    return out;
  }
  /** 큐 주소. at = 지금 차례 파트(없으면 목록의 첫 파트) — 같은 목록을 유지한 채 차례만 옮긴다 */
  function url(parts, demo, at) {
    var s = '?run=' + parts.join(',');
    if (at != null) s += '&at=' + at;
    if (demo) s += '&demo';
    if (q.has('unlock')) s += '&unlock';
    return s;
  }
  function homeUrl() { return q.has('unlock') ? '?unlock' : '?'; }

  // ───────────────────────────── 엔진 연결
  function pick(qq, list) {
    scenes = list;
    var r = runParts();
    if (r) {
      var at = parseInt(qq.get('at'), 10);
      if (r.indexOf(at) >= 0 && sceneOfPart(at)) return sceneOfPart(at);
      for (var i = 0; i < r.length; i++) { var s = sceneOfPart(r[i]); if (s) return s; }
    }
    if (qq.has('step') || qq.has('scene')) return null;
    return sceneOfPart(0);
  }

  function after(SC, demo, list) {
    scenes = list;
    if (SC.part === 3) store('1');
    var r = runParts();
    if (!r) return null;
    var live = r.filter(hasPart), i = live.indexOf(SC.part);
    if (i < 0) return null;
    if (i + 1 < live.length) {
      var n = live[i + 1];
      return { k: String(n), t: (NAMES[n] || sceneOfPart(n).brand) + ' · 다음 파트', search: url(r, demo, n), auto: demo };
    }
    return { k: '←', t: '처음으로', search: homeUrl(), auto: demo };
  }

  // ───────────────────────────── 박스 그림(예시 b.html 의 SVG 그대로 · 그라데이션·clip id 만 접두)
  var P = [
    { n: 4, t: '물 받기', s: '사이펀으로 BOD병에 받기', vb: '860 340 300 460',
      g: '<clipPath id="cb4"><path d="M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z"/></clipPath><g clip-path="url(#cb4)"><rect x="880" y="641" width="240" height="320" fill="url(#gWater)"/><path d="M880 641 H1120" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".8"/></g><path d="M1150 380 C1070 380 1000 410 1000 520" fill="none" stroke="#c97b4f" stroke-width="26" stroke-linecap="round"/><path d="M1150 380 C1070 380 1000 410 1000 520" fill="none" stroke="#eca274" stroke-width="18" stroke-linecap="round"/><path d="M1150 380 C1070 380 1000 410 1000 520" fill="none" stroke="#f9d2b4" stroke-width="4" stroke-linecap="round" opacity=".9"/><path d="M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/><path d="M904 640 L904 742" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/><path d="M972 498 L972 520" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>' },
    { n: 5, t: '시약 넣기', s: '시약 두 가지 넣고 섞기', vb: '880 436 240 350',
      g: '<clipPath id="cb5"><path d="M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z"/></clipPath><g clip-path="url(#cb5)"><rect x="880" y="600" width="240" height="320" fill="url(#gWater)"/><path d="M880 600 H1120" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".8"/></g><path d="M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/><path d="M904 640 L904 742" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/><path d="M972 498 L972 520" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M967 478 L1033 478 L1027 526 L973 526 Z" fill="#eef1fb" stroke="#8f97cf" stroke-width="3" opacity=".95"/><rect x="956" y="446" width="88" height="34" rx="14" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3"/><path d="M970 456 L990 456" stroke="#fff" stroke-width="5" stroke-linecap="round"/>' },
    { n: 6, t: '실기 구성평가', s: '장치 순서 · 흡수액·바이패스액', vb: '-40 -116 80 120',
      g: '<circle cx="0" cy="-92" r="17" fill="#3a3d55"/><rect x="-16" y="-72" width="32" height="50" rx="14" fill="#5b5f78"/><rect x="-13" y="-30" width="11" height="30" rx="5" fill="#3a3d55"/><rect x="2" y="-30" width="11" height="30" rx="5" fill="#3a3d55"/><path d="M-8 -72 L0 -56 L8 -72" stroke="#c9cdec" stroke-width="2.5" fill="none"/><rect x="-6" y="-58" width="12" height="15" rx="2" fill="#eef0fb"/>' },
    { n: 7, t: '황산 넣기', s: '마개 잡고 돌려 침전 녹이기', vb: '0 0 120 200',
      g: '<path d="M60 8 C42 8 38 28 40 44 L40 72 L80 72 L80 44 C82 28 78 8 60 8Z" fill="#8a90c8"/><rect x="44" y="72" width="32" height="20" rx="4" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3.5"/><rect x="14" y="92" width="92" height="100" rx="16" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5"/><path d="M17 132H103V176Q103 189 90 189H30Q17 189 17 176Z" fill="url(#gWater)" opacity=".85"/><path d="M28 104V150" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/><text x="60" y="166" text-anchor="middle" font-size="17" font-weight="800" fill="#4f57a8">H₂SO₄</text>' },
    { n: 8, t: '적정', s: '뷰렛 세척·0점 → 적정', vb: '0 0 120 200',
      g: '<rect x="48" y="6" width="24" height="136" rx="7" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5"/><rect x="51" y="52" width="18" height="88" fill="url(#gWater)" opacity=".85"/><path d="M48 22H60M48 38H56M48 54H60M48 70H56M48 86H60M48 102H56M48 118H60" stroke="#8f97cf" stroke-width="2.5" stroke-linecap="round"/><rect x="42" y="142" width="36" height="12" rx="4" fill="#8a90c8"/><rect x="78" y="144" width="26" height="8" rx="4" fill="#6e76c8"/><path d="M55 154 L60 180 L65 154" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/><path d="M60 188 Q54 195 60 199 Q66 195 60 188Z" fill="#6fb6de"/>' },
    { n: 9, t: '보고서', s: '결과 계산해 기록', vb: '-52 -66 104 132',
      g: '<rect x="-46" y="-60" width="92" height="120" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="4"/><rect x="-30" y="-42" width="34" height="40" rx="4" fill="#c9cdec"/><rect x="-30" y="12" width="60" height="7" rx="3.5" fill="#e0e3f3"/><rect x="-30" y="28" width="48" height="7" rx="3.5" fill="#e0e3f3"/><rect x="12" y="-40" width="20" height="7" rx="3.5" fill="#6e76c8"/>' }
  ];
  /** id 충돌 방지: 장면 defs 와 같은 이름을 쓰지 않도록 접두 */
  function pre(s) { return s.replace(/gWater/g, 'mmWater').replace(/gGlass/g, 'mmGlass').replace(/"cb(\d)"/g, '"mmcb$1"').replace(/#cb(\d)/g, '#mmcb$1'); }

  // ───────────────────────────── 화면
  var built = false, locked = false, tiles = [];
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function go(parts) { location.search = url(parts, demoOn()); }

  function build() {
    if (built) return; built = true;
    var SRC = (window.MG && MG.src) || { title: '', item: '', method: '', refs: [] };
    locked = !unlocked();
    var stage = document.getElementById('stage'), bar = document.getElementById('bar');
    var lockMsg = '전체 진행을 한 번 마치면 열려요';

    var h = '<svg class="m-defs" width="0" height="0" aria-hidden="true"><defs>' +
      '<linearGradient id="mmWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f6"/><stop offset="1" stop-color="#6fb6de"/></linearGradient>' +
      '<linearGradient id="mmGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient></defs></svg>' +
      '<section class="m-hero" aria-label="시작 화면">' +
      '<p class="m-kick">' + esc(SRC.item) + '</p><h1 class="m-h1">' + esc(SRC.title) + '</h1><p class="m-method">' + esc(SRC.method) + '</p><hr class="m-rule">' +
      '<div class="m-src"><b>출처</b>' + SRC.refs.map(function (r) { return '<p>' + esc(r) + '</p>'; }).join('') + '</div>' +
      '<div class="m-starts">' +
      '<button class="m-btn m-start" type="button" data-act="full"><b>전체 진행</b><small><span>준비물부터 보고서까지</span><span class="m-rg"> 1–9</span></small></button>' +
      '<button class="m-btn m-start" type="button" data-act="exp"' + (locked ? ' disabled' : '') + '><b class="m-ul">실험 진행</b><small>' + (locked ? '<span>' + lockMsg + '</span>' : '<span>물 받기부터 보고서까지</span><span class="m-rg"> 4–9</span>') + '</small></button>' +
      '<button class="m-btn m-start" type="button" data-act="pick"' + (locked ? ' disabled' : '') + '><b>골라서 진행</b><small>' + (locked ? '<span>' + lockMsg + '</span>' : '<span>원하는 파트만</span>') + '</small></button>' +
      '</div>' +
      // 손 연습(피펫·뷰렛): 잠금 없이 바로
      '<div class="m-hand" role="group" aria-label="손 연습"><span class="m-hand-t">손 연습</span>' +
      (window.MGPrac || []).map(function (p) { return '<button class="m-btn m-handb" type="button" data-scene="' + p.id + '"><b>' + p.t + '</b><small>' + p.s + '</small></button>'; }).join('') +
      '</div></section>';
    var st = document.createElement('div'); st.id = 'mstart'; st.innerHTML = h; stage.appendChild(st);

    var t = '<div class="m-panel"><div class="m-phead"><div><p class="m-menu-title">어느 파트를 진행할까요?</p><p class="m-menu-sub">이름을 누르면 그 파트만 바로, 체크하면 여러 개를 한 번에</p></div>' +
      '<button class="m-link" type="button" data-act="close">← 처음으로</button></div><ul class="m-tiles">';
    P.forEach(function (p) {
      var on = hasPart(p.n);
      t += '<li class="m-row m-tile' + (on ? '' : ' off') + '" data-n="' + p.n + '"><label class="m-chkw"><input class="m-chk" type="checkbox" aria-label="' + p.n + ' ' + p.t + ' 선택"' + (on ? '' : ' disabled') + '></label>' +
        '<svg class="m-ico" viewBox="' + p.vb + '" aria-hidden="true">' + pre(p.g) + '</svg>' +
        '<button class="m-go" type="button" data-n="' + p.n + '"' + (on ? '' : ' disabled') + '><span class="m-nm"><span class="m-num">' + p.n + '</span><b>' + p.t + '</b></span><small>' + (on ? p.s : '준비 중') + '</small></button></li>';
    });
    t += '</ul></div>';
    var mm = document.createElement('section'); mm.id = 'mmenu'; mm.setAttribute('aria-label', '파트 선택'); mm.innerHTML = t; stage.appendChild(mm);

    var mb = document.createElement('div'); mb.id = 'mbar';
    mb.innerHTML = '<span class="m-hint" id="mHint"></span><a class="m-btn sm m-paper" href="paper.html">✎ 펜으로 써 보기</a><div class="m-acts">' +
      '<button class="m-btn sm" type="button" data-act="selall">전체 선택</button>' +
      '<button class="m-btn sm" type="button" data-act="exp">실험 진행(4–9)</button>' +
      '<button class="m-btn sm pri" type="button" data-act="sel" disabled>고른 것 진행(<span id="mCount">0</span>개)</button></div>';
    bar.insertBefore(mb, bar.firstChild);

    tiles = $$('.m-tile', mm);
    document.addEventListener('click', onClick);
    document.addEventListener('change', function (e) { if (e.target.classList.contains('m-chk')) update(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('m-open')) open(false); });
    hint('단추를 눌러 시작하세요');
    update();
  }

  function hint(s) { var e = document.getElementById('mHint'); if (e) e.textContent = s; }
  function checked() { return tiles.filter(function (r) { return $('.m-chk', r).checked; }); }
  function update() {
    var sel = checked(), on = tiles.filter(function (r) { return !$('.m-chk', r).disabled; });
    tiles.forEach(function (r) { r.classList.toggle('on', $('.m-chk', r).checked); });
    document.getElementById('mCount').textContent = sel.length;
    $('[data-act="sel"]').disabled = sel.length === 0;
    $('[data-act="selall"]').textContent = on.length && sel.length === on.length ? '전체 해제' : '전체 선택';
  }
  function open(on) {
    document.body.classList.toggle('m-open', on);
    if (on) { hint('진행할 파트를 고르세요'); var g = $('#mmenu .m-go:not(:disabled)'); if (g) g.focus(); }
    else { hint('단추를 눌러 시작하세요'); var o = $('#mstart [data-act="pick"]'); if (o && !o.disabled) o.focus(); }
  }
  function onClick(e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.classList.contains('m-go')) { go([+b.dataset.n]); return; }
    if (b.dataset.scene) { location.search = '?scene=' + b.dataset.scene + (q.has('unlock') ? '&unlock' : ''); return; }
    var a = b.dataset.act;
    if (a === 'full') go(range(1, 9));
    else if (a === 'exp') go(range(4, 9));
    else if (a === 'pick') open(true);
    else if (a === 'close') open(false);
    else if (a === 'selall') {
      var en = tiles.filter(function (r) { return !$('.m-chk', r).disabled; }), all = checked().length !== en.length;
      en.forEach(function (r) { $('.m-chk', r).checked = all; });
      update();
    } else if (a === 'sel') {
      var parts = checked().map(function (r) { return +r.dataset.n; });
      if (parts.length) go(parts);
    }
  }

  function boot(SC, list) {
    scenes = list;
    var home = document.getElementById('btnHome');
    if (home) home.addEventListener('click', function () { location.search = homeUrl(); });
    if (SC.part === 0) { document.body.classList.add('m-intro'); build(); }
  }

  window.MGFlow = { pick: pick, boot: boot, after: after, KEY: KEY };
})();
