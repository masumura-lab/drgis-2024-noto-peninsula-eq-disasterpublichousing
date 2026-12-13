"use strict";

const byId = (id) => document.getElementById(id);
const formatNumber = new Intl.NumberFormat("ja-JP");
const formatDate = new Intl.DateTimeFormat("ja-JP", { dateStyle: "long", timeZone: "UTC" });
// 進捗状況の区分（scripts/derive.py の STATUS_GROUPS と同じ）
const GROUPS = [
  ["completed", "完成", ["完成"]],
  ["under_construction", "施工中", ["施工中"]],
  ["design", "設計中・設計完了", ["基本・実施設計中", "実施設計中", "設計完了"]],
  ["no_status", "記載なし", [""]]
];
const groupOf = (row) => GROUPS.find(([, , values]) => values.includes(row.status)) || GROUPS[3];
const STATUS_ORDER = ["完成", "施工中", "設計完了", "実施設計中", "基本・実施設計中"];
const APPROX = "詳細な位置不明";
// 市町の並び（scripts/derive.py の MUNI_ORDER と同じ）
const MUNI_ORDER = ["七尾市", "輪島市", "珠洲市", "羽咋市", "志賀町", "宝達志水町", "中能登町", "穴水町",
  "能登町", "内灘町", "かほく市", "津幡町", "金沢市"];
const muniRank = (name) => (MUNI_ORDER.includes(name) ? MUNI_ORDER.indexOf(name) : 99);

// 備考の中の URL をリンクにする（長い URL で表が崩れないよう「リンク」と表示）
function noteNode(text, className) {
  const node = element("span", null, className);
  for (const part of text.split(/(https:\/\/\S+)/)) {
    if (!part) continue;
    const link = part.startsWith("https://") ? sourceLink(part, "（リンク）") : null;
    node.append(link || document.createTextNode(part));
  }
  return node;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function sourceLink(url, label) {
  if (typeof url !== "string" || !url.startsWith("https://")) return null;
  const link = element("a", label);
  link.href = url;
  return link;
}

function dateText(value) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? formatDate.format(new Date(value)) : "—";
}

function numeral(number, suffix) {
  return number == null ? "—" : formatNumber.format(number) + suffix;
}

function setFigure(id, number, unit) {
  byId(id).replaceChildren(
    document.createTextNode(formatNumber.format(number)),
    element("small", unit)
  );
}

const sum = (rows, key) => rows.reduce((total, row) => total + (row[key] ?? 0), 0);
const isApprox = (row) => row.location_accuracy === APPROX;
const statusText = (row) => row.status || "進捗の記載なし";
const titleOf = (row) => row.district + (row.estate_name ? "（" + row.estate_name + "）" : "");

function renderSummary(rows, municipalities, asOf) {
  setFigure("district-total", rows.length, "地区");
  setFigure("unit-total", sum(rows, "planned_units"), "戸");
  setFigure("done-total", rows.filter((row) => groupOf(row)[0] === "completed").length, "地区");
  byId("as-of").textContent = "石川県の工程表の " + dateText(asOf) + " 時点の情報";
  byId("as-of-note").textContent = "石川県の工程表の " + dateText(asOf) + " 時点の情報までの内容です。";

  const table = [
    ...municipalities.map((name) => [name, rows.filter((row) => row.municipality === name)]),
    ["合計", rows, "total"]
  ];
  byId("summary-rows").replaceChildren(...table.map(([name, list, className]) => {
    const tr = element("tr", null, className);
    const heading = element("th", name);
    heading.scope = "row";
    tr.append(heading,
      element("td", formatNumber.format(list.length), "number"),
      element("td", formatNumber.format(sum(list, "planned_units")), "number"),
      ...GROUPS.map(([key]) => {
        const sub = list.filter((row) => groupOf(row)[0] === key);
        return element("td", sub.length ? sub.length + "（" + formatNumber.format(sum(sub, "planned_units")) + "）" : "—", "number");
      }));
    return tr;
  }));
}

