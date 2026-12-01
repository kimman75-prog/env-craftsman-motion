/* 파트 6 구술평가(O01~O07) — 실기 구술 시험장: 평가위원 테이블 + 수험자 + 원리 도식 카드
 *  - 엔진(js/engine.js)의 MG.scene({...}) 으로 등록한다. 카메라·자막·3지선다·감점은 엔진이 맡는다.
 *  - 그림은 모두 코드(SVG)로 그린다 — 이 장면이 쓰는 그림 파일은 없다.
 *  - 카드 7장은 한 줄로 이어 붙인 띠(#oStrip)이고, 정답을 고르면 다음 카드로 미끄러져 넘어간다.
 *    카드마다 그 원리의 도식(기포 · 갈색 침전 · 아지드 · 황산 · 전분 · 종말점 · 계산)이 들어 있다.
 *  - 카드를 볼 때는 장면 앞에 옅은 막(#oVeil)을 덮어 카드만 또렷하게 남긴다(면접 장면은 흐려짐).
 *  - 문항 근거: 수질오염공정시험기준 ES 04308.1f 용존산소-적정법(2024)
 *      7.2.1 시약 1 mL 씩 넣고 기포 없게 마개 · 7.2.2 2분 이상 정치 · 7.2.3 맑은 층 100 mL 이상이면 황산 2 mL
 *      7.2.4 갈색 침전이 완전히 용해할 때까지 회전 · 7.2.5 200 mL 를 황색이 될 때까지 적정 → 전분 1 mL → 청색이 무색이 될 때까지
 *      8.1 DO(mg/L) = a × f × 0.2 × 1000 ÷ V₂ (a = 적정량 mL, f = 역가, V₂ = 적정에 쓴 시료량 mL · 시약 2 mL 보정은 (V₁−R)/V₁)
 *    아질산이온 방해와 아지드화나트륨 제거: 참고자료 9.1 Standard Methods 23rd ed. 4500-O(간섭물질)
 *  - 톤: menu.js 파트 6 아이콘(#3a3d55 · #5b5f78 · #c9cdec · #eef0fb)과 같은 라벤더·차콜 계열. 새 색을 만들지 않는다.
 */
