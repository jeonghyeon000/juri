import { broker, sampleItems } from "./data.js";

const STORAGE_KEY = "jungri-real-estate-v1";
const CLEARED_KEY = "jungri-real-estate-v1-cleared";

const $ = (id) => document.getElementById(id);

const state = {
  items: [],
  view: "listing",
  selectedId: null,
  search: "",
  filter: "all",
};

const DOC_SVG = `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 15h6"/><path d="M9 11h2"/></svg>`;

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const num = (v) => {
  const n = parseFloat(String(v).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : "";
};

const pad = (n, len = 2) => String(n).padStart(len, "0");

const fmtDate = (ts) => (ts ? new Date(ts).toLocaleString("ko-KR") : "—");

/* ── 저장소 ─────────────────────────────── */

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
  } catch (e) {
    showToast("저장 공간이 부족합니다. JSON으로 내보내 주세요.");
  }
}

function load() {
  const cleared = localStorage.getItem(CLEARED_KEY);
  const raw = localStorage.getItem(STORAGE_KEY);

  if (cleared && raw === "[]") return [];

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch (e) {
    /* 손상된 경우 아래 샘플로 대체 */
  }
  return JSON.parse(JSON.stringify(sampleItems));
}

/* ── 토스트 ─────────────────────────────── */

let toastTimer = null;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

/* ── 매물장 (표) ────────────────────────── */

function docBtn(id) {
  return `<button class="doc-btn" type="button" data-doc="${esc(id)}"
    aria-label="매물 상세 보기" aria-expanded="false">${DOC_SVG}</button>`;
}

function landRow(item) {
  return `
    <div class="row land" data-id="${esc(item.id)}">
      <div class="cell loc">
        <span class="kind-dot"></span>
        <span class="loc-text">${esc(item.landAddress)}</span>
        <span class="kind-badge">토지</span>
      </div>
      <div class="cell area">
        <span class="area-main">${esc(item.landArea)}<span class="unit">평</span></span>
        <span class="area-sub">대지</span>
      </div>
      <div class="cell price">
        <div class="price-line"><span class="price-label">매매</span><b class="maroon">${esc(item.salePrice)}</b></div>
      </div>
      <div class="cell"><span class="kw">—</span></div>
      <div class="cell"><span class="hoist">—</span></div>
      <div class="cell">${docBtn(item.id)}</div>
    </div>`;
}

function buildingRow(item) {
  const price = `
    <div class="price-line"><span class="price-label">보증금</span><b>${esc(item.deposit)}</b></div>
    <div class="price-line"><span class="price-label">월세</span><b>${esc(item.monthly)}</b></div>`;
  if (item.taxNote) {
    price += `<div class="tax-note">${esc(item.taxNote)}</div>`;
  }

  const hoist = [];
  if (item.hoist) hoist.push(`<div class="hoist">${esc(item.hoist)}</div>`);
  if (item.floorHeight) hoist.push(`<div class="hoist-sub">층고 ${esc(item.floorHeight)}</div>`);

  return `
    <div class="row building" data-id="${esc(item.id)}">
      <div class="cell loc">
        <span class="kind-dot"></span>
        <span class="loc-text">${esc(item.address)}</span>
        <span class="kind-badge">건물</span>
      </div>
      <div class="cell area">
        <span class="area-main">${esc(item.buildingArea)}<span class="unit">평</span></span>
        <span class="area-sub">건축물</span>
      </div>
      <div class="cell price">${price}</div>
      <div class="cell"><span class="kw">${esc(item.power)}</span></div>
      <div class="cell">${hoist.join("")}</div>
      <div class="cell">${docBtn(item.id)}</div>
    </div>`;
}

