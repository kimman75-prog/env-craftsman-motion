# S09·S12 의 빈 6번 칸에 「싸이펀 물 받기 — 앉은 자세」 추가 (사용자 요청 2026-11-25)
import json, pathlib
HERE = pathlib.Path(r"D:\DB\3_book\env-craftsman\lab2d")
OLD = "6. (leave this cell empty: plain magenta)"
POSE = ("sitting on a low lab stool beside a white siphon water container on a stand, side view facing right, "
        "leaning slightly forward, the left hand holding the end of a rubber hose down into a glass BOD bottle "
        "standing in a round basin on the bench, the right hand steadying the bottle, eyes on the bottle mouth")
def cell(person_desc, coat):
    return ("6. Full-body game character sprite, slightly chibi proportions (head about 1/5 of body height, larger than a tiny chibi "
            f"so hands and tools read clearly), {person_desc}, {coat}, {POSE}, 3/4 top-down game perspective, centered, whole body visible.")
COAT = ("wearing a plain white lab coat with no name tag and no logo over a white shirt and dark tie, closed front, sleeves to the wrists, "
        "dark pants, closed shoes, a blank square bib number card pinned on the chest (no number on it)")
PEOPLE = {"S09": ("a 20-year-old male exam candidate, tall and slim, short black hair, calm focused expression", "M_C_실_앉아채수"),
          "S12": ("a 20-year-old female exam candidate, medium height, black hair tied back in a low ponytail, calm focused expression", "F_C_실_앉아채수")}
S = json.loads((HERE / "sheets.json").read_text(encoding="utf-8"))
O = json.loads((HERE / "_oneline.json").read_text(encoding="utf-8"))
for s in S:
    if s["id"] in PEOPLE:
        desc, name = PEOPLE[s["id"]]
        new = cell(desc, COAT)
        assert OLD in s["prompt"] and OLD in O[s["id"]], s["id"]
        s["prompt"] = s["prompt"].replace(OLD, new)
        O[s["id"]] = O[s["id"]].replace(OLD, new)
        s["items"][5] = name
        print(s["id"], "→", name)
(HERE / "sheets.json").write_text(json.dumps(S, ensure_ascii=False, indent=1), encoding="utf-8")
(HERE / "_oneline.json").write_text(json.dumps(O, ensure_ascii=False, indent=1), encoding="utf-8")