function popupFor(row) {
  const container = element("div");
  container.append(
    element("strong", titleOf(row), "popup-title"),
    element("p", [row.municipality, statusText(row)].join("　")),
    element("p", [numeral(row.planned_units, "戸"), row.building_type, row.structure].filter(Boolean).join("　")),
    element("p", "工事完了 " + (row.completion_expected || "—") + "　入居開始 " + (row.move_in_expected || "—"))
  );
  if (isApprox(row)) container.append(element("p", "※" + APPROX + "（地区内のおよその位置）", "popup-note"));
  if (row.note) container.append(noteNode(row.note, "popup-note"));
  const links = element("p", null, "popup-links");
  for (const [url, label] of [[row.source_url, "工程表"], [row.municipality_url, "市町のページ"], [row.map_url, "地理院地図"]]) {
    const link = sourceLink(url, label);
    if (link) links.append(link, document.createTextNode(" "));
  }
  container.append(links);
  return container;
}

function setUpMap() {
  const container = byId("map");
  if (!window.L) {
    byId("map-error").hidden = false;
    return null;
  }
  container.hidden = false;
  const map = L.map(container, { scrollWheelZoom: false, minZoom: 5, maxZoom: 18 });
  map.setView([37.2, 136.9], 9);
  L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", {
    attribution: '背景地図 <a href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院</a>',
    noWrap: true
  }).addTo(map);
  return { map, layer: L.featureGroup().addTo(map), markers: new Map() };
}

function drawMap(mapState, rows) {
  if (!mapState) return;
  const { map, layer, markers } = mapState;
  layer.clearLayers();
  markers.clear();
  for (const row of rows) {
    if (row.lat == null || row.lon == null) continue;
    const className = ["site-marker", groupOf(row)[0], isApprox(row) ? "approx" : ""].join(" ").trim();
    const icon = L.divIcon({ html: "<span></span>", className, iconSize: [22, 22] });
    const title = titleOf(row) + "（" + statusText(row) + (isApprox(row) ? "・" + APPROX : "") + "）";
    const marker = L.marker([row.lat, row.lon], { icon, title, alt: title })
      .bindPopup(popupFor(row))
      .addTo(layer);
    marker.getElement()?.setAttribute("aria-label", title);
    markers.set(row, marker);
  }
  if (markers.size) map.fitBounds(layer.getBounds(), { padding: [28, 28], maxZoom: 15, animate: false });
}

function districtRow(row, mapState) {
  const tr = element("tr");
  const title = element("th");
  title.scope = "row";
  title.append(element("span", row.municipality, "city-label"), document.createTextNode(row.district));
  title.append(element("span", statusText(row), "type-label " + groupOf(row)[0]));
  if (row.estate_name) title.append(element("span", row.estate_name, "subvalue"));
  if (isApprox(row)) title.append(element("span", APPROX, "subvalue"));
  const type = element("td", row.building_type || "—");
  if (row.structure) type.append(element("span", row.structure, "subvalue"));
  const units = element("td", numeral(row.planned_units, "戸"), "number");
  const completion = element("td", row.completion_expected || "—", "dates");
  const moveIn = element("td", row.move_in_expected || "—", "dates");
  const note = element("td");
  if (row.note) note.append(noteNode(row.note, "subvalue"));
  if (row.developer) note.append(element("span", "事業主体：" + row.developer, "subvalue"));
  const links = element("td");
  const actions = element("div", null, "row-links");
  if (mapState) {
    const button = element("button", "地図で表示", "map-action");
    button.type = "button";
    button.setAttribute("aria-label", titleOf(row) + "を地図で表示");
    button.addEventListener("click", () => {
      const marker = mapState.markers.get(row);
      if (!marker) return;
      byId("map").scrollIntoView({ block: "center" });
      mapState.map.setView(marker.getLatLng(), 16, { animate: false });
      marker.openPopup();
      marker.getElement()?.focus({ preventScroll: true });
    });
    actions.append(button);
  } else {
    const mapLink = sourceLink(row.map_url, "地理院地図");
    if (mapLink) actions.append(mapLink);
  }
  const source = sourceLink(row.source_url, "出典");
  if (source) actions.append(source);
  links.append(actions);
  tr.append(title, type, units, completion, moveIn, note, links);
  return tr;
}

