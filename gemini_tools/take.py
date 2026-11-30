# 사용: python take.py S03  → 새 다운로드가 생길 때까지(최대 40초) 기다렸다가 collect --last + slice
import sys, time, pathlib, subprocess
sid = sys.argv[1]
HERE = pathlib.Path(r"D:\DB\3_book\env-craftsman\lab2d")
DL = pathlib.Path.home() / "Downloads"
def newest():
    fs = [p for p in DL.glob("Gemini_Generated_Image*") if not p.name.endswith(".crdownload")]
    return max(fs, key=lambda p: p.stat().st_mtime) if fs else None
prev = max((p.stat().st_mtime for p in (HERE / "sheets").glob("*.*")), default=0)
for _ in range(40):
    p = newest()
    if p and p.stat().st_mtime > prev and not list(DL.glob("*.crdownload")):
        break
    time.sleep(1)
else:
    print("새 다운로드 없음"); sys.exit(1)
time.sleep(1)
subprocess.run([sys.executable, "collect_downloads.py", sid, "--last"], cwd=HERE)
subprocess.run([sys.executable, "slice_sheets.py", sid], cwd=HERE)
