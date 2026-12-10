"""모션그래픽을 파일 하나짜리 HTML 로 묶는다(오프라인 더블클릭으로 열림).
  python tools/build_single_html.py [출력경로]     기본 = ../dist/env-craftsman-motion.html

- index.html 의 css/*.css · js/*.js 는 <style> · <script> 안으로 넣는다.
- img 의 그림은 모두 data URI 로 넣고, 화면에 <image href="img/…"> 가 생기는 순간(MutationObserver) 바꿔 친다
  → 장면 코드가 경로를 글자 조각으로 이어 붙여도(예: 'img/hands/pf_' + k + '.png') 그대로 동작한다.
- 글꼴(Noto Sans KR)은 구글 글꼴 주소를 그대로 둔다 — 인터넷이 없으면 기기 기본 한글 글꼴로 보인다.
- 넣지 않는 것: img/hands/_tools(자르기 도구) · _check*.png(확인용) · 쓰지 않는 옛 그림(SKIP)"""
import re, sys, json, base64, pathlib, mimetypes

HERE = pathlib.Path(__file__).resolve().parent.parent        # motion_format
OUT = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HERE.parent / 'dist' / 'env-craftsman-motion.html'
html = (HERE / 'index.html').read_text(encoding='utf-8')

def read(p): return (HERE / p).read_text(encoding='utf-8')
def css(m): return '<style>\n' + read(m.group(1)) + '\n</style>'
def js(m): return '<script>\n' + read(m.group(1)).replace('</script', '<\\/script') + '\n</script>'
html = re.sub(r'<link rel="stylesheet" href="(css/[^"]+\.css)">', css, html)
html = re.sub(r'<script src="(js/[^"]+\.js)"></script>', js, html)

# 장면 코드가 쓰지 않는 옛 시도의 그림(되돌린 자세 그림 · 손 관절 조각 · 옛 손 그림)은 뺀다 — 파일이 4 MB 줄어 구글드라이브 올리기 한도(10 MB) 안에 든다
# 화면이 쓰는 손 그림은 webp 판이라, 같은 이름의 png(원본)도 뺀다
SKIP = re.compile(r'^(pose_|hand_(base|index|thumb)|right_grip|left_hold|(grip2|grip2_tip|pf_[sed]|hand_(grip|cock))\.png$)')
imgs = {}
for p in sorted((HERE / 'img').rglob('*')):
    if not p.is_file() or '_tools' in p.parts or p.name.startswith('_check') or p.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.svg', '.webp', '.gif'):
        continue
    if SKIP.match(p.name):
        continue
    rel = 'img/' + p.relative_to(HERE / 'img').as_posix()
    mime = mimetypes.guess_type(p.name)[0] or 'image/png'
    imgs[rel] = 'data:%s;base64,%s' % (mime, base64.b64encode(p.read_bytes()).decode('ascii'))

shim = '<script>\nwindow.__IMG = %s;\n%s\n</script>\n' % (json.dumps(imgs, ensure_ascii=False), r"""(function () {
  var M = window.__IMG;
  function fix(e) { ['href', 'src'].forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (v && M[v]) e.setAttribute(a, M[v]); }); }
  function walk(n) { if (n.nodeType !== 1) return; fix(n); if (n.querySelectorAll) n.querySelectorAll('[href],[src]').forEach(fix); }
  new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === 'attributes') fix(m.target); m.addedNodes.forEach(walk); }); })
    .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['href', 'src'] });
  document.querySelectorAll('[href],[src]').forEach(fix);
})();""")
i = html.index('<script>')                  # 첫 스크립트(엔진) 앞에 끼운다
html = html[:i] + shim + html[i:]
# 펜 실습 노트(paper.html)도 같은 파일 안에 넣는다 — 태블릿에서는 내려받은 파일끼리 링크가 끊기므로, 전체 화면 틀(iframe)로 겹쳐 연다
paper = read('paper.html')
paper = re.sub(r'<link rel="stylesheet" href="(css/[^"]+\.css)">', css, paper)
paper = re.sub(r'<script src="(js/[^"]+\.js)"></script>', js, paper)
pen = '<script>\nwindow.__PAPER = %s;\n%s\n</script>\n' % (json.dumps(paper, ensure_ascii=False).replace('</', '<\\/').replace('<!--', '<\\u0021--'), r"""(function () {
  var f;
  window.__shut = function () { if (f) { f.remove(); f = null; } };
  window.__paper = function (href) {
    window.__shut(); f = document.createElement('iframe'); f.title = '펜 실습 노트';
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:99999;background:#22244a';
    f.srcdoc = window.__PAPER.replace(/<head>/, '<head><script>window.__PQ=' + JSON.stringify((href.split('?')[1] ? '?' + href.split('?')[1] : '')) + '<\/script>');
    document.body.appendChild(f);
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="paper.html"]'); if (a) { e.preventDefault(); window.__paper(a.getAttribute('href')); }
  }, true);
})();""")
i = html.index('<script>')
html = html[:i] + pen + html[i:]
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding='utf-8')
# 홈페이지에 올릴 펜 실습 노트만 따로(파일 하나 · 다른 파일 필요 없음)
solo = re.sub(r'\s*<a id="mBack".*?</a>', '\n  <a id="mBack" hidden></a>', paper)
(OUT.parent / (OUT.stem + '_펜쓰기.html')).write_text(solo, encoding='utf-8')
print('saved', OUT, '%.1f MB' % (OUT.stat().st_size / 1048576), '· 그림', len(imgs), '개')
