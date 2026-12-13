# 令和6年能登半島地震の災害公営住宅の整備状況

[災害復興GISデータアーカイブ](https://masumura-lab.jp/dr_gis/) のデータセットです。令和6年能登半島地震の被災者のために石川県内の市町が整備する災害公営住宅（復興公営住宅）を、**9市町97地区・計画2,994戸**（完成3地区、施工中15地区）収録しています（石川県の工程表の2026年10月31日時点の情報）。

- 最新版のダウンロード：[Releases](../../releases/latest)
- ダッシュボード（地図・一覧）：https://masumura-lab.jp/dr_gis/dashboards/2024noto-publichousing/
- ライセンス：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja)
- 引用：このリポジトリの「Cite this repository」を使ってください
- 列の説明：[metadata.yml](metadata.yml)

## ファイル

| ファイル | 内容 |
| --- | --- |
| [data/publichousing.geojson](data/publichousing.geojson) | 地区の位置。97地区のポイント（JGD2011）。属性は地区名・計画戸数・建て方・進捗状況・見込み時期などに絞り、構造・事業主体・備考などは `housing_id` で地区一覧と結合して得る |
| [data/publichousing.csv](data/publichousing.csv) | 地区一覧97行。事業主体・計画戸数・建て方・構造・進捗状況・工事完了と入居開始の見込み・備考と緯度経度。データの原本（地図エディタで編集する表） |
| [data/municipality-summary.csv](data/municipality-summary.csv) | 市町別の地区数・計画戸数（進捗状況別）と合計 |
| [index.html](index.html)・[assets/](assets/) | ダッシュボード（地図・地区一覧・市町別集計）。main への push で災害復興GISデータアーカイブのサーバへ転送される（`.github/workflows/dashboard.yml`、転送先は変数 `DASHBOARD_DEPLOY_DIR`） |

## 更新のしかた