(function (MG) {
  'use strict';

  var $ = MG.el, tween = MG.tween, wait = MG.wait, say = MG.say, camTo = MG.camTo;
  var easeIO = MG.ease.io, easeOut = MG.ease.out, easeBack = MG.ease.back;
  var PR = window.MGP;
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }

  // ───────────────────────────── 카드 띠 자리(그림 좌표)
  var CARD_W = 620, CARD_PITCH = 636, CARD_X0 = 880, CARD_Y0 = 208;
  var WIN_X = 872, WIN_Y = 206, WIN_W = 636, WIN_H = 432;

  // ───────────────────────────── defs(장면 고유 그라데이션·자르기)
  var DEFS = [
    '<linearGradient id="oGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient>',
    '<linearGradient id="oWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f6"/><stop offset="1" stop-color="#6fb6de"/></linearGradient>',
    '<linearGradient id="oBrownG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7a271"/><stop offset="1" stop-color="#9c6535"/></linearGradient>',
    '<linearGradient id="oGoldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e9ad"/><stop offset="1" stop-color="#e2bd55"/></linearGradient>',
    '<linearGradient id="oBlueG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f9ad8"/><stop offset="1" stop-color="#3c4a92"/></linearGradient>'
  ];

  /** BOD병 모양을 그림 좌표에 놓는 자르기(안쪽 그림을 병 모양으로 자른다) */
  function bodClip(id, cx, cy, sc) {
    return '<clipPath id="' + id + '" clipPathUnits="userSpaceOnUse"><path d="' + PR.BOD +
      '" transform="translate(' + cx + ' ' + cy + ') scale(' + sc + ') translate(-1000 -630)"/></clipPath>';
  }
  /** 병 윤곽(자르기 밖에서 테두리·광택을 그린다) */
  function bodLine(cx, cy, sc) {
    return '<g transform="translate(' + cx + ' ' + cy + ') scale(' + sc + ') translate(-1000 -630)">' +
      '<path d="' + PR.BOD + '" fill="url(#oGlass)" stroke="#8a90c8" stroke-width="4.5" stroke-linejoin="round"/>' +
      '<path d="M904 640 L904 742" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".85"/>' +
      '<path d="M960 496 L960 520" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></g>';
  }
  /** 시약병(작은 흰 병 · by = 바닥 y) */
  function vial(cx, by, w, h, label) {
    return '<g transform="translate(' + cx + ' ' + by + ')">' +
      '<rect x="' + (-w / 2 - 4) + '" y="' + (-h - 13) + '" width="' + (w + 8) + '" height="13" rx="4" fill="#e0e3f3"/>' +
      '<rect x="' + (-w / 2) + '" y="' + (-h) + '" width="' + w + '" height="' + h + '" rx="9" fill="#fff" stroke="#c9cdec" stroke-width="2.5"/>' +
      '<rect x="' + (-w / 2 + 7) + '" y="' + (-h + 9) + '" width="' + (w - 14) + '" height="' + (h * .5) + '" rx="5" fill="#f4f5fd"/>' +
      '<text x="0" y="' + (-h + 36) + '" text-anchor="middle" style="font-size:14px;font-weight:700;fill:#4f57a8">' + label + '</text>' +
      '</g>';
  }
  /** 삼각플라스크(0,0 = 바닥 가운데 · 높이 약 100 × sc). 액은 클립(같은 변환의 path)으로 자른다 */
  var FLASK_D = 'M-14 -66 L-34 -10 Q-37 0 -27 0 L27 0 Q37 0 34 -10 L14 -66 Z';
  function flask(cx, by, sc, clipId) {
    return '<clipPath id="' + clipId + '" clipPathUnits="userSpaceOnUse"><path d="' + FLASK_D +
      '" transform="translate(' + cx + ' ' + by + ') scale(' + sc + ')"/></clipPath>' +
      '<g transform="translate(' + cx + ' ' + by + ') scale(' + sc + ')">' +
      '<path d="' + FLASK_D + '" fill="url(#oGlass)" stroke="#8a90c8" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="M-12 -100 L-12 -64 L12 -64 L12 -100 Z" fill="url(#oGlass)" stroke="#8a90c8" stroke-width="2.8"/>' +
      '<rect x="-15" y="-104" width="30" height="7" rx="3.5" fill="#c9cdec"/>' +
      '</g>';
  }
  /** 카드 한 장(620×428) — q = 문항 번호, title = 카드 제목, body = 도식, foot = 아래 한 줄 */
  function card(i, q, title, body, foot) {
    return '<g id="oC' + i + '" transform="translate(' + (CARD_X0 + i * CARD_PITCH) + ' ' + CARD_Y0 + ')">' +
      '<rect width="' + CARD_W + '" height="428" rx="18" fill="#fff" stroke="#e0e3f3" stroke-width="2"/>' +
      '<rect x="22" y="18" width="56" height="28" rx="9" fill="#eef0fb"/>' +
      '<text x="50" y="38" text-anchor="middle" style="font-size:15px;font-weight:800;fill:#4f57a8">Q' + q + '</text>' +
      '<text x="92" y="40" style="font-size:24px;font-weight:800;fill:#34374e">' + title + '</text>' +
      '<rect id="oBar' + i + '" x="22" y="58" width="576" height="3" rx="1.5" fill="#6e76c8" opacity="0"/>' +
      body +
      '<rect x="22" y="346" width="576" height="62" rx="12" fill="#f4f5fd"/>' +
      '<text x="310" y="384" text-anchor="middle" style="font-size:19px;font-weight:700;fill:#4f57a8">' + foot + '</text>' +
      '</g>';
  }
  /** 갈색 침전(솜구름 모양) — 카드 좌표 */
  function sediment(id, cx, cy, s) {
    return '<g id="' + id + '" transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')" fill="url(#oBrownG)">' +
      '<ellipse cx="-26" cy="4" rx="17" ry="9"/><ellipse cx="0" cy="0" rx="24" ry="12"/>' +
      '<ellipse cx="26" cy="5" rx="16" ry="9"/><ellipse cx="0" cy="9" rx="30" ry="8"/>' +
      '<ellipse cx="-10" cy="-8" rx="11" ry="7"/><ellipse cx="14" cy="-7" rx="10" ry="6"/></g>';
  }

  // ───────────────────────────── 사람
  function person(id, x, sc, body, head, extra) {
    return '<g id="' + id + '" transform="translate(' + x + ' 740) scale(' + sc + ')">' +
      '<circle cx="0" cy="-92" r="17" fill="' + head + '"/>' +
      '<rect x="-16" y="-72" width="32" height="50" rx="14" fill="' + body + '"/>' +
      '<rect x="-13" y="-30" width="11" height="30" rx="5" fill="' + head + '"/>' +
      '<rect x="2" y="-30" width="11" height="30" rx="5" fill="' + head + '"/>' +
      (extra || '') + '</g>';
  }
  var SUPPLY = '<path d="M-8 -72 L0 -56 L8 -72" stroke="#c9cdec" stroke-width="2.5" fill="none"/><rect x="-6" y="-58" width="12" height="15" rx="2" fill="#eef0fb"/>';

  // ───────────────────────────── 카드 1~7
  var CARDS =
    // 1 · 채수와 기포 — 병 안 기포(공기)에서 산소가 녹아 값이 높아진다
    card(0, 1, '채수 · 기포',
      '<text x="150" y="98" text-anchor="middle" style="font-size:17px;font-weight:700;fill:#5b5f78">공기 중 산소 21 %</text>' +
      '<path d="M196 110 C224 118 236 126 246 138" fill="none" stroke="#c0505a" stroke-width="3" stroke-dasharray="7 6" stroke-linecap="round"/>' +
      '<path d="M238 136 L252 143 L240 150" fill="none" stroke="#c0505a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      bodLine(230, 216, .52) +
      '<g clip-path="url(#oClip1)"><rect x="170" y="150" width="130" height="150" fill="url(#oWater)" opacity=".62"/>' +
      '<g fill="#f2fbff" stroke="#8fc4e2" stroke-width="2">' +
      '<circle id="oBub0" cx="215" cy="250" r="7"/><circle id="oBub1" cx="232" cy="265" r="5"/>' +
      '<circle id="oBub2" cx="246" cy="242" r="8"/><circle id="oBub3" cx="222" cy="228" r="4.5"/>' +
      '<circle id="oBub4" cx="240" cy="212" r="6"/><circle id="oBub5" cx="228" cy="196" r="4.5"/></g></g>' +
      '<path d="M300 196 H352" stroke="#c0505a" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M344 189 L356 196 L344 203" fill="none" stroke="#c0505a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="366" y="150" width="212" height="96" rx="14" fill="#fdf3f4" stroke="#e8b8bd" stroke-width="2"/>' +
      '<text x="472" y="184" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#8a5a60">측정값</text>' +
      '<text x="472" y="222" text-anchor="middle" style="font-size:27px;font-weight:800;fill:#c0505a">DO 높게</text>' +
      '<text x="230" y="330" text-anchor="middle" style="font-size:17px;font-weight:700;fill:#5b5f78">기포 = 공기 방울</text>',
      '기포 → 산소가 더 녹아 값이 높아져요') +

    // 2 · 산소 고정 — Mn(OH)₂ → MnO(OH)₂ 갈색 침전
    card(1, 2, '산소 고정',
      '<text x="400" y="104" text-anchor="middle" style="font-size:17px;font-weight:700;fill:#5b5f78">갈색 침전이 생기며 산소를 붙잡아요</text>' +
      bodLine(400, 250, .5) +
      '<g clip-path="url(#oClip2)"><rect x="320" y="176" width="160" height="140" fill="url(#oWater)" opacity=".5"/>' +
      sediment('oBrown', 400, 300, 1) + '</g>' +
      vial(104, 306, 78, 96, 'MnSO₄') +
      vial(214, 306, 78, 96, 'KI·NaN₃') +
      '<text x="104" y="330" text-anchor="middle" style="font-size:13px;font-weight:600;fill:#666a85">황산망간</text>' +
      '<text x="214" y="330" text-anchor="middle" style="font-size:12.5px;font-weight:600;fill:#666a85">알칼리성 KI</text>' +
      '<path d="M126 190 C200 154 300 146 366 160" fill="none" stroke="#6e76c8" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/>' +
      '<path d="M236 190 C280 158 328 150 372 164" fill="none" stroke="#6e76c8" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/>' +
      '<path d="M358 153 L372 161 L359 170" fill="none" stroke="#6e76c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="530" y="292" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#8a5a60">갈색</text>' +
      '<text x="530" y="314" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#8a5a60">침전</text>',
      'Mn(OH)₂ + ½O₂ → MnO(OH)₂↓') +

    // 3 · 아지드화나트륨 — 아질산이온 제거(요오드 헛소모 방지)
    card(2, 3, '아지드의 역할',
      '<rect x="40" y="150" width="118" height="86" rx="14" fill="#fdf3f4" stroke="#e8b8bd" stroke-width="2"/>' +
      '<text x="99" y="184" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#8a5a60">아질산이온</text>' +
      '<text x="99" y="216" text-anchor="middle" style="font-size:21px;font-weight:800;fill:#c0505a">NO₂⁻</text>' +
      '<path d="M166 193 H240" stroke="#8a90c8" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M232 186 L244 193 L232 200" fill="none" stroke="#8a90c8" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M310 126 L360 156 L360 230 L310 260 L260 230 L260 156 Z" fill="#eef0fb" stroke="#6e76c8" stroke-width="3" stroke-linejoin="round"/>' +
      '<text x="310" y="184" text-anchor="middle" style="font-size:19px;font-weight:800;fill:#4f57a8">NaN₃</text>' +
      '<text x="310" y="212" text-anchor="middle" style="font-size:13px;font-weight:600;fill:#666a85">분해</text>' +
      '<path d="M362 193 H404" stroke="#c0505a" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 5"/>' +
      '<path d="M374 176 L402 210 M402 176 L374 210" stroke="#c0505a" stroke-width="4" stroke-linecap="round"/>' +
      '<rect x="416" y="150" width="164" height="86" rx="14" fill="#f1f7f3" stroke="#a9cdbd" stroke-width="2"/>' +
      '<text x="498" y="184" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#2c7a5b">요오드</text>' +
      '<text x="498" y="216" text-anchor="middle" style="font-size:19px;font-weight:800;fill:#2c7a5b">I⁻ 그대로</text>' +
      '<text x="99" y="276" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">요오드를 헛되이</text>' +
      '<text x="99" y="298" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">되살려요</text>' +
      '<text x="498" y="276" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">헛소모 없이</text>' +
      '<text x="498" y="298" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">적정할 수 있어요</text>',
      'HN₃ + NO₂⁻ → N₂ + N₂O + H₂O') +

    // 4 · 황산 — 갈색 침전 용해 → 요오드 유리(노란색)
    card(3, 4, '황산의 역할',
      '<text x="400" y="104" text-anchor="middle" style="font-size:17px;font-weight:700;fill:#5b5f78">침전이 녹으며 요오드가 나와요</text>' +
      bodLine(400, 250, .5) +
      '<g clip-path="url(#oClip4)"><rect x="320" y="176" width="160" height="140" fill="url(#oWater)" opacity=".45"/>' +
      '<rect id="oAmber" x="320" y="176" width="160" height="140" fill="url(#oGoldG)" opacity="0"/>' +
      sediment('oBrown4', 400, 300, 1) + '</g>' +
      vial(108, 306, 80, 92, 'H₂SO₄') +
      '<text x="108" y="330" text-anchor="middle" style="font-size:13px;font-weight:600;fill:#666a85">황산 2 mL</text>' +
      '<path d="M140 200 C210 158 300 150 366 162" fill="none" stroke="#6e76c8" stroke-width="2.5" stroke-dasharray="6 5" stroke-linecap="round"/>' +
      '<path d="M356 154 L370 162 L357 171" fill="none" stroke="#6e76c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="528" y="244" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#8a6a20">노란색</text>' +
      '<text x="528" y="270" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">= 유리된 요오드</text>' +
      '<text x="528" y="296" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">양 = 산소량</text>',
      'MnO(OH)₂ + 2I⁻ + 4H⁺ → Mn²⁺ + I₂') +

    // 5 · 전분 — 담황색에서 넣는다
    card(4, 5, '전분 투입 시점',
      flask(126, 332, 1.4, 'oFlA') +
      '<g clip-path="url(#oFlA)"><rect x="72" y="258" width="108" height="74" fill="#efdc95"/></g>' +
      flask(310, 332, 1.4, 'oFlB') +
      '<g clip-path="url(#oFlB)"><rect x="256" y="258" width="108" height="74" fill="#efdc95"/>' +
      '<rect id="oBlue" x="256" y="258" width="108" height="74" fill="url(#oBlueG)" opacity="0"/></g>' +
      flask(494, 332, 1.4, 'oFlC') +
      '<g clip-path="url(#oFlC)"><rect x="440" y="258" width="108" height="74" fill="#f4f7fd"/></g>' +
      '<path d="M182 224 H232" stroke="#8a90c8" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M224 217 L236 224 L224 231" fill="none" stroke="#8a90c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="208" y="208" text-anchor="middle" style="font-size:14.5px;font-weight:700;fill:#4f57a8">전분 1 mL</text>' +
      '<path d="M366 224 H416" stroke="#8a90c8" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M408 217 L420 224 L408 231" fill="none" stroke="#8a90c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<text x="391" y="208" text-anchor="middle" style="font-size:14.5px;font-weight:700;fill:#4f57a8">청색</text>' +
      '<text x="126" y="150" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#5b5f78">적정 중 · 담황색</text>' +
      '<text x="494" y="150" text-anchor="middle" style="font-size:15px;font-weight:700;fill:#5b5f78">무색</text>',
      '황색이 옅어질 때 전분 1 mL') +

    // 6 · 종말점 — 청색이 완전히 사라질 때
    card(5, 6, '종말점',
      '<g transform="translate(250 78)">' +
      '<rect x="-12" y="0" width="24" height="80" rx="5" fill="url(#oGlass)" stroke="#8a90c8" stroke-width="3"/>' +
      '<rect x="-9" y="16" width="18" height="60" fill="#e9ecfa"/>' +
      '<path d="M-12 12 H-5 M-12 32 H-8 M-12 52 H-5 M-12 70 H-8" stroke="#8a90c8" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="-15" y="80" width="30" height="10" rx="4" fill="#8a90c8"/>' +
      '<path d="M-5 90 L0 102 L5 90" fill="none" stroke="#8a90c8" stroke-width="2.5"/>' +
      '<path d="M0 104 q5 6 0 12 q-5 -6 0 -12Z" fill="#9fb6d8"/>' +
      '</g>' +
      flask(250, 332, 1.3, 'oFlD') +
      '<g clip-path="url(#oFlD)"><rect x="203" y="250" width="94" height="82" fill="#f4f7fd"/>' +
      '<rect id="oEndIn" x="203" y="250" width="94" height="82" fill="url(#oBlueG)" opacity="1"/></g>' +
      '<rect x="372" y="150" width="176" height="54" rx="12" fill="#eef1fa" stroke="#8a90c8" stroke-width="2"/>' +
      '<text x="460" y="185" text-anchor="middle" style="font-size:20px;font-weight:800;fill:#4f57a8">청색</text>' +
      '<path d="M460 210 v26" stroke="#8a90c8" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M453 228 L460 240 L467 228" fill="none" stroke="#8a90c8" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="372" y="248" width="176" height="54" rx="12" fill="#fff" stroke="#6e76c8" stroke-width="2" stroke-dasharray="7 5"/>' +
      '<text x="460" y="283" text-anchor="middle" style="font-size:20px;font-weight:800;fill:#34374e">무색</text>' +
      '<text x="460" y="326" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">색이 완전히 빠지면 끝</text>',
      '청색이 완전히 사라질 때 = 종말점') +

    // 7 · 계산 — a × f × 0.2 × 1000 ÷ V₂
    card(6, 7, '계산 · 보고',
      '<text x="310" y="120" text-anchor="middle" style="font-size:29px;font-weight:800;fill:#34374e">DO = a × f × 0.2 × 1000 ÷ V₂</text>' +
      '<text x="310" y="152" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">1 mL 0.025 N 티오황산나트륨 ≙ 0.2 mg O₂</text>' +
      '<rect x="40" y="176" width="150" height="42" rx="10" fill="#f4f5fd"/><text x="115" y="203" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#34374e">a = 5.0 mL</text>' +
      '<rect x="205" y="176" width="150" height="42" rx="10" fill="#f4f5fd"/><text x="280" y="203" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#34374e">f = 1.00</text>' +
      '<rect x="370" y="176" width="150" height="42" rx="10" fill="#f4f5fd"/><text x="445" y="203" text-anchor="middle" style="font-size:16px;font-weight:700;fill:#34374e">V₂ = 200 mL</text>' +
      '<rect x="120" y="238" width="380" height="58" rx="14" fill="#eef0fb" stroke="#6e76c8" stroke-width="2"/>' +
      '<text x="310" y="277" text-anchor="middle" style="font-size:26px;font-weight:800;fill:#4f57a8">DO = 5.0 mg/L</text>' +
      '<text x="310" y="326" text-anchor="middle" style="font-size:14px;font-weight:600;fill:#666a85">시약 2 mL 를 뺀 보정까지 하면 약 5.03 mg/L</text>',
      '보고서에는 적정량 · 시료량 · 역가를 적어요');

  // ───────────────────────────── 장면 그림
  var SVG =
    '<rect x="-200" y="740" width="2200" height="16" rx="8" fill="#e0e3f3"/>' +
    person('oEx', 330, 1.55, '#5b5f78', '#3a3d55', SUPPLY) +
    // 평가 테이블(사람 뒤에 그려 허리 아래를 가린다) + 위원 명패
    '<g filter="url(#fSh)"><rect x="170" y="666" width="440" height="20" rx="10" fill="#8a90c8"/>' +
    '<rect x="192" y="686" width="396" height="54" rx="8" fill="#e0e3f3"/>' +
    '<rect x="300" y="700" width="180" height="26" rx="6" fill="#f4f5fd" stroke="#c9cdec" stroke-width="2"/>' +
    '<text x="390" y="719" text-anchor="middle" style="font-size:14px;font-weight:700;fill:#4f57a8;letter-spacing:.1em">평가위원</text></g>' +
    // 테이블 위: 평가표 · 마이크 · 질문 카드
    '<g transform="translate(236 664) rotate(-6)"><rect x="-42" y="-24" width="84" height="30" rx="5" fill="#fff" stroke="#c9cdec" stroke-width="2"/>' +
    '<rect x="-32" y="-16" width="34" height="4" rx="2" fill="#c9cdec"/><rect x="-32" y="-6" width="52" height="4" rx="2" fill="#e0e3f3"/>' +
    '<rect x="10" y="-18" width="16" height="4" rx="2" fill="#6e76c8"/></g>' +
    '<g transform="translate(486 664)"><rect x="-9" y="-6" width="18" height="5" rx="2.5" fill="#5b5f78"/>' +
    '<path d="M0 -6 L0 -26" stroke="#5b5f78" stroke-width="4" stroke-linecap="round"/>' +
    '<ellipse cx="0" cy="-32" rx="9" ry="12" fill="#3a3d55"/></g>' +
    '<g id="oAsk" transform="translate(566 668) rotate(-7)"><rect x="-30" y="-21" width="60" height="30" rx="4" fill="#fff" stroke="#8a90c8" stroke-width="2"/>' +
    '<text id="oAskN" x="0" y="-1" text-anchor="middle" style="font-size:15px;font-weight:800;fill:#4f57a8">Q1</text></g>' +
    person('oMe', 762, 1.55, '#ffffff', '#3a3d55',
      '<path d="M0 -70 L0 -20" stroke="#e0e3f3" stroke-width="2"/>' +
      '<rect x="-16" y="-72" width="32" height="50" rx="14" fill="none" stroke="#c9cdec" stroke-width="2.5"/>' +
      '<rect x="-13" y="-56" width="26" height="18" rx="3" fill="#fff" stroke="#6e76c8" stroke-width="1.6"/>' +
      '<text x="0" y="-42" text-anchor="middle" style="font-size:12px;font-weight:800;fill:#1a1a1a">12</text>') +
    // 카드를 볼 때 장면을 덮는 옅은 막
    '<rect id="oVeil" x="-800" y="-600" width="3200" height="2100" fill="#f7f8fd" opacity="0"/>' +
    // 원리 도식판(스탠드 + 흰 판 + 머리 + 카드 띠)
    '<path d="M1186 640 L1186 736" stroke="#c9cdec" stroke-width="14" stroke-linecap="round"/>' +
    '<rect x="1136" y="730" width="100" height="12" rx="6" fill="#c9cdec"/>' +
    '<g filter="url(#fSh)"><rect x="860" y="92" width="660" height="560" rx="26" fill="#fff" stroke="#d6d9f0" stroke-width="2"/></g>' +
    '<rect x="884" y="104" width="92" height="30" rx="10" fill="#eef0fb"/>' +
    '<text x="930" y="125" text-anchor="middle" style="font-size:15px;font-weight:800;fill:#4f57a8">원리 도식</text>' +
    '<text id="oTitle" x="884" y="176" style="font-size:30px;font-weight:800;fill:#34374e">채수 · 기포</text>' +
    '<path d="M884 194 H1496" stroke="#e0e3f3" stroke-width="2"/>' +
    (function () { var s = '', i; for (i = 0; i < 7; i++) s += '<circle id="oDot' + i + '" cx="' + (1400 + i * 16) + '" cy="122" r="5" fill="#e0e3f3"/>'; return s; })() +
    '<g clip-path="url(#oWin)"><g id="oStrip">' + CARDS + '</g></g>';

  var DEFS_ALL = DEFS.concat([
    bodClip('oClip1', 230, 216, .52), bodClip('oClip2', 400, 250, .5), bodClip('oClip4', 400, 250, .5),
    '<clipPath id="oWin"><rect x="' + WIN_X + '" y="' + WIN_Y + '" width="' + WIN_W + '" height="' + WIN_H + '" rx="14"/></clipPath>'
  ]).join('');

  // ───────────────────────────── 상태
  var S;
  function fresh() {
    S = { card: 0, ask: 0, veil: 0, tick: 0, brown: 0, dissolve: 0, starch: 0, end: 0 };
  }

  var BUBX = [215, 232, 246, 222, 240, 228];
  function render(dt) {
    S.tick += dt;
    $('oStrip').setAttribute('transform', 'translate(' + r1(-S.card * CARD_PITCH) + ' 0)');
    for (var i = 0; i < 7; i++) {
      var w = Math.max(0, 1 - Math.abs(S.card - i));
      var b = $('oBar' + i); if (b) b.setAttribute('opacity', r2(w));
      var d = $('oDot' + i);
      if (d) { d.setAttribute('r', r1(5 + w * 2)); d.setAttribute('fill', w > .5 ? '#6e76c8' : '#e0e3f3'); }
    }
    // 카드 1 기포: 병 안에서 떠오른다
    for (var k = 0; k < 6; k++) {
      var el = $('oBub' + k); if (!el) continue;
      var p = (S.tick * .3 + k / 6) % 1;
      el.setAttribute('cy', r1(268 - p * 96));
      el.setAttribute('opacity', r2(p > .82 ? (1 - p) / .18 : .95));
    }
    // 카드 2·4·5·6
    $('oBrown').setAttribute('opacity', r2(Math.min(1, S.brown)));
    $('oAmber').setAttribute('opacity', r2(S.dissolve));
    $('oBrown4').setAttribute('opacity', r2(Math.max(0, 1 - S.dissolve)));
    $('oBlue').setAttribute('opacity', r2(S.starch));
    $('oEndIn').setAttribute('opacity', r2(Math.max(0, 1 - S.end)));
    $('oVeil').setAttribute('opacity', r2(S.veil * .72));
    // 질문 카드가 살짝 들린다
    $('oAsk').setAttribute('opacity', r2(.4 + .6 * S.ask));
    $('oAsk').setAttribute('transform', 'translate(566 ' + r1(668 + (1 - S.ask) * 10) + ') rotate(-7)');
  }

  // ───────────────────────────── 단계별 시작 상태(?step= 바로 가기)
  var SETUP = {
    O01: function () { S.card = 0; S.veil = 0; },
    O02: function () { S.card = 1; S.veil = 1; S.brown = 0; },
    O03: function () { S.card = 2; S.veil = 1; S.brown = 1; },
    O04: function () { S.card = 3; S.veil = 1; S.dissolve = 0; },
    O05: function () { S.card = 4; S.veil = 1; S.dissolve = 1; S.starch = 0; },
    O06: function () { S.card = 5; S.veil = 1; S.starch = 1; S.end = 0; },
    O07: function () { S.card = 6; S.veil = 1; S.end = 1; }
  };

  var TITLES = ['채수 · 기포', '산소 고정', '아지드의 역할', '황산의 역할', '전분 투입 시점', '종말점', '계산 · 보고'];

  function ask(n) {
    $('oAskN').textContent = 'Q' + n;
    $('oTitle').textContent = TITLES[n - 1];
    tween(S, 'ask', 1, .35, easeBack);
    MG.later(function () { tween(S, 'ask', 0, .5, easeIO); }, 1200);
  }
  /** 카드를 i 번으로 넘긴다 */
  function to(i) { return tween(S, 'card', i, .85, easeIO); }

  /** 단계 하나 — pos 자리에 정답을 끼워 넣어 보기 3개를 만든다(정답이 늘 1번이 되지 않게) */
  function step(r) {
    var ch = r.wrong.map(function (w) { return { t: w[0], bad: w[1] }; });
    ch.splice(r.pos - 1, 0, { t: r.ok, ok: true });
    return {
      id: r.id, name: r.name, cam: r.cam, guide: r.guide, ch: ch,
      setup: SETUP[r.id], enter: function () { ask(r.n); }, run: r.run
    };
  }

  var RULES = [
    {
      id: 'O01', n: 1, name: '채수 · 기포', cam: 'talk', pos: 2,
      guide: '채수할 때 기포가 생기면\n어떤 문제가 생길까요?',
      ok: '산소가 더 녹아 실제보다 높게 나와요',
      wrong: [
        ['산소가 빠져나가 낮게 나와요', '기포는 공기 방울이에요.\n산소가 시료로 녹아 들어요.'],
        ['기포는 값에 영향을 주지 않아요', '공기 중 산소가 21 %라\n시료보다 훨씬 진해요.']
      ],
      run: function () {
        // 면접 장면에서 답한 뒤, 원리 카드로 자리를 옮겨 설명한다
        var v = tween(S, 'veil', 1, .7, easeIO);
        return camTo('card', 1.1).then(function () {
          return to(0).then(function () {
            say('기포 안은 공기예요. 산소가 21 %라\n시료에 더 녹아 값이 커져요.', 'ok');
            return Promise.all([v, wait(1800)]);
          });
        });
      }
    },
    {
      id: 'O02', n: 2, name: '산소 고정', cam: 'card', pos: 3,
      guide: '황산망간과 알칼리성 KI-NaN₃를 넣으면\n시료의 산소는 어떻게 될까요?',
      ok: '갈색 침전으로 산소를 붙잡아 둬요',
      wrong: [
        ['시료에서 산소가 빠져나가요', '마개를 닫아 두므로\n산소는 그대로 남아요.'],
        ['산소가 바로 요오드로 바뀌어요', '요오드가 유리되는 것은\n황산을 넣은 뒤예요.']
      ],
      run: function () {
        var v = tween(S, 'veil', 1, .7, easeIO);
        return to(1).then(function () {
          tween(S, 'brown', 1, 1, easeOut);
          say('수산화제일망간이 갈색 수산화제이망간이 되며\n산소를 고정해요.', 'ok');
          return Promise.all([v, wait(1900)]);
        });
      }
    },
    {
      id: 'O03', n: 3, name: '아지드의 역할', cam: 'card', pos: 1,
      guide: '아지드화나트륨(NaN₃)은\n무슨 일을 할까요?',
      ok: '아질산이온을 없애 헛소모를 막아요',
      wrong: [
        ['산소와 먼저 반응해 산소를 없애요', '아지드는 산소와 반응하지 않아요.\n산소는 망간이 붙잡아요.'],
        ['티오황산나트륨의 역가를 맞춰요', '역가는 표정으로 정해요.\n아지드는 방해물질을 없애요.']
      ],
      run: function () {
        return to(2).then(function () {
          say('아질산이온이 남으면 요오드를 되살려\n종말점이 사라져요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O04', n: 4, name: '황산의 역할', cam: 'card', pos: 3,
      guide: '갈색 침전이 생긴 뒤\n황산을 넣는 까닭은?',
      ok: '침전을 녹여 요오드를 유리시켜요',
      wrong: [
        ['시료를 산성으로 만들어 세균을 죽여요', '세균을 죽이려는 것이 아니라\n침전을 녹이려는 거예요.'],
        ['남은 산소를 다시 고정해요', '산소 고정은 이미 끝났어요.\n이제 요오드를 꺼내는 차례예요.']
      ],
      run: function () {
        return to(3).then(function () {
          tween(S, 'dissolve', 1, 1.2, easeOut);
          say('산성에서 침전이 요오드화이온을 산화해\n산소량만큼 요오드가 나와요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O05', n: 5, name: '전분 투입 시점', cam: 'card', pos: 1,
      guide: '전분 지시약은\n언제 넣을까요?',
      ok: '황색이 옅어질 때 넣어요',
      wrong: [
        ['적정을 시작할 때 바로 넣어요', '전분은 요오드를 붙잡아 두어\n종말점이 늦어져요.'],
        ['적정이 끝난 뒤에 넣어요', '끝난 뒤에는 색 변화를\n볼 수 없어요.']
      ],
      run: function () {
        return to(4).then(function () {
          tween(S, 'starch', 1, .7, easeOut);
          say('황색이 옅어지면 전분 1 mL를 넣고\n청색이 사라질 때까지 적정해요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O06', n: 6, name: '종말점', cam: 'card', pos: 2,
      guide: '티오황산나트륨 적정의\n종말점은 언제일까요?',
      ok: '청색이 완전히 사라질 때예요',
      wrong: [
        ['청색이 가장 짙어질 때예요', '짙어진 때는 아직 요오드가\n많이 남아 있어요.'],
        ['노란색이 남아 있을 때예요', '노란색이 남으면 요오드가\n다 적정되지 않은 거예요.']
      ],
      run: function () {
        return to(5).then(function () {
          tween(S, 'end', 1, 1.4, easeIO);
          say('청색이 완전히 없어져야\n쓴 양이 산소량과 맞아요.', 'ok');
          return wait(1900);
        });
      }
    },
    {
      id: 'O07', n: 7, name: '계산 · 보고', cam: 'card', pos: 3,
      guide: '0.025 N 티오황산나트륨 5.0 mL를 썼어요.\n시료 200 mL의 DO는?',
      ok: '5.0 mg/L',
      wrong: [
        ['0.5 mg/L', '1 mL가 0.2 mg이니 5 mL는 1 mg.\n200 mL로 나눠 1000을 곱해요.'],
        ['50 mg/L', '1000을 곱한 뒤 시료량으로\n나누는 차례를 빠뜨렸어요.']
      ],
      run: function () {
        return to(6).then(function () {
          say('5.0 × 1 × 0.2 × 1000 ÷ 200\n= 5.0 mg/L 예요.', 'ok');
          return wait(2100);
        });
      }
    }
  ];

  var STEPS = RULES.map(step);

  // ───────────────────────────── 등록
  MG.scene({
    id: 'oral',
    part: 6,
    docTitle: '구술평가 모션그래픽',
    brand: '실기 구술 · 6 구술평가',
    label: '구술평가 장면',
    defs: DEFS_ALL,
    svg: SVG,
    cams: {
      wide: [-60, 40, 1600, 815],       // 여는·끝 화면: 왼쪽 위 제목까지
      talk: [160, 460, 780, 740],       // 평가위원·수험자·테이블(도식판은 화면 밖)
      card: [852, 72, 1528, 664]        // 원리 도식 카드
    },
    home: 'wide',
    title: { x: 60, y: 168, h: '6 구술평가', sub: '면접관 질문에 원리와 주의점 답하기' },
    done: {
      label: '구술평가 완료',
      sub: function (miss) { return '실수 ' + miss + '번 · 원리 문항 7개'; },
      say: function (miss) { return miss ? '잘했어요. 틀린 원리는\n카드로 다시 확인해 봐요.' : '한 번도 틀리지 않았어요.\n이제 황산을 넣을 차례예요.'; }
    },
    next: { k: '③', t: '황산 넣기 · 다음 파트' },
    steps: STEPS,
    fresh: fresh,
    render: render,
    mount: function () { document.getElementById('app').classList.add('sc-oral'); },
    outro: function () { tween(S, 'ask', 0, .4); tween(S, 'veil', 0, .8); return camTo('wide', 1.6); },
    inspect: function () {
      return {
        card: r2(S.card), veil: r2(S.veil), brown: r2(S.brown), dissolve: r2(S.dissolve), starch: r2(S.starch), end: r2(S.end),
        // 검사용: 단계별 정답 자리(1부터) — 화면에는 쓰지 않는다
        ans: STEPS.map(function (s) { var k = 0; s.ch.forEach(function (c, j) { if (c.ok) k = j + 1; }); return k; })
      };
    }
  });
})(window.MG);