function detailPanel(item) {
  return `
    <div class="detail" id="detail-${esc(item.id)}" hidden>
      <div class="detail-head">
        <span class="kind-badge">매물 상세</span>
        <strong class="detail-title">${esc(item.address)}</strong>
        ${item.image ? `<img class="detail-img" src="${esc(item.image)}" alt="매물 사진" />` : ""}
      </div>
      <dl class="detail-list">
        <dt>매물번호</dt><dd>${esc(item.id)}</dd>
        <dt>건축물 면적</dt><dd>${esc(item.buildingArea)}평</dd>
        <dt>대지 면적</dt><dd>${esc(item.landArea)}평</dd>
        <dt>매매가</dt><dd>${esc(item.salePrice)}</dd>
        <dt>보증금</dt><dd>${esc(item.deposit)}</dd>
        <dt>월세</dt><dd>${esc(item.monthly)}</dd>
        <dt>세금 조건</dt><dd>${esc(item.taxNote)}</dd>
        <dt>전기</dt><dd>${esc(item.power)}</dd>
        <dt>호이스트</dt><dd>${esc(item.hoist)}</dd>
        <dt>층고</dt><dd>${esc(item.floorHeight)}</dd>
        <dt>등록일시</dt><dd>${esc(fmtDate(item.createdAt))}</dd>
      </dl>
      <div class="detail-actions">
        <button class="btn danger" type="button" data-del="${esc(item.id)}">이 매물 삭제</button>
      </div>
    </div>`;
}

function renderBoard() {
  const body = $("boardBody");
  const detail = $("boardDetail");

  const items = [...state.items].sort(
    (a, b) => (b.landArea || 0) - (a.landArea || 0) || String(b.id).localeCompare(String(a.id))
  );

  if (!items.length) {
    body.innerHTML =
      '<div class="empty">아직 등록된 매물이 없습니다.<br>“+ 매물 등록”에서 첫 매물을 추가해 보세요.</div>';
    detail.innerHTML = "";
    return;
  }

  body.innerHTML = items.map((item) => [landRow(item), buildingRow(item)]).join("");

  const selected = items.find((i) => i.id === state.selectedId);
  if (selected) {
    detail.innerHTML = detailPanel(selected);
    detail.querySelector(".detail").hidden = false;
  } else {
    detail.innerHTML = "";
  }

  body.querySelectorAll(".row").forEach((row) => {
    row.classList.toggle("selected", row.dataset.id === state.selectedId);
  });
}

/* ── 리스트 ─────────────────────────────── */

