import sqlite3, sys
c = sqlite3.connect(r'D:\DB\0_shared-master\lecture-authoring\해설작성규범.db')
cur = c.cursor()
print([r[0] for r in cur.execute("select name from sqlite_master where type='table'")])
print(cur.execute("select sql from sqlite_master where name='glassware'").fetchone()[0])
rows = cur.execute("select * from glassware").fetchall()
cols = [d[0] for d in cur.description]
print(cols)
for r in rows:
    print({k: (v if k.lower() not in ('svg', 'svg_code', 'code') else '<%d chars>' % len(v or '')) for k, v in zip(cols, r)})
if len(sys.argv) > 1:
    for r in rows:
        d = dict(zip(cols, r))
        if any(a in str(d) for a in sys.argv[1:]):
            print('-----'); print(d)
