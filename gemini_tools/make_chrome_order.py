# 크롬 사이드패널 에이전트용 작업지시(S03부터) — 너무 길면 나눠서
import json, pathlib, sys
HERE = pathlib.Path(r"D:\DB\3_book\env-craftsman\lab2d")
S = json.loads((HERE / "sheets.json").read_text(encoding="utf-8"))
O = json.loads((HERE / "_oneline.json").read_text(encoding="utf-8"))
start = sys.argv[1] if len(sys.argv) > 1 else "S03"
ids = [s["id"] for s in S]
todo = ids[ids.index(start):]

HEAD = """너는 이 크롬 창에서 제미나이(gemini.google.com)로 그림을 그리고 내려받는 일을 한다. 아래 순서대로 해 줘.

[0단계 — 먼저 점검]
1. 지금 열린 제미나이 탭을 쓴다. 왼쪽 아래 계정이 「김민 / 교육」인지 확인한다. 아니면 멈추고 나에게 말한다(로그인·비밀번호는 내가 한다).
2. 화면에 「다른 이름으로 저장」 창이나 파일 선택 창이 떠 있으면 「취소」로 닫는다.
3. chrome://settings/downloads 에서 「다운로드 전에 각 파일의 저장 위치 확인」이 켜져 있으면 나에게 끄라고 말하고 기다린다(설정은 내가 바꾼다).
4. 주소창 오른쪽에 「자동 다운로드 차단됨」 아이콘이 보이면 나에게 알린다(허용은 내가 누른다).

[1단계 — 시트마다 반복]
아래 [작업 목록]의 시트를 위에서부터 하나씩 한다.
1. 제미나이 입력창에 그 시트의 영어 프롬프트를 글자 하나 바꾸지 말고 붙여 넣고 보낸다(한 번에 한 시트만).
2. 그림이 나올 때까지 기다린다(보통 20~60초).
3. 그림 오른쪽 위 「원본 크기 이미지 다운로드」 버튼으로 받는다. 다운로드 폴더에 Gemini_Generated_Image… 파일이 생겼는지 크롬 다운로드 표시로 확인한다.
4. 다음 시트로 넘어간다.

[지킬 것]
- 시트 하나에 그림 1장만 받는다. 같은 그림을 두 번 받지 않는다. 순서가 바뀌면 안 된다(받은 순서로 시트 번호를 붙인다).
- 그림이 이상하면(칸 수가 다름, 그림 안에 글자·숫자, 그림이 칸 밖으로 나감) 「같은 프롬프트로 다시 그려 줘. 칸 수·순서를 정확히, 칸 안에만, 글자 없이」라고 보내고, 다시 그린 것만 받는다. 시트당 2번까지만 다시 그린다.
- 다운로드가 안 되거나 같은 오류가 2번 되풀이되면 멈추고 나에게 말한다.
- 그 밖의 설정 변경·권한 허용·로그인은 하지 않는다.

[끝나면 보고] 표로: 시트 번호 | 받은 파일 이름 | 다시 그린 횟수 | 메모

[작업 목록]
"""

def body(part):
    out = []
    for i in part:
        s = next(x for x in S if x["id"] == i)
        out += [f"===== {i} ({s['title']}) =====", O[i], ""]
    return "\n".join(out)

parts = [todo[i:i + 11] for i in range(0, len(todo), 11)]
for n, p in enumerate(parts, 1):
    t = HEAD + body(p) + f"\n(이번 지시는 {p[0]}~{p[-1]} {len(p)}장. 끝나면 보고하고 멈춘다.)\n"
    f = HERE / f"크롬에이전트 작업지시_{n}부_{p[0]}-{p[-1]}.txt"
    f.write_text(t, encoding="utf-8-sig")
    print(f.name, len(t))
