# python grab.py S07 [S08 ...] → 다운로드\Gemini_Generated_Image_<ID>.png 를 sheets\<ID>.png 로 복사 후 자르기
import sys, time, shutil, pathlib, subprocess
HERE = pathlib.Path(r"D:\DB\3_book\env-craftsman\lab2d")
DL = pathlib.Path.home() / "Downloads"
ok = []
for sid in sys.argv[1:]:
    src = DL / f"Gemini_Generated_Image_{sid}.png"
    for _ in range(100):
        if src.exists() and src.stat().st_size > 0:
            break
        time.sleep(1)
    else:
        print(sid, "다운로드 파일 없음"); continue
    time.sleep(0.5)
    shutil.copy2(src, HERE / "sheets" / f"{sid}.png"); ok.append(sid)
if ok:
    subprocess.run([sys.executable, "slice_sheets.py", *ok], cwd=HERE)
