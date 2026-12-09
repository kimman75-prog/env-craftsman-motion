"""모범답안 손글씨 글꼴(css/hand.css)을 다시 만든다 — js/sheet.js 의 글자만 추려 css 안에 넣는다.
  python motion_format/tools/make_hand_font.py <NanumPenScript 글꼴 파일(ttf·woff2)>
글꼴: Nanum Pen Script(나눔손글씨 펜) © NHN Corporation · SIL Open Font License 1.1 (css/hand_OFL.txt)"""
import sys, re, base64, pathlib, io
from fontTools import subset
from fontTools.ttLib import TTFont
H = pathlib.Path(__file__).resolve().parent.parent
text = ''.join(sorted(set((H / 'js/sheet.js').read_text(encoding='utf-8') + '0123456789.×/()-+=%')))
f = TTFont(sys.argv[1]); o = subset.Options(); o.flavor = 'woff2'; o.layout_features = []; o.name_IDs = ['*']
s = subset.Subsetter(o); s.populate(text=text); s.subset(f); f.flavor = 'woff2'
b = io.BytesIO(); f.save(b)
(H / 'css/hand.css').write_text("/* 모범답안 손글씨 — Nanum Pen Script © NHN Corporation, SIL OFL 1.1(hand_OFL.txt). 쓰는 글자만 추림: tools/make_hand_font.py */\n@font-face { font-family: 'Nanum Pen Script'; font-display: block; src: url(data:font/woff2;base64," + base64.b64encode(b.getvalue()).decode() + ") format('woff2'); }\n", encoding='utf-8')
print(len(text), '자', len(b.getvalue()) // 1024, 'KB')
