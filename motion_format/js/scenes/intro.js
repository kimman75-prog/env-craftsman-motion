/* 파트 0 시작 화면 — 영상 맨 앞: 제목 · 시험 방법 · 출처 + 진행 단추 3개
 *  문구는 SRC 표 한 곳에서만 고친다(MG.src 로 js/menu.js 가 읽어 화면을 그린다 — 그림·단추는 menu.js · css/menu.css).
 *  ※ 명칭은 현행 원문 대조 완료: 수질오염공정시험기준 ES 04308.1f 용존산소-적정법(2024)
 *    — D:\DB\3_book\env-craftsman\공정시험기준\공정시험기준.db method id=82. 참고자료 9.1 = Standard Methods 23rd ed. Part 4500-O.
 */
(function () {
  'use strict';
  var SRC = {
    title: '환경기능사 실기 시험방법',
    item: '용존산소 측정',
    method: '용존산소-적정법 (Dissolved Oxygen-Titrimetric Method)',
    refs: [
      '수질오염공정시험기준 ES 04308.1f 용존산소-적정법 (2024)',
      'Standard Methods 23rd ed. Part 4500-O (2017)'
    ]
  };
  MG.src = SRC;

  MG.scene({
    id: 'intro',
    part: 0,
    docTitle: SRC.title,
    brand: '실기 시험방법 · 시작',
    label: '시작 화면',
    defs: '',
    svg: '',
    cams: { wide: [60, 140, 1540, 800] },
    home: 'wide',
    title: { x: -2000, y: -2000, h: '', sub: '' },   // 제목은 HTML 시작 화면(menu.js)이 맡는다
    done: {
      label: ' ',
      sub: function () { return ''; },
      say: function () { return ''; }
    },
    steps: [],
    fresh: function () {},
    render: function () {},
    inspect: function () { return {}; }
  });
})();
