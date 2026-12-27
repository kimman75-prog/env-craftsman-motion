/* ② 시약 넣기 장면 — 피펫 + 3밸브 필러로 시약 두 가지를 1 mL 씩 BOD병에 넣고, 섞고, 가라앉히기
 *  - 정답·함정·순서: 게임 lab2d/game/js/exp/st2_reagent.js · pipette.js (D2o · K02~K07 · D2a~D2d). 순서 근거: lab3d/실험방법_사용자구술.md 「2 시약 첨가」.
 *  - 사용자 구술(33~45행): 피펫 + 필러가 결속된 도구 2개가 피펫꽂이에 꽂혀 있다 → 꽂이에서 들어 시약병에 끝을 넣어 빨아올림 → BOD병 입구 위에서 내보냄 → 꽂이에 다시 꽂기.
 *    (필러는 이미 결속 — 끼우기 K01 없음) · 시약병은 흰 병 · 병 이름은 코드 글자.
 *  - 피펫(사용자 지시 — 정본 도해보다 우선): 1 mL 홀피펫. 배는 가늘고 긴 방추형(폭 = 줄기의 2배, 길이 = 전체의 27 %) · 배에 「1 mL」 · 표선 한 줄.
 *    필러 = 해설작성규범.db 「피펫필러」 비율에 밸브 자리는 게임 xdraw.js X.filler(E 옆관·작은 구는 왼쪽).
 *  - 손·필러·피펫(부장님 확정 2026-11-30): 손에 든 도구는 제미나이 그림 img/hands/grip2.png 한 장(원본 3_book/image/피펫잡은손_v2.png,
 *    자르기 img/hands/_tools/cut_grip2.py). 오른손 하나가 S 를 중심으로 필러 몸통을 감싸 쥐고 엄지는 S 옆으로 세움 · 왼손 없음.
 *    필러 실물 구조: E 는 S 바로 옆 짧은 옆관(끝에 작은 마개) — 엄지·검지만 움직여 S·E 를 누르고, 끝방울은 검지로 마개를 덮어 안으로 당긴다.
 *    홀피펫 2 mL · 표선은 가는 빨간 선. 꽂이의 도구는 코드가 같은 모양·색으로 그린다(TOOL · pipD). 고무구는 늘 코드(그림은 그 자리를 비움) → 짜기가 보인다.
 *    코드 SVG 관절 손(HAND 표 · ik2)은 숨겨 두었다(되돌릴 때 render 의 drawHand alpha 만 바꾸면 된다).
 *  - 피펫 끝은 BOD병 입구 테보다 위(입구 바로 위)에서 떨어뜨린다 — 입구 테 아래(병 안)로 들어가면 금지 동작(구술 267행 · pipette.js TXT.inside).
 *  - 시약병은 BOD병보다 크다(사용자 지시): 높이 1.35배 · 폭 1.16배. 병·꽂이 사이는 넉넉히 벌린다(자리 값은 「치수」 한 곳).
 *  - 맑은 층 100 mL 선(ES 04308.1f 7.2.3): BOD병 겉모양(props.js BOD path)을 회전체로 보고 액면에서 100 mL 가 되는 높이를 계산해 긋는다(clearLineY).
 *  - 가까이 보는 카메라(HIDE)에서는 화면 가장자리에서 잘리는 주변 기구를 숨긴다.
 *  - 다음 작업(직접 해 보기) 준비: 원자 동작 = ACT · 단계별 성공 조건과 함정 → 오답 이유 = RULES 표 · 밸브·도구·병·꽂이 = id + 히트 영역(HITS). window.MGReagent 로 내놓는다.
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  var PR = window.MGP;

  // ───────────────────────────── 이름 표(시약·기구 이름은 여기 한 곳에만 둔다 — 라벨·자막·보기는 모두 T('{키}') 로 참조)
  // ES 04308.1f(2024) 원문 대조 완료 (수질오염공정시험기준 용존산소-적정법, 4.1.5 · 4.1.11 · 7.2.1~7.2.3)
  var NAME = {
    mn: '황산망간용액',                                          // 첫째 시약
    mnSub: 'MnSO₄',                                              // 병 라벨 둘째 줄(작게)
    aziLines: ['알칼리성 요오드화포타슘-', '아자이드화소듐용액'], // 둘째 시약 — 병 라벨 두 줄(이어 붙인 것이 이름 전체 = NAME.azi)
    second: '둘째 시약',                                         // 자막에서 긴 이름 대신 쓰는 말
    bottle: '시약병', bod: 'BOD병', bodVol: '300 mL', stopper: '마개',
    rack: '피펫꽂이', pip: '피펫', filler: '필러', bulb: '고무구', smallBulb: '작은 구', mark: '표선', hood: '흄후드',
    A: 'A(Air)', S: 'S(Suction)', E: 'E(Evacuation)',
    vol: '1 mL',                                                 // 피펫 배에 적힌 용량
    aziTox: '아자이드화소듐',                                    // 둘째 시약의 독성 성분(시약 취급 주의 칩)
    acid: '황산'                                                 // 뒤 파트(③ 황산 넣기)에서 넣는 시약 — 5번 화면에는 쓰지 않는다
  };
  NAME.azi = NAME.aziLines.join('');
  function T(s) { return s.replace(/\{(\w+)\}/g, function (m, k) { return NAME[k]; }); }

  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // ───────────────────────────── 피펫(1 mL 홀피펫, 32 × 122 단위). 도구 좌표 = (x − 16) × 3.4 , 118.4 + 3.4 y
  // 2026-11-30: 손에 든 도구 = 제미나이 그림 img/hands/grip2.png(손·필러·피펫 한 덩어리, 부장님 확정). 아래 치수는 그 그림 실측(배율 GK)
  var PIP_TF = 'translate(-54.4 118.4) scale(3.4)';
  var BY0 = 40.35, BY1 = 51.97, TAPER = 95.2, TIPU = 113.9; // 배 위 끝 · 아래 끝 · 끝이 가늘어지기 시작하는 곳 · 끝(피펫 단위 y)
  var SHW = 1.15, BHW = 2.6, PTOP = -6;                  // 안쪽 반폭: 줄기 · 배 가운데 · 피펫 위 끝(필러에 물린 곳)
  var LV0 = 114.6, LV_MARK = 30.68, LV_OVER = 27.7, LV_LAST = 113; // 액면(피펫 단위 y): 빔 · 표선 · 표선 조금 위 · 끝에 한 방울
  function uy(u) { return 118.4 + 3.4 * u; }             // 피펫 단위 y → 도구 좌표 y
  /** 그 높이의 안쪽 반폭(피펫 단위) — 줄기는 곧고, 배는 사인 곡선으로 불룩, 끝은 곧게 가늘어진다 */
  function hwAt(y) {
    if (y >= TAPER) return Math.max(.4, SHW - (SHW - .4) * (y - TAPER) / (TIPU - TAPER));
    if (y >= BY1 || y <= BY0) return SHW;
    return SHW + (BHW - SHW) * Math.sin(Math.PI * (y - BY0) / (BY1 - BY0));
  }
  /** 피펫 윤곽 경로(피펫 단위). ex = 바깥으로 더 두를 폭(0 = 안쪽 유리 면) */
  function pipD(ex) {
    var R = [], L = [], y;
    for (y = PTOP; y < TIPU; y += (y > BY0 - 1 && y < BY1 + 1) ? .5 : 2) { R.push(r2(16 + hwAt(y) + ex) + ' ' + r2(y)); L.unshift(r2(16 - hwAt(y) - ex) + ' ' + r2(y)); }
    return 'M' + R.join('L') + 'L' + r2(16 + .4 + ex) + ' ' + r2(TIPU + ex * .6) + 'L' + r2(16 - .4 - ex) + ' ' + r2(TIPU + ex * .6) + 'L' + L.join('L') + 'Z';
  }
  var PIP_IN = pipD(0);

  // ───────────────────────────── 도구(피펫 + 필러) 좌표 — 원점 = 고무구 가운데. 손 그림과 비율을 맞출 때 여기만 본다
  // (그림 grip2.png 실측: 원점 = 그림 (344, 322) px = 고무구 가운데 · 1 px = GK 단위 — 고무구 가운데~피펫 끝 1154 px = 506)
  //  E 는 S 바로 옆 짧은 옆관(끝에 작은 마개) — 부장님 설명: 엄지·검지만 움직여 S·E 를 누르고, 끝방울은 검지로 마개를 덮어 당긴다
  //  그림은 두 장(cut_grip2.py): 위 grip2.png = 그림 y 0~1045 px 전체 폭 · 아래 grip2_tip.png = y 1045~1536, x 300~390(피펫 끝 줄기)
  var USE_GRIP = false;   // 2026-11-30 부장님: 손 그림 없이 코드 기구만으로 보기(정지 그림은 버튼 누르는 움직임을 못 보여 줌). true = 제미나이 손 그림
  var GK = 506 / 1154, GIMG = { x: -344 * GK, y: -322 * GK, w: 688 * GK, h: 1045 * GK }, GTIP = { x: -44 * GK, y: 723 * GK, w: 90 * GK, h: 491 * GK };
  var TOOL = {
    bulb: { x: 0, y: 0, rx: 31.1, ry: 31.1 },            // 고무구(짜면 rx 가 60 % 까지 줄어든다)
    A: { x: 0, y: -65.8 }, S: { x: 0, y: 63.6 }, E: { x: -25.1, y: 63.6 },   // 밸브 가운데
    small: { x: -49, y: 63.6, rx: 5.6, ry: 5.6 }, hole: { x: -54.4, y: 63.6 },   // 옆관 끝 작은 마개 · 끝 구멍
    tube: { x: -8.3, y: -94.7, w: 16.6, h: 63 },          // 고무구 위 A 관
    collar: { x: -12.7, y: -41.2, w: 25.4, h: 15 },       // 고무구 위 테
    body: { x: -8.3, y: 22, w: 16.6, h: 82 },             // 필러 몸통(S 가 있는 줄기)
    side: { x: -45, y: 58.3, w: 40, h: 11 },              // 옆관(E 가 있는 짧은 가지)
    joint: { x: 0, y: 104 },                              // 결속부(필러 아래 끝 = 피펫 윗줄기가 물린 곳)
    mark: { x: 0, y: uy(LV_MARK) },                       // 표선(222.7)
    belly: { y0: uy(BY0), y1: uy(BY1), hw: 12.7 },        // 배(255.6 ~ 295.1) · 바깥 반폭
    stemHW: 6.6,                                          // 줄기 바깥 반폭
    tip: { x: 0, y: 506 }                                 // 피펫 끝
  };

  // ───────────────────────────── 치수(자리 값은 여기 한 곳)
  var BODX = 969, BODY = -34;                             // 피펫 끝(y 472)이 BOD병 입구 테 맨 위(y 479)보다 위 — 병 안으로 들어가지 않고 입구 바로 위에서 떨어뜨림
  var BOT = [440, 1660], BW = 128, BOT_TOP = 376, LIQ_Y = 500; // 시약병 가운데 x · 반폭 · 입구 높이 · 속 액면(BOD병: 폭 220, 높이 301)
  var RACKX = [740, 1370], RACK_Y = 560;                  // 피펫꽂이(도구의 제자리 — 시작·복귀)
  var TOOL_Y = RACK_Y - 359;                              // 꽂이에 꽂혔을 때 도구 원점(= 고무구 가운데) — 배 아래쪽(반폭 14)이 구멍에 걸린다
  var Y_DIP = 24, Y_A = -36, Y_READ = -20, Y_CARRY = -142; // 끝을 시약에 담갔을 때 · 공기 뺄 때(끝은 액면 위) · 표선 읽을 때 · 옮길 때(끝이 시약병 입구보다 위)
  var STOP_X = 180;                                       // 뺀 마개를 세워 두는 자리(BOD병 오른쪽)
  var Y100 = 632, TOP_LIQ = 481;                          // 맑은 층 100 mL 선 높이(mount 에서 BOD 경로로 다시 계산) · 마개 닫은 병의 액면
  // 가까이 보는 카메라에서 숨길 주변 기구: b = 시약병, u = 꽂이 + 꽂혀 있는 도구(손에 든 도구는 숨기지 않는다), d = BOD병
  var HIDE = { bod: 'b0 b1 u0 u1', mouth: 'b0 b1 u0 u1', flipc: 'b0 b1 u0 u1', fil: 'b0 b1 u0 u1 d', dip1: 'b1 u0 u1 d', dip2: 'b1 u0 u1 d',
    fil1: 'u1 d', markS: 'u1 d', mark1: 'u1 d', fil2: 'u0 d', mark2: 'u0 d' };
  var VKEYS = ['b0', 'b1', 'u0', 'u1', 'd'], VEL = {};
  var COL = [{ l: '#f3bfcd', d: '#d98aa2' }, { l: '#d3e2ea', d: '#8fa9b8' }]; // 황산망간(옅은 분홍) · 둘째 시약(옅은 회청) — 게임 X.REAGENT 색
  var RUB = 'fill="#da4a48" stroke="#3c2c44" stroke-width="1.5"';   // 필러 고무: 그림 grip2 의 빨강·짙은 테두리와 같게
  var INK = '#34374e';

  // ───────────────────────────── 손(코드로 그린 SVG 관절 손 — 그림·관절·자세는 여기 한 곳)
  // 좌표는 도구 원점(고무구 가운데) 기준. 손마다: 손목(회전축) → 손바닥 <g> → 손가락 마디 <g>(첫마디 p · 가운데마디 m · 끝마디 d) · 엄지 마디 <g>(t1 · t2).
  //   마디 <g> 하나 = 관절 좌표에 translate + 그 관절 둘레 rotate. 마디 그림은 관절에서 +x 로 뻗는 끝이 둥근 베지어 꼴(segD).
  //   at = 손목 기준 관절 자리(손 좌표) · L = 마디 길이 · w = 마디 굵기(뿌리 → 끝) · bend = 굽힘 각도 범위(도, 0 = 곧게 폄) · side = 굽는 쪽
  //   엄지: 끝(tip)이 누를 버튼 가운데에 닿도록 두 관절 각도를 역운동학(ik2)으로 푼다. 버튼 사이는 손목 둘레 극좌표(tr · ta)로 보간 → 손목 축 기준 호.
  //   손가락: 첫마디 관절(at) → 끝마디 관절(자세표 f 의 x, y)을 ik2 로 풀고, 끝마디는 f 의 각도로 놓는다. 고무구를 감싼 손가락(f 의 넷째 값 1)은 고무구가 납작해지는 만큼 따라 들어간다.
  // 자세표: w = 손목 자리 · rot = 손목 꺾임(손 전체 회전) · arm = 팔뚝(소매) 기울기 · tip = 엄지 끝 자리 · side = 엄지 굽는 쪽 · f = 손가락별 [끝마디 관절 x, y, 끝마디 각도, 고무구 따라가기] · sq = 손바닥이 고무구를 짜며 따라 들어가는 정도
  var D2R = Math.PI / 180;
  function edgeX(y) { return r1(-(50 * Math.sqrt(Math.max(0, 1 - y * y / 2304)) + 4)); }   // 고무구 왼쪽 가장자리 바로 밖(손가락이 돌아 나오는 자리)
  function onBulb(dy) { return [-27, -9, 9, 27].map(function (y, k) { return [edgeX(y + dy), y + dy, [9, 3, -3, -9][k], 1]; }); }
  function RP(w, rot, arm, tip, side, f, sq) { return { w: w, rot: rot, arm: arm, tip: tip, side: side, f: f, sq: sq }; }
  var F_E = [[edgeX(-8), -8, 8, 1], [edgeX(12), 12, 2, 1], [edgeX(30), 30, -6, 1], [-19, 48, -8, 0]];   // E 자세: 손이 조금 내려와 고무구 아래쪽을 감쌈
  var F_BODY = [[-19, 46, 4, 0], [-19, 90, 0, 0], [-19, 130, -4, 0]];                                   // 몸통을 감싼 중지·약지·소지(옆관 위 둘 · 아래 하나)
  var HAND = {
    R: {                                                  // 오른손 — 고무구를 손바닥으로 감싸 쥠. 엄지가 A·S·E 를 누른다. 소매는 오른쪽
      id: 'rOp', slide: [170, -30], fwd: 180, tipFront: 1,
      palm: 'M10 -35 C-24 -46 -66 -56 -90 -47 C-110 -39 -114 -10 -110 14 C-106 40 -80 54 -50 52 C-26 51 -6 44 10 35 Z', palmTf: '',
      sleeve: [14, -50, 184, 100, 28], cuff: [6, -46, 22, 92, 10],
      wrist: { bend: [-30, 10] },
      thumb: { at: [-72, 2], L: [60, 52], w: [32, 25, 19], bend: [6, 104] },
      fingers: [
        { n: '검지', at: [-92, -32], L: [52, 48, 24], w: [20, 18, 17, 15], side: 1, bend: [0, 120] },
        { n: '중지', at: [-99, -11], L: [54, 50, 25], w: [20, 18, 17, 15], side: 1, bend: [0, 120] },
        { n: '약지', at: [-97, 11], L: [52, 48, 24], w: [20, 18, 17, 15], side: -1, bend: [0, 120] },
        { n: '소지', at: [-90, 31], L: [44, 40, 21], w: [18, 16, 15, 13], side: -1, bend: [0, 120] }
      ],
      pose: {
        S:   RP([122, 6], -8, 4, [10, 75], -1, onBulb(2), 1),      // 엄지가 S 옆에서 대기
        Son: RP([122, 6], -8, 4, [0, 70], -1, onBulb(2), 1),       // 엄지 끝이 S 가운데를 누름
        A:   RP([122, -4], 6, 7, [9, -67], 1, onBulb(-4), 1),      // 엄지가 A 옆에서 대기
        Aon: RP([122, -4], 6, 7, [0, -61], 1, onBulb(-4), 1),      // 엄지 끝이 A 가운데를 누름(고무구는 이 손바닥이 짠다)
        E:   RP([114, 26], -26, -3, [-35, 106], -1, F_E, 1),       // 손목을 꺾어 엄지를 E 로
        Eon: RP([114, 26], -26, -3, [-46, 109], -1, F_E, 1),
        P:   RP([78, 70], -18, -6, [34, 30], 1, [[-116, 84, 114, 0]].concat(F_BODY), 0),   // 끝방울: 손을 내려 몸통을 쥐고 검지를 옆관 위로 뻗어 끝 구멍을 덮음
        Pon: RP([78, 70], -18, -6, [34, 30], 1, [[-105, 84, 114, 0]].concat(F_BODY), 0)    // 그 검지를 방아쇠 당기듯 당김 → 작은 구가 눌림
      }
    },
    L: {                                                  // 왼손 — 결속부 바로 아래(표선보다 위)를 받침. 모든 동작 중 이 자리. 소매는 왼쪽(팔뚝 수평)
      id: 'rHo', slide: [-170, 20], fwd: 0, tipFront: 0,
      palm: 'M10 -35 C-24 -46 -66 -56 -90 -47 C-110 -39 -114 -10 -110 14 C-106 40 -80 54 -50 52 C-26 51 -6 44 10 35 Z', palmTf: 'scale(-.86 .86)',
      sleeve: [14, -50, 184, 100, 28], cuff: [6, -46, 22, 92, 10],
      wrist: { bend: [-10, 10] },
      thumb: { at: [56, -22], L: [44, 38], w: [27, 21, 17], bend: [6, 90] },
      fingers: [
        { n: '검지', at: [79, -28], L: [30, 26, 22], w: [18, 16, 15, 14], side: -1, bend: [0, 110] },
        { n: '중지', at: [85, -9], L: [30, 26, 22], w: [18, 16, 15, 14], side: -1, bend: [0, 110] },
        { n: '약지', at: [83, 9], L: [30, 26, 22], w: [18, 16, 15, 14], side: 1, bend: [0, 110] },
        { n: '소지', at: [77, 27], L: [24, 20, 18], w: [16, 15, 14, 12], side: 1, bend: [0, 110] }
      ],
      pose: {
        hold: RP([-116, 184], 0, 0, [13, 171], -1, [[16, 160, 3, 0], [21, 178, 1, 0], [16, 196, -1, 0], [-12, 212, -3, 0]], 0)   // 엄지(앞)와 네 손가락(뒤) 사이에 피펫 줄기를 받침
      }
    }
  };
  /** 자세 → 트윈할 숫자 키 묶음. 엄지 끝은 손목 둘레 극좌표(tr = 거리, ta = 손 방향에서 잰 각도)로 바꿔 둔다 → 자세 사이 보간이 손목 축 기준 호가 된다 */
  function flat(key, n) {
    var H = HAND[key], P = H.pose[n], dx = P.tip[0] - P.w[0], dy = P.tip[1] - P.w[1], ta = Math.atan2(dy, dx) / D2R - H.fwd - P.rot;
    while (ta < -180) ta += 360;
    while (ta >= 180) ta -= 360;
    var o = { wx: P.w[0], wy: P.w[1], rot: P.rot, arm: P.arm, sq: P.sq, tr: Math.hypot(dx, dy), ta: ta, ts: P.side };
    P.f.forEach(function (f, k) { o['f' + k + 'x'] = f[0]; o['f' + k + 'y'] = f[1]; o['f' + k + 'a'] = f[2]; o['f' + k + 'e'] = f[3]; });
    return o;
  }
  /** 마디 하나의 꼴: 관절(0, 0)에서 +x 로 L 만큼. 굵기 w0 → w1, 두 끝은 베지어 반원(끝점이 정확히 (L, 0)) */
  function segD(L, w0, w1) {
    var a = w0 / 2, b = w1 / 2, k = .5523, x = L - b;
    return 'M0 ' + (-a) + ' L' + r1(x) + ' ' + (-b) + ' C' + r1(x + k * b) + ' ' + (-b) + ' ' + L + ' ' + r1(-k * b) + ' ' + L + ' 0 C' + L + ' ' + r1(k * b) + ' ' + r1(x + k * b) + ' ' + b + ' ' + r1(x) + ' ' + b +
      ' L0 ' + a + ' C' + r1(-k * a) + ' ' + a + ' ' + (-a) + ' ' + r1(k * a) + ' ' + (-a) + ' 0 C' + (-a) + ' ' + r1(-k * a) + ' ' + r1(-k * a) + ' ' + (-a) + ' 0 ' + (-a) + ' Z';
  }
  function segSVG(id, joint, L, w0, w1, nail) {
    return '<g id="' + id + '" class="hseg" data-joint="' + joint + '"><path class="skin" d="' + segD(L, w0, w1) + '"/>' +
      (nail ? '<ellipse class="hnail" cx="' + r1(L - w1 * .62) + '" cy="0" rx="' + r1(w1 * .3) + '" ry="' + r1(w1 * .22) + '"/>' : '') + '</g>';
  }
  /** 손 하나의 SVG(뒤 = 손바닥·기구 뒤로 도는 손가락 마디·소매 / 앞 = 기구 앞에 놓이는 끝마디·엄지). 마디마다 독립 <g> */
  function handSVG(key, front) {
    var H = HAND[key], id = H.id, s = H.sleeve, c = H.cuff, T = H.thumb;
    var o = '<g id="' + id + (front ? 'F' : 'B') + '" class="hand" data-hand="' + key + '" filter="url(#fShS)"><g filter="url(#rfSkin)">';
    if (!front) o += '<g id="' + id + 'Palm" data-joint="wrist"><path class="skin" d="' + H.palm + '"' + (H.palmTf ? ' transform="' + H.palmTf + '"' : '') + '/></g>';
    H.fingers.forEach(function (f, k) {
      if (!front) o += segSVG(id + '_f' + k + 'p', 'mcp', f.L[0], f.w[0], f.w[1]) + segSVG(id + '_f' + k + 'm', 'pip', f.L[1], f.w[1], f.w[2]);
      if (!!H.tipFront === front) o += segSVG(id + '_f' + k + 'd', 'dip', f.L[2], f.w[2], f.w[3], front);
    });
    if (front) o += segSVG(id + '_t1', 'cmc', T.L[0], T.w[0], T.w[1]) + segSVG(id + '_t2', 'ip', T.L[1], T.w[1], T.w[2], 1);
    o += '</g>';
    if (!front) o += '<g id="' + id + 'Arm"><rect class="hsleeve" x="' + s[0] + '" y="' + s[1] + '" width="' + s[2] + '" height="' + s[3] + '" rx="' + s[4] + '"/>' +
      '<rect class="hcuff" x="' + c[0] + '" y="' + c[1] + '" width="' + c[2] + '" height="' + c[3] + '" rx="' + c[4] + '"/></g>';
    return o + '</g>';
  }
  /** 2관절 역운동학: 뿌리 (bx, by)에서 길이 L1 · L2 두 마디로 (tx, ty)에 닿는 관절 자리와 각도. bend = 둘째 관절 굽힘 범위(도) — 범위를 넘으면 닿는 데까지만.
   *  side = 굽는 쪽(+1 / −1). 그 사이 값이면 관절이 보는 쪽으로 굽은 것 → 마디가 짧아 보인다(s1 · s2 = 보이는 길이 비) */
  function ik2(bx, by, tx, ty, L1, L2, side, bend) {
    var dx = tx - bx, dy = ty - by, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, q = L1 * L1 + L2 * L2, m = 2 * L1 * L2;
    d = Math.max(Math.sqrt(Math.max(0, q + m * Math.cos(bend[1] * D2R))), Math.min(Math.sqrt(q + m * Math.cos(bend[0] * D2R)), d));
    var a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a)) * side;
    var jx = bx + a * ux - h * uy, jy = by + a * uy + h * ux, ex = bx + d * ux, ey = by + d * uy;
    return { jx: jx, jy: jy, ex: ex, ey: ey, a1: Math.atan2(jy - by, jx - bx) / D2R, a2: Math.atan2(ey - jy, ex - jx) / D2R, s1: Math.hypot(jx - bx, jy - by) / L1, s2: Math.hypot(ex - jx, ey - jy) / L2 };
  }
  function setSeg(id, x, y, a, sx) { $(id).setAttribute('transform', 'translate(' + r1(x) + ' ' + r1(y) + ') rotate(' + r1(a) + ')' + (sx < .995 ? ' scale(' + r2(sx) + ' 1)' : '')); }
  /** 손 하나 그리기. (ox, oy) = 도구 원점 · alpha = 보이는 정도 · slide = 1 이면 화면 밖 쪽으로 빠져 있음 · R = 지금 고무구 반지름 */
  function drawHand(key, ox, oy, alpha, slide, R) {
    var H = HAND[key], p = S.hp[key], id = H.id, dq = (50 - R) * p.sq, T = H.thumb;
    var tf = 'translate(' + r1(ox + slide * H.slide[0]) + ' ' + r1(oy + slide * H.slide[1]) + ')';
    var B = $(id + 'B'), F = $(id + 'F');
    B.style.opacity = alpha; F.style.opacity = alpha; B.setAttribute('transform', tf); F.setAttribute('transform', tf);
    // 손목(회전축) · 손바닥 · 소매
    var c = Math.cos(p.rot * D2R), s = Math.sin(p.rot * D2R), wx = p.wx - dq * .5, wy = p.wy;   // 고무구가 납작해지면 손바닥이 그만큼 따라 들어간다
    function loc(q) { return [wx + q[0] * c - q[1] * s, wy + q[0] * s + q[1] * c]; }
    $(id + 'Palm').setAttribute('transform', 'translate(' + r1(wx) + ' ' + r1(wy) + ') rotate(' + r1(p.rot) + ')');
    $(id + 'Arm').setAttribute('transform', 'translate(' + r1(wx) + ' ' + r1(wy) + ') rotate(' + r1(H.fwd + 180 + p.arm) + ')');
    // 엄지: 끝이 (손목 둘레 극좌표로 준) 자리에 닿게 두 관절을 푼다. curl = 옮겨 가는 동안 끝을 손목 쪽으로 당겨 관절을 더 굽힌다
    var b = loc(T.at), ang = (H.fwd + p.rot + p.ta) * D2R, rr = p.tr * (1 - .16 * (p.curl || 0));
    var k = ik2(b[0], b[1], p.wx + rr * Math.cos(ang), p.wy + rr * Math.sin(ang), T.L[0], T.L[1], p.ts, T.bend);
    setSeg(id + '_t1', b[0], b[1], k.a1, k.s1); setSeg(id + '_t2', k.jx, k.jy, k.a2, k.s2);
    // 손가락: 첫마디 관절 → 끝마디 관절을 풀고, 끝마디는 자세표 각도로
    H.fingers.forEach(function (f, n) {
      var m = loc(f.at), ty = p['f' + n + 'y'], tx = p['f' + n + 'x'] + dq * p['f' + n + 'e'] * Math.sqrt(Math.max(0, 1 - ty * ty / 2304));
      var fs = Math.max(.35, Math.min(1, Math.hypot(tx - m[0], ty - m[1]) * 1.2 / (f.L[0] + f.L[1])));   // 뿌리와 끝이 가까우면 보는 쪽으로 굽은 것 → 마디를 짧게 보이게
      var g = ik2(m[0], m[1], tx, ty, f.L[0] * fs, f.L[1] * fs, f.side, f.bend);
      setSeg(id + '_f' + n + 'p', m[0], m[1], g.a1, g.s1 * fs); setSeg(id + '_f' + n + 'm', g.jx, g.jy, g.a2, g.s2 * fs);
      setSeg(id + '_f' + n + 'd', g.ex, g.ey, p['f' + n + 'a'], 1);
    });
  }

  // ───────────────────────────── 기구 그림
  /** 시약병(BOD병보다 크다): 폭 256 · 높이 406 */
  function bottleD(cx) {
    var L = cx - BW, R = cx + BW, t = BOT_TOP;
    return 'M' + L + ' 768 Q' + L + ' 782 ' + (L + 14) + ' 782 L' + (R - 14) + ' 782 Q' + R + ' 782 ' + R + ' 768 L' + R + ' ' + (t + 114) + ' C' + R + ' ' + (t + 70) + ' ' + (cx + 26) + ' ' + (t + 78) + ' ' + (cx + 26) + ' ' + (t + 36) +
      ' L' + (cx + 26) + ' ' + (t + 12) + ' L' + (cx + 32) + ' ' + (t + 12) + ' L' + (cx + 32) + ' ' + t + ' L' + (cx - 32) + ' ' + t + ' L' + (cx - 32) + ' ' + (t + 12) + ' L' + (cx - 26) + ' ' + (t + 12) + ' L' + (cx - 26) + ' ' + (t + 36) +
      ' C' + (cx - 26) + ' ' + (t + 78) + ' ' + L + ' ' + (t + 70) + ' ' + L + ' ' + (t + 114) + ' Z';
  }
  /** 글자 폭 어림(한글 1, 그 밖 .56) — 라벨 글자 크기를 폭에 맞춘다(이름이 바뀌어도 넘치지 않게) */
  function tw(s) { var n = 0, i; for (i = 0; i < s.length; i++) n += s.charCodeAt(i) > 0x2e7f ? 1 : .56; return n; }
  function labelSVG(cx, lines, sub) {
    var longest = 1; lines.forEach(function (L) { longest = Math.max(longest, tw(L)); });
    var fs = Math.min(31, 222 / longest), s, y0;
    s = '<rect x="' + (cx - 119) + '" y="630" width="238" height="112" rx="11" fill="#ffffff" stroke="#c9cdec" stroke-width="2"/>';
    y0 = sub ? (lines.length > 1 ? 672 : 683) : (lines.length > 1 ? 680 : 697);
    lines.forEach(function (L, i) {
      s += '<text x="' + cx + '" y="' + r1(y0 + i * (fs + 9)) + '" text-anchor="middle" style="font-size:' + r1(fs) + 'px;font-weight:800;fill:' + INK + '">' + L + '</text>';
    });
    if (sub) s += '<text x="' + cx + '" y="' + r1(y0 + (lines.length - 1) * (fs + 9) + 32) + '" text-anchor="middle" style="font-size:20px;font-weight:500;fill:#5b5f78">' + sub + '</text>';
    return s;
  }
  function bottleBack(i, d) {
    var cx = BOT[i];
    return '<g class="pop" style="--d:' + d + 's"><g data-v="b' + i + '"><ellipse cx="' + cx + '" cy="787" rx="144" ry="8" fill="#3d4280" opacity=".07"/>' +
      '<path d="' + bottleD(cx) + '" fill="#f7f8fd"/>' +
      '<g clip-path="url(#rcB' + i + ')"><rect x="' + (cx - 140) + '" y="' + LIQ_Y + '" width="280" height="300" fill="' + COL[i].l + '" opacity=".7"/>' +
      '<path d="M' + (cx - 140) + ' ' + LIQ_Y + ' H' + (cx + 140) + '" stroke="' + COL[i].d + '" stroke-width="2.5" opacity=".8"/></g></g></g>';
  }
  function bottleFront(i, d, lines, sub) {
    var cx = BOT[i];
    return '<g class="pop" style="--d:' + d + 's"><g id="rBot' + i + '" data-v="b' + i + '" data-hit="bottle' + i + '"><path d="' + bottleD(cx) + '" fill="#ffffff" fill-opacity=".4" stroke="#b9bfe2" stroke-width="3.5" stroke-linejoin="round"/>' +
      '<path d="M' + (cx - 116) + ' 508 V534" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".9"/>' +
      labelSVG(cx, lines, sub) + '</g></g>';
  }
  /** 피펫꽂이(속 · 뒤): 바닥판 · 두 기둥 · 윗판 윗면과 구멍. 윗판 앞면은 rackFront 가 도구 앞에 덮는다 */
  function rackBack(i, d) {
    var cx = RACKX[i], y = RACK_Y, st = 'fill="#eef0fb" stroke="#b9bfe2" stroke-width="3"', h = 768 - y - 8;
    return '<g class="pop" style="--d:' + d + 's"><g data-v="u' + i + '"><ellipse cx="' + cx + '" cy="787" rx="96" ry="7" fill="#3d4280" opacity=".07"/>' +
      '<rect x="' + (cx - 64) + '" y="768" width="128" height="14" rx="6" ' + st + '/>' +
      '<rect x="' + (cx - 54) + '" y="' + (y + 8) + '" width="11" height="' + h + '" ' + st + '/><rect x="' + (cx + 43) + '" y="' + (y + 8) + '" width="11" height="' + h + '" ' + st + '/>' +
      '<ellipse cx="' + cx + '" cy="' + y + '" rx="64" ry="9" ' + st + '/><ellipse cx="' + cx + '" cy="' + y + '" rx="14" ry="4.4" fill="#8f97cf"/>' +
      '<text x="' + cx + '" y="748" text-anchor="middle" style="font-size:19px;font-weight:700;fill:#5b5f78">' + NAME.rack + '</text></g></g>';
  }
  function rackFront(i, d) {
    var cx = RACKX[i], y = RACK_Y;
    return '<g class="pop" style="--d:' + d + 's"><g id="rRack' + i + '" data-v="u' + i + '" data-hit="rack' + i + '"><path d="M' + (cx - 64) + ' ' + y + ' Q' + cx + ' ' + (y + 20) + ' ' + (cx + 64) + ' ' + y + ' L' + (cx + 64) + ' ' + (y + 12) + ' Q' + cx + ' ' + (y + 32) + ' ' + (cx - 64) + ' ' + (y + 12) + ' Z" fill="#eef0fb" stroke="#b9bfe2" stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="' + (cx - 64) + '" y="' + (y - 10) + '" width="128" height="' + (792 - y) + '" fill="#fff" fill-opacity="0"/></g></g>';   // 꽂이 전체가 히트 영역
  }
  function valve(id, x, y, ch) {
    return '<g id="' + id + '" transform="translate(' + x + ' ' + y + ')"><circle r="6.8" fill="#ffffff" stroke="#3c2c44" stroke-width=".9"/>' +   // 반지름 = 그림 grip2 의 밸브 원(15.5 px × GK)
      '<text y="3.2" text-anchor="middle" style="font-size:9px;font-weight:800;fill:' + INK + '">' + ch + '</text></g>';
  }
  /** 히트 영역(안 보이는 원, 지름 48 이상) — 직접 해 보기 모드가 누를 자리 */
  function hit(id, name, x, y, r) { return '<circle id="' + id + '" data-hit="' + name + '" cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" fill-opacity="0"/>'; }
  /** 도구 하나(피펫 + 필러). 원점 = 고무구 가운데. 피펫 위 끝 Y 132 · 표선 240.8 · 배 268~370 · 끝 506 */
  // ───────────────────────────── 손(제미나이 그림의 손을 관절 층으로 나눔 — img/hands/_tools/cut_hand_rig.py). 기구는 코드가 그린다
  //  층 상자 = 그림 px (200, 360) ~ (688, 1045). 관절 축(그림 px → 도구 좌표): 엄지 뿌리 (465, 605) · 엄지 끝마디 (402, 484) · 검지 (398, 598)
  //  동작은 셋뿐(부장님 2026-11-30): ① S·E 를 엄지·검지로 누르기 ② 끝방울 = 검지로 마개를 덮어 당기기 ③ 공기 빼기 = 오른손 엄지·검지로 A + 왼손이 고무구 짜기(왼손 그림 받는 중)
  function gp(x, y) { return [r2((x - 344) * GK), r2((y - 322) * GK)]; }
  var RIG = { box: gp(200, 360).concat([r2(488 * GK), r2(685 * GK)]), tp: gp(465, 605), td: gp(402, 484), ix: gp(398, 598) };
  /** 자세별 관절 각도(도, + = 시계 방향): tp 엄지 뿌리 · td 엄지 끝마디 · ix 검지 · ixx 검지 당김(도구 단위) */
  //  S·E 는 같은 방법(엄지는 앞에서, 검지는 필러 뒤에서 집는다 — 앞에서 보이는 것은 엄지) · 끝방울은 검지가 올라가 마개 끝을 덮고 안으로 당긴다
  var RIGP = { rest: { tp: 0, td: 0, ix: 0, ixx: 0 }, s: { tp: -12, td: -12, ix: 0, ixx: 0 }, e: { tp: -23, td: -20, ix: 0, ixx: 0 },
    plug: { tp: 0, td: 0, ix: 22, ixx: -10 }, puff: { tp: 0, td: 0, ix: 23, ixx: -7.5 } };
  // 손 = 코드(벡터). 제미나이 손 윤곽을 따서 만든 경로 js/scenes/reagent_hand.js(window.MG_HAND, img/hands/_tools/vec_hand.py 가 생성)
  //  부위마다 살빛 채움 + 안쪽 선(주름·손톱) · 바깥 테두리는 필터(rfHand)가 부위 둘레에 두른다 → 관절을 돌려도 선이 끊기거나 틀어지지 않는다
  var SKIN = '#f9aa80', HINK = '#382a4d';
  function rigSVG() {
    var HV = window.MG_HAND, P = HV.parts;
    function part(k) { return '<path d="' + P[k].fill + '" fill="' + SKIN + '" fill-rule="evenodd"/><path d="' + P[k].ink + '" fill="' + HINK + '" fill-rule="evenodd"/>'; }
    return '<g id="rHR" opacity="0" style="pointer-events:none;display:none">' +
      '<g mask="url(#rmHv)"><g mask="url(#rmHh)"><g filter="url(#rfHand)"><path d="' + HV.sleeve + '" fill="#ffffff"/>' + part('rest') + '</g></g></g>' +
      '<g id="rHRix"><g filter="url(#rfHand)" mask="url(#rmIX)">' + part('index') + '</g></g>' +
      '<g id="rHRtp"><g filter="url(#rfHand)" mask="url(#rmTP)">' + part('thumbP') + '</g><g id="rHRtd"><g filter="url(#rfHand)" mask="url(#rmTD)">' + part('thumbD') + '</g></g></g></g>';
  }
  function drawRig(dt) {
    var A = S.T[S.act], vis = Math.max(0, Math.min(1, S.hand)), g = $('rHR'), k = Math.min(1, dt * 12);
    g.style.display = vis > .01 ? '' : 'none'; g.setAttribute('opacity', r2(vis));
    g.setAttribute('transform', 'translate(' + r1(A.x + 260 * S.hslide) + ' ' + r1(A.y) + ')');
    var key = A.puff > .02 ? 'puff' : A.plug ? 'plug' : A.press === 's' ? 's' : A.press === 'e' ? 'e' : 'rest', T = RIGP[key];
    if (!S.rig) S.rig = { tp: 0, td: 0, ix: 0, ixx: 0 };
    Object.keys(T).forEach(function (n) { S.rig[n] += (T[n] - S.rig[n]) * k; });
    var q = S.rig;
    $('rHRtp').setAttribute('transform', 'rotate(' + r2(q.tp) + ' ' + RIG.tp[0] + ' ' + RIG.tp[1] + ')');
    $('rHRtd').setAttribute('transform', 'rotate(' + r2(q.td) + ' ' + RIG.td[0] + ' ' + RIG.td[1] + ')');
    $('rHRix').setAttribute('transform', 'translate(' + r2(q.ixx) + ' 0) rotate(' + r2(q.ix) + ' ' + RIG.ix[0] + ' ' + RIG.ix[1] + ')');
  }
  // ───────────────────────────── 손 + 필러 = 부장님과 함께 만든 한 손 그립 그림 3장(pf-v10, 2026-12-01) · 필러 아래 피펫은 코드
  //  img/hands/pf_s.png(엄지로 S) · pf_e.png(엄지로 E) · pf_d.png(끝방울: 검지로 E 끝 마개를 덮어 당김) — 자르기 img/hands/_tools/cut_pf_v10.py
  //  pf-v10-drop.png 의 유리관(1ml 인쇄)을 결속부 기준으로 삼아 세 그림을 1 px 안에서 맞췄다(상호상관 0.97).
  //  그림마다 고무구 가운데(cx, cy)·반지름(r)을 도구 원점·고무구 반지름(rx)에 맞추고, 동작이 바뀌면 부드럽게 바꿔 끼운다.
  //  그림의 유리 피펫은 잘라 냈다 → 액면·메니스커스·표선은 코드 피펫이 그대로 맡는다(수위·좌표·모션 안 바뀜).
  var USE_POSE = true;
  var POSE3 = { s: { w: 926, h: 1698, cx: 462, cy: 180.5, r: 82 }, e: { w: 926, h: 1698, cx: 462, cy: 181.5, r: 82 }, d: { w: 926, h: 1698, cx: 463, cy: 181.5, r: 82 } };   // img/hands/pf_poses.json — cx = 결속부(필러 줄기) 가운데, cy = 고무구 가운데
  function poseSVG() {
    var s = '<g id="rPose" opacity="0" style="pointer-events:none;display:none">';
    ['s', 'e', 'd'].forEach(function (k) {
      var P = POSE3[k], f = TOOL.bulb.rx / P.r;   // 크기는 고무구 반지름을 도구의 고무구(rx)에 맞춘다
      s += '<image id="rPose' + k + '" href="img/hands/pf_' + k + '.webp" x="' + r2(-P.cx * f) + '" y="' + r2(-P.cy * f) + '" width="' + r2(P.w * f) + '" height="' + r2(P.h * f) + '" opacity="0"/>';
    });
    return s + '</g>';
  }
  function poseHeld(i) { return USE_POSE && i === S.act ? Math.max(0, Math.min(1, S.hand * (1 - S.hslide))) : 0; }
  function drawPose(dt) {
    var A = S.T[S.act], vis = poseHeld(S.act), g = $('rPose'), k = Math.min(1, dt * 9);
    g.style.display = vis > .01 ? '' : 'none'; g.setAttribute('opacity', r2(vis));
    g.setAttribute('transform', 'translate(' + r1(A.x) + ' ' + r1(A.y) + ')');
    var want = A.puff > .02 || A.plug ? 'd' : A.press === 'e' ? 'e' : 's';
    if (!S.pw) S.pw = { s: 1, e: 0, d: 0 };
    ['s', 'e', 'd'].forEach(function (n) { S.pw[n] += ((n === want ? 1 : 0) - S.pw[n]) * k; });
    ['s', 'e', 'd'].forEach(function (n) { $('rPose' + n).setAttribute('opacity', r2(S.pw[n])); });   // 짧게(≈0.3 초) 겹쳐 바꿔 끼운다
  }
  /** 손에 든 도구 그림 grip2 위 장(손·필러·피펫 윗부분). 도구(rT) 바로 아래 층 — 고무구·액면·밸브는 rT 가 그 위에 그린다 */
  function gripSVG(i, d) {
    return '<g class="pop" style="--d:' + d + 's"><g id="rGrip' + i + '" opacity="0" style="pointer-events:none;display:none"><image href="img/hands/grip2.webp" x="' + r2(GIMG.x) + '" y="' + r2(GIMG.y) + '" width="' + r2(GIMG.w) + '" height="' + r2(GIMG.h) + '"/></g></g>';
  }
  function toolSVG(i, d) {
    var id = 'rT' + i, c = COL[i], G = TOOL;
    var bm = (BY0 + BY1) / 2;
    return '<g class="pop" style="--d:' + d + 's"><g id="' + id + '" data-tool="' + i + '">' +
      // 코드 그림(꽂이에 꽂혀 있을 때) — 손에 들면 숨기고 그림 grip2 를 띄운다
      '<g id="' + id + 'Code">' +
        '<g transform="' + PIP_TF + '">' +
          '<path d="' + pipD(.4) + '" fill="#dfe8f8" stroke="#3c2c44" stroke-width=".42" stroke-linejoin="round"/>' +
          '<path d="M' + r2(16 - SHW + .5) + ' ' + (BY1 + 3) + 'V' + (TAPER - 4) + '" stroke="#ffffff" stroke-width=".6" stroke-linecap="round" opacity=".9"/>' +
          '<text transform="translate(16 ' + r2(bm - .3) + ')" text-anchor="middle" style="font-size:2.3px;font-weight:700;fill:' + INK + '"><tspan x="0">' + NAME.vol.split(' ')[0] + '</tspan><tspan x="0" dy="2.5">' + (NAME.vol.split(' ')[1] || '') + '</tspan></text>' +
          '<path d="M' + r2(16 - SHW) + ' ' + LV_MARK + 'h' + r2(2 * SHW) + '" stroke="#d64545" stroke-width=".45"/>' +
        '</g>' +
        // 필러: A 관 · 테 · 줄기 · 짧은 옆관(왼쪽) — 손에 들면 숨긴다(그림의 필러가 보인다)
        '<g id="' + id + 'Fil"><rect x="' + G.tube.x + '" y="' + G.tube.y + '" width="' + G.tube.w + '" height="' + G.tube.h + '" ' + RUB + '/>' +
        '<rect x="' + G.collar.x + '" y="' + G.collar.y + '" width="' + G.collar.w + '" height="' + G.collar.h + '" rx="2" ' + RUB + '/>' +
        '<rect x="' + G.body.x + '" y="' + G.body.y + '" width="' + G.body.w + '" height="' + G.body.h + '" ' + RUB + '/>' +
        '<rect x="' + G.side.x + '" y="' + G.side.y + '" width="' + G.side.w + '" height="' + G.side.h + '" ' + RUB + '/></g>' +
      '</g>' +
      // 고무구(늘 코드 — 그림 grip2 는 이 자리가 비어 있어 짜면 납작해지는 것이 보인다) · 그림 grip2
      '<ellipse id="' + id + 'Bulb" cx="' + G.bulb.x + '" cy="' + G.bulb.y + '" rx="' + G.bulb.rx + '" ry="' + G.bulb.ry + '" ' + RUB + '/>' +
      '<ellipse id="' + id + 'Hi" cx="-12" cy="-13" rx="6" ry="4.5" fill="#ffffff" opacity=".22"/>' +
      // 그림 grip2 의 아래 장(피펫 끝 줄기) — 위 장(손·필러)은 gripSVG 가 도구 바로 아래 층에 따로 둔다(겉 상자를 손과 피펫으로 나눠 자막 띠 검사가 맞게)
      '<image id="' + id + 'Tip" href="img/hands/grip2_tip.webp" x="' + r2(GTIP.x) + '" y="' + r2(GTIP.y) + '" width="' + r2(GTIP.w) + '" height="' + r2(GTIP.h) + '" opacity="0" style="pointer-events:none"/>' +
      // (소매는 그림 안에서 손목 아래로 흐려 끝낸다 — cut_grip2.py. 길게 이으면 가까운 카메라에서 팔이 자막 띠를 지난다)
      // 피펫 속 시약(그림 위에 덧그림 — 안쪽 유리 면으로 자른다)
      '<g transform="' + PIP_TF + '"><g clip-path="url(#rcPip)"><path id="' + id + 'Liq" d="" fill="' + c.l + '" opacity=".72"/><path id="' + id + 'Men" d="" fill="none" stroke="' + c.d + '" stroke-width=".45"/></g></g>' +
      '<path id="' + id + 'Hang" d="" fill="' + c.d + '"/>' +
      // 옆관 끝 작은 마개 · 구멍(끝방울: 검지가 덮고 당기면 찌그러진다) · 밸브 A S E
      '<ellipse id="' + id + 'Sm" cx="' + G.small.x + '" cy="' + G.small.y + '" rx="' + G.small.rx + '" ry="' + G.small.ry + '" ' + RUB + '/>' +
      '<circle id="' + id + 'Hole" cx="' + G.hole.x + '" cy="' + G.hole.y + '" r="1.6" fill="#ffffff" stroke="#3c2c44" stroke-width=".7"/>' +
      valve(id + 'VA', G.A.x, G.A.y, 'A') + valve(id + 'VS', G.S.x, G.S.y, 'S') + valve(id + 'VE', G.E.x, G.E.y, 'E') +
      // 히트 영역: 피펫 몸 · 고무구 · 밸브 A S E · 작은 구 · 옆관 끝 구멍
      '<rect id="' + id + 'HT" data-hit="tool' + i + '" x="-30" y="' + G.joint.y + '" width="60" height="' + (G.tip.y + 2 - G.joint.y) + '" fill="#fff" fill-opacity="0"/>' +
      hit(id + 'HB', 'bulb' + i, G.bulb.x, G.bulb.y, G.bulb.rx) + hit(id + 'HA', 'valveA' + i, G.A.x, G.A.y - 5, 24) + hit(id + 'HS', 'valveS' + i, G.S.x, G.S.y + 2, 24) + hit(id + 'HE', 'valveE' + i, G.E.x - 2, G.E.y, 24) +
      hit(id + 'HSm', 'smallBulb' + i, G.small.x + 8, G.small.y, 24) + hit(id + 'HHo', 'hole' + i, G.hole.x - 24, G.hole.y, 24) +
      '</g></g>';
  }
  var HITS = { tool: 'rT{i}HT', bulb: 'rT{i}HB', valveA: 'rT{i}HA', valveS: 'rT{i}HS', valveE: 'rT{i}HE', smallBulb: 'rT{i}HSm', hole: 'rT{i}HHo', bottle: 'rBot{i}', rack: 'rRack{i}', bod: 'rBgF', stopper: 'rStop' };

  // ───────────────────────────── 그림(엔진이 <defs> 와 <g id="scene"> 에 넣는다)
  var DEFS = [
    '<linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f6"/><stop offset="1" stop-color="#6fb6de"/></linearGradient>',
    '<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient>',
    '<clipPath id="rcBottle"><path d="' + PR.BOD + '"/></clipPath>',
    '<clipPath id="rcB0"><path d="' + bottleD(BOT[0]) + '"/></clipPath>',
    '<clipPath id="rcB1"><path d="' + bottleD(BOT[1]) + '"/></clipPath>',
    '<clipPath id="rcPip"><path d="' + PIP_IN + '"/></clipPath>',
    // 손(벡터) 바깥 테두리: 부위 실루엣을 넓혀 짙은 선으로 두른다(그림의 선 굵기 ≈ 3 px × GK)
    '<filter id="rfHand" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.3" result="d"/><feFlood flood-color="#382a4d"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>',
    // 소매 끝 흐리게(아래로 · 오른쪽으로) — 가까운 카메라에서 팔이 자막 띠를 지나지 않게
    '<linearGradient id="rgHv" gradientUnits="userSpaceOnUse" x1="0" y1="266.6" x2="0" y2="314.8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>',
    '<linearGradient id="rgHh" gradientUnits="userSpaceOnUse" x1="96.5" y1="0" x2="149.1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>',
    '<mask id="rmHv" maskUnits="userSpaceOnUse" x="-200" y="-200" width="600" height="700"><rect x="-200" y="-200" width="600" height="700" fill="url(#rgHv)"/></mask>',
    // 손 관절 이음매: 움직이는 부위의 뿌리 쪽 끝을 흐리게(밑의 부위가 받쳐 선이 안 생김) — 그림 px → 도구 좌표(GK)
    '<linearGradient id="rgTP" gradientUnits="userSpaceOnUse" x1="0" y1="109.6" x2="0" y2="121"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>',
    '<linearGradient id="rgTD" gradientUnits="userSpaceOnUse" x1="0" y1="68.4" x2="0" y2="75.4"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>',
    '<linearGradient id="rgIX" gradientUnits="userSpaceOnUse" x1="12.3" y1="0" x2="25.4" y2="0"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>',
    '<mask id="rmTP" maskUnits="userSpaceOnUse" x="-200" y="-200" width="600" height="700"><rect x="-200" y="-200" width="600" height="700" fill="url(#rgTP)"/></mask>',
    '<mask id="rmTD" maskUnits="userSpaceOnUse" x="-200" y="-200" width="600" height="700"><rect x="-200" y="-200" width="600" height="700" fill="url(#rgTD)"/></mask>',
    '<mask id="rmIX" maskUnits="userSpaceOnUse" x="-200" y="-200" width="600" height="700"><rect x="-200" y="-200" width="600" height="700" fill="url(#rgIX)"/></mask>',
    '<mask id="rmHh" maskUnits="userSpaceOnUse" x="-200" y="-200" width="600" height="700"><rect x="-200" y="-200" width="600" height="349" fill="#fff"/><rect x="-200" y="139" width="600" height="400" fill="url(#rgHh)"/></mask>',
    '<clipPath id="rcLens"><circle r="89"/></clipPath>',
    '<clipPath id="rcTip"><circle r="71"/></clipPath>',
    '<filter id="rfBlur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>',
    // 손 살빛 테두리: 겹친 마디들을 한 덩어리로 보고 바깥 둘레에만 짙은 살빛 선을 두른다(마디 사이 이음매는 보이지 않는다)
    '<filter id="rfSkin" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="d"/><feFlood flood-color="#d99d78"/><feComposite in2="d" operator="in" result="o"/><feMerge><feMergeNode in="o"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
  ].join('\n');

  var TAG = 'style="font-size:20px;font-weight:700;fill:#3c4170;paint-order:stroke;stroke:#ffffff;stroke-width:6px;stroke-linejoin:round"';
  var SVG = [
    // 바탕 잇기: 장면이 넓어져 공통 바탕(x −800~2400) 밖까지 카메라가 간다 → 같은 그라데이션·점무늬를 양옆에 덧댄다
    '<rect x="-2600" y="-600" width="1801" height="2100" fill="url(#gBg)"/><rect x="2399" y="-600" width="1801" height="2100" fill="url(#gBg)"/>',
    '<rect x="-2600" y="-600" width="1801" height="2100" fill="url(#pDots)" opacity=".7"/><rect x="2399" y="-600" width="1801" height="2100" fill="url(#pDots)" opacity=".7"/>',
    '<rect x="-2600" y="782" width="6800" height="16" fill="#e6e8f6"/>',
    '<line x1="-2600" y1="782" x2="4200" y2="782" stroke="#d6d9f0" stroke-width="3"/>',
    bottleBack(0, .05), bottleBack(1, .15), rackBack(0, .2), rackBack(1, .25),
    '<ellipse data-v="d" cx="1000" cy="787" rx="128" ry="8" fill="#3d4280" opacity=".07"/>',

    '<!-- BOD병: 속 -->',
    '<g class="pop" style="--d:.25s"><g id="rBwF" data-v="d">',
    '  <g clip-path="url(#rcBottle)">',
    '    <path id="rWater" d="" fill="url(#gWater)"/>',
    '    <path id="rPool" d="M880 757 Q1000 743 1120 757 L1120 790 L880 790 Z" fill="#f3b3c5" opacity="0"/>',
    '    <path id="rStreak" d="" fill="none" stroke="#ee9fb6" stroke-width="8" stroke-linecap="round" stroke-dasharray="16 11" opacity="0"/>',
    '    <g id="rCloud" opacity="0" filter="url(#rfBlur)" fill="#cdb38c">',
    '      <ellipse cx="972" cy="540" rx="24" ry="34"/><ellipse cx="986" cy="596" rx="40" ry="30"/><ellipse cx="1012" cy="646" rx="50" ry="34"/><ellipse cx="968" cy="700" rx="44" ry="30"/><ellipse cx="1030" cy="716" rx="40" ry="26"/></g>',
    '    <rect id="rTurbS" x="880" y="474" width="240" height="14" fill="#b78449" opacity="0"/>',
    '    <rect id="rTurb" x="880" y="474" width="240" height="330" fill="#b78449" opacity="0"/>',
    '    <path id="rFloc" d="" fill="#7d5126" opacity="0"/>',
    '    <path id="rSurf" d="" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".85"/>',
    '  </g>',
    '</g></g>',

    '<!-- 손(뒤): 소매·손바닥·기구 뒤로 돌아간 손가락 -->',
    handSVG('L', false), handSVG('R', false),

    gripSVG(0, .3), toolSVG(0, .3), gripSVG(1, .4), toolSVG(1, .4), rigSVG(), poseSVG(),
    rackFront(0, .2), rackFront(1, .25),
    '<g id="rPartsIn"></g>',
    bottleFront(0, .05, [NAME.mn], NAME.mnSub), bottleFront(1, .15, NAME.aziLines, ''),
    '<path id="rStream" d="" fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="9 5" opacity="0"/>',

    '<!-- BOD병: 유리·글자표·마개 -->',
    '<g class="pop" style="--d:.25s"><g id="rBgF" data-v="d" data-hit="bod">',
    '  <path d="' + PR.BOD + '" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/>',
    '  <path d="' + PR.BOD + '" fill="none" stroke="#ffffff" stroke-width="2" opacity=".55" transform="translate(1000 630) scale(.962 .986) translate(-1000 -630)"/>',
    '  <ellipse cx="1000" cy="772" rx="100" ry="6" fill="none" stroke="#8f97cf" stroke-width="1.5" opacity=".35"/>',
    '  <path d="M904 640 L904 742" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>',
    '  <path d="M1028 498 L1028 520" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>',
    '  ' + PR.bodLabel(1000, 706),
    '  <g id="rStop" data-hit="stopper">',
    '    <path d="M967 478 L1033 478 L1027 526 L973 526 Z" fill="#eef1fb" stroke="#8f97cf" stroke-width="3" opacity=".95"/>',
    '    <rect x="956" y="446" width="88" height="34" rx="14" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3"/>',
    '    <path d="M970 456 L990 456" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    '  </g>',
    '</g></g>',

    '<!-- 손(앞): 기구 앞에 놓이는 손가락(엄지 · 앞으로 돌아 나온 손가락 끝) -->',
    handSVG('R', true), handSVG('L', true),

    '<!-- 맑은 층 100 mL 선: 액면(마개 아래)에서 100 mL 가 되는 높이. 자리는 mount 에서 계산해 넣는다 -->',
    '<g id="r13" opacity="0"><path id="r13L" d="" fill="none" stroke="#6e76c8" stroke-width="2.5" stroke-dasharray="9 6"/>',
    '  <path id="r13B" d="" fill="none" stroke="#4f57a8" stroke-width="3" stroke-linecap="round"/>',
    '  <text id="r13T1" x="1166" style="font-size:24px;font-weight:700;fill:#4f57a8;paint-order:stroke;stroke:#ffffff;stroke-width:6px;stroke-linejoin:round">맑은 층</text>',
    '  <text id="r13T2" x="1166" style="font-size:31px;font-weight:800;fill:#3c4170;paint-order:stroke;stroke:#ffffff;stroke-width:6px;stroke-linejoin:round">100 mL</text></g>',

    '<!-- 뒤집을 때 병을 잡는 두 손(① 채수와 같은 그림) -->',
    '<g id="rHold" opacity="0" filter="url(#fShS)">',
    '  <g>',
    '    <rect x="1140" y="380" width="140" height="86" rx="28" fill="#fff" stroke="#c9cdec" stroke-width="3"/>',
    '    <rect x="1136" y="386" width="16" height="74" rx="8" fill="#e0e3f3"/>',
    '    <path d="M1100 388 Q1150 382 1156 412 L1156 448 Q1150 470 1112 468 Q1088 464 1088 430 Q1088 394 1100 388 Z" class="skin"/>',
    '    <path d="M1108 394 L1056 395.5 C1046 395.5 1046 412.5 1056 412.5 L1108 414 Z" class="skin"/><path d="M1108 416 L1052 417.5 C1042 417.5 1042 434.5 1052 434.5 L1108 436 Z" class="skin"/><path d="M1106 439 L1062 440.4 C1052 440.4 1052 455.6 1062 455.6 L1106 457 Z" class="skin"/>',
    '    <path d="M1060 396 v16 M1062 418 v16 M1068 440 v15" fill="none" stroke="#dc9f7b" stroke-width="2.5" stroke-linecap="round"/>',
    '  </g>',
    '  <g transform="translate(32.6 2) rotate(-20 1000 600)">',
    '    <rect x="952" y="578" width="98" height="52" rx="24" fill="#fff" stroke="#c9cdec" stroke-width="3"/>',
    '    <path d="M968 556 Q1000 546 1032 556 Q1044 576 1030 598 Q1000 606 970 598 Q956 576 968 556 Z" class="skin"/>',
    '    <path d="M986 572 L987.5 516 C987.5 502 1014.5 502 1014.5 516 L1016 572 Z" class="skin"/><ellipse cx="1001" cy="514" rx="5" ry="7" fill="#fbe3d3"/>',
    '  </g>',
    '</g>',
    '<!-- 뒤집어 섞는 중 표시: 도는 화살표 + 글자(횟수 숫자는 쓰지 않는다 — 원문 7.2.1 「수회 회전」) -->',
    '<g id="rMixN" opacity="0" transform="translate(486 310)">',
    '  <g id="rMixI" fill="none" stroke="#4f57a8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">',
    '    <path d="M-15 0 A15 15 0 0 1 12 -9 M12 -9 l-1.5 -8.5 M12 -9 l-8.5 2"/><path d="M15 0 A15 15 0 0 1 -12 9 M-12 9 l1.5 8.5 M-12 9 l8.5 -2"/></g>',
    '  <text x="30" y="11" style="font-size:30px;font-weight:800;fill:#4f57a8">뒤집어 섞기</text>',
    '</g>',

    '<!-- 표선 확대(눈높이 창): 표선 한 줄 · 오목한 액면 · 눈 -->',
    '<g id="rLens" opacity="0">',
    '  <path id="rLensLd" d="" fill="none" stroke="#6e76c8" stroke-width="2.5"/>',
    '  <circle id="rLensDot" r="15" fill="none" stroke="#6e76c8" stroke-width="2.5"/>',
    '  <g id="rLensG">',
    '    <circle r="92" fill="#ffffff" stroke="#6e76c8" stroke-width="6" filter="url(#fShS)"/>',
    '    <g clip-path="url(#rcLens)">',
    '      <rect x="-24" y="-92" width="68" height="184" fill="#f4f6ff"/>',
    '      <path id="rLensLiq" d=""/><path id="rLensMen" d="" fill="none" stroke-width="3.5"/>',
    '      <path d="M-24 -92 V92 M44 -92 V92" fill="none" stroke="#8f97cf" stroke-width="5"/>',
    '      <path d="M-24 14 H44" stroke="#d64545" stroke-width="3.6"/>',   // 표선 = 유리에 그은 가는 빨간 선(부장님 2026-11-30)
    '      <text x="50" y="7" style="font-size:15px;font-weight:700;fill:' + INK + '">' + NAME.mark + '</text>',
    '      <path id="rSight" d="" fill="none" stroke-width="2.5" stroke-dasharray="6 5" opacity="0"/>',
    '      <g id="rEye" opacity="0"><path d="M-21 0 Q0 -16 21 0 Q0 16 -21 0 Z" fill="#ffffff" stroke="' + INK + '" stroke-width="2.6" stroke-linejoin="round"/>',
    '        <circle cx="6" cy="0" r="7" fill="#4f57a8"/><circle cx="8" cy="0" r="3" fill="#1a1a1a"/></g>',
    '    </g>',
    '  </g>',
    '</g>',

    '<!-- 피펫 끝 확대 창(끝방울 단계): 필러를 가까이 보는 동안 화면 밖에 있는 피펫 끝·끝방울·병 입구를 함께 보여 준다 -->',
    '<g id="rTipL" opacity="0"><g id="rTipG">',
    '  <circle r="74" fill="#ffffff" stroke="#6e76c8" stroke-width="6" filter="url(#fShS)"/>',
    '  <g clip-path="url(#rcTip)">',
    '    <rect x="-50" y="62" width="100" height="20" fill="#bfe4f6"/>',
    '    <path d="M-13 -76 L-13 -40 L-3.5 4 L3.5 4 L13 -40 L13 -76 Z" fill="#f4f6ff" stroke="#8f97cf" stroke-width="4" stroke-linejoin="round"/>',
    '    <path id="rTipHang" d=""/><path id="rTipDrop" d=""/>',
    '    <path d="M-68 40 L-50 52 L-50 80 M68 40 L50 52 L50 80" fill="none" stroke="#8f97cf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>',
    '  </g>',
    '  <text y="-86" text-anchor="middle" style="font-size:19px;font-weight:700;fill:#4f57a8;paint-order:stroke;stroke:#ffffff;stroke-width:5px;stroke-linejoin:round">' + T('{pip} 끝') + '</text>',
    '</g></g>',

    '<!-- 누른 밸브 이름(밸브 왼쪽 — 오른쪽은 오른손 자리) -->',
    '<g id="rTags">',
    '  <text id="rTagA" x="-16" y="-60" text-anchor="end" opacity="0" ' + TAG + '>' + T('{A} 공기 빼기') + '</text>',
    '  <text id="rTagS" x="-62" y="46" text-anchor="end" opacity="0" ' + TAG + '>' + T('{S} 빨아올리기') + '</text>',
    '  <text id="rTagE" x="-62" y="88" text-anchor="end" opacity="0" ' + TAG + '>' + T('{E} 내보내기') + '</text>',
    '</g>',
    '<g id="rParts"></g>',

    '<!-- 부르는 말(콜아웃) -->',
    '<g id="callouts">',
    '  <g class="co" style="--d:1.1s"><path d="M' + (RACKX[0] + 36) + ' ' + (TOOL_Y - 35) + ' l50 -42 l138 0" pathLength="1"/><text x="' + (RACKX[0] + 94) + '" y="' + (TOOL_Y - 89) + '">' + T('{pip} + {filler}') + '</text></g>',
    '  <g class="co" style="--d:1.3s"><path d="M' + (BOT[0] - 94) + ' 470 l-50 -42 l-90 0" pathLength="1"/><text x="' + (BOT[0] - 232) + '" y="416">' + T('{bottle}') + '</text></g>',
    '  <g class="co" style="--d:1.5s"><path d="M1046 462 L1106 414 L1180 414" pathLength="1"/><text x="1114" y="402">' + T('{stopper}') + '</text></g>',
    '</g>'   // BOD병은 몸통 글자표(BOD · 300 mL)가, 피펫꽂이는 꽂이 글자가 이름을 말한다
  ].join('\n');

  // ───────────────────────────── 상태
  var S, FLOC = [], GOAL = {};
  function newTool(i) { return { x: RACKX[i], y: TOOL_Y, lv: LV0, q: 0, press: '', plug: 0, puff: 0, hang: 0, flow: 0 }; } // 도구는 피펫꽂이에서 시작
  function fresh() {
    S = {
      t: 0, act: 0, hand: 0, holdH: 0, hslide: 1, lslide: 1, hp: { R: flat('R', 'S'), L: flat('L', 'hold') }, T: [newTool(0), newTool(1)],
      stopX: 0, stopY: 0, stopR: 0, seat: 1, squash: 0, wl: 470,
      mnStreak: 0, mnPool: 0, cloud: 0, turb: 0, settle: 0, swirl: 0,
      lift: 0, flip: 0, hold: 0, mixN: 0, mixA: 0, mixRot: 0, line13: 0,
      lens: 0, eye: -1, eyeOn: 0, sight: 0, tipLens: 0, tipDrop: 0, tg: { a: 0, s: 0, e: 0 },
      pn: { R: 'S', L: 'hold' }, vis: null, parts: []
    };
    GOAL = {};
  }
  function tl(i) { return S.T[i]; }
  function handSet(key, n) { S.pn[key] = n; var p = flat(key, n); Object.keys(p).forEach(function (k) { S.hp[key][k] = p[k]; }); S.hp[key].curl = 0; }
  /** 자세 옮기기. 다른 버튼으로 갈 때는 엄지를 굽혔다(curl) 펴며 손목 둘레 호를 따라 간다 */
  function handTo(key, n, sec, ez) {
    var from = S.pn[key], p = flat(key, n), o = S.hp[key];
    S.pn[key] = n; sec = sec || .45;
    if (from.charAt(0) !== n.charAt(0)) tween(o, 'curl', 1, sec * .45, easeOut).then(function () { if (S.hp[key] === o) tween(o, 'curl', 0, sec * .55, easeIO); });
    return Promise.all(Object.keys(p).map(function (k) { return tween(o, k, p[k], sec, ez || easeIO); }));
  }

  /** 맑은 층 100 mL 선의 높이: BOD병 겉모양(props.js BOD path)을 x = 1000 축 회전체로 보고, 마개 닫은 병의 액(= 300 mL)을
   *  액면(입구 y 479)부터 아래로 쌓아 1/3(= 100 mL)이 되는 y. 목 안의 마개 다리(y 478~526, 반지름 33 → 27)가 차지한 부피는 뺀다.
   *  (대조 계산: _qa/calc_100ml.py — 식으로 따로 구한 값 631.9) */
  function clearLineY() {
    var p = document.querySelector('#rcBottle path'), st = .5, n = 602, R = [], L, i, pt, k, tot = 0, acc = 0;
    function area(j) { var y = 479 + (j + .5) * st, pl = y <= 526 ? 33 - 6 * (y - 478) / 48 : 0; return Math.PI * (R[j] * R[j] - pl * pl); }
    try { L = p.getTotalLength(); } catch (e) { return 0; }
    for (i = 0; i < n; i++) R.push(0);
    for (i = 0; i <= 9000; i++) {            // 오른쪽 옆모습의 반지름 r(y) 표본
      pt = p.getPointAtLength(L * i / 9000);
      if (pt.x < 1000) continue;
      k = Math.floor((pt.y - 479) / st);
      if (k >= 0 && k < n) R[k] = Math.max(R[k], pt.x - 1000);
    }
    for (i = 1; i < n; i++) if (!R[i]) R[i] = R[i - 1];
    for (i = 0; i < n; i++) tot += area(i) * st;
    for (i = 0; i < n && acc < tot / 3; i++) acc += area(i) * st;
    return 479 + i * st;
  }

  function mount() {
    $('app').classList.add('sc-reagent');
    // 시약 취급 주의(한 줄 칩): 무대 왼쪽 위 여백 — 자막 띠·보기·카메라 상자 밖. 모양은 css/scenes/reagent.css
    if (!$('rSafe')) {
      var chip = document.createElement('div');
      chip.id = 'rSafe'; chip.setAttribute('role', 'note');
      chip.innerHTML = '<b>시약 취급 주의</b><span></span>';
      chip.lastChild.textContent = T('{mn} · {azi}({aziTox} 독성 · 강알칼리) — 보안경 · 장갑 · 실험복 착용');
      $('stage').appendChild(chip);
    }
    // 침전 조각(늘 같은 자리 — 씨앗 고정)
    var s = 7, k;
    function rnd() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (k = 0; k < 34; k++) FLOC.push({ x: rnd(), y: rnd(), p: rnd() * 6.28, a: rnd() * 3.14, z: 1 + rnd() * .9 });
    // 가까이 볼 때 숨길 주변 기구 묶음
    VKEYS.forEach(function (key) { VEL[key] = Array.prototype.slice.call(document.querySelectorAll('#scene [data-v="' + key + '"]')); });
    // 맑은 층 100 mL 선: 계산한 높이에 점선 · 액면부터 그 높이까지의 괄호 · 글자
    var yc = clearLineY();
    if (yc > 560 && yc < 720) Y100 = Math.round(yc * 10) / 10;
    var mid = (TOP_LIQ + Y100) / 2;
    $('r13L').setAttribute('d', 'M850 ' + Y100 + ' H1130');
    $('r13B').setAttribute('d', 'M1137 ' + TOP_LIQ + ' H1155 M1146 ' + TOP_LIQ + ' V' + Y100 + ' M1137 ' + Y100 + ' H1155');
    $('r13T1').setAttribute('y', r1(mid - 6)); $('r13T2').setAttribute('y', r1(mid + 28));
  }

  // ───────────────────────────── 그리기
  function drawTool(i) {
    var Tq = S.T[i], id = 'rT' + i, lv = Tq.lv, m = '', hw, e, R = TOOL.bulb.rx * (1 - .4 * Tq.q);
    $(id).setAttribute('transform', 'translate(' + r1(Tq.x) + ' ' + r1(Tq.y) + ')');
    // 손에 든 도구 = 그림 grip2(손·필러·피펫), 꽂이의 도구 = 코드 그림. 손이 들어오는 만큼 바꿔 보인다
    var held = USE_GRIP && i === S.act ? Math.max(0, Math.min(1, S.hand * (1 - S.hslide))) : 0;
    var gp = $('rGrip' + i), dsp = held > .01 ? '' : 'none';   // 안 보일 때는 빼 둔다(겉 상자 계산에서도 빠짐)
    gp.setAttribute('transform', 'translate(' + r1(Tq.x) + ' ' + r1(Tq.y) + ')'); gp.setAttribute('opacity', r2(held)); gp.style.display = dsp;
    $(id + 'Tip').setAttribute('opacity', r2(held)); $(id + 'Tip').style.display = dsp;
    $(id + 'Code').setAttribute('opacity', r2(1 - held));
    // 손에 든 도구: 필러(관·테·줄기·옆관·고무구·마개·밸브)는 그림이 맡고, 코드는 피펫(유리·시약)만
    var ph = poseHeld(i), fo = r2(1 - ph);
    [id + 'Fil', id + 'Bulb', id + 'Hi', id + 'Sm', id + 'Hole', id + 'VA', id + 'VS', id + 'VE'].forEach(function (k) { $(k).style.opacity = fo; });
    if (lv < 114.4) {
      hw = hwAt(lv); e = Math.min(.9, hw * .3);
      m = 'M' + r2(16 - hw - .6) + ' ' + r2(lv - e) + ' Q16 ' + r2(lv + e) + ' ' + r2(16 + hw + .6) + ' ' + r2(lv - e);
    }
    $(id + 'Liq').setAttribute('d', m ? m + ' L32 116 L0 116 Z' : '');
    $(id + 'Men').setAttribute('d', m);
    $(id + 'Hang').setAttribute('d', Tq.hang > .02 ? PR.dropD(0, 512.5, 4.3 * Tq.hang) : '');
    $(id + 'Bulb').setAttribute('rx', r1(R));
    $(id + 'Hi').setAttribute('cx', r1(-R * .4)); $(id + 'Hi').setAttribute('rx', r1(R * .2));
    // 작은 마개: 검지가 끝(왼쪽)을 덮고 안으로 당기면 그쪽이 밀려 들어가며 찌그러진다(가로로 짧아지고 세로로 조금 불룩)
    $(id + 'Sm').setAttribute('cx', r1(TOOL.small.x + 2 * Tq.puff)); $(id + 'Sm').setAttribute('rx', r1(TOOL.small.rx - 2 * Tq.puff)); $(id + 'Sm').setAttribute('ry', r1(TOOL.small.ry + .8 * Tq.puff));
    $(id + 'Hole').setAttribute('cx', r1(TOOL.hole.x + 4 * Tq.puff));
    $(id + 'Hole').setAttribute('fill', Tq.plug ? '#5b3a35' : '#ffffff');
    [['VA', 'a'], ['VS', 's'], ['VE', 'e']].forEach(function (v) {
      var g = $(id + v[0]), c = g.firstElementChild, on = Tq.press === v[1], P = TOOL[v[1].toUpperCase()];
      Tq['k' + v[1]] = (Tq['k' + v[1]] || 0) + ((on ? 1 : 0) - (Tq['k' + v[1]] || 0)) * .35;   // 누름 정도(부드럽게)
      g.setAttribute('transform', 'translate(' + P.x + ' ' + P.y + ') scale(' + r2(1 - .22 * Tq['k' + v[1]]) + ')');   // 눌리면 안으로 쑥 들어간다
      c.setAttribute('fill', on ? '#ffe08a' : '#ffffff'); c.setAttribute('stroke', on ? '#c98a1a' : '#3c2c44');
    });
  }

  function yTopOf() { return 474 + (Y100 + 14 - 474) * S.settle / .5; }

  function render(dt) {
    S.t += dt;
    drawTool(0); drawTool(1);
    var A = S.T[S.act], c = COL[S.act];

    // BOD병 속: 시료 · 황산망간이 가라앉는 줄기와 바닥 층 · 구름 · 갈색 침전
    var wl = S.wl, tf = 'translate(0 ' + r1(S.lift) + ') rotate(' + r1(S.flip * 180) + ' 1000 630)';
    $('rBwF').setAttribute('transform', tf); $('rBgF').setAttribute('transform', tf);
    $('rWater').setAttribute('d', 'M880 ' + r1(wl) + ' L1120 ' + r1(wl) + ' L1120 800 L880 800 Z');
    $('rSurf').setAttribute('d', wl > 481 ? 'M880 ' + r1(wl) + ' L1120 ' + r1(wl) : '');
    var sk = $('rStreak');
    sk.setAttribute('d', 'M969 ' + r1(wl) + ' C958 ' + r1(wl + 80) + ' 1006 640 984 772');
    sk.style.opacity = r2(S.mnStreak * .9); sk.setAttribute('stroke-dashoffset', r1(-(S.t * 60) % 27));
    $('rPool').style.opacity = r2(S.mnPool * .66);
    var cl = $('rCloud'); cl.style.opacity = r2(S.cloud * .85); cl.setAttribute('transform', 'translate(0 ' + r1(Math.sin(S.t * .7) * 5) + ')');
    // 침전층 맨 위: settle 0 → 474(병 가득), settle .5(다 가라앉음) → 흐린 경계 띠(14)의 위 끝이 100 mL 선에 닿는다 = 맑은 층 100 mL
    var yTop = yTopOf();
    $('rTurb').setAttribute('y', r1(yTop)); $('rTurb').style.opacity = r2(S.turb * (.62 + .3 * S.settle));
    $('rTurbS').setAttribute('y', r1(yTop - 14)); $('rTurbS').style.opacity = r2(S.turb * .3 * Math.min(1, S.settle * 8));
    var fd = '';
    if (S.turb > .02) FLOC.forEach(function (f) {
      var x = 898 + f.x * 204 + Math.sin(S.t * .8 + f.p) * 3 + Math.sin(S.t * 5 + f.p) * 22 * S.swirl;
      var y = yTop + 8 + f.y * (768 - yTop) + Math.cos(S.t * .6 + f.p) * 2 + Math.cos(S.t * 4.3 + f.p) * 18 * S.swirl;
      var ca = Math.cos(f.a) * f.z, sa = Math.sin(f.a) * f.z;
      fd += 'M' + r1(x - 3.6 * ca) + ' ' + r1(y - 3.6 * sa) + ' L' + r1(x + 2.2 * sa) + ' ' + r1(y - 2.2 * ca) + ' L' + r1(x + 4 * ca) + ' ' + r1(y + 4 * sa) + ' L' + r1(x - 2.6 * sa) + ' ' + r1(y + 2.6 * ca) + ' Z';
    });
    $('rFloc').setAttribute('d', fd); $('rFloc').style.opacity = r2(S.turb);

    // 마개(빼서 옆에 뒤집어 세워 둠)
    $('rStop').setAttribute('transform', 'translate(' + r1(S.stopX) + ' ' + r1(S.stopY) + ') rotate(' + r1(S.stopR * 180) + ' 1000 486) translate(1000 526) scale(1 ' + (1 - .06 * S.squash).toFixed(3) + ') translate(-1000 -526)');

    // 피펫 끝(입구 바로 위)에서 액면까지 수직으로 떨어지는 줄기
    var sm = $('rStream'), atBod = Math.abs(A.x - BODX) < 3;
    if (A.flow > .02 && atBod) {
      sm.setAttribute('d', 'M' + r1(A.x) + ' ' + r1(A.y + 508) + ' L' + r1(A.x) + ' ' + r1(wl));
      sm.setAttribute('stroke', c.d); sm.style.opacity = r2(A.flow); sm.setAttribute('stroke-dashoffset', r1(-(S.t * 70) % 14));
    } else sm.style.opacity = 0;

    // 손: 오른손(고무구를 감싸 쥠 · 엄지가 밸브) · 왼손(결속부 아래 — 늘 그 자리)
    // 2026-11-30: 손은 그림 grip2 가 맡는다(drawTool) — 코드 SVG 손 두 개는 숨김(부장님 「왼손은 떼자」). 손 자세표·동작은 그대로 두어 되돌릴 수 있게
    var R = 50 - 20 * A.q;
    drawHand('L', A.x, A.y, 0, S.lslide, R);
    drawHand('R', A.x, A.y, 0, S.hslide, R);
    if (USE_POSE) { $('rHR').style.display = 'none'; drawPose(dt); } else drawRig(dt);

    // 누른 밸브 이름
    $('rTags').setAttribute('transform', 'translate(' + r1(A.x) + ' ' + r1(A.y) + ')');
    var svE = $('sv'), kk = svE.clientWidth / (parseFloat((svE.getAttribute('viewBox') || '').split(' ')[2]) || 1600), tfs = Math.max(20, 15 / kk);
    [['a', 'rTagA'], ['s', 'rTagS'], ['e', 'rTagE']].forEach(function (v) {
      $(v[1]).style.fontSize = r1(tfs) + 'px'; $(v[1]).style.strokeWidth = r1(tfs * .3) + 'px';
      S.tg[v[0]] += ((A.press === v[0] ? 1 : 0) - S.tg[v[0]]) * Math.min(1, dt * 9);
      $(v[1]).style.opacity = r2(S.tg[v[0]]);
    });

    // 가까이 보는 카메라: 가장자리에서 잘리는 주변 기구를 숨긴다(손에 든 도구는 그대로)
    var hide = ' ' + (HIDE[svE.getAttribute('data-cam') || ''] || '') + ' ', kf = Math.min(1, dt * 5);
    if (!S.vis) { S.vis = {}; VKEYS.forEach(function (key) { S.vis[key] = hide.indexOf(' ' + key + ' ') < 0 ? 1 : 0; }); }
    VKEYS.forEach(function (key) {
      var tg = hide.indexOf(' ' + key + ' ') < 0 ? 1 : 0, v = S.vis[key] + (tg - S.vis[key]) * (tg ? kf : Math.min(1, dt * 12));   // 숨길 때는 빨리(카메라가 다 옮겨 가기 전에 사라지게)
      if (Math.abs(tg - v) < .01) v = tg;
      S.vis[key] = v;
      (VEL[key] || []).forEach(function (e) { e.style.opacity = e.tagName === 'ellipse' ? r2(v * .07) : r2(v); });
    });
    [0, 1].forEach(function (i) { $('rT' + i).style.opacity = r2(Math.max(S.vis['u' + i], S.act === i ? Math.max(S.hand, S.holdH) : 0)); });

    // 표선 확대: 표선 한 줄 + 오목한 액면(가장 낮은 곳이 읽는 자리) + 눈과 시선. 창은 오른손 소매 아래·도구 오른쪽
    var ln = $('rLens'); ln.style.opacity = S.lens;
    if (S.lens > .01) {
      var lx = A.x + 225, ly = A.y + 296, mx = A.x + TOOL.mark.x, my = A.y + TOOL.mark.y, vx = lx - mx, vy = ly - my, vl = Math.hypot(vx, vy);
      $('rLensG').setAttribute('transform', 'translate(' + r1(lx) + ' ' + r1(ly) + ')');
      $('rLensDot').setAttribute('cx', r1(mx)); $('rLensDot').setAttribute('cy', r1(my));
      $('rLensLd').setAttribute('d', 'M' + r1(mx + vx / vl * 15) + ' ' + r1(my + vy / vl * 15) + ' L' + r1(lx - vx / vl * 92) + ' ' + r1(ly - vy / vl * 92));
      var yM = 14 + (A.lv - LV_MARK) * 11.33, md = 'M-24 ' + r1(yM - 11) + ' Q10 ' + r1(yM + 11) + ' 44 ' + r1(yM - 11);
      $('rLensLiq').setAttribute('d', md + ' L44 100 L-24 100 Z'); $('rLensLiq').setAttribute('fill', c.l);
      $('rLensMen').setAttribute('d', md); $('rLensMen').setAttribute('stroke', c.d);
      var ey = yM + S.eye * 34, good = Math.abs(S.eye) < .12, sl = (yM - ey) / 60, st = $('rSight'); // 눈은 액면 높이를 기준으로 위·수평·아래
      $('rEye').setAttribute('transform', 'translate(-50 ' + r1(ey) + ') rotate(' + r1(Math.atan2(yM - ey, 60) * 180 / Math.PI) + ') scale(.88)');
      $('rEye').style.opacity = S.eyeOn;
      st.setAttribute('d', 'M-30 ' + r1(ey + sl * 20) + ' L48 ' + r1(yM + sl * 38) + (good ? '' : ' M42 ' + r1(yM + sl * 38) + ' h12'));
      st.setAttribute('stroke', good ? '#2c7a5b' : '#c0505a'); st.style.opacity = S.sight;
    }

    // 피펫 끝 확대 창: 매달린 끝방울 → 방아쇠를 당기면 병 입구로 떨어진다
    $('rTipL').style.opacity = S.tipLens;
    if (S.tipLens > .01) {
      $('rTipG').setAttribute('transform', 'translate(' + r1(A.x + 350) + ' ' + r1(A.y + 210) + ')');
      $('rTipHang').setAttribute('d', A.hang > .02 ? PR.dropD(0, 4 + 14.4 * A.hang, 9 * A.hang) : ''); $('rTipHang').setAttribute('fill', c.d);
      var td = S.tipDrop;
      $('rTipDrop').setAttribute('d', td > 0 && td < 1 ? PR.dropD(0, 18 + 52 * td * td, 9) : ''); $('rTipDrop').setAttribute('fill', c.d);
    }

    // 뒤집어 섞기
    var hd = $('rHold'); hd.style.opacity = S.hold;
    hd.setAttribute('transform', tf + ' rotate(-180 1000 630) translate(0 260) translate(0 ' + r1(35 + (1 - S.hold) * 40) + ')');
    $('rMixN').style.opacity = S.mixA; $('rMixI').setAttribute('transform', 'rotate(' + r1(S.mixRot) + ')');
    $('r13').style.opacity = S.line13;

    // 방울(물방울 모양 — 둥근 점은 기포로 읽히므로 쓰지 않음). in = 시약병 속으로 떨어지는 것, 그 밖 = 맨 앞
    var hi = '', ho = '';
    S.parts = S.parts.filter(function (p) { p.vy += 700 * dt; p.x += (p.vx || 0) * dt; p.y += p.vy * dt; p.life -= dt; return p.life > 0 && p.y < p.floor; });
    S.parts.forEach(function (p) {
      var h = '<path d="' + PR.dropD(p.x, p.y, p.r) + '" fill="' + p.col + '" opacity="' + r1(Math.min(1, p.life * 2.5)) + '"/>';
      if (p.inb) hi += h; else ho += h;
    });
    $('rPartsIn').innerHTML = hi; $('rParts').innerHTML = ho;
  }

  // ───────────────────────────── 원자 동작(ACT) — 단계(STEPS)와 따로. 모두 Promise 를 돌려준다. i = 도구 번호(0 황산망간 · 1 둘째 시약)
  var PRESS = { a: ['A', 'Aon'], s: ['S', 'Son'], e: ['E', 'Eon'] };
  var ACT = {
    /** 들기: 꽂이의 도구를 두 손으로 잡는다(오른손 = 고무구, 왼손 = 결속부 아래) */
    pick: function (i) {
      S.act = i; handSet('R', 'S'); handSet('L', 'hold'); S.hslide = 1; S.lslide = 1;
      tween(S, 'hand', 1, .35, easeOut); tween(S, 'holdH', 1, .35, easeOut); tween(S, 'lslide', 0, .7, easeBack);
      return tween(S, 'hslide', 0, .7, easeBack);
    },
    /** 손 떼기 */
    release: function () { tween(S, 'hand', 0, .45); tween(S, 'holdH', 0, .45); tween(S, 'lslide', 1, .6, easeIO); return tween(S, 'hslide', 1, .6, easeIO); },
    /** 높이 바꾸기(들어 올리기·내리기·담그기) */
    setY: function (i, y, sec) { return tween(tl(i), 'y', y, sec || .8, easeIO); },
    /** 옮기기(가로) */
    moveTo: function (i, x, sec) { return tween(tl(i), 'x', x, sec || 1.3, easeIO); },
    /** 오른손 자세(밸브 앞뒤에서 대기): 'A' · 'S' · 'E' · 'P' */
    rightTo: function (n, sec) { return handTo('R', n, sec || .5); },
    /** 밸브 누름 시작 / 끝: 엄지 끝이 밸브 가운데에 닿는다 */
    pressStart: function (i, v) { tl(i).press = v; return handTo('R', PRESS[v][1], .16, easeOut); },
    pressEnd: function (i, v) { tl(i).press = ''; return handTo('R', PRESS[v][0], .2); },
    /** 고무구 짜기(오른손 손바닥 — 손이 고무구를 따라 오므라든다) → 납작해진 채 남는다 */
    squeeze: function (i, sec) { return tween(tl(i), 'q', 1, sec || 1.2, easeIO); },
    /** 액면 옮기기(피펫 단위 y) */
    level: function (i, lv, sec, ez) { return tween(tl(i), 'lv', lv, sec, ez || easeIO); },
    /** E 를 살짝 한 번: 한 방울 떨어지고 액면이 to 까지 내려간다 */
    drip: function (i, to) {
      var Tq = tl(i);
      return ACT.pressStart(i, 'e')
        .then(function () { S.parts.push({ x: Tq.x, y: Tq.y + 512, vy: 10, r: 3.6, life: 1.4, col: COL[i].d, floor: LIQ_Y, inb: 1 }); return ACT.level(i, to, .45); })
        .then(function () { return ACT.pressEnd(i, 'e'); })
        .then(function () { return wait(300); });
    },
    /** E 를 끝까지: 배가 비고 줄기가 입구 위에서 떨어진다 → 끝에 한 방울 남음 */
    give: function (i) {
      var Tq = tl(i);
      return ACT.pressStart(i, 'e')
        .then(function () { tween(Tq, 'flow', 1, .3); return ACT.level(i, BY0 - 2, .5); })
        .then(function () { return ACT.level(i, BY1, 2.4); })
        .then(function () { return ACT.level(i, LV_LAST, .5); })
        .then(function () { tween(Tq, 'flow', 0, .3); return tween(Tq, 'hang', 1, .3); })
        .then(function () { return ACT.pressEnd(i, 'e'); });
    },
    /** 끝방울 ①: 오른손을 몸통으로 내리고 검지를 옆관 위로 뻗어 끝 구멍을 덮는다 */
    plug: function (i) { return handTo('R', 'P', .9).then(function () { tl(i).plug = 1; }); },
    /** 끝방울 ②: 구멍을 덮은 검지를 방아쇠 당기듯 당긴다 → 작은 구가 찌그러지고 끝방울이 떨어진다 */
    trigger: function (i) {
      var Tq = tl(i);
      MG.later(function () { S.parts.push({ x: Tq.x, y: Tq.y + 512, vy: 6, r: 3.7, life: 1.2, col: COL[i].d, floor: S.wl + 2 }); Tq.hang = 0; Tq.lv = LV0; S.tipDrop = .001; tween(S, 'tipDrop', 1, .42, function (t) { return t; }); }, 170);
      return Promise.all([handTo('R', 'Pon', .26, easeOut), tween(Tq, 'puff', 1, .26, easeOut)])
        .then(function () { return wait(520); })
        .then(function () { return Promise.all([handTo('R', 'P', .3), tween(Tq, 'puff', 0, .3)]); });
    },
    /** 구멍에서 검지 떼기 */
    unplug: function (i) { tl(i).plug = 0; return handTo('R', 'S', .5); },
    /** 꽂기: 제 꽂이 위로 옮겨 꽂고 손을 뗀다 */
    rackIn: function (i) {
      return ACT.setY(i, Y_CARRY, .9)
        .then(function () { return ACT.moveTo(i, RACKX[i]); })
        .then(function () { return ACT.setY(i, TOOL_Y, 1.1); })
        .then(function () { return ACT.release(); });
    },
    /** 마개 빼서 옆에 세우기 / 닫기 */
    stopperOff: function () {
      S.seat = 0;
      MG.later(function () { tween(S, 'wl', 506, .6, easeOut); }, 250);
      return tween(S, 'stopY', -140, .9, easeIO)
        .then(function () { return Promise.all([tween(S, 'stopX', STOP_X, 1, easeIO), tween(S, 'stopR', 1, 1, easeIO)]); })
        .then(function () { return tween(S, 'stopY', 256, .8, easeIO); });
    },
    stopperOn: function () {
      return tween(S, 'stopY', -140, .8, easeIO)
        .then(function () { return Promise.all([tween(S, 'stopX', 0, 1, easeIO), tween(S, 'stopR', 0, 1, easeIO)]); })
        .then(function () { return tween(S, 'stopY', 0, .9, easeIO); })
        .then(function () { S.seat = 1; S.wl = 470; splash(); return tween(S, 'squash', 1, .08, easeOut); })
        .then(function () { return tween(S, 'squash', 0, .14, easeOut); });
    },
    /** 병을 한 번 거꾸로 뒤집었다 세우기(n 번째) */
    invert: function (n, of) {
      tween(S, 'swirl', 1, .5); tween(S, 'mixRot', n * 360, 1.9, easeIO);
      return tween(S, 'flip', 1, .9, easeIO)
        .then(function () { S.mixN = n; tween(S, 'turb', n / of, .9); tween(S, 'cloud', 1 - n / of, .9); tween(S, 'mnPool', 0, .6); return wait(280); })
        .then(function () { return tween(S, 'flip', 0, .85, easeIO); })
        .then(function () { tween(S, 'swirl', .25, .5); return wait(160); });
    },
    /** 세워 두기: 침전이 가라앉아 맑은 층이 100 mL 가 된다 */
    settle: function (sec) { return tween(S, 'settle', .5, sec || 4.2, easeIO); }
  };
  /** 공기 빼기(묶음): 오른손 엄지로 A 를 누른 채 그 손바닥이 고무구를 짠다 → A 를 뗀다. 왼손은 결속부 아래 그대로 */
  function airOut(i) {
    return ACT.rightTo('A', .7)
      .then(function () { return ACT.pressStart(i, 'a'); })
      .then(function () { return ACT.squeeze(i); })
      .then(function () { return wait(450); })
      .then(function () { return ACT.pressEnd(i, 'a'); });
  }
  function airDone() { return ACT.rightTo('S', .7); }
  /** 빨아올리기(묶음): S 를 집어 누르고 있는 동안 표선 조금 위까지 */
  function suckUp(i, mid) {
    var Tq = tl(i);
    return ACT.pressStart(i, 's')
      .then(function () { tween(Tq, 'q', .45, 3.9, easeIO); return ACT.level(i, BY1, .6); })
      .then(function () { return ACT.level(i, BY0, 2.1); })
      .then(function () { if (mid) mid(); return ACT.level(i, LV_OVER, 1.5, easeOut); })
      .then(function () { return ACT.pressEnd(i, 's'); });
  }
  function dripToMark(i) { return ACT.drip(i, LV_OVER + 1).then(function () { return ACT.drip(i, LV_OVER + 2); }).then(function () { return ACT.drip(i, LV_MARK); }); }
  function splash() {
    MG.fx('splash');
    for (var i = 0; i < 10; i++) {
      var side = i % 2 ? 1 : -1;
      S.parts.push({ x: 1000 + side * (42 + Math.random() * 6), y: 476, vx: side * (70 + Math.random() * 120), vy: -(120 + Math.random() * 160), r: 3 + Math.random() * 3, life: 1.1, col: '#8fcbec', floor: 780 });
    }
  }
  function eyeBad(v, txt) { return function () { tween(S, 'eye', v, .45, easeIO); tween(S, 'eyeOn', 1, .3); tween(S, 'sight', 1, .3); return { bad: txt }; }; }
  function lensOn() { S.eye = -1; S.sight = 0; tween(S, 'eyeOn', .55, .4); return tween(S, 'lens', 1, .5, easeOut); }
  function lensOff() { tween(S, 'eyeOn', 0, .3); tween(S, 'sight', 0, .3); return tween(S, 'lens', 0, .4); }
  function tipOn() { S.tipDrop = 0; return tween(S, 'tipLens', 1, .5, easeOut); }
  function tipOff() { return tween(S, 'tipLens', 0, .4); }
  function eyeLevel() { tween(S, 'eyeOn', 1, .3); tween(S, 'sight', 1, .5); return tween(S, 'eye', 0, .7, easeIO); }

  // ───────────────────────────── 단계별 시작 상태(?step= 바로 가기) — fresh() 위에 덮어쓴다
  function put(o) { Object.keys(o).forEach(function (k) { S[k] = o[k]; }); }
  function opened() { put({ stopX: STOP_X, stopY: 256, stopR: 1, seat: 0, wl: 506 }); }
  /** 도구 i 를 두 손으로 든 상태(오른손 자세 n · x 자리 · y 높이 · 액면 lv · 고무구 q). 들지 않은 도구는 피펫꽂이에 그대로 있다 */
  function held(i, n, x, y, lv, q) { S.act = i; handSet('R', n); handSet('L', 'hold'); S.hand = 1; S.holdH = 1; S.hslide = 0; S.lslide = 0; var Tq = tl(i); Tq.x = x; Tq.y = y; Tq.lv = lv; Tq.q = q; return Tq; }
  function mnIn() { opened(); put({ mnPool: 1, wl: 502 }); tl(0).q = .45; }               // 첫째 도구는 쓰고 꽂이로 돌아와 있음
  function aziIn() { mnIn(); put({ cloud: 1, wl: 498 }); tl(1).q = .45; S.act = 1; }
  function closed() { aziIn(); put({ stopX: 0, stopY: 0, stopR: 0, seat: 1, wl: 470 }); }
  function mixed() { closed(); put({ cloud: 0, mnPool: 0, turb: 1, mixN: 3 }); }

  // ───────────────────────────── 자주 쓰는 이유 문구(게임 pipette.js 의 오답 이유)
  var R_INSIDE = T('시료 속에 넣으면 시약끼리\n반응해 {pip} 끝이 막혀요.');   // 둘째 시약(D2bc)만 — 병 안에 알칼리 시약이 이미 있어 침전이 생긴다
  var R_INSIDE1 = T('병 안에 넣으면 금지 동작이에요.\n시료가 묻어 시약이 오염돼요.'); // 첫째 시약(K05a·K06b) — 아직 반응할 시약이 없다
  var R_AIR = T('{bulb}에 공기가 차 있어요.\nA로 공기를 먼저 빼요.');
  var R_DRY = '끝이 공중에 있으면\n공기만 빨려요.';
  var R_SHAKE = '흔들거나 털면\n시약이 튀어요.';
  function near(a, b, e) { return Math.abs(a - b) <= (e || .6); }
  function inRack(i) { return near(tl(i).x, RACKX[i], 1) && near(tl(i).y, TOOL_Y, 1); }

  // ───────────────────────────── 단계 표(데이터): 성공 조건(ok.act + ok.goal) · 함정(traps: 동작 → 오답 이유) · 정답 자리(pos)
  // 게임 D2o · K02~K07 · D2a~D2d 와 같은 정답·같은 함정. 정답 자리 2 1 1 3 2 2 1 2 3 1 3 2 3 1 2 1 3 — 순환·번갈아 되풀이가 없게 고른 배치
  // (_qa/pick_positions.py 의 check 로 검사. pos 를 바꾸면 그 검사를 다시 돌린다.)
  var RULES = [
    { id: 'D2o', name: '마개 빼기', cam: 'bod', pos: 2,
      guide: T('시료가 가득 찬 {bod}이에요.\n시약을 넣으려면 먼저?'),
      ok: { t: T('{stopper} 빼서 옆에 두기'), act: 'stopperOff', goal: function () { return S.seat === 0 && S.stopX > 100; } },
      traps: [{ t: '물을 조금 따라 내기', act: 'pourOut', why: '시약이 들어갈 자리는\n넘쳐 나오게 둬요.' },
        { t: T('{stopper} 닫은 채 {pip} 대기'), act: 'waitClosed', why: T('{stopper}가 닫혀 있으면\n시약을 넣을 수 없어요.') }] },
    { id: 'K02', name: 'A 공기 빼기', cam: 't1g', pos: 1,
      guide: T('{pip}이 {rack}에 꽂혀 있어요.\n{filler}에서 맨 먼저 할 일은?'),
      ok: { t: T('{A} 누른 채 {bulb} 짜기'), act: 'squeezeA', goal: function () { return tl(0).q > .99 && near(tl(0).x, BOT[0], 1); } },
      traps: [{ t: T('{S}부터 눌러 빨아올리기'), act: 'pressSFirst', why: R_AIR },
        { t: T('{A} 누르고 살짝만 짜기'), act: 'squeezeHalf', why: T('덜 짜면 {bulb}가 다시 부풀어요.\n납작해질 때까지 짜요.') }] },
    { id: 'K03a', name: '피펫 끝 담그기', cam: 'dip1', pos: 1,
      guide: T('{bulb}가 납작해졌어요.\n빨아올리기 전에 {pip} 끝은?'),
      ok: { t: T('{pip} 끝을 시약에 담그기'), act: 'dip', goal: function () { return tl(0).y + 506 > LIQ_Y + 10; } },
      traps: [{ t: '끝이 공중인 채 S 누르기', act: 'pressSDry', why: R_DRY },
        { t: 'E 누르기', act: 'pressEEmpty', why: T('{pip}에 내보낼 액이 없어요.\nE는 내보낼 때 눌러요.') }] },
    { id: 'K03b', name: 'S 빨아올리기', cam: 't1', pos: 3,
      guide: T('{pip} 끝이 시약에 잠겼어요.\nS로 어디까지 올릴까요?'),
      ok: { t: T('{mark}보다 조금 위까지'), act: 'suckOver', goal: function () { return tl(0).lv < LV_MARK && tl(0).lv > LV_OVER - 2; } },
      traps: [{ t: T('{mark} 바로 아래까지'), act: 'suckUnder', why: T('아직 {mark}(1 mL) 아래예요.\nS를 더 누르고 있어요.') },
        { t: T('{filler} 바로 밑까지 가득'), act: 'suckFull', why: T('시약이 {filler} 안으로 들어가\n{filler}가 상해요.') }] },
    { id: 'K07', name: '눈높이 수평', cam: 'mark1', pos: 2,
      guide: T('액이 {mark} 위까지 올라왔어요.\n눈은 어디에 두고 읽을까요?'),
      ok: { t: '액면과 수평으로 보기', act: 'eyeLevel', goal: function () { return Math.abs(S.eye) < .12; } },
      traps: [{ t: '위에서 내려다보기', act: 'eyeUp', eye: -1, why: '위에서 내려다보면 시차로\n눈금이 틀리게 읽혀요.' },
        { t: '아래에서 올려다보기', act: 'eyeDown', eye: 1, why: '아래에서 올려다보면 시차로\n눈금이 틀리게 읽혀요.' }] },
    { id: 'K04', name: 'E 살짝으로 표선 맞추기', cam: 'mark1', pos: 2,
      guide: T('눈높이를 수평으로 맞췄어요.\n{mark}까지 어떻게 내릴까요?'),
      ok: { t: 'E를 살짝살짝 눌러 한 방울씩', act: 'dripToMark', goal: function () { return near(tl(0).lv, LV_MARK, .05); } },
      traps: [{ t: 'E를 끝까지 꾹 누르기', act: 'holdE', why: T('{mark} 아래로 내려가 버려요.\nS로 다시 올려 맞춰야 해요.') },
        { t: T('{mark} 위인 채로 병에 넣기'), act: 'giveOver', why: T('아직 {mark}보다 위예요.\nE로 한 방울씩 내려요.') }] },
    { id: 'K05a', name: '병 입구 위에 대기', cam: 'carry1', pos: 1,
      guide: T('1 mL를 정확히 맞췄어요.\n{pip} 끝은 어디에 둘까요?'),
      ok: { t: T('{bod} 입구 바로 위에 대기'), act: 'toMouth', goal: function () { return near(tl(0).x, BODX, 1) && tl(0).y + 506 < 479 && tl(0).y + 506 > 450; } },
      traps: [{ t: T('{bod} 안 시료 속까지 넣기'), act: 'dipInSample', why: R_INSIDE1 },
        { t: T('{bottle} 위에서 바로 E 누르기'), act: 'giveAtBottle', why: T('여기서 E를 누르면 시약이\n{bottle}으로 도로 떨어져요.') }] },
    { id: 'K05b', name: 'E 끝까지', cam: 'give', pos: 2,
      guide: T('{pip} 끝을 입구 위에 뒀어요.\n시약을 어떻게 내보낼까요?'),
      ok: { t: 'E를 끝까지 누르고 있기', act: 'holdEAll', goal: function () { return tl(0).lv > LV_LAST - .1 && tl(0).hang > .9; } },
      traps: [{ t: 'E를 잠깐 눌렀다 떼기', act: 'tapE', why: T('{pip}에 액이 남았어요.\nE를 끝까지 누르고 있어요.') },
        { t: T('{A}를 눌러 밀어내기'), act: 'pressA', why: 'A는 공기 빼는 밸브라\n액이 나오지 않아요.' }] },
    { id: 'K06a', name: '옆관 구멍 막기', cam: 'fil', pos: 3,   // 끝방울은 옆관 구멍을 막고 작은 구로 불어 낸다(게임 pipette.js 'last' 단계 — 사용자 결정)
      guide: T('{pip} 끝에 한 방울이 남았어요.\n먼저 무엇을 할까요?'),
      ok: { t: '옆관 끝 구멍을 검지로 막기', act: 'plugHole', goal: function () { return tl(0).plug === 1; } },
      traps: [{ t: T('{pip}을 흔들어 털기'), act: 'shake', why: R_SHAKE },
        { t: T('{pip} 끝을 병 입구에 대고 문지르기'), act: 'rubMouth', why: T('병 입구에 닿으면\n시료가 {pip} 끝에 묻어요.') }] },
    { id: 'K06b', name: '작은 구 누르기', cam: 'fil', pos: 1,
      guide: T('검지로 옆관 끝 구멍을 막았어요.\n남은 방울은 어떻게 내보낼까요?'),
      ok: { t: T('{smallBulb} 누르기'), act: 'trigger', goal: function () { return tl(0).hang === 0 && tl(0).lv === LV0; } },
      traps: [{ t: 'E를 한 번 더 누르기', act: 'pressEAgain', why: 'E로는 끝에 남은 방울이\n나오지 않아요.' },
        { t: T('{pip} 끝을 시료에 담가 떼기'), act: 'dipTip', why: R_INSIDE1 }] },
    { id: 'D2a', name: '피펫 제자리', cam: 'holdL', pos: 3,    // 쓴 도구는 제 피펫꽂이로(구술 44행). 함정은 게임 D2a 와 같다
      guide: T('{mn} 1 mL를 넣었어요.\n쓴 {pip}은 어떻게 할까요?'),
      ok: { t: T('{rack}에 다시 꽂기'), act: 'rackIn', goal: function () { return inRack(0) && S.hand < .05; } },
      traps: [{ t: T('같은 {pip}으로 {second} 뜨기'), act: 'reuse', why: T('다른 시약이 섞여 {bottle}이\n오염돼요. 시약마다 제 {pip}.') },
        { t: T('{pip}을 책상에 눕혀 두기'), act: 'layDown', why: '책상에 눕히면 끝이 더러워지고\n굴러 떨어져 깨질 수 있어요.' }] },
    { id: 'D2ba', name: '둘째 시약 빨아올리기', cam: 't2g', pos: 2,   // 오답 하나는 두 요소(A·담그기)를 모두 틀리게 — 오답의 공통 요소를 합쳐도 정답이 되지 않는다
      guide: T('{second}도 같은 방법이에요.\n빨아올리는 순서는?'),
      ok: { t: 'A로 공기 빼고, 담근 뒤 S', act: 'suck2', goal: function () { return tl(1).lv < LV_MARK && tl(1).lv > LV_OVER - 2 && near(tl(1).x, BOT[1], 1); } },
      traps: [{ t: 'A 없이 공중에서 바로 S', act: 'noAirDry', why: '공기도 안 뺐고 끝도\n시약 밖이라 못 빨아올려요.' },
        { t: 'A로 공기 빼고, 공중에서 S', act: 'airDry', why: R_DRY }] },
    { id: 'D2bb', name: '둘째 시약 1 mL 맞추기', cam: 'mark2', pos: 3,
      guide: T('{mark}보다 조금 위까지 올렸어요.\n1 mL는 어떻게 맞출까요?'),
      ok: { t: '눈높이 수평 · E 살짝살짝', act: 'mark2', goal: function () { return near(tl(1).lv, LV_MARK, .05) && Math.abs(S.eye) < .12; } },
      traps: [{ t: '위에서 내려다보며 E 끝까지 꾹', act: 'eyeUpHoldE', eye: -1, why: T('시차로 눈금이 틀리고\n{mark} 아래로 내려가 버려요.') },
        { t: '아래에서 올려다보며 E 살짝살짝', act: 'eyeDownDrip', eye: 1, why: '아래에서 올려다보면 시차로\n눈금이 틀리게 읽혀요.' }] },
    { id: 'D2bc', name: '둘째 시약 넣기', cam: 'holdS', pos: 1,
      guide: T('{second}도 1 mL를 맞췄어요.\n{bod}에는 어떻게 넣을까요?'),
      ok: { t: T('입구 위 E 끝까지 → {smallBulb}'), act: 'give2', goal: function () { return S.cloud > .9 && inRack(1) && tl(1).lv === LV0; } },
      traps: [{ t: '시료 속 E 끝까지 → 흔들어 털기', act: 'insideShake', why: R_INSIDE },
        { t: '입구 위 E 끝까지 → 흔들어 털기', act: 'mouthShake', why: R_SHAKE }] },
    { id: 'D2ca', name: '마개 닫기', cam: 'bod', pos: 2,
      guide: T('두 시약이 모두 들어갔어요.\n섞으려면 먼저 무엇을 할까요?'),
      ok: { t: T('{stopper} 닫기'), act: 'stopperOn', goal: function () { return S.seat === 1; } },
      traps: [{ t: T('{stopper}를 연 채 흔들기'), act: 'shakeOpen', why: T('{stopper} 없이 흔들면 시료가\n쏟아지고 공기가 섞여요.') },
        { t: T('{stopper}를 비스듬히 얹어 두기'), act: 'restAskew', why: '틈이 있으면 기포가 들어가요.\n빈틈없이 끝까지 닫아요.' }] },
    { id: 'D2cb', name: '거꾸로 뒤집어 섞기', cam: 'flipc', pos: 1,   // 원문 7.2.1 「수회 병을 회전하면서 섞는다」 — 횟수는 못 박지 않는다(움직임은 세 번)
      guide: T('{stopper}를 닫았어요.\n어떻게 섞을까요?'),
      ok: { t: '거꾸로 뒤집어 여러 번 섞기', act: 'invert', goal: function () { return S.turb > .99 && S.flip < .01 && S.mixN >= 2; } },
      traps: [{ t: '섞지 않고 그대로 세워 두기', act: 'noMix', why: '아직 섞이지 않았어요.\n뒤집어 고루 섞어요.' },
        { t: '한 번만 뒤집고 세워 두기', act: 'mixOnce', why: '아직 덜 섞였어요.\n여러 번 뒤집어 고루 섞어요.' }] },
    { id: 'D2d', name: '맑은 층 100 mL 기다리기', cam: 'bod', pos: 3,   // 원문 7.2.3 「100 mL 이상의 맑은 층이 생기면」 — 선은 정답을 고른 뒤에 나타난다
      guide: T('갈색 침전이 병 가득 생겼어요.\n언제 {hood}로 가져갈까요?'),
      ok: { t: '맑은 층이 100 mL 이상 생기면', act: 'waitClear', goal: function () { return yTopOf() - 14 >= Y100 - .05; } },
      traps: [{ t: '빨리 가라앉게 흔들기', act: 'shakeBottle', why: '흔들면 침전이 다시 떠올라요.\n가만히 세워 둬야 가라앉아요.' },
        { t: '지금 바로 가져가기', act: 'carryNow', why: '아직 맑은 층이 100 mL 이상\n생기지 않았어요.' }] }
  ];

  // ───────────────────────────── 단계별 시작 상태 · 들어갈 때 준비 · 정답 뒤 움직임(원자 동작을 이어 붙인다)
  var SETUP = {
    K02: function () { opened(); },
    K03a: function () { opened(); held(0, 'S', BOT[0], Y_A, LV0, 1); },
    K03b: function () { opened(); held(0, 'S', BOT[0], Y_DIP, LV0, 1); },
    K07: function () { opened(); held(0, 'E', BOT[0], Y_READ, LV_OVER, .45); },
    K04: function () { opened(); held(0, 'E', BOT[0], Y_READ, LV_OVER, .45); put({ lens: 1, eye: 0, eyeOn: 1, sight: 1 }); },
    K05a: function () { opened(); held(0, 'E', BOT[0], Y_READ, LV_MARK, .45); },
    K05b: function () { opened(); held(0, 'E', BODX, BODY, LV_MARK, .45); },
    K06a: function () { mnIn(); held(0, 'E', BODX, BODY, LV_LAST, .45).hang = 1; },
    K06b: function () { mnIn(); var Tq = held(0, 'P', BODX, BODY, LV_LAST, .45); Tq.hang = 1; Tq.plug = 1; },
    D2a: function () { mnIn(); held(0, 'P', BODX, BODY, LV0, .45).plug = 1; },
    D2ba: function () { mnIn(); },
    D2bb: function () { mnIn(); held(1, 'E', BOT[1], Y_READ, LV_OVER, .45); },
    D2bc: function () { mnIn(); held(1, 'E', BOT[1], Y_READ, LV_MARK, .45); },
    D2ca: function () { aziIn(); },
    D2cb: function () { closed(); },
    D2d: function () { mixed(); }
  };
  var ENTER = { K07: lensOn, D2bb: lensOn, K06a: tipOn, K06b: tipOn };
  var RUN = {
    D2o: function () {
      return ACT.stopperOff().then(function () { say('물은 가득 찬 그대로 둬요.\n시료량이 바뀌면 안 돼요.', 'ok'); return wait(1700); });
    },
    // 꽂이에서 들어 시약병 위로 옮기고(끝은 아직 시약 위 공중) 공기를 뺀다
    K02: function () {
      return Promise.all([camTo('camL', .9), ACT.pick(0)])
        .then(function () { return ACT.setY(0, Y_CARRY, 1); })
        .then(function () { return ACT.moveTo(0, BOT[0]); })
        .then(function () { return Promise.all([camTo('fil1', 1.2), ACT.setY(0, Y_A, 1.1)]); })
        .then(function () { return airOut(0); })
        .then(function () { say(T('{bulb}의 공기를 먼저 빼야\n시약을 빨아올릴 수 있어요.'), 'ok'); return wait(1500); })
        .then(function () { return airDone(); });
    },
    K03a: function () {
      return Promise.all([camTo('dip2', 1), ACT.setY(0, Y_DIP, 1)]).then(function () { say('끝이 시약에 잠겨야\n공기 없이 시약만 올라와요.', 'ok'); return wait(1700); });
    },
    K03b: function () {
      return suckUp(0, function () { tween(S, 'lens', 1, .6, easeOut); camTo('markS', 1.1); })
        .then(function () { say(T('조금 위까지 올려야\nE로 내리며 {mark}에 맞춰요.'), 'ok'); return wait(1700); })
        .then(function () { ACT.rightTo('E', .5); return Promise.all([ACT.setY(0, Y_READ, .9), camTo('mark1', .9)]); });
    },
    K07: function () {
      return eyeLevel().then(function () { say('수평이어야 오목한 액면의\n가장 낮은 곳이 바로 보여요.', 'ok'); return wait(1900); });
    },
    K04: function () {
      return dripToMark(0)
        .then(function () { say(T('한 방울씩 내려야 액면의\n가장 낮은 곳이 {mark}에 서요.'), 'ok'); return wait(1900); })
        .then(function () { return lensOff(); });
    },
    // 1 mL 를 맞춘 도구는 아직 시약병 위에 있다 → 시약병에서 꺼내 BOD병 입구 바로 위로
    K05a: function () {
      return Promise.all([camTo('carry1', .9), ACT.setY(0, Y_CARRY, .9)])
        .then(function () { return Promise.all([camTo('mouth', 1.4), ACT.moveTo(0, BODX, 1.4)]); })
        .then(function () { return ACT.setY(0, BODY, 1.1); })
        .then(function () { say(T('입구 위에서 떨어뜨려야\n병 안 시료가 묻지 않아요.'), 'ok'); return wait(1900); });
    },
    K05b: function () {
      MG.later(function () { tween(S, 'mnStreak', 1, .6); tween(S, 'wl', 502, 2.6); }, 700);
      MG.later(function () { say('끝까지 누르고 있어야\n배의 액이 다 내려가요.', 'ok'); }, 1500);
      return ACT.give(0)
        .then(function () { return wait(700); })
        .then(function () { tween(S, 'mnPool', 1, 1.6); tween(S, 'mnStreak', 0, 1.8); return camTo('bod', 1.2); })
        .then(function () { say(T('{mn}은 무거워서\n아래로 가라앉아요.'), 'ok'); return wait(1900); });
    },
    K06a: function () {
      return ACT.plug(0).then(function () { say('검지로 구멍을 막아야 공기가\n피펫 쪽으로만 밀려요.', 'ok'); return wait(1800); });
    },
    K06b: function () {
      return wait(200)
        .then(function () { return ACT.trigger(0); })
        .then(function () { say('검지로 당기듯 눌러요.\n공기가 남은 방울을 밀어내요.', 'ok'); return wait(1900); })
        .then(function () { return tipOff(); });
    },
    D2a: function () {
      return ACT.unplug(0)
        .then(function () { return ACT.rackIn(0); })
        .then(function () { camTo('t1g', 1.3); say(T('제 {rack}에 세워 두면\n끝이 더러워지지 않아요.'), 'ok'); return wait(2000); });
    },
    // 둘째 도구도 꽂이에서 들어 둘째 시약병으로
    D2ba: function () {
      return Promise.all([camTo('camR', .9), ACT.pick(1)])
        .then(function () { return ACT.setY(1, Y_CARRY, 1); })
        .then(function () { return ACT.moveTo(1, BOT[1]); })
        .then(function () { return Promise.all([camTo('fil2', 1.2), ACT.setY(1, Y_A, 1.1)]); })
        .then(function () { return airOut(1); })
        .then(function () { say('공기를 먼저 빼고 끝을 담가야\n시약만 빨려 올라와요.', 'ok'); return airDone(); })
        .then(function () { return Promise.all([camTo('t2', 1.2), ACT.setY(1, Y_DIP, 1.1)]); })
        .then(function () { return suckUp(1); })
        .then(function () { return wait(500); })
        .then(function () { ACT.rightTo('E', .5); return ACT.setY(1, Y_READ, .9); });
    },
    D2bb: function () {
      return eyeLevel()
        .then(function () { return wait(300); })
        .then(function () { return dripToMark(1); })
        .then(function () { say(T('수평으로 보며 한 방울씩 내려야\n{mark}에 정확히 맞아요.'), 'ok'); return wait(1800); })
        .then(function () { return lensOff(); });
    },
    D2bc: function () {
      return Promise.all([camTo('holdS', .9), ACT.setY(1, Y_CARRY, .9)])
        .then(function () { return Promise.all([camTo('give', 1.5), ACT.moveTo(1, BODX, 1.5)]); })
        .then(function () { return ACT.setY(1, BODY, 1.1); })
        .then(function () {
          say('입구 위에서 끝방울까지\n내보내야 1 mL가 다 들어가요.', 'ok');
          MG.later(function () { tween(S, 'cloud', 1, 3.4); tween(S, 'wl', 498, 2.6); }, 700);
          return ACT.give(1);
        })
        .then(function () { return wait(300); })
        .then(function () { tipOn(); return Promise.all([camTo('fil', 1.1), ACT.plug(1)]); })
        .then(function () { return wait(450); })
        .then(function () { return ACT.trigger(1); })
        .then(function () { return wait(500); })
        .then(function () { tipOff(); return camTo('bod', 1.1); })
        .then(function () { say(T('{second}이 들어가자\n구름처럼 흐려졌어요.'), 'ok'); return wait(2000); })
        .then(function () { ACT.unplug(1); return camTo('camR', 1.2); })
        .then(function () { return ACT.rackIn(1); });
    },
    D2ca: function () {
      MG.later(function () { say(T('기포 없이 {stopper}를 닫아야\n뒤집어도 쏟아지지 않아요.'), 'ok'); }, 1900);
      return ACT.stopperOn().then(function () { return wait(1900); });
    },
    // 끝 자막 = 원문 7.2.2(2분 이상 정치 → 미세 침전이 남으면 다시 회전)
    D2cb: function () {
      tween(S, 'mixA', 1, .4);
      return tween(S, 'hold', 1, .5, easeOut)
        .then(function () { return tween(S, 'lift', -230, .9, easeIO); })
        .then(function () { return ACT.invert(1, 3); }).then(function () { return ACT.invert(2, 3); })
        .then(function () { say('기포 없이 고루 섞여야\n갈색 침전이 병 가득 생겨요.', 'ok'); })
        .then(function () { return ACT.invert(3, 3); })
        .then(function () { tween(S, 'swirl', 0, 1.2); return tween(S, 'lift', 0, .9, easeIO); })
        .then(function () { tween(S, 'mixA', 0, .5); return tween(S, 'hold', 0, .5); })
        .then(function () { say('2분 넘게 세워 둔 뒤 윗물에\n미세 침전이 남으면 다시 섞어요.', 'ok'); return wait(2800); });
    },
    D2d: function () {
      tween(S, 'line13', 1, .6);
      MG.later(function () { say('맑은 층 100 mL 이상이어야\n다음 황산을 넣을 수 있어요.', 'ok'); }, 3300);
      return ACT.settle().then(function () { return wait(2300); });
    }
  };

  // 표 → 엔진 단계(보기 3개: 함정 둘 사이 pos 자리에 정답)
  var STEPS = RULES.map(function (r) {
    var ch = r.traps.map(function (t) { return t.eye != null ? { t: t.t, act: t.act, guard: eyeBad(t.eye, t.why) } : { t: t.t, act: t.act, bad: t.why }; });
    ch.splice(r.pos - 1, 0, { t: r.ok.t, act: r.ok.act, ok: true });
    return {
      id: r.id, name: r.name, cam: r.cam, guide: r.guide, ch: ch,
      setup: SETUP[r.id] || function () {}, enter: ENTER[r.id],
      run: function () { return RUN[r.id]().then(function () { GOAL[r.id] = !!r.ok.goal(); }); }
    };
  });

  // 다음 작업(직접 해 보기 모드)이 쓸 것: 원자 동작 · 단계 표 · 히트 영역 id · 손 표 · 지금 상태
  window.MGReagent = { act: ACT, rules: RULES, hits: HITS, hand: HAND, tool: TOOL,
    /** 손 자세를 바로 바꿔 본다(시험·맞춤용): setPose('R', 'Eon') */
    setPose: function (key, n) { handSet(key, n); },
    state: function () { return S; }, goals: function () { return GOAL; },
    place: { bod: [BODX, BODY], bottle: BOT, rack: RACKX, toolY: TOOL_Y, yDip: Y_DIP, yAir: Y_A, yRead: Y_READ, yCarry: Y_CARRY } };

  // ───────────────────────────── 등록
  MG.scene({
    id: 'reagent',
    part: 5,
    docTitle: '시약 넣기 모션그래픽',
    brand: '용존산소 · ② 시약 넣기',
    label: '시약 넣기 장면',
    defs: DEFS,
    svg: SVG,
    // 카메라 상자 [x0, y0, x1, y1] — 상자의 **가운데**가 화면 가운데로 온다(fit).
    //  2026-12-01 민부장님: 「시약 넣을 때 피펫이 왼쪽으로 쏠려 있어서 안 보임 → 중앙으로」
    //  → 손에 든 피펫(도구 x)이 화면 가운데(45~50 %)에 오도록 상자 가운데를 도구 자리에 맞췄다. 확대 창(표선·끝방울)은 피펫 오른쪽(+225 · +350)에 있으므로 상자 폭을 그만큼 넓혀 잘리지 않게 했다.
    cams: {
      wide: [40, 60, 1800, 815],                  // 여는·끝 화면: 왼쪽 위 제목(x 40~)까지
      bod: [800, 380, 1290, 815],
      camL: [280, -235, 1250, 815], camR: [740, -235, 1820, 815],   // 들고 옮기는 장면(위로 든 도구의 머리까지): 왼쪽 시약병~BOD병 / BOD병~오른쪽 시약병
      carry1: [-160, -235, 1040, 815],                              // ⑤ 병 입구 위로 옮기기: 피펫(440)을 가운데, BOD병(969)은 오른쪽에
      holdL: [620, -130, 1320, 815],                                // ⑤ 쓴 피펫을 든 채(969) — 꽂이로 돌려놓기 전
      holdS: [1310, -130, 2010, 815],                               // ⑤ 둘째 시약 1 mL 를 맞춘 채(1660) — BOD병으로 옮기기 전
      t1g: [315, 80, 1285, 815], t2g: [850, 80, 1790, 815],         // 도구가 꽂이에 꽂혀 있는 모습(안내)
      fil1: [240, -200, 800, 230], fil2: [1300, -200, 1860, 230],   // 공기 빼기: 필러와 두 손(도구 440 · 1660 을 가운데)
      dip1: [195, 240, 685, 815], dip2: [195, 300, 685, 875],       // 피펫 끝과 시약 액면(화면 위 끝은 손과 배 사이의 줄기를 지난다 — 담글 때 같이 내려감)
      t1: [130, -70, 750, 815], t2: [1350, -70, 1970, 815],         // 빨아올리기: 도구 전체 + 시약병(피펫을 가운데)
      markS: [160, -60, 780, 430],
      mark1: [160, -110, 780, 384], mark2: [1350, -110, 1990, 384],  // 표선 확대: 피펫 가운데 + 창(오른쪽)
      give: [690, -120, 1310, 815],               // 아래 끝을 바닥(815)까지 — 병·피펫이 자막 띠 위에 든다
      mouth: [850, 380, 1150, 815],
      fil: [660, -130, 1440, 250],                // 끝방울: 필러(검지·작은 구)를 가운데 가까이. 피펫 끝은 「피펫 끝」 확대 창이 보여 준다
      flipc: [700, 130, 1300, 815]
    },
    home: 'wide',
    // 제목 자리: 도구가 꽂이(가운데 양옆)에 서 있어 가운데 위는 비지 않는다 → 왼쪽 위 빈 자리(왼쪽 필러 고무구와 넉넉히 떨어뜨림). 여는·끝 화면이 같다
    title: { x: 40, y: 160, h: '② 시약 넣기', sub: T('{pip}과 {filler}로 시약 1 mL씩 넣기') },
    done: {
      label: '시약 넣기 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 시약 두 가지 1 mL씩'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 동작은\n다시 하며 익혀 봐요.' : '한 번도 틀리지 않았어요.\n다음은 6 실기 구성평가예요.'; }
    },
    next: { k: '⑥', t: '실기 구성평가 · 다음 파트', scene: 'oral' },
    steps: STEPS,
    mount: mount,
    fresh: fresh,
    render: render,
    flow: function () { return S.T[S.act].flow * .5; },   // 물 흐르는 소리 크기(js/sound.js)
    outro: function () { tween(S, 'line13', 0, .8); return camTo('wide', 1.6); },
    inspect: function () {
      var a = S.T[0], b = S.T[1];
      return { wl: S.wl, seat: S.seat, lv1: a.lv, lv2: b.lv, q1: a.q, q2: b.q, t1x: a.x, t1y: a.y, t2x: b.x, t2y: b.y, flow: S.T[S.act].flow, press: S.T[S.act].press, puff: S.T[S.act].puff, plug: S.T[S.act].plug,
        mn: S.mnPool, cloud: S.cloud, turb: S.turb, settle: S.settle, flip: S.flip, mixN: S.mixN, lens: S.lens, eye: S.eye, hand: S.hand, handL: S.holdH,
        y100: Y100, yTop: yTopOf(), line: S.line13, rack: RACKX.slice(), bot: BOT.slice(), toolY: TOOL_Y, liq: LIQ_Y, botTop: BOT_TOP, bodX: BODX, mark: LV_MARK,
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; }), goals: GOAL };
    }
  });
})(window.MG);
