/* 손 연습 화면의 공통 틀(피펫·뷰렛) — 엔진(js/engine.js)은 고치지 않고 장면이 자기 조작부를 위에 겹쳐 세운다.
 *  탭(따라 하기 / 혼자 해 보기) · 안내 글 · 무대 SVG · 작은 창 · 누르고 있는 단추 · 끝난 뒤 표. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function h(tag, attr, html) {
    var e = document.createElement(tag);
    Object.keys(attr || {}).forEach(function (k) { e.setAttribute(k, attr[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }

  /** o = {name, title, tabs:[{id,t}], mistakes:{code:{g:항목, m:자막}}, onTab(id), loop(dt)} */
  function make(o) {
    var root = h('div', { id: 'prac', 'class': 'pr pr-' + o.name });
    root.innerHTML =
      '<div class="pr-top"><div class="pr-tabs" role="tablist">' +
      o.tabs.map(function (t) { return '<button type="button" role="tab" data-tab="' + t.id + '">' + t.t + '</button>'; }).join('') +
      '</div><span class="pr-stat"></span><span class="pr-gap"></span>' +
      '<button type="button" class="pr-link" data-act="redo">처음부터</button><button type="button" class="pr-link" data-act="home">처음으로</button></div>' +
      '<p class="pr-msg" aria-live="polite"></p>' +
      '<div class="pr-main"><div class="pr-stage"></div><div class="pr-side"><div class="pr-views"></div><div class="pr-ctl"></div></div></div>' +
      '<div class="pr-sum" hidden></div>';
    document.body.appendChild(root);
    document.body.classList.add('practicing');
    var q = function (s) { return root.querySelector(s); };
    var ui = {
      root: root, stage: q('.pr-stage'), views: q('.pr-views'), ctl: q('.pr-ctl'), tab: o.tabs[0].id,
      held: {}, errs: {}, count: 0, msgText: '', msgTone: '', holdUntil: 0, active: {}
    };

    ui.say = function (text, tone, keep) {
      var now = performance.now();
      if (!tone && now < ui.holdUntil) return;       // 실수 안내는 읽을 시간을 준다
      if (keep) ui.holdUntil = now + keep;
      if (text === ui.msgText && (tone || '') === ui.msgTone) return;
      ui.msgText = text; ui.msgTone = tone || '';
      var m = q('.pr-msg'); m.textContent = text; m.className = 'pr-msg' + (tone ? ' ' + tone : '');
      if (window.MG) MG.say(text, tone);
    };
    /** 실수: 같은 코드는 누르고 있는 동안 한 번만 센다 */
    ui.mistake = function (code) {
      var d = o.mistakes[code];
      if (!d) return;
      var now = performance.now(), last = ui.active[code] || 0;
      ui.active[code] = now;
      if (now - last < 700) return;
      ui.errs[code] = (ui.errs[code] || 0) + 1; ui.count++;
      ui.say(d.m, 'bad', 3200);
      if (window.MG) MG.fx('wrong');
      ui.stat();
    };
    ui.ok = function (text) { ui.holdUntil = 0; ui.say(text, 'ok', 1400); if (window.MG) MG.fx('right'); };
    ui.stat = function () { q('.pr-stat').textContent = '실수 ' + ui.count; };
    ui.reset = function () { ui.errs = {}; ui.active = {}; ui.count = 0; ui.holdUntil = 0; ui.msgText = ''; ui.releaseAll(); ui.hideSummary(); ui.stat(); };

    /** 누르고 있는 단추: el 을 누르는 동안 ui.held[key] = true */
    ui.hold = function (el, key, onDown) {
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        try { el.setPointerCapture(e.pointerId); } catch (x) {}
        ui.held[key] = true; el.classList.add('on'); ui.active = {};
        if (onDown) onDown();
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) {
        el.addEventListener(t, function () { ui.held[key] = false; el.classList.remove('on'); });
      });
    };
    ui.releaseAll = function () {
      Object.keys(ui.held).forEach(function (k) { ui.held[k] = false; });
      Array.prototype.forEach.call(root.querySelectorAll('.on[data-hold]'), function (b) { b.classList.remove('on'); });
    };
    window.addEventListener('blur', ui.releaseAll);
    root.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    ui.summary = function (title, rows, note) {
      var s = q('.pr-sum');
      s.innerHTML = '<div class="pr-card"><h2>' + title + '</h2><table><tbody>' + rows.map(function (r) {
        return '<tr class="' + (r.ok ? 'good' : 'fix') + '"><th>' + r.g + '</th><td class="pr-mark">' + (r.ok ? '잘했어요' : '고칠 점') + '</td><td>' + r.t + '</td></tr>';
      }).join('') + '</tbody></table>' + (note ? '<p class="pr-note">' + note + '</p>' : '') +
        '<div class="pr-row"><button type="button" class="pr-btn pri" data-act="redo">다시 하기</button><button type="button" class="pr-btn" data-act="home">처음으로</button></div></div>';
      s.hidden = false;
      ui.releaseAll();
      if (window.MG) MG.fx('done');
    };
    ui.hideSummary = function () { q('.pr-sum').hidden = true; };
    ui.summaryShown = function () { return !q('.pr-sum').hidden; };

    function setTab(id) {
      ui.tab = id;
      Array.prototype.forEach.call(root.querySelectorAll('[data-tab]'), function (b) {
        var on = b.getAttribute('data-tab') === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on);
      });
      root.setAttribute('data-mode', id);
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button');
      if (!b) return;
      var t = b.getAttribute('data-tab'), a = b.getAttribute('data-act');
      if (t) { setTab(t); o.onTab(t); }
      else if (a === 'redo') o.onTab(ui.tab);
      else if (a === 'home') location.search = location.search.indexOf('unlock') >= 0 ? '?unlock' : '?';
    });
    setTab(o.tabs[0].id);

    var last = 0;
    ui.start = function () {
      function f(now) {
        var dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
        o.loop(dt);
        requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    };
    return ui;
  }

  /** 값이 바뀐 때만 속성을 적는다 */
  function set(el, name, v) {
    var c = el.__a || (el.__a = {});
    if (c[name] !== v) { c[name] = v; el.setAttribute(name, v); }
  }
  function text(el, v) { if (el.textContent !== v) el.textContent = v; }

  window.PracUI = { make: make, h: h, set: set, text: text, NS: NS };
})();
