# 更新履歴

## 1.0.1 - 2026-12-13

- Zenodo に登録するための再リリース（データの変更なし。1.0.0 は Zenodo 連携の前に作られたため DOI がない）

## 1.0.0 - 2026-12-13

- 災害復興GISデータアーカイブの形式で公開（石川県の工程表の2026年10月31日時点の情報）
- ArcGIS Online で作成・更新してきたデータを移行。列名を英語に統一し、日本語の説明は metadata.yml に記載
- 地区の位置（publichousing.geojson）、地区一覧（publichousing.csv）、市町別集計（municipality-summary.csv）の3ファイル構成に
- 旧データの GlobalID・作成者・編集日時（ArcGIS の内部項目）は除き、FID を地区ID（PH001 など）に使用。和暦の更新時点は as_of（YYYY-MM-DD）に
- ダッシュボード（地図・地区一覧・市町別集計）を追加
- 備考の重複した語句（PH002）を修正
