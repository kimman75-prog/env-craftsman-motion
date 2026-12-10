/* 인트로(10초) · 엔딩(10초) 카드 — rAF + performance.now 로만 움직인다(Playwright 가상 시계로 프레임 단위로 찍힌다) */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), card = q.get('card') === 'end' ? 'end' : 'intro';
  document.body.setAttribute('data-card', card);
  var $ = function (id) { return document.getElementById(id); };
  var ease = function (t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  function seg(t, a, d) { return ease((t - a) / d); }

  var STEPS = ['준비', '채수', '시약', '황산', '적정', '기록'];
  var COLS = [['황갈색', '#c88a2e', '요오드가 유리된 시료'], ['담황색', '#f0dc7a', '티오황산나트륨으로 적정 중'], ['청색', '#3b57c9', '전분을 넣은 직후'], ['무색', '#eef3fb', '종말점']];
  var steps = $('iSteps'), chips = $('eChips');
  STEPS.forEach(function (s, i) { var li = document.createElement('li'); li.innerHTML = '<i>' + (i + 1) + '</i>' + s; steps.appendChild(li); });
  COLS.forEach(function (c) { var d = document.createElement('div'); d.className = 'chip'; d.innerHTML = '<i style="background:' + c[1] + '"></i>' + c[0] + '<s>' + c[2] + '</s>'; chips.appendChild(d); });
  var lis = steps.children, cs = chips.children;
  var t0 = performance.now();

  function hex(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, t) { a = hex(a); b = hex(b); return 'rgb(' + a.map(function (v, i) { return Math.round(lerp(v, b[i], t)); }).join(',') + ')'; }

  function frame(now) {
    var t = (now - t0) / 1000;
    if (card === 'intro') {
      var e = seg(t, .2, .7), tg = $('iTag'); tg.style.opacity = e; tg.style.transform = 'translateY(' + (1 - e) * 20 + 'px)';
      e = seg(t, .5, .9); $('iTitle').style.opacity = e; $('iTitle').style.transform = 'translateX(' + (1 - e) * -60 + 'px)';
      e = seg(t, 1.2, .8); $('iSub').style.opacity = e;
      for (var i = 0; i < lis.length; i++) { e = seg(t, 2.2 + i * .85, .6); lis[i].style.opacity = e; lis[i].style.transform = 'translateY(' + (1 - e) * 26 + 'px)'; }
    } else {
      var f = $('eFlask'); f.style.opacity = seg(t, .1, .7);
      $('eSay').style.opacity = seg(t, .3, .7);
      // 네 가지 색이 차례로: 0.9s 마다 하나씩 표시, 플라스크 색은 부드럽게 이어서 바뀜
      var k = Math.min(3, Math.floor(Math.max(0, t - .9) / 1.3)), f2 = Math.min(1, Math.max(0, ((t - .9) - k * 1.3) / .7));
      var col = t < .9 ? COLS[0][1] : (k >= 3 ? COLS[3][1] : mix(COLS[k][1], COLS[k + 1][1], f2 > 0 ? f2 : 0));
      // k 구간 시작 직후 .7초 동안 k → k+1 로 섞는다 (k 가 바뀌는 시점에 이미 다음 색을 보여 주기 위해 한 칸 앞서 표시)
      $('eLiq').setAttribute('fill', col);
      for (var j = 0; j < cs.length; j++) { var ee = seg(t, .5 + j * 1.3, .6); cs[j].style.opacity = ee; cs[j].style.transform = 'translateX(' + (1 - ee) * 30 + 'px)'; }
      $('eBrand').style.opacity = seg(t, 6.2, .9);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__card = { card: card, t: function () { return (performance.now() - t0) / 1000; } };
})();
