"""b.html 의 타일 6개를 모션그래픽 장면 SVG(sampling.js·waiting.js·home.js)에서 떼어 온 그림으로 채운다."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent

BOTTLE = ('M890 760 Q890 780 910 780 L1090 780 Q1110 780 1110 760 L1110 612 C1110 560 1040 552 1036 520 L1036 489 '
          'L1046 479 L954 479 L964 489 L964 520 C960 552 890 560 890 612 Z')   # sampling.js BOTTLE 그대로


def bod(uid, view, level, hose=False, stopper=False):
    s = '<svg class="ico" viewBox="%s" aria-hidden="true">' % view
    s += '<clipPath id="cb%s"><path d="%s"/></clipPath>' % (uid, BOTTLE)
    s += '<g clip-path="url(#cb%s)"><rect x="880" y="%d" width="240" height="320" fill="url(#gWater)"/>' % (uid, level)
    s += '<path d="M880 %d H1120" fill="none" stroke="#ffffff" stroke-width="2.5" opacity=".8"/></g>' % level
    if hose:   # sampling.js 호스 색·굵기 그대로
        h = 'M1150 380 C1070 380 1000 410 1000 520'
        s += ('<path d="%s" fill="none" stroke="#c97b4f" stroke-width="26" stroke-linecap="round"/>'
              '<path d="%s" fill="none" stroke="#eca274" stroke-width="18" stroke-linecap="round"/>'
              '<path d="%s" fill="none" stroke="#f9d2b4" stroke-width="4" stroke-linecap="round" opacity=".9"/>') % (h, h, h)
    s += '<path d="%s" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/>' % BOTTLE
    s += ('<path d="M904 640 L904 742" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/>'
          '<path d="M972 498 L972 520" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>')
    if stopper:
        s += ('<path d="M967 478 L1033 478 L1027 526 L973 526 Z" fill="#eef1fb" stroke="#8f97cf" stroke-width="3" opacity=".95"/>'
              '<rect x="956" y="446" width="88" height="34" rx="14" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3"/>'
              '<path d="M970 456 L990 456" stroke="#fff" stroke-width="5" stroke-linecap="round"/>')
    return s + '</svg>'


# waiting.js person() 감독위원(목걸이 명찰), scale 1.5 없이 원점 기준
SUP = ('<svg class="ico" viewBox="-40 -116 80 120" aria-hidden="true">'
       '<circle cx="0" cy="-92" r="17" fill="#3a3d55"/><rect x="-16" y="-72" width="32" height="50" rx="14" fill="#5b5f78"/>'
       '<rect x="-13" y="-30" width="11" height="30" rx="5" fill="#3a3d55"/><rect x="2" y="-30" width="11" height="30" rx="5" fill="#3a3d55"/>'
       '<path d="M-8 -72 L0 -56 L8 -72" stroke="#c9cdec" stroke-width="2.5" fill="none"/><rect x="-6" y="-58" width="12" height="15" rx="2" fill="#eef0fb"/></svg>')

# 자리표시(임시): 같은 화풍(라벤더 선·흰 채움)으로 새로 둔 그림 — 그 장면이 생기면 교체
ACID = ('<svg class="ico" viewBox="0 0 120 200" aria-hidden="true">'
        '<path d="M60 8 C42 8 38 28 40 44 L40 72 L80 72 L80 44 C82 28 78 8 60 8Z" fill="#8a90c8"/>'
        '<rect x="44" y="72" width="32" height="20" rx="4" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3.5"/>'
        '<rect x="14" y="92" width="92" height="100" rx="16" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5"/>'
        '<path d="M17 132H103V176Q103 189 90 189H30Q17 189 17 176Z" fill="url(#gWater)" opacity=".85"/>'
        '<path d="M28 104V150" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".85"/>'
        '<text x="60" y="166" text-anchor="middle" font-size="17" font-weight="800" fill="#4f57a8">H₂SO₄</text></svg>')
BURET = ('<svg class="ico" viewBox="0 0 120 200" aria-hidden="true">'
         '<rect x="48" y="6" width="24" height="136" rx="7" fill="url(#gGlass)" stroke="#8f97cf" stroke-width="3.5"/>'
         '<rect x="51" y="52" width="18" height="88" fill="url(#gWater)" opacity=".85"/>'
         '<path d="M48 22H60M48 38H56M48 54H60M48 70H56M48 86H60M48 102H56M48 118H60" stroke="#8f97cf" stroke-width="2.5" stroke-linecap="round"/>'
         '<rect x="42" y="142" width="36" height="12" rx="4" fill="#8a90c8"/><rect x="78" y="144" width="26" height="8" rx="4" fill="#6e76c8"/>'
         '<path d="M55 154 L60 180 L65 154" fill="#f4f5fd" stroke="#8f97cf" stroke-width="3.5" stroke-linejoin="round"/>'
         '<path d="M60 188 Q54 195 60 199 Q66 195 60 188Z" fill="#6fb6de"/></svg>')

# home.js ITEM[3] 수험표 그대로(보고서용 임시)
TICKET = ('<svg class="ico" viewBox="-52 -66 104 132" aria-hidden="true">'
          '<rect x="-46" y="-60" width="92" height="120" rx="8" fill="#fff" stroke="#8a90c8" stroke-width="4"/>'
          '<rect x="-30" y="-42" width="34" height="40" rx="4" fill="#c9cdec"/>'
          '<rect x="-30" y="12" width="60" height="7" rx="3.5" fill="#e0e3f3"/><rect x="-30" y="28" width="48" height="7" rx="3.5" fill="#e0e3f3"/>'
          '<rect x="12" y="-40" width="20" height="7" rx="3.5" fill="#6e76c8"/></svg>')

DEFS = ('<svg class="defs" width="0" height="0" aria-hidden="true"><defs>'
        '<linearGradient id="gWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe4f6"/><stop offset="1" stop-color="#6fb6de"/></linearGradient>'
        '<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".5" stop-color="#e9ecfa" stop-opacity=".18"/><stop offset="1" stop-color="#c9cdef" stop-opacity=".45"/></linearGradient>'
        '</defs></svg>')

items = [(4, '물 받기', '사이펀으로 BOD병에 받기', bod('4', '860 340 300 460', 641, hose=True)),
         (5, '시약 넣기', '시약 두 가지 넣고 섞기', bod('5', '880 436 240 350', 600, stopper=True)),
         (6, '구술평가', '원리와 주의점 답하기', SUP),
         (7, '황산 넣기', '침전을 녹여 시료 만들기', ACID),
         (8, '적정', '티오황산나트륨으로 적정', BURET),
         (9, '보고서', '결과 계산해 기록', TICKET)]
tiles = '\n'.join(
    '          <li class="row tile" data-n="%d"><label class="chkw"><input class="chk" type="checkbox" aria-label="%d %s 선택"></label>\n            %s\n'
    '            <button class="go" type="button" data-n="%d"><span class="nm"><span class="num">%d</span><b>%s</b></span><small>%s</small></button></li>'
    % (n, n, nm, ic, n, n, nm, sub) for n, nm, sub, ic in items)


HTML = '''<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>B안 · 2×3 타일</title>
<link rel="stylesheet" href="css/mock.css">
<link rel="stylesheet" href="css/b.css">
<script src="js/mock.js" defer></script>
</head>
<body>
<div class="page">
  __DEFS__
  <header class="top"><div><small>환경기능사 실기</small><b>실기 시험방법 · 시작</b></div><span class="tag">예시 B · 2×3 타일</span></header>
  <main class="stage">
    <section class="hero">
      <p class="kick">용존산소 측정</p>
      <h1>환경기능사 실기 시험방법</h1>
      <p class="method">적정법 · 윙클러-아지드화나트륨 변법</p>
      <hr class="rule">
      <div class="src"><b>출처</b>
        <p>수질오염공정시험기준 ES 04308.1 용존산소-적정법</p>
        <p>Standard Methods 4500-O C (Azide Modification)</p>
      </div>
      <div class="starts">
        <button class="btn start js-full" type="button"><b>전체 진행</b><small>준비물부터 보고서까지 · 1–9</small></button>
        <button class="btn start js-all" type="button"><b class="ul">실험 진행</b><small>물 받기부터 보고서까지 · 4–9</small></button>
        <button class="btn start js-open" type="button"><b>골라서 진행</b><small>원하는 파트만</small></button>
      </div>
    </section>

    <section class="menu overlay" id="menu" aria-label="파트 선택">
      <div class="panel">
        <div class="phead">
          <div><p class="menu-title">어느 파트를 진행할까요?</p><p class="menu-sub">이름을 누르면 그 파트만 바로, 체크하면 여러 개를 한 번에</p></div>
          <button class="link js-close" type="button">← 처음으로</button>
        </div>
        <ul class="tiles">
__TILES__
        </ul>
      </div>
    </section>
  </main>
  <footer class="cap"><span class="lbl">자막</span><span id="cap"></span>
    <div class="cap-acts">
      <button class="btn sm js-selall" type="button">전체 선택</button>
      <button class="btn sm js-all" type="button">실험 진행(4–9)</button>
      <button class="btn sm pri js-sel" type="button" disabled>고른 것 진행(<span class="js-count">0</span>개)</button>
    </div>
  </footer>
</div>
</body>
</html>
'''
(ROOT / 'b.html').write_text(HTML.replace('__DEFS__', DEFS).replace('__TILES__', tiles), encoding='utf-8')
