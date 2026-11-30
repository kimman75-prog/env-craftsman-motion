# python clip.py S07 → 그 시트의 한 줄 프롬프트를 클립보드에 넣고 글자 수만 출력
# 같은 이름의 예전 다운로드가 있으면 _old_<시각> 을 붙여 비켜 둔다(지우지 않음)
import sys, json, pathlib, subprocess, time
HERE = pathlib.Path(r"D:\DB\3_book\env-craftsman\lab2d")
sid = sys.argv[1]
t = json.loads((HERE / "_oneline.json").read_text(encoding="utf-8"))[sid]
tmp = pathlib.Path(__file__).with_name("_clip.txt")
tmp.write_text(t, encoding="utf-8")
subprocess.run(["powershell", "-NoProfile", "-Command",
                f"Set-Clipboard -Value (Get-Content -Raw -Encoding UTF8 '{tmp}')"], check=True)
dl = pathlib.Path.home() / "Downloads" / f"Gemini_Generated_Image_{sid}.png"
if dl.exists():
    dl.rename(dl.with_name(f"Gemini_Generated_Image_{sid}_old_{time.strftime('%H%M%S')}.png"))
print(sid, len(t))
