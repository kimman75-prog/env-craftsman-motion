/* 예시 전용: 체크·전체 선택·해제 동작 + 진행 단추는 자막 문구만 띄움 */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var rows = $$('.row');
  var cap = $('#cap');
  var names = {};
  rows.forEach(function (r) { names[r.dataset.n] = $('.go b', r).textContent; });

  function say(t) {
    cap.textContent = t;
    cap.classList.remove('pop');
    void cap.offsetWidth;
    cap.classList.add('pop');
  }
  function lab(n) { return n + ' ' + names[n]; }
  function checked() { return rows.filter(function (r) { return $('.chk', r).checked; }); }

  function update() {
    var sel = checked();
    rows.forEach(function (r) { r.classList.toggle('on', $('.chk', r).checked); });
    $$('.js-count').forEach(function (e) { e.textContent = sel.length; });
    $$('.js-sel').forEach(function (b) { b.disabled = sel.length === 0; });
    $$('.js-selall').forEach(function (b) { b.textContent = sel.length === rows.length ? '전체 해제' : '전체 선택'; });
    $$('.js-clear').forEach(function (b) { b.disabled = sel.length === 0; });
  }

  function open(on) {
    document.body.classList.toggle('open', on);
    if (on) { var g = $('.menu .go'); if (g) g.focus(); }
    else { var o = $('.js-open'); if (o) o.focus(); }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (!t) return;
    if (t.classList.contains('js-open')) { open(true); say('진행할 파트를 고르세요'); }
    else if (t.classList.contains('js-close')) { open(false); say('단추를 눌러 시작하세요'); }
    else if (t.classList.contains('js-all')) say('4 물 받기부터 9 보고서까지 전체를 한 번에 진행합니다');
    else if (t.classList.contains('js-full')) say('1 준비물부터 9 보고서까지 차례로 진행합니다 (연습 1~3 포함)');
    else if (t.classList.contains('js-first')) say('1 준비물부터 차례로 진행합니다 (연습 1~3 후 4~9)');
    else if (t.classList.contains('js-sel')) {
      var s = checked().map(function (r) { return lab(r.dataset.n); });
      if (s.length) say(s.join(', ') + ' 진행합니다');
    }
    else if (t.classList.contains('js-selall')) {
      var all = checked().length !== rows.length;
      rows.forEach(function (r) { $('.chk', r).checked = all; });
      update();
    }
    else if (t.classList.contains('js-clear')) {
      rows.forEach(function (r) { $('.chk', r).checked = false; });
      update();
    }
    else if (t.classList.contains('go')) say(lab(t.dataset.n) + '만 바로 진행합니다');
  });
  document.addEventListener('change', function (e) { if (e.target.classList.contains('chk')) update(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.body.classList.contains('open')) { open(false); say('단추를 눌러 시작하세요'); }
  });
  document.addEventListener('wheel', function (e) { e.preventDefault(); }, { passive: false });
  update();
  say('단추를 눌러 시작하세요');
})();
