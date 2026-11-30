/* 자막(#cap) ↔ 기구 교차 표본기 — verify_reagent.py 가 init script 로 싣는다. window.__ov = { 단계id: { n, max, who } } */
(function () {
  var ov = window.__ov = {}, lastId = null, lastTxt = '', fresh = false, fr = 0, lastFr = 0, lastT = 0, dFr = 0, dT = 0;
  (function loop() { fr++; requestAnimationFrame(loop); })();   // 그려진 프레임 수
  var IDS = ['rT0', 'rT1', 'rGrip0', 'rGrip1', 'rHR', 'rPose', 'rBgF', 'rOpB', 'rOpF', 'rHoB', 'rHoF', 'rHold', 'rLens', 'rTipL', 'rStop'];
  setInterval(function () {
    if (!window.__mg || !document.getElementById('cap') || !document.getElementById('rT0')) return;
    var s = window.__mg.state(), capT = document.getElementById('capT');
    if (s.id !== lastId) { lastId = s.id; fresh = false; lastTxt = capT.textContent; }
    if (capT.textContent !== lastTxt) { lastTxt = capT.textContent; fresh = true; }
    var o0 = ov[s.id] || (ov[s.id] = { n: 0, max: 0, who: {}, tip: -1e9 });
    [[s.t1x, s.t1y], [s.t2x, s.t2y]].forEach(function (t) { if (Math.abs(t[0] - 969) < 3) o0.tip = Math.max(o0.tip, t[1] + 506); });
    dFr = fr - lastFr; dT = Math.round(performance.now() - lastT); lastFr = fr; lastT = performance.now();
    if (dFr < 1 || dT < 50) return; // 타이머가 밀려 연달아 불린 표본(그 사이 그려진 프레임 없음)은 버린다 — 카메라가 옮겨 가는 중인데 viewBox 가 같아 「멈춤」으로 잘못 보기 때문
    var vb = document.getElementById('sv').getAttribute('viewBox').split(' ').map(Number), mv = window.__lastVb ? Math.abs(vb[0] - __lastVb[0]) + Math.abs(vb[1] - __lastVb[1]) + Math.abs(vb[2] - __lastVb[2]) : 0;
    window.__lastVb = vb;
    var cn = document.getElementById('sv').getAttribute('data-cam'); if (cn !== window.__cn) { window.__cn = cn; window.__cs = 0; } window.__cs = (window.__cs || 0) + 1;
    window.__mv = window.__cs < 6 ? 99 : mv; // 카메라를 바꾼 직후 0.5초는 이동 중으로 본다
    if (mv > 4) return; // 카메라가 옮겨 가는 중(1초 안팎의 이동 장면)은 제외 — 멈춘 화면만 잰다
    if (!fresh || !capT.textContent || !/\bon\b/.test(capT.className)) return;
    var c = document.getElementById('cap').getBoundingClientRect(), o = o0;
    o.n++;
    var stg = document.getElementById('stage').getBoundingClientRect();
    [['rT0Sm', s.t1x], ['rT1Sm', s.t2x]].forEach(function (q) { // 작은 구(옆관 끝)가 화면에서 잘리거나 밖에 있는지(밖은 도구가 병 입구 위에 있을 때만 센다)
      if (+getComputedStyle(document.getElementById(q[0]).parentNode).opacity < .05) return; // 가까이 보는 카메라에서 숨긴(안 보이는) 도구는 세지 않는다
      var r = document.getElementById(q[0]).getBoundingClientRect(), inn = r.left >= stg.left - 1 && r.right <= stg.right + 1 && r.top >= stg.top - 1 && r.bottom <= stg.bottom + 1;
      var any = r.right > stg.left && r.left < stg.right && r.bottom > stg.top && r.top < stg.bottom;
      if (any && !inn) o.smCut = (o.smCut || 0) + 1;
      if (!any && window.__mv <= 1.5 && Math.abs(q[1] - 969) < 3 && !/^(bod|mouth)$/.test(document.getElementById('sv').getAttribute('data-cam'))) { o.smOff = (o.smOff || 0) + 1; o.at = [document.getElementById('sv').getAttribute('data-cam'), s.t2x, s.t2y, document.getElementById('sv').getAttribute('viewBox'), capT.textContent]; }
    });
    IDS.forEach(function (id) {
      var e = document.getElementById(id);
      if (!e) return;
      var op = +getComputedStyle(e).opacity;
      if (op < .05) return; // 안 보이는 것(손·확대 창·숨긴 도구)은 세지 않는다
      if (id === 'rStop' && Math.abs(s.seat - 1) < .5) return; // 마개가 병에 꽂힌 채면 병과 한 덩어리
      if (id === 'rBgF') { // BOD병은 겉모양이 L 자라 bbox 모서리가 비어 있다 → 자막 상자 안을 10px 격자로 찍어 실제 도형(병 몸통·입구·마개)에 닿는지 본다
        var hit = 0, els = e.querySelectorAll('path,rect,ellipse');
        for (var X = c.left; X <= c.right; X += 10) for (var Y = c.top; Y <= c.bottom; Y += 10) {
          for (var q = 0; q < els.length; q++) {
            var m = els[q].getScreenCTM(); if (!m) continue;
            var pt = new DOMPoint(X, Y).matrixTransform(m.inverse());
            if (els[q].isPointInFill(pt)) { hit++; break; }
          }
        }
        if (hit) { o.who[id] = Math.max(o.who[id] || 0, hit); o.max = Math.max(o.max, hit); (o.log || (o.log = [])).push([id, hit, document.getElementById('sv').getAttribute('data-cam'), capT.textContent.slice(0, 8), document.getElementById('sv').getAttribute('viewBox'), 'mv' + mv.toFixed(1), 'frames' + dFr, 'dt' + dT, 'op' + op]); }
        return;
      }
      var r = e.getBoundingClientRect(), w = Math.min(r.right, c.right) - Math.max(r.left, c.left), h = Math.min(r.bottom, c.bottom) - Math.max(r.top, c.top);
      if (w > 0 && h > 0) { var a = Math.round(h); o.who[id] = Math.max(o.who[id] || 0, a); o.max = Math.max(o.max, a); (o.log || (o.log = [])).push([id, a, document.getElementById('sv').getAttribute('data-cam'), capT.textContent.slice(0, 8), document.getElementById('sv').getAttribute('viewBox'), 'mv' + mv.toFixed(1), 'frames' + dFr, 'dt' + dT]); }
    });
  }, 100);
})();
