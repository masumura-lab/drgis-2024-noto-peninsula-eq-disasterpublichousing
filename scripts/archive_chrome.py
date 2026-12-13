"""さくら配信用に、ダッシュボードをアーカイブサイトの1ページにする。

使い方: python scripts/archive_chrome.py out/index.html [サイトのURL]

サイトのURLを渡すと、サイトの dashboards.html を読み、
- ヘッダー（#quarto-header）とフッター（footer.footer）をそのまま写す
- サイトの Bootstrap/Quarto の CSS とナビ・検索の JS を読み込む
ので、見た目（フォント・ヘッダー）と動き（スマートフォンのメニュー・サイト内検索）がサイトと一致する。
サイトを読めないときは、簡易のヘッダー・フッター（assets/archive-chrome.css）を付ける。

ダッシュボードは <サイト>/dashboards/<名前>/ に置くので、サイトへのリンクは ../../ からの相対パスにする
（試験版 /dr_gis_test/ と本番 /dr_gis/ のどちらでもそのまま動く）。
"""
import re
import sys
import urllib.request
from html import escape

import os
SITE = os.environ.get("ARCHIVE_SITE_BASE", "../../")  # 試験用に上書きできる
CURRENT = "dashboards.html"
# サイトを読めないときの簡易ナビ
NAV_LEFT = [
    ("about.html", "このサイトについて"),
    ("dashboards.html", "ダッシュボード"),
    ("datasets/index.html", "データ"),
    ("links/index.html", "他機関のデータ"),
    ("maps.html", "地図"),
]
NAV_RIGHT = [("terms.html", "利用条件"), ("en/index.html", "English")]

# サイトの <head> から写すもの（quarto.js などページ本文向けのものは写さない）
HEAD_KEEP = (
    "quarto-nav/", "headroom", "clipboard", "quarto-search/", "bootstrap/",
    'name="quarto:offset"', 'rel="icon"',
)


def fetch(site_url):
    try:
        with urllib.request.urlopen(site_url.rstrip("/") + "/dashboards.html", timeout=30) as r:
            return r.read().decode("utf-8")
    except Exception as e:  # noqa: BLE001
        print(f"::warning::サイトを読み取れませんでした（{e}）。簡易のヘッダーを使います。")
        return None


def relink(html):
    """サイトのページ（サイト直下）からの相対パスを、dashboards/<名前>/ からのパスに直す。"""
    html = re.sub(r'(href|src|content)="\./', rf'\1="{SITE}', html)
    html = re.sub(r'(href|src)="(?!https?:|#|/|\.\./|mailto:)', rf'\1="{SITE}', html)
    return html


def from_site(page):
    head = re.search(r"<head>(.*?)</head>", page, re.S)
    header = re.search(r'<header id="quarto-header".*?</header>', page, re.S)
    footer = re.search(r'<footer class="footer">.*?</footer>', page, re.S)
    body = re.search(r'<body class="([^"]*)"', page)
    if not (head and header and footer):
        print("::warning::サイトのヘッダー・フッターが見つかりませんでした。簡易のヘッダーを使います。")
        return None
    keep = []
    for tag in re.findall(r"<(?:script|link|meta)\b[^>]*>(?:</script>)?", head.group(1)):
        if any(k in tag for k in HEAD_KEEP) and 'type="module"' not in tag:
            keep.append(relink(tag))
    opts = re.search(r'<script id="quarto-search-options".*?</script>', head.group(1), re.S)
    if opts:
        keep.append(opts.group(0))
    return {
        "head": "\n".join(keep) + "\n",
        "header": relink(header.group(0)) + "\n",
        "footer": relink(footer.group(0)) + "\n",
        "body_class": (body.group(1) if body else "nav-fixed") + " in-site",
    }


def nav_items(items):
    out = []
    for href, label in items:
        cur = ' aria-current="page"' if href == CURRENT else ""
        out.append(f'<li><a href="{SITE}{href}"{cur}>{escape(label)}</a></li>')
    return "".join(out)


def fallback():
    return {
        "head": f'<link rel="icon" type="image/png" href="{SITE}images/favicon.png">\n'
        '<link rel="stylesheet" href="assets/archive-chrome.css?v=3">\n',
        "header": f"""<header class="archive-header" id="archive-header">
    <div class="bar">
      <a class="archive-brand" href="{SITE}index.html">災害復興GISデータアーカイブ</a>
      <button class="archive-toggle" type="button" aria-controls="archive-nav" aria-expanded="false" onclick="var h=document.getElementById('archive-header');var o=h.classList.toggle('open');this.setAttribute('aria-expanded',o)">メニュー</button>
      <nav class="archive-nav" id="archive-nav" aria-label="ウェブサイト">
        <ul>{nav_items(NAV_LEFT)}</ul>
        <ul class="end">{nav_items(NAV_RIGHT)}</ul>
      </nav>
    </div>
  </header>
""",
        "footer": f"""<footer class="archive-footer">
    <div class="bar">
      <p>© 災害復興GISデータアーカイブ</p>
      <p><a href="{SITE}terms.html">利用条件</a></p>
    </div>
  </footer>
""",
        "body_class": "in-archive",
    }


def main(path, site_url=None):
    page = fetch(site_url) if site_url else None
    parts = (from_site(page) if page else None) or fallback()
    print("ヘッダー:", "サイトから写す" if "in-site" in parts["body_class"] else "簡易版")

    html = open(path, encoding="utf-8").read()
    # サイト内リンク（試験版の絶対URL）を相対パスに
    html = re.sub(r"https://masumura-lab\.jp/dr_gis(?:_test)?/", SITE, html)
    # 自前フッターの「アーカイブのトップ」リンクはヘッダーと重なるので外す
    html = html.replace(f'<a href="{SITE}">災害復興GISデータアーカイブ</a>', "")
    # サイトの CSS の後にダッシュボードの CSS が効くよう、サイトの分は先頭に入れる
    html = re.sub(r"(<meta name=\"viewport\"[^>]*>\n)", lambda m: m.group(1) + parts["head"], html, count=1)
    if "in-site" in parts["body_class"]:
        # サイトの CSS のうえで、ダッシュボード側の調整（assets/archive-chrome.css）を最後に効かせる
        html = re.sub(r'(<link rel="stylesheet" href="assets/site\.css[^>]*>\n)',
                      lambda m: m.group(1) + '  <link rel="stylesheet" href="assets/archive-chrome.css?v=3">\n', html, count=1)
    html = re.sub(r"<body([^>]*)>", lambda m: f'<body{m.group(1)} class="{parts["body_class"]}">', html, count=1)
    if "in-site" in parts["body_class"]:
        parts["header"] = '<div id="quarto-search-results"></div>\n' + parts["header"]
    html = html.replace('<main id="main">', parts["header"] + '  <main id="main">', 1)
    html = html.replace("</body>", parts["footer"] + "</body>", 1)
    for needle in ("</header>", "</footer>", "favicon"):
        if needle not in html:
            sys.exit(f"{needle} を挿入できませんでした")
    open(path, "w", encoding="utf-8").write(html)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
