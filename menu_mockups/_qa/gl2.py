import sqlite3
c = sqlite3.connect(r'D:\DB\0_shared-master\lecture-authoring\해설작성규범.db')
cur = c.cursor()
print(cur.execute("select sql from sqlite_master where name='glassware_style'").fetchone()[0])
for r in cur.execute("select * from glassware_style"): print(r)
for n in ('싸이펀', '피펫필러', '피펫', '뷰렛', '삼각플라스크'):
    print('==', n, cur.execute("select w,h,svg from glassware where name=?", (n,)).fetchone())
