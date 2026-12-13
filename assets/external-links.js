// 外部サイトへのリンクを別タブで開く（災害復興GISデータアーカイブ共通）
// - masumura-lab.jp（サブドメインを含む）と、このページと同じホストへのリンクは同じタブのまま
// - データから作る表や地図のポップアップなど、後から作られるリンクにも同じ設定を付ける
// 新しいダッシュボードでは、このファイルを assets/ に置き、index.html で読み込む。
(function () {
  var SAME_TAB = /(^|\.)masumura-lab\.jp$/i;

  function isExternal(a) {
    var u;
    try { u = new URL(a.getAttribute("href"), location.href); } catch (e) { return false; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    return u.host !== location.host && !SAME_TAB.test(u.hostname);
  }

  function mark(a) {
    if (!a || a.hasAttribute("target") || !isExternal(a)) return;
    a.setAttribute("target", "_blank");
    var rel = (a.getAttribute("rel") || "").split(/\s+/).filter(Boolean);
    if (rel.indexOf("noopener") < 0) rel.push("noopener");
    a.setAttribute("rel", rel.join(" "));
  }

  function markAll() {
    Array.prototype.forEach.call(document.querySelectorAll("a[href]"), mark);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markAll);
  } else {
    markAll();
  }
  // 後から追加されたリンク（データから作る表・ポップアップなど）にも設定する
  if (window.MutationObserver) {
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        Array.prototype.forEach.call(r.addedNodes, function (n) {
          if (n.nodeType !== 1) return;
          if (n.matches("a[href]")) mark(n);
          Array.prototype.forEach.call(n.querySelectorAll("a[href]"), mark);
        });
      });
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  // 念のため、クリックの直前にも設定する
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    mark(a);
  }, true);
})();
