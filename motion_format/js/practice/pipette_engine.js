/* 피펫+필러 계산 부분 — 화면과 분리(DOM 없음). 환경·화학분석 앱이 함께 쓸 수 있다.
 *  값은 모두 연습용 모형이다(실측·시험 규정 아님). 부피 mL, 시간 s.
 *  where(피펫 끝 위치): 'supply'(시약 속) · 'supplyAir'(시약병 안·위 공중) · 'target'(받는 병 입구 위) · 'targetInside'(받는 병 입구 안) · 'rack' · 'air'
 *  eye: 1 = 위에서 봄, 0 = 눈금 높이(수평), -1 = 아래에서 봄
 *  step() · blow() 는 일어난 일의 코드 배열을 돌려준다(글은 화면이 정한다). */
(function (root) {
  'use strict';
  var C = {
    MARK: 1.00,      // 표선
    TOP: 1.30,       // 여기 닿으면 필러 안으로 들어감
    TOL: 0.02,       // 연습에서 「맞췄다」로 보는 범위
    DROP: 0.03,      // E 로 다 내보낸 뒤 끝에 남는 방울
    SQUEEZE: 1.0,    // A 를 누르고 다 짜지는 시간
    DRAW: 2.4,       // 다 짠 고무구가 빨 수 있는 양
    PARALLAX: 0.05   // 눈높이가 어긋날 때 액면이 어긋나 보이는 양
  };
  function PipetteSim(o) {
    o = o || {};
    this.sq = 0;              // 고무구가 짜인 정도 0~1
    this.level = 0;           // 피펫 안 액
    this.drop = false;        // 끝방울
    this.delivered = 0;       // 받는 병에 들어간 양
    this.lost = 0;            // 밖으로 흘리거나 시약병으로 돌아간 양
    this.eye = o.eye === undefined ? 1 : o.eye;
    this.overflowed = false;
    this.airInside = false;   // 액을 문 채 공기가 섞임
    this.where = 'rack';
    this.filled = false;      // 표선 위까지 한 번 빨아올림
  }
  PipetteSim.C = C;
  /** 눈높이에 따라 보이는 액면(위에서 보면 액면이 더 위 = 더 많아 보임) */
  PipetteSim.apparent = function (level, eye) { return level + eye * C.PARALLAX; };
  PipetteSim.prototype.atMark = function () { return Math.abs(this.level - C.MARK) <= C.TOL + 1e-9; };
  PipetteSim.prototype.out = function (v, where) {
    if (where === 'target' || where === 'targetInside') this.delivered += v; else this.lost += v;
  };
  /** in = {a, s, e} 누르고 있는 밸브 */
  PipetteSim.prototype.step = function (dt, inp, where) {
    var ev = [], d;
    this.where = where;
    if (this.overflowed) return ev;
    if (inp.a) this.sq = Math.min(1, this.sq + dt / C.SQUEEZE);
    if (inp.s) {
      if (this.sq <= 0.02) ev.push(this.level > 0 || where === 'supply' ? 'noAir' : 'noAirDry');
      else if (where !== 'supply') {
        this.sq = Math.max(0, this.sq - dt * 0.6);
        if (this.level > 0) this.airInside = true;
        ev.push('dryS');
      } else {
        var rate = this.level < 0.75 ? 0.45 : this.level < 0.94 ? 0.2 : this.level < 1.06 ? 0.07 : 0.14;
        d = rate * dt * (0.4 + 0.6 * this.sq);
        this.level += d;
        this.sq = Math.max(0, this.sq - d / C.DRAW);
        this.drop = false;
        if (this.level > C.MARK + C.TOL) this.filled = true;
        if (this.level >= C.TOP) { this.level = C.TOP; this.overflowed = true; ev.push('overflow'); }
      }
    }
    if (inp.e && this.level > 0) {
      var r = Math.abs(this.level - C.MARK) < 0.1 ? 0.06 : 0.35;
      // 표선을 지나쳐 내려갈 때는 한 번 빠르게 내려가지 않게 한 프레임 양을 줄인다
      d = Math.min(this.level, r * dt);
      this.level -= d;
      this.out(d, where);
      if (where === 'targetInside') ev.push('inside');
      else if (where === 'air' || where === 'rack') ev.push('spill');
      else if (where !== 'target' && this.level < C.MARK - 0.08) ev.push('backToSupply');
      if (this.level <= 1e-6) {
        this.level = 0; this.drop = true;
        ev.push('emptied');
      }
    } else if (inp.e && this.level === 0 && this.drop) ev.push('needBlow');
    return ev;
  };
  /** 옆관 끝 작은 공 누르기(끝방울) */
  PipetteSim.prototype.blow = function (where) {
    if (this.level > 0) return ['blowEarly'];
    if (!this.drop) return ['noDrop'];
    this.drop = false;
    this.out(C.DROP, where);
    if (where === 'targetInside') return ['inside', 'blown'];
    if (where !== 'target') return ['spill', 'blown'];
    return ['blown'];
  };
  root.LabEngine = root.LabEngine || {};
  root.LabEngine.Pipette = PipetteSim;
  if (typeof module !== 'undefined' && module.exports) module.exports = PipetteSim;
})(typeof window !== 'undefined' ? window : this);