function normalize(text) {
  return text.normalize("NFKC").replace(/ヶ/g, "ケ").toLocaleLowerCase("ja-JP");
}

// RFC 4180 の CSV を、見出し行をキーにしたオブジェクトの配列にする
function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows.filter((r) => r.some(Boolean));
  return body.map((r) => Object.fromEntries(header.map((key, i) => [key, r[i] ?? ""])));
}

function addOptions(select, values) {
  for (const value of values) select.add(new Option(value, value));
  select.disabled = false;
}

const toNumber = (value) => (value === "" ? null : Number(value));

function showDistricts(raw) {
  const rows = raw.map((row) => ({
    ...row,
    planned_units: toNumber(row.planned_units),
    lat: toNumber(row.lat),
    lon: toNumber(row.lon)
  })).sort((a, b) => muniRank(a.municipality) - muniRank(b.municipality) ||
    a.municipality.localeCompare(b.municipality, "ja") || Number(a.plan_no) - Number(b.plan_no));
  const municipalities = [...new Set(rows.map((row) => row.municipality))];
  renderSummary(rows, municipalities, raw.map((row) => row.as_of).sort().at(-1));

  const mapState = setUpMap();
  const municipality = byId("municipality");
  const status = byId("status");
  const buildingType = byId("building-type");
  const query = byId("query");
  addOptions(municipality, municipalities);
  const statuses = STATUS_ORDER.filter((value) => rows.some((row) => row.status === value));
  addOptions(status, statuses);
  if (rows.some((row) => !row.status)) status.add(new Option("記載なし", "-"));
  const types = [...new Set(rows.map((row) => row.building_type).filter(Boolean))];
  addOptions(buildingType, types.sort((a, b) => rows.filter((r) => r.building_type === b).length - rows.filter((r) => r.building_type === a).length));
  query.disabled = false;

  function render() {
    const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    const filtered = rows.filter((row) => {
      if (municipality.value && row.municipality !== municipality.value) return false;
      if (status.value === "-" ? row.status : status.value && row.status !== status.value) return false;
      if (buildingType.value && row.building_type !== buildingType.value) return false;
      const searchable = normalize([row.district, row.estate_name, row.note, row.municipality, row.structure].join(" "));
      return terms.every((term) => searchable.includes(term));
    });
    byId("result-count").textContent = filtered.length ?
      numeral(filtered.length, "地区・計画") + numeral(sum(filtered, "planned_units"), "戸を表示") :
      "条件に一致する地区はありません。";
    byId("district-rows").replaceChildren(...filtered.map((row) => districtRow(row, mapState)));
    byId("district-table").hidden = filtered.length === 0;
    byId("district-table").parentElement.hidden = filtered.length === 0;
    drawMap(mapState, filtered);
  }

  for (const control of [municipality, status, buildingType]) control.addEventListener("change", render);
  query.addEventListener("input", render);
  byId("filters").addEventListener("submit", (event) => event.preventDefault());
  byId("filters").addEventListener("reset", () => setTimeout(render, 0));
  render();
}

fetch("data/publichousing.csv")
  .then((response) => {
    if (!response.ok) throw new Error("Cannot load data/publichousing.csv " + response.status);
    return response.text();
  })
  .then(parseCsv)
  .then(showDistricts)
  .catch((error) => {
    byId("result-count").textContent = "地区データを表示できませんでした。「データのダウンロード」欄のリンク先で公開データをご利用ください。";
    console.error(error);
  });