function matchesSearch(item, q) {
  if (!q) return true;
  const hay = [
    item.address,
    item.landAddress,
    item.salePrice,
    item.deposit,
    item.monthly,
    item.landArea,
    item.buildingArea,
    item.hoist,
    item.floorHeight,
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(q);
}

function renderList() {
  const q = state.search.trim().toLowerCase();
  let rows = state.items.filter((item) => {
    if (state.filter === "sale") return Boolean(item.salePrice);
    if (state.filter === "rent") return Boolean(item.deposit || item.monthly);
    return true;
  });
  rows = rows.filter((item) => matchesSearch(item, q));
  rows.sort((a, b) => (b.landArea || 0) - (a.landArea || 0) || String(b.id).localeCompare(String(a.id)));

  $("listCount").textContent = `총 ${rows.length}건`;

  const body = $("listBody");

  if (!rows.length) {
    body.innerHTML =
      '<div class="empty">조건에 맞는 매물이 없습니다.<br>검색어를 바꾸거나 “전체”를 선택해 보세요.</div>';
    return;
  }

  body.innerHTML = rows
    .map((item) => {
      const rent = [
        item.deposit ? `<b>보증금 ${esc(item.deposit)}</b>` : null,
        item.monthly ? `<span>월세 ${esc(item.monthly)}</span>` : null,
      ]
        .filter(Boolean)
        .join("");

      return `
        <div class="list-row ${item.id === state.selectedId ? "is-selected" : ""}"
             data-id="${esc(item.id)}" role="button" tabindex="0"
             aria-pressed="${item.id === state.selectedId}">
          <div class="list-addr">
            ${item.image ? `<img class="list-thumb" src="${esc(item.image)}" alt="" />` : ""}
            <span class="loc-text">${esc(item.address)}</span>
          </div>
          <div class="list-rent">${rent || '<span>임대 조건 없음</span>'}</div>
          <div class="list-area">
            <b>대지 ${esc(item.landArea)}평</b>
            건축 ${esc(item.buildingArea)}평
          </div>
        </div>`;
    })
    .join("");
}

/* ── 요약 ──────────────────────────────── */

function renderSummary() {
  const total = state.items.length;
  const sale = state.items.filter((i) => i.salePrice).length;
  const last = state.items.reduce((m, i) => (i.createdAt > m ? i.createdAt : m), 0);

  $("stats").innerHTML = `
    <div class="stat"><dt>전체 매물</dt><dd>${total}건</dd></div>
    <div class="stat"><dt>매매</dt><dd>${sale}건</dd></div>
    <div class="stat"><dt>임대</dt><dd>${total - sale}건</dd></div>
    <div class="stat"><dt>최근 등록</dt><dd>${last ? new Date(last).toLocaleDateString("ko-KR") : "—"}</dd></div>`;
}

/* ── 전체 렌더 ──────────────────────────── */

function renderAll() {
  renderBoard();
  renderList();
  renderSummary();
}

/* ── 매물번호 ───────────────────────────── */

function nextId() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const prefix = `${ymd}-`;
  const max = state.items.reduce((m, i) => {
    const n = parseInt(String(i.id).split("-").pop(), 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return `${prefix}${pad(max + 1, 3)}`;
}

/* ── 번지 자동 분리 ─────────────────────── */

function splitAddress(full) {
  const text = full.trim();
  const match = text.match(/(\d{1,4}(?:-\d{1,4})?)\s*$/);
  if (!match) return { building: text, land: text };
  const land = text.slice(0, match.index).trim();
  return { building: text, land: land || text };
}

/* ── 사진 읽기 ──────────────────────────── */

function readImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result || "");
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

/* ── 폼 ─────────────────────────────────── */

$("entryForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const address = $("f-address").value.trim();
  if (!address) {
    showToast("물건지 주소를 입력해 주세요.");
    $("f-address").focus();
    return;
  }

  const { building, land } = splitAddress(address);
  const taxText = $("f-tax").value.trim();
  const taxOn = $("f-tax-chk").checked;
  const file = $("f-image").files[0];
  const image = file ? await readImage(file) : "";

  const item = {
    id: nextId(),
    address: building,
    landAddress: land,
    salePrice: $("f-sale").value.trim(),
    deposit: $("f-deposit").value.trim(),
    monthly: $("f-monthly").value.trim(),
    taxNote: taxOn ? (taxText || "부가세 별도") : taxText,
    landArea: num($("f-landArea").value),
    buildingArea: num($("f-bldArea").value),
    unit: "평",
    power: $("f-power").value.trim(),
    hoist: $("f-hoist").value.trim(),
    floorHeight: $("f-floor").value.trim(),
    image: image,
    createdAt: Date.now(),
  };

  state.items.unshift(item);
  state.selectedId = item.id;
  save();
  renderAll();
  resetForm();

  showToast(`매물 ${item.id} 등록 완료`);
  $("view-listing").scrollIntoView({ behavior: "smooth", block: "start" });
});

$("entryForm").addEventListener("reset", () => {
  setTimeout(() => {
    $("f-id").value = nextId();
    $("f-thumb").hidden = true;
    $("f-thumb").removeAttribute("src");
  }, 0);
});

$("f-image").addEventListener("change", (event) => {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const thumb = $("f-thumb");
  if (!thumb) return;

  const preview = readImage(file);
  thumb.onload = () => { thumb.hidden = false; };
  thumb.onerror = () => { thumb.hidden = true; };
  thumb.src = preview;
});

$("btnAdd").addEventListener("click", () => {
  $("view-listing").scrollIntoView({ behavior: "smooth", block: "start" });
  setTimeout(() => $("f-address").focus({ preventScroll: true }), 400);
});

/* ── 탭 ─────────────────────────────────── */

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    state.view = tab.dataset.view;
    document.querySelectorAll(".tab").forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll(".view").forEach((v) => {
      v.hidden = v.id !== `view-${state.view}`;
    });
  });
});

/* ── 목록 검색 / 필터 ───────────────────── */

$("q").addEventListener("input", (event) => {
  state.search = event.target.value;
  renderList();
});

document.querySelectorAll(".chip[data-filter]").forEach((chip) => {
  chip.addEventListener("click", () => {
    state.filter = chip.dataset.filter;
    document.querySelectorAll(".chip[data-filter]").forEach((c) => {
      c.classList.toggle("active", c === chip);
    });
    renderList();
  });
});

/* ── 표 행 → 상세 패널 ──────────────────── */

