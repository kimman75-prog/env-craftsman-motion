/* 뷰렛·적정 계산 부분 — 화면과 분리(DOM 없음). 환경·화학분석 앱이 함께 쓸 수 있다.
 *  값은 모두 연습용 모형이다(실측·시험 규정 아님). v = 뷰렛 눈금 읽음(mL, 0 위는 음수, 아래로 갈수록 큼).
 *  cock = 코크를 돌린 각도 0(잠김) ~ 90(다 열림). eye: 1 = 위에서 봄, 0 = 수평, -1 = 아래에서 봄. */
(function (root) {
  'use strict';
  var C = {
    EMPTY: 52,          // 이 값이면 빈 뷰렛(눈금 50 아래 목 부분까지 빔)
    TOP: -4,            // 넘치는 자리
    DROP: 0.05,         // 한 방울
    ZERO_TOL: 0.05,
    READ_TOL: 0.05,
    PARALLAX: 0.12,
    CLOSED: 12, DRIP: 38, SLOW: 68   // 각도 경계: 잠김 · 한 방울씩 · 천천히 · 콸콸
  };
  function mode(a) { return a < C.CLOSED ? 0 : a < C.DRIP ? 1 : a < C.SLOW ? 2 : 3; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function BuretteSim(o) {
    o = o || {};
    var rnd = o.random || Math.random;
    this.v = C.EMPTY;
    this.cock = 30;              // 처음엔 조금 열려 있음 — 잠금 확인 연습
    this.bubble = true;          // 끝(코크 아래)의 공기
    this.wait = 0;               // 다음 방울까지
    this.gushT = 0;
    this.start = null;           // 0 을 맞춘 때의 읽음
    this.end = r2(Math.round((4 + rnd() * 4) / C.DROP) * C.DROP);  // 종말점(연습용 무작위 값)
    this.added = 0;              // 플라스크에 들어간 양
    this.mixed = 0;              // 그 가운데 고루 섞인 양
    this.starch = false;
    this.shake = false;
    this.unshaken = 0;
  }
  BuretteSim.C = C;
  BuretteSim.mode = mode;
  BuretteSim.apparent = function (v, eye) { return v - eye * C.PARALLAX; };   // 위에서 보면 읽음이 작게 보임
  BuretteSim.prototype.empty = function () { return this.v >= C.EMPTY - 1e-6; };
  /** 붓기: rate mL/s. 코크가 열려 있으면 그대로 흘러나간다 */
  BuretteSim.prototype.pour = function (dt, rate) {
    var ev = [];
    this.v -= rate * dt;
    if (this.v < C.TOP) { this.v = C.TOP; ev.push('overflow'); }
    if (mode(this.cock)) ev.push('cockOpenPour');
    return ev;
  };
  /** 시간 진행. toFlask = 지금 끝 아래에 삼각플라스크가 있음. 돌려줌: {out: 나간 양, drops: 방울 수, ev: []} */
  BuretteSim.prototype.step = function (dt, toFlask) {
    var m = mode(this.cock), out = 0, drops = 0, ev = [];
    if (m && !this.empty()) {
      if (m === 1) {
        this.wait -= dt;
        if (this.wait <= 0) {
          out = C.DROP; drops = 1;
          this.wait = 0.75 - 0.45 * (this.cock - C.CLOSED) / (C.DRIP - C.CLOSED);
        }
      } else if (m === 2) out = (0.25 + 0.55 * (this.cock - C.DRIP) / (C.SLOW - C.DRIP)) * dt;
      else out = 2.2 * dt;
      if (m === 3) { this.gushT += dt; if (this.gushT >= 0.5) this.bubble = false; } else this.gushT = 0;
      out = Math.min(out, C.EMPTY - this.v);
      this.v += out;
      if (this.empty()) { this.v = C.EMPTY; this.bubble = true; }
      if (toFlask && out > 0) {
        this.added += out;
        if (!this.shake) { this.unshaken += out; if (this.unshaken > 0.5) ev.push('noShake'); }
      }
    } else { this.wait = 0; this.gushT = 0; }
    if (this.shake) { this.mixed += (this.added - this.mixed) * Math.min(1, dt * 4); if (this.added - this.mixed < 0.004) this.mixed = this.added; this.unshaken = 0; }
    else this.mixed += (this.added - this.mixed) * Math.min(1, dt * 0.08);
    return { out: out, drops: drops, ev: ev };
  };
  /** 플라스크 색: {phase:'brown'|'pale'|'blue'|'clear', t: 진하기 0~1} — 섞인 양 기준 */
  BuretteSim.prototype.color = function () {
    var f = this.mixed / this.end;
    if (this.mixed >= this.end - 1e-6) return { phase: 'clear', t: 0 };
    if (this.starch) return { phase: 'blue', t: Math.min(1, (this.end - this.mixed) / (this.end * 0.25) * 0.75 + 0.25) };
    return { phase: f >= 0.75 ? 'pale' : 'brown', t: 1 - f };
  };
  BuretteSim.prototype.addStarch = function () {
    if (this.starch) return ['starchTwice'];
    this.starch = true;
    if (this.added < this.end * 0.65) return ['starchEarly'];
    if (this.added >= this.end) return ['noStarch'];
    return ['starchOk'];
  };
  BuretteSim.prototype.over = function () { return r2(Math.max(0, this.added - this.end)); };
  BuretteSim.checkRead = function (input, truth) { return Math.abs(input - truth) <= C.READ_TOL + 1e-9; };
  root.LabEngine = root.LabEngine || {};
  root.LabEngine.Burette = BuretteSim;
  if (typeof module !== 'undefined' && module.exports) module.exports = BuretteSim;
})(typeof window !== 'undefined' ? window : this);