`data/publichousing.csv` が原本です。[地図エディタ（drgis-editor）](https://masumura-lab.github.io/drgis-editor/?repo=drgis-2024-noto-peninsula-eq-disasterpublichousing)で行や位置を直して PR を作ると、GeoJSON と市町別集計は PR 上の Actions（`scripts/derive.py`）が作り直します。手元で直した場合は `python scripts/derive.py` を実行してください。新しい時点の工程表を反映したら、`as_of` と metadata.yml の `version`・`release_date`、CHANGELOG を更新します。

<!-- drgis:metadata:start -->
<!-- この範囲は metadata.yml から自動生成されます。直接編集せず、metadata.yml を直して `drgis.py meta` を実行してください。 -->

## データの概要

令和6年能登半島地震で住まいを失った被災者のために石川県内の市町が整備する災害公営住宅（復興公営住宅）について、石川県が公表する市町ごとの「復興公営住宅の整備に係る目標（工程表）」と市町の資料をもとに、整備予定地区の位置・計画戸数・建て方・構造・進捗状況・工事完了と入居開始の見込みを整理したGISデータです。

9市町の97地区・計画2,994戸を収録しています（工程表の2026年10月31日時点の情報。完成3地区、施工中15地区）。

地区の位置、地区一覧、市町別集計の3つで構成します。これまでオンラインマップでの表示のみ行ってきたデータを、アーカイブの形式で初めて公開するものです。

| 項目 | 内容 |
|---|---|
| 対象災害 | 令和6年能登半島地震（2024年） |
| 対象地域 | 七尾市、輪島市、珠洲市、羽咋市、志賀町、中能登町、穴水町、能登町、内灘町 |
| 対象時期 | 2024- |
| 座標系（正本・GeoPackage） | EPSG:6668（GeoJSON は EPSG:4326） |
| 版 | 1.0.1 |
| 作成者 | 益邑明伸（工学院大学）、前山倫子 |
| ライセンス | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) |
| DOI | [10.5281/zenodo.25141438](https://doi.org/10.5281/zenodo.25141438) |

### ファイル

| ファイル | 内容 | ジオメトリ |
|---|---|---|
| `drgis-2024-noto-peninsula-eq-disasterpublichousing.gpkg` のレイヤー `publichousing_points` / `drgis-2024-noto-peninsula-eq-disasterpublichousing_publichousing_points.geojson` | 地区の位置 | Point |
| `drgis-2024-noto-peninsula-eq-disasterpublichousing.gpkg` のテーブル `publichousing` / `drgis-2024-noto-peninsula-eq-disasterpublichousing_publichousing.csv` | 地区一覧 | 表（CSV） |
| `drgis-2024-noto-peninsula-eq-disasterpublichousing.gpkg` のテーブル `municipality_summary` / `drgis-2024-noto-peninsula-eq-disasterpublichousing_municipality_summary.csv` | 市町別集計 | 表（CSV） |

## 元のデータ（出典資料）

- 石川県「復興公営住宅の整備に係る目標（工程表）」（市町ごと。2026年10月31日時点） https://www.pref.ishikawa.lg.jp/kenju/documents/01wajima_koutei.pdf
- 各市町のウェブサイトの災害公営住宅（復興公営住宅）に関するページ・入居者の公募ページ（地区一覧の municipality_url・note に記載）

## データ作成方法

- 石川県の「復興公営住宅の整備に係る目標（工程表）」に掲載された整備予定地区を、1地区1点としてGISデータ化した。

- 位置は、工程表の地区名・市町の資料・公募ページなどから敷地を推定した。敷地を特定できない地区は、地区内のおよその位置に置き、location_accuracy に「詳細な位置不明」と記した。

- 2025年5月にArcGIS Onlineで作成し、工程表の更新に合わせて更新した（2026年10月31日時点の工程表まで反映）。これまではオンラインマップでの表示のみで、データとしては提供していなかった。

- アーカイブへの移行時に、列名を英語にそろえ、ArcGIS の内部項目（GlobalID・作成者・編集日時など）を除き、旧データの FID を地区ID（PH001 など）に使った（欠番は旧データの時点で削除済みの地区）。

- データの作成・更新は作成者（益邑明伸・前山倫子）が行った。アーカイブ形式への移行には Claude（Anthropic）を使用し、作成者が確認した。

### 精度・利用上の注意

- 点・緯度経度は整備予定地区の代表点であり、敷地の範囲や建物の位置を示すものではない。location_accuracy が「詳細な位置不明」の11地区は、地区内のおよその位置である。

- 計画戸数・建て方・構造・進捗状況・見込み時期は、工程表の時点の計画であり、今後変わりうる。

- 進捗状況（status）が空欄の地区は、工程表に進捗の記載がない地区（31地区）。

- 工事完了見込み・入居開始見込みは工程表の表記（和暦。R9年度 = 2027年度）のまま収録した。

- 事業主体（developer）は確認中の項目で、空欄の地区（54地区）がある。七尾市の「事業者」は工程表の表記による。

- 石川県の工程表の2026年10月31日時点の情報まで反映している。

## 属性の定義

### 表「地区一覧」（`publichousing`）の列

1行が1地区

行を一意に識別する列：`housing_id`

| 列名 | 型 | 説明 |
|---|---|---|
| `housing_id` | 文字列 | 地区ID（PH＋旧データのFID）。publichousing.geojson（地区の位置）と結合できる |
| `event` | 文字列 | 災害コード（アーカイブ共通。2024-noto-peninsula-eq） |
| `disaster_name` | 文字列 | 災害名 |
| `prefecture` | 文字列 | 都道府県 |
| `municipality` | 文字列 | 所在地の市町 |
| `plan_no` | 整数 | 工程表での市町内の地区番号 |
| `district` | 文字列 | 地区名（工程表の表記） |
| `estate_name` | 文字列 | 団地名（市町の資料等で確認できたもの） |
| `developer` | 文字列 | 事業主体（市町 / 事業者。確認中の項目で、空欄の地区がある） |
| `planned_units` | 整数 | 計画戸数（単位：戸） |
| `building_type` | 文字列 | 建て方（共同住宅 / 長屋 / ２戸１長屋 / 戸建て / 木造転用 / 未定。工程表の表記） |
| `structure` | 文字列 | 構造・階数（例 木造平屋、S造3階。工程表の表記） |
| `status` | 文字列 | 進捗状況（完成 / 施工中 / 設計完了 / 実施設計中 / 基本・実施設計中。空欄は工程表に記載なし） |
| `completion_expected` | 文字列 | 工事完了見込み（工程表の表記。和暦。（予定）の付かないものは完了または確定した時期） |
| `move_in_expected` | 文字列 | 入居開始見込み（工程表の表記。和暦） |
| `location_accuracy` | 文字列 | 位置の精度（敷地を特定できない地区は「詳細な位置不明」、特定できた地区は空欄） |
| `note` | 文字列 | 備考（立地の補足、入居者の公募ページのURLなど） |
| `lat` | 数値 | 緯度（JGD2011、十進度） |
| `lon` | 数値 | 経度（JGD2011、十進度） |
| `as_of` | 日付 | 出典（工程表）の情報の時点 |
| `source_url` | URL | 出典（石川県の工程表のPDF） |
| `municipality_url` | URL | 市町の災害公営住宅に関するウェブページ |
| `map_url` | URL | 地理院地図で位置を表示するURL |

### 表「市町別集計」（`municipality_summary`）の列

行を一意に識別する列：`municipality`

| 列名 | 型 | 説明 |
|---|---|---|
| `municipality` | 文字列 | 市町または合計 |
| `row_type` | 文字列 | 行の種類（municipality / total） |
| `districts` | 整数 | 地区数 |
| `planned_units` | 整数 | 計画戸数（単位：戸） |
| `districts_completed` | 整数 | 地区数（完成） |
| `units_completed` | 整数 | 計画戸数（完成）（単位：戸） |
| `districts_under_construction` | 整数 | 地区数（施工中） |
| `units_under_construction` | 整数 | 計画戸数（施工中）（単位：戸） |
| `districts_design` | 整数 | 地区数（設計中・設計完了。基本・実施設計中 / 実施設計中 / 設計完了） |
| `units_design` | 整数 | 計画戸数（設計中・設計完了）（単位：戸） |
| `districts_no_status` | 整数 | 地区数（進捗状況の記載なし） |
| `units_no_status` | 整数 | 計画戸数（進捗状況の記載なし）（単位：戸） |
| `as_of` | 日付 | 出典（工程表）の情報の時点 |

### 地区の位置（`publichousing_points`）の属性

| 列名 | 型 | 説明 |
|---|---|---|
| `housing_id` | 文字列 | 地区ID（PH＋旧データのFID。地区一覧の housing_id と結合できる） |
| `district` | 文字列 | 地区名（工程表の表記） |
| `estate_name` | 文字列 | 団地名（市町の資料等で確認できたもの） |
| `municipality` | 文字列 | 所在地の市町 |
| `plan_no` | 整数 | 工程表での市町内の地区番号 |
| `planned_units` | 整数 | 計画戸数（単位：戸） |
| `building_type` | 文字列 | 建て方（共同住宅 / 長屋 / 戸建て / 木造転用 など。工程表の表記） |
| `status` | 文字列 | 進捗状況（完成 / 施工中 / 設計完了 / 実施設計中 / 基本・実施設計中。空欄は工程表に記載なし） |
| `completion_expected` | 文字列 | 工事完了見込み（工程表の表記。和暦） |
| `move_in_expected` | 文字列 | 入居開始見込み（工程表の表記。和暦） |
| `location_accuracy` | 文字列 | 位置の精度（敷地を特定できない地区は「詳細な位置不明」、特定できた地区は空欄） |
| `event` | 文字列 | 災害コード（アーカイブ共通。2024-noto-peninsula-eq） |
| `disaster_name` | 文字列 | 災害名 |
| `prefecture` | 文字列 | 都道府県 |
| `as_of` | 日付 | 出典（工程表）の情報の時点 |
| `map_url` | URL | 地理院地図で位置を表示するURL |

## 関連情報

- 地図：[令和6年能登半島地震 災害公営住宅（ダッシュボード）](https://masumura-lab.jp/dr_gis/dashboards/2024noto-publichousing/)

## 引用

出典として「災害復興GISデータアーカイブ」と記載してください。論文等では CITATION.cff（GitHub の「Cite this repository」）または DOI を使ってください。

<!-- drgis:metadata:end -->
