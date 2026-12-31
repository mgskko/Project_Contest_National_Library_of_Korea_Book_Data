"""영상에 쓰는 지표를 원본 xlsx와 books.js에서 뽑아 data.json으로 저장한다. (약 1분)"""
import json
import re
import sys
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE.parent))
from build_data import ID, load  # noqa: E402

REGION = dict(ulk="서울", ggk="경기", ick="인천", gak="강원", hbk="충북", hck="충남", sjk="세종", tjk="대전", jbk="전북",
              jnk="전남", kjk="광주", gbk="경북", tgk="대구", gnk="경남", bnk="부산", usk="울산", jjk="제주")
MAX_PAGES = 3000  # 이보다 큰 값은 잘못 적힌 것으로 본다(8종)
SHEET_MM = 0.1    # 종이 한 장의 두께를 이렇게 가정한다

COLS = [ID, "제목", "권차", "저자", "개별 ISBN", "분야"]
book = load("book", COLS + ["발행지코드", "발행지역", "수량"])
alt = load("Replacement", COLS + ["발행년", "접근정보"])

# build_data.py와 같은 방법으로 같은 해 대체자료가 있는 책을 찾는다
by_isbn, by_title = {}, {}
for i, k, t, v, n in zip(book[ID], book["isbn"], book["t"], book["v"], book["n"]):
    if k:
        by_isbn.setdefault(k, set()).add(i)
    by_title.setdefault((t, v), []).append((n, i))
on = set()
for r in alt[alt["발행년"].str.extract(r"^\D*(\d{4})")[0] == "2022"].itertuples():
    on |= by_isbn.get(r.isbn, set()) if r.isbn else set()
    if len(r.t) > 1:
        on |= {i for n, i in by_title.get((r.t, r.v), []) if n & r.n}

b = book.drop_duplicates(ID).copy()
b["on"] = b[ID].isin(on)
b["r"] = b["발행지코드"].fillna("").str.strip(" []").str.lower().map(REGION)
paju = b[b["발행지역"].fillna("").str.replace(r"[^가-힣]", "", regex=True).str.startswith("파주")]
pages = pd.to_numeric(b["수량"].fillna("").str.extract(r"(\d+)\s*p")[0])
pages = pages[(pages > 0) & (pages <= MAX_PAGES)]
maker = alt["접근정보"].str.replace("제작:", "").str.strip().value_counts()
meta = json.loads(re.search(r"window\.META=(\{.*?\});\n", (HERE.parent / "books.js").read_text(encoding="utf-8"))[1])
assert [len(b), int(b["on"].sum())] == meta["total"]  # 웹페이지와 같은 결과인지 확인

out = {
    "total": meta["total"], "fields": meta["fields"], "alt_total": meta["alt_total"],
    "alt_year": meta["alt_orig_year"], "alt_format": meta["alt_format"],
    "region": {k: [int(len(g)), int(g["on"].sum())] for k, g in b.groupby("r")},
    "paju": [int(len(paju)), int(paju["on"].sum())],
    "pages": int(pages.sum()), "pages_n": int(len(pages)),
    "stack_m": round(sum((int(p) + 1) // 2 for p in pages) * SHEET_MM / 1000),
    "maker": [[k, int(v)] for k, v in maker.items()],
}
(HERE / "data.json").write_text(json.dumps(out, ensure_ascii=False), encoding="utf-8")
print({k: v for k, v in out.items() if k not in ("fields", "alt_year", "maker")})
