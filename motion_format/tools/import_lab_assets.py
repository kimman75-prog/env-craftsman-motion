#!/usr/bin/env python3
"""공용 창고(DB/0_shared-master/lab-assets)의 기준 그림을 이 앱의 img/lab/ 으로 그대로 가져온다.
창고는 읽기만 한다. 앱 폴더의 사본은 고치지 않는다 — 바꿀 일이 있으면 창고에서 바꾸고 다시 가져온다.
가져온 그림의 id · 원래 경로 · sha256 은 img/asset_registry.json 의 "lab_assets" 에 적는다."""
import hashlib, json, pathlib, shutil, sys

APP = pathlib.Path(__file__).resolve().parents[1]
SRC = APP.parents[2] / '0_shared-master' / 'lab-assets'
FILES = [('AP05B', 'std/AP05B.png'), ('AP18', 'std/AP18.png'), ('EV01', 'std/EV01.png'), ('EV02B', 'std/EV02B.png'),
         ('EV03', 'std/EV03.png'), ('EV05', 'std/EV05.png'), ('EV06B', 'std/EV06B.png'), ('AP07', 'std/AP07.png'), ('EV09', 'std/EV09.png')] + \
        [(i, 'hands/%s.png' % i) for i in ('HD53', 'HD55') + tuple('HD%d' % n for n in range(56, 76) if n not in (62, 63, 67, 68))] + \
        [('AP05BSQ', 'std/AP05BSQ.png')]

def main():
    if not SRC.is_dir():
        sys.exit('창고가 없습니다: %s' % SRC)
    out = APP / 'img' / 'lab'
    out.mkdir(parents=True, exist_ok=True)
    rows = []
    for aid, rel in FILES:
        dst = out / (aid + '.png')
        shutil.copyfile(SRC / rel, dst)
        rows.append({'id': aid, 'file': 'motion_format/img/lab/%s.png' % aid, 'source': 'DB/0_shared-master/lab-assets/' + rel,
                     'sha256': hashlib.sha256(dst.read_bytes()).hexdigest()})
    reg = APP / 'img' / 'asset_registry.json'
    d = json.loads(reg.read_text(encoding='utf-8'))
    d['lab_assets'] = {'note': '공용 창고 사본(px_per_mm 5). 앱에서 고치지 않는다. 가져오기: tools/import_lab_assets.py', 'items': rows}
    reg.write_text(json.dumps(d, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print('%d개 가져옴 → %s' % (len(rows), out))

if __name__ == '__main__':
    main()
