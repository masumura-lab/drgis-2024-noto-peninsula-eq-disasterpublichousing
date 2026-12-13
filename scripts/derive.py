#!/usr/bin/env python3
"""地区一覧（data/publichousing.csv）から、派生ファイルを作り直す。

地図エディタ（drgis-editor）などで CSV を直したときに、PR 上の Actions（drgis-workflows）が実行する。
手元では `python scripts/derive.py` で実行できる（`--check` は一致の確認だけ）。標準ライブラリのみ。

- data/publichousing.csv の map_url：lat / lon から作り直す（位置を動かしたときに追従させる）
- data/publichousing.geojson：1地区1点。属性は PROPS の列（CSV と同じ値）
- data/municipality-summary.csv：市町別の地区数・計画戸数（進捗状況別）と合計
"""
from __future__ import annotations

import csv
import io
import json
import sys
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CSV_PATH = ROOT / "data" / "publichousing.csv"
GEOJSON_PATH = ROOT / "data" / "publichousing.geojson"
SUMMARY_PATH = ROOT / "data" / "municipality-summary.csv"

LAYER_NAME = "publichousing_points"
PROPS = ["housing_id", "district", "estate_name", "municipality", "plan_no", "planned_units",
         "building_type", "status", "completion_expected", "move_in_expected", "location_accuracy",
         "event", "disaster_name", "prefecture", "as_of", "map_url"]
INT_PROPS = {"plan_no", "planned_units"}
# 進捗状況の区分（集計の列）。空欄は「記載なし」
STATUS_GROUPS = OrderedDict([
    ("completed", ["完成"]),
    ("under_construction", ["施工中"]),
    ("design", ["基本・実施設計中", "実施設計中", "設計完了"]),
    ("no_status", [""]),
])
# 市町の並び（ここにない市町は後ろに五十音順）
MUNI_ORDER = ["七尾市", "輪島市", "珠洲市", "羽咋市", "志賀町", "宝達志水町", "中能登町", "穴水町",
              "能登町", "内灘町", "かほく市", "津幡町", "金沢市"]


def num(s: str):
    v = float(s)
    return int(v) if v.is_integer() and "." not in s else v


def to_csv(header: list[str], rows: list[list]) -> str:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(header)
    w.writerows(rows)
    return buf.getvalue()


def map_url(r: dict) -> str:
    if not (r["lat"] and r["lon"]):
        return ""
    return f"https://maps.gsi.go.jp/#17/{float(r['lat']):.6f}/{float(r['lon']):.6f}/"


def build_csv(header: list[str], rows: list[dict]) -> str:
    for r in rows:
        r["map_url"] = map_url(r)
    return to_csv(header, [[r[h] for h in header] for r in rows])


def prop(r: dict, p: str):
    v = r[p]
    if v == "":
        return None
    return int(v) if p in INT_PROPS else v


def build_geojson(rows: list[dict]) -> str:
    features = [OrderedDict(
        type="Feature",
        properties=OrderedDict((p, prop(r, p)) for p in PROPS),
        geometry={"type": "Point", "coordinates": [num(r["lon"]), num(r["lat"])]},
    ) for r in rows]
    gj = OrderedDict(type="FeatureCollection", name=LAYER_NAME,
                     crs={"type": "name", "properties": {"name": "urn:ogc:def:crs:EPSG::6668"}},
                     features=features)
    return json.dumps(gj, ensure_ascii=False, indent=1) + "\n"


def build_summary(rows: list[dict]) -> str:
    known = {s for v in STATUS_GROUPS.values() for s in v}
    unknown = sorted({r["status"] for r in rows} - known)
    if unknown:
        raise SystemExit(f"::error::進捗状況（status）に未定義の値があります: {unknown}。"
                         "scripts/derive.py の STATUS_GROUPS と metadata.yml の説明に追加してください")
    munis = sorted({r["municipality"] for r in rows},
                   key=lambda m: (MUNI_ORDER.index(m) if m in MUNI_ORDER else 99, m))
    as_of = max(r["as_of"] for r in rows)

    def units(rs):
        return sum(int(r["planned_units"]) for r in rs if r["planned_units"])

    def agg(name, rtype, rs):
        out = [name, rtype, len(rs), units(rs)]
        for vals in STATUS_GROUPS.values():
            sub = [r for r in rs if r["status"] in vals]
            out += [len(sub), units(sub)]
        return out + [as_of]

    header = ["municipality", "row_type", "districts", "planned_units"]
    for g in STATUS_GROUPS:
        header += [f"districts_{g}", f"units_{g}"]
    header.append("as_of")
    out = [agg(m, "municipality", [r for r in rows if r["municipality"] == m]) for m in munis]
    out.append(agg("合計", "total", rows))
    return to_csv(header, out)


def main() -> int:
    check = "--check" in sys.argv
    with open(CSV_PATH, encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        header = list(reader.fieldnames or [])
        rows = list(reader)
    outputs = [
        (CSV_PATH, build_csv(header, rows)),
        (GEOJSON_PATH, build_geojson(rows)),
        (SUMMARY_PATH, build_summary(rows)),
    ]
    stale = 0
    for path, text in outputs:
        rel = path.relative_to(ROOT)
        current = path.read_text(encoding="utf-8") if path.exists() else None
        if current == text:
            print(f"{rel} は最新です")
        elif check:
            what = "map_url が lat / lon" if path == CSV_PATH else f"{rel} が {CSV_PATH.relative_to(ROOT)}"
            print(f"::error::{what} と一致しません。`python scripts/derive.py` を実行してください")
            stale += 1
        else:
            path.write_text(text, encoding="utf-8")
            print(f"wrote {rel}")
    return 1 if stale else 0


if __name__ == "__main__":
    sys.exit(main())
