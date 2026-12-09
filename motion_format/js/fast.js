/* 그리기 가볍게 — 장면 코드는 매 프레임 모든 값을 다시 적는다. 값이 그대로면 브라우저까지 보내지 않는다.
 *  (같은 값이라도 적으면 SVG 글자·경로 배치를 다시 계산해 휴대폰에서 한 프레임이 크게 늘어난다)
 *  SVG 요소에만 적용하며 결과 그림은 똑같다. 엔진보다 먼저 불러야 한다.
 */
(function () {
  'use strict';
  var P = window.SVGElement && SVGElement.prototype;
  if (!P) return;
  var set = Element.prototype.setAttribute, get = Element.prototype.getAttribute;
  P.setAttribute = function (k, v) { v = '' + v; if (get.call(this, k) !== v) set.call(this, k, v); };

  var tc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
  Object.defineProperty(P, 'textContent', { configurable: true, enumerable: true, get: tc.get, set: function (v) {
    v = v == null ? '' : '' + v;
    var f = this.firstChild;
    if (v === '' ? !f : (f && f === this.lastChild && f.nodeType === 3 && f.data === v)) return;
    tc.set.call(this, v);
  } });
  var ih = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  Object.defineProperty(P, 'innerHTML', { configurable: true, enumerable: true, get: ih.get, set: function (v) {
    if (v === '' && !this.firstChild) return;   // 튀는 물방울이 없을 때
    ih.set.call(this, v);
  } });
})();
