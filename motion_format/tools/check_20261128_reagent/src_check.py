import sqlite3, re
db = r"D:\DB\3_book\env-craftsman\공정시험기준\공정시험기준.db"
con = sqlite3.connect(db)
cur = con.cursor()
cols = [r[1] for r in cur.execute("PRAGMA table_info(method)")]
row = cur.execute("SELECT * FROM method WHERE id=82").fetchone()
d = dict(zip(cols, row))
body = d.get('body') or ''
print("meta:", {k: (str(v)[:60]) for k, v in d.items() if k != 'body'})
i = body.find('7.2')
print("---- body from 7.2 ----")
print(body[i:i + 1600] if i >= 0 else body[:1500])
for kw in ['4.1.5', '4.1.11', '1/3', '2/3', '100 mL', '수회', '회전', '액면', '미세']:
    for m in re.finditer(re.escape(kw), body):
        print('[%s]' % kw, body[max(0, m.start() - 80):m.start() + 120].replace('\n', ' '))
        break
print("==== dictation ====")
L = open(r"D:\DB\3_book\env-craftsman\lab3d\실험방법_사용자구술.md", encoding='utf-8').read().split('\n')
for n in list(range(36, 46)) + list(range(260, 290)):
    if n - 1 < len(L):
        print(n, L[n - 1][:220])
print("==== game st2_reagent 166-172 ====")
G = open(r"D:\DB\3_book\env-craftsman\lab2d\game\js\exp\st2_reagent.js", encoding='utf-8').read().split('\n')
for n in range(166, 173):
    print(n, G[n - 1][:260])
