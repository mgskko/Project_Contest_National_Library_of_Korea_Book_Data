"""영상에만 쓰는 지표를 원본 xlsx에서 뽑아 data.js로 저장한다."""
import json
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
REGION = dict(ulk="서울", ggk="경기", ick="인천", gak="강원", hbk="충북", hck="충남", sjk="세종", tjk="대전", jbk="전북",
              jnk="전남", kjk="광주", gbk="경북", tgk="대구", gnk="경남", bnk="부산", usk="울산", jjk="제주")
b = pd.read_excel(ROOT / "biblio_data_book.xlsx", dtype=str, usecols=["출처기관제어번호", "발행지코드", "수량"])
b = b.drop_duplicates("출처기관제어번호")
code = b["발행지코드"].fillna("").str.strip(" []").str.lower().map(REGION)
pages = pd.to_numeric(b["수량"].fillna("").str.extract(r"(\d+)\s*p")[0])
print("쪽수 상위", pages.nlargest(8).tolist(), "3000쪽 초과", int((pages > 3000).sum()))
pages = pages[(pages > 0) & (pages <= 3000)]  # 잘못 적힌 값을 뺀다
r = pd.read_excel(ROOT / "biblio_data_Replacement.xlsx", dtype=str, usecols=["접근정보"])
maker = r["접근정보"].str.replace("제작:", "").str.strip().value_counts()
out = {"region": code.value_counts().to_dict(), "pages": int(pages.sum()), "pages_n": int(len(pages)),
       "years100": round(pages.sum() / 100 / 365.25), "maker": [[k, int(v)] for k, v in maker.items()]}
(HERE / "data.js").write_text("window.FILM=" + json.dumps(out, ensure_ascii=False) + ";\n", encoding="utf-8")
print(json.dumps(out, ensure_ascii=False))