function toggleDetail(id) {
  const items = [...state.items].sort(
    (a, b) => (b.landArea || 0) - (a.landArea || 0) || String(b.id).localeCompare(String(a.id))
  );
  const selected = items.find((i) => i.id === id);
  if (!selected) return;

  const isOpen = state.selectedId === id;
  state.selectedId = isOpen ? null : id;

  const detail = $("boardDetail");
  const selectedEl = detail.querySelector(".detail");
  const row = $("boardBody .row[data-id]");
  const docBtn = $("boardBody .row[data-id] .doc-btn");

  if (isOpen && selected) {
    detail.innerHTML = detailPanel(selected);
    selectedEl.hidden = false;
  } else {
    detail.innerHTML = "";
  }

  row?.classList.toggle("selected", state.selectedId === id);
  docBtn?.setAttribute("aria-expanded", String(!isOpen));
  showToast(isOpen ? "상세를 닫았습니다" : `매물 ${selected.id} 상세`);
}

$("boardBody").addEventListener("click", (event) => {
  const doc = event.target.closest(".doc-btn");
  if (!doc) return;
  toggleDetail(doc.dataset.doc);
});

$("boardBody").addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const row = event.target.closest(".row");
  if (!row) return;
  event.preventDefault();
  toggleDetail(row.dataset.id);
});

$("boardDetail").addEventListener("click", (event) => {
  const del = event.target.closest("[data-del]");
  if (!del) return;
  const id = del.dataset.del;
  state.items = state.items.filter((i) => i.id !== id);
  if (state.selectedId === id) state.selectedId = null;
  save();
  renderAll();
  showToast("매물을 삭제했습니다");
});

function selectRow(id) {
  state.selectedId = id;
  renderBoard();
  renderList();
  $("view-listing").scrollIntoView({ behavior: "smooth", block: "start" });
}

$("listBody").addEventListener("click", (event) => {
  const row = event.target.closest(".list-row");
  if (!row) return;
  selectRow(row.dataset.id);
});

$("listBody").addEventListener("keydown", (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const row = event.target.closest(".list-row");
  if (!row) return;
  event.preventDefault();
  selectRow(row.dataset.id);
});

/* ── JSON 내보내기 / 가져오기 ───────────── */

function exportJson() {
  const blob = new Blob([JSON.stringify(state.items, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const d = new Date();
  a.href = url;
  a.download = `jungri-매물장-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  showToast("JSON 파일을 내려받았습니다");
}

function importJson(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!Array.isArray(parsed)) throw new Error("배열이 아닙니다");
      if (!parsed.length) throw new Error("빈 배열입니다");

      const valid = parsed.filter(
        (item) =>
          item &&
          typeof item.address === "string" &&
          item.address.trim() &&
          item.id != null
      );

      if (!valid.length) throw new Error("사용할 수 있는 매물이 없습니다");

      state.items = valid;
      state.selectedId = null;
      save();
      renderAll();
      showToast(`${valid.length}건을 가져왔습니다`);
    } catch (e) {
      showToast("파일을 읽을 수 없습니다. 내보낸 JSON인지 확인해 주세요.");
    } finally {
      event.target.value = "";
    }
  };
  reader.onerror = () => {
    showToast("파일을 읽지 못했습니다");
    event.target.value = "";
  };
  reader.readAsText(file);
}

$("btnExport").addEventListener("click", exportJson);
$("btnExport2").addEventListener("click", exportJson);

$("fileImport").addEventListener("change", (e) => importJson(e.target.files[0]));
$("fileImport2").addEventListener("change", (e) => importJson(e.target.files[0]));

/* ── 초기화 ─────────────────────────────── */

$("btnClear").addEventListener("click", () => {
  if (!state.items.length) return showToast("삭제할 매물이 없습니다");
  if (!confirm("모든 매물을 삭제할까요? 되돌릴 수 없습니다.")) return;
  state.items = [];
  state.selectedId = null;
  save();
  localStorage.setItem(CLEARED_KEY, "1");
  renderAll();
  showToast("전체 삭제했습니다");
});

$("btnReset").addEventListener("click", () => {
  if (!confirm("샘플 데이터로 되돌릴까요? 현재 매물이 모두 사라집니다.")) return;
  state.items = JSON.parse(JSON.stringify(sampleItems));
  state.selectedId = null;
  save();
  localStorage.removeItem(CLEARED_KEY);
  renderAll();
  showToast("샘플 데이터로 초기화했습니다");
});

/* ── 시작 ───────────────────────────────── */

state.items = load();
$("f-id").value = nextId();
renderAll();
