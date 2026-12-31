"""국가서지 '일반도서'와 '장애인대체자료'를 책 단위로 연결해 화면용 데이터(books.js)를 만든다.

사용법: python raised_books/build_data.py   (pandas, openpyxl 필요 / 약 1분)
"""
import json
import re
import unicodedata
from pathlib import Path

import pandas as pd

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
ID = "출처기관제어번호"
FORMAT_BIT = {"text": 1, "spoken word": 2, "tactile text": 4, "tactile notated music": 4}
AUDIENCE = ["일반", "전문", "아동청소년", "성인", "알수없음"]


def load(name, cols):
    d = pd.read_excel(ROOT / f"biblio_data_{name}.xlsx", dtype=str, usecols=cols)
    d["isbn"] = d["개별 ISBN"].fillna("").str.replace(r"[^0-9X]", "", regex=True)
    d["분야"] = d["분야"].fillna("").str.strip().replace("", "분야 없음")
    d["t"] = d["제목"].map(norm_title)
    d["v"] = d["권차"].map(norm_volume)
    d["n"] = d["저자"].map(names)
    return d


def norm_title(s):
    s = unicodedata.normalize("NFKC", s if isinstance(s, str) else "").lower()
    return re.sub(r"[\W_]", "", re.sub(r"\([^)]*\)|\[[^\]]*\]", "", s))


def norm_volume(s):
    if not isinstance(s, str):
        return ""
    if m := re.search(r"\d+", s):
        return str(int(m[0]))
    m = re.search("[상중하]", s)
    return m[0] if m else ""


ROLE = r"지은이|저자|글쓴이|옮긴이|지음|옮김|엮음|그림|원작|역자|글|저|역"


def names(s):
    s = re.sub(r"\([A-Z]+\w+\)", "", s if isinstance(s, str) else "")
    return {x for x in re.split(r"[;:,·\s]+", re.sub(ROLE, " ", s).lower()) if len(x) > 1}


def main():
    base = [ID, "제목", "권차", "저자", "개별 ISBN", "분야"]
    book = load("book", base + ["매체유형", "이용대상"])
    alt = load("Replacement", base + ["발행년", "내용유형", "접근정보"])
    alt["orig"] = pd.to_numeric(alt["발행년"].str.extract(r"^\D*(\d{4})")[0])
    alt.loc[alt["orig"] == 4352, "orig"] = 2019  # 단기 표기

    by_isbn, by_title = {}, {}
    for i, k, t, v, n in zip(book[ID], book["isbn"], book["t"], book["v"], book["n"]):
        if k:
            by_isbn.setdefault(k, set()).add(i)
        by_title.setdefault((t, v), []).append((n, i))

    # 원본이 2022년에 나온 대체자료만 2022년 도서와 연결: 1) ISBN  2) 제목+권차+저자
    y22 = alt[alt["orig"] == 2022]
    fmt, known, found, right, linked = {}, 0, 0, 0, 0
    for r in y22.itertuples():
        a = by_isbn.get(r.isbn, set()) if r.isbn else set()
        b = {i for n, i in by_title.get((r.t, r.v), []) if n & r.n} if len(r.t) > 1 else set()
        if a:  # ISBN으로 정답을 아는 건으로 2)의 정확도를 잰다
            known += 1
            found += bool(b)
            right += bool(a & b)
        linked += bool(a | b)
        for i in a | b:
            fmt[i] = fmt.get(i, 0) | FORMAT_BIT[r.내용유형]

    # 참고값: 원본이 더 오래된 대체자료(재출간 도서의 옛 판본)까지 연결하면 몇 종이 되는가
    wide = set(fmt)
    for r in alt.itertuples():
        wide |= by_isbn.get(r.isbn, set()) if r.isbn else set()
        if len(r.t) > 1:
            wide |= {i for n, i in by_title.get((r.t, r.v), []) if n & r.n}

    u = book.drop_duplicates(ID).copy()
    u["fmt"] = u[ID].map(fmt).fillna(0).astype(int)
    u["ebook"] = (u["매체유형"] == "computer").astype(int)
    u["on"] = u["fmt"] > 0
    fields = u["분야"].value_counts().index.tolist()
    u["f"] = u["분야"].map(fields.index)
    u["a"] = u["이용대상"].map(AUDIENCE.index)
    # 분야 안에서의 순서는 의미가 없으므로 고정 시드로 섞는다
    u = u.sample(frac=1, random_state=2022).sort_values("f", kind="stable")

    def clean(s, n):
        s = re.sub(r"\s+", " ", re.sub(r"\([A-Z]+\w+\)", "", s if isinstance(s, str) else "")).strip()
        return s if len(s) <= n else s[: n - 1] + "…"

    rows = []
    for x in u.itertuples():
        title = clean(x.제목, 64) or "제목 없음"
        if isinstance(x.권차, str):
            title += f" {clean(x.권차, 12)}"
        rows.append([title, clean(str(x.저자).split(";")[0], 24) if isinstance(x.저자, str) else "",
                     "" if x.on else x.isbn, x.f, x.a, x.ebook, x.fmt])

    def rate(g):
        return [int(len(g)), int(g["on"].sum())]

    meta = {
        "total": rate(u),
        "paper": rate(u[u.ebook == 0]),
        "ebook": rate(u[u.ebook == 1]),
        "fields": [[f] + rate(u[u["분야"] == f]) for f in fields],
        "audience": [[a] + rate(u[u["이용대상"] == a]) for a in AUDIENCE],
        "alt_total": len(alt),
        "alt_orig_year": {str(int(k)): int(v) for k, v in alt["orig"].value_counts().sort_index().items()},
        "alt_orig_unknown": int(alt["orig"].isna().sum()),
        "alt_format": alt["내용유형"].value_counts().to_dict(),
        "any_edition": len(wide),
        "match": {"alt_2022": len(y22), "linked": linked, "isbn": known,
                  "title_recall": round(found / known, 4), "title_precision": round(right / found, 4)},
    }
    body = ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows)
    body = body.replace("</", "<\\/").replace("\u2028", " ").replace("\u2029", " ")
    (HERE / "books.js").write_text(
        "// build_data.py가 만든 파일. [제목, 저자, ISBN(대체자료 없는 책만), 분야, 이용대상, 전자책, 대체자료 형태(1 전자 2 녹음 4 점자)]\n"
        f"window.META={json.dumps(meta, ensure_ascii=False)};\nwindow.BOOKS=[\n{body}\n];\n", encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    main()
