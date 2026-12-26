"""손 연습 화면 사진 · 겹침/넘침/콘솔 오류 검사.  python3 -I _qa/shots_practice.py [저장폴더]"""
import pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from cdp import Chrome
APP = pathlib.Path(__file__).resolve().parents[1]
URL = (APP / 'index.html').as_uri()
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else APP / '_qa' / 'practice_shots')
OUT.mkdir(parents=True, exist_ok=True)
SIZES = [('pc', 1280, 720, False), ('tab', 1194, 834, True), ('phone', 390, 844, True)]
CHECK = r'''(function(){var bad=[],W=innerWidth,H=innerHeight;
 var els=[].slice.call(document.querySelectorAll('.pr button,.pr input,.pr .pr-msg,.pr h3,.pr .pr-badge,.pr .pr-dial b,#mstart button,#mstart h1,#mstart p,.m-hand-t,#mbar > *,#top .brand'))
   .filter(function(e){var r=e.getBoundingClientRect();return r.width&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[hidden]')&&e.getAttribute('data-valve')==null});
 els.forEach(function(e){var r=e.getBoundingClientRect(),n=(e.textContent||e.tagName).trim().slice(0,14);
  if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1)bad.push('밖: '+n);
  if(e.scrollWidth>e.clientWidth+1&&e.tagName!=='INPUT'&&getComputedStyle(e).display!=='inline')bad.push('글 넘침: '+n+' '+e.scrollWidth+'/'+e.clientWidth);});
 for(var i=0;i<els.length;i++)for(var j=i+1;j<els.length;j++){var a=els[i],b=els[j];if(a.contains(b)||b.contains(a))continue;
  var p=a.getBoundingClientRect(),q=b.getBoundingClientRect(),x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);
  if(x>1&&y>1)bad.push('겹침: '+a.textContent.trim().slice(0,10)+' × '+b.textContent.trim().slice(0,10));}
 if(document.documentElement.scrollWidth>W+1)bad.push('가로 스크롤');
 return bad;})()'''

def main():
    total = 0
    for tag, w, h, touch in SIZES:
        c = Chrome(w, h, touch)
        for name, q in [('start', ''), ('pipette', '?scene=prac_pipette'), ('burette', '?scene=prac_burette')]:
            c.goto(URL + q, '!!window.__mg && !!window.__mg.scene()')
            time.sleep(1.2)
            c.shot(str(OUT / ('%s_%s.png' % (tag, name))))
            bad = c.js(CHECK); total += len(bad)
            print(tag, name, bad or 'OK')
        print(tag, '콘솔 오류', c.errors or 0); total += len(c.errors)
        c.close()
    print('문제', total)
    sys.exit(1 if total else 0)

if __name__ == '__main__':
    main()
