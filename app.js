// 閱讀書櫃：共用設定、GitHub 心得存取、頁面繪製
const LS = {
  get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
  del: (k) => { try { localStorage.removeItem(k); } catch {} },
};
const DEFAULT_NOTES_REPO = "ness3333368/reading-notes";
const SIZES = { "小": "16px", "中": "18px", "大": "21px", "特大": "24px" };
const THEMES = { light: "亮", sepia: "米", dark: "暗" };

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = (sel, el = document) => el.querySelector(sel);

// ---------- 外觀設定 ----------
function applyLook() {
  document.documentElement.style.setProperty("--fs", SIZES[LS.get("rs.size", "中")] || "18px");
  document.documentElement.dataset.theme = LS.get("rs.theme", "light");
}
function renderBar(titleHtml) {
  const size = LS.get("rs.size", "中"), theme = LS.get("rs.theme", "light");
  $("#bar").innerHTML = `
    <div class="wrap">
      <a class="title" href="index.html">📚 ${titleHtml}</a>
      <div class="ctrl" aria-label="字體大小">${Object.keys(SIZES).map((k) =>
        `<button data-size="${k}" class="${k === size ? "on" : ""}">${k}</button>`).join("")}</div>
      <div class="ctrl" aria-label="配色">${Object.entries(THEMES).map(([k, v]) =>
        `<button data-th="${k}" class="${k === theme ? "on" : ""}">${v}</button>`).join("")}</div>
      <button id="btnSettings" title="心得存放設定">⚙︎</button>
    </div>`;
  $("#bar").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.size) LS.set("rs.size", b.dataset.size);
    else if (b.dataset.th) LS.set("rs.theme", b.dataset.th);
    else if (b.id === "btnSettings") return openSettings();
    applyLook(); renderBar(titleHtml);
  };
}

// ---------- 心得存放設定（token 只存在這台電腦的瀏覽器） ----------
function openSettings() {
  let dlg = $("#settings");
  if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "settings"; document.body.append(dlg); }
  const has = !!LS.get("rs.token", "");
  dlg.innerHTML = `
    <h3>心得存放設定</h3>
    <p class="meta">心得會寫進你的私人 repo。token 只存在這台電腦的這個瀏覽器，不會上傳到書櫃網站。</p>
    <label class="f">心得 repo（擁有者/名稱）</label>
    <input type="text" id="sRepo" value="${esc(LS.get("rs.repo", DEFAULT_NOTES_REPO))}">
    <label class="f">GitHub fine-grained token ${has ? "（已設定，留空就不變）" : ""}</label>
    <input type="password" id="sTok" placeholder="github_pat_..." autocomplete="off">
    <div class="row">
      <button class="btn primary" id="sSave">儲存</button>
      <button id="sTest">測試連線</button>
      <button id="sClear">清除 token</button>
      <button id="sClose">關閉</button>
    </div>
    <p class="msg" id="sMsg"></p>`;
  const msg = (t, ok) => { const m = $("#sMsg", dlg); m.textContent = t; m.className = "msg " + (ok ? "ok" : "err"); };
  $("#sSave", dlg).onclick = () => {
    LS.set("rs.repo", $("#sRepo", dlg).value.trim() || DEFAULT_NOTES_REPO);
    const t = $("#sTok", dlg).value.trim(); if (t) LS.set("rs.token", t);
    msg("已儲存。", true); window.dispatchEvent(new Event("rs-settings"));
  };
  $("#sTest", dlg).onclick = async () => {
    try { const r = await gh(""); msg(`連線成功：${r.full_name}（${r.private ? "私人" : "公開"}）`, true); }
    catch (e) { msg("連線失敗：" + e.message, false); }
  };
  $("#sClear", dlg).onclick = () => { LS.del("rs.token"); msg("token 已從這台電腦清除。", true); window.dispatchEvent(new Event("rs-settings")); };
  $("#sClose", dlg).onclick = () => dlg.close();
  dlg.showModal();
}

// ---------- GitHub API ----------
async function gh(path, opts = {}, raw = false) {
  const token = LS.get("rs.token", "");
  if (!token) throw new Error("還沒設定 token（右上角 ⚙︎）");
  const repo = LS.get("rs.repo", DEFAULT_NOTES_REPO);
  const url = `https://api.github.com/repos/${repo}` + (path ? `/contents/${path}` : "");
  const res = await fetch(url, {
    ...opts,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
  if (res.status === 404) { const e = new Error("找不到"); e.code = 404; throw e; }
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 120)}`);
  return raw ? res.text() : res.json();
}
function b64(str) {
  const bytes = new TextEncoder().encode(str); let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function stamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}
async function saveEntry(bookId, cardId, entry) {
  const dir = `notes/${bookId}/${cardId}`;
  const name = `${stamp()}-${Math.random().toString(36).slice(2, 6)}.json`;
  await gh(`${dir}/${name}`, {
    method: "PUT",
    body: JSON.stringify({ message: `心得：${bookId}/${cardId} ${entry.date}`, content: b64(JSON.stringify(entry, null, 2) + "\n") }),
  });
}
async function loadEntries(bookId, cardId) {
  let list;
  try { list = await gh(`notes/${bookId}/${cardId}`); }
  catch (e) { if (e.code === 404) return []; throw e; }
  const files = list.filter((f) => f.type === "file" && f.name.endsWith(".json"));
  const out = await Promise.all(files.map(async (f) => {
    try { return { file: f.name, ...JSON.parse(await gh(f.path, {}, true)) }; } catch { return null; }
  }));
  return out.filter(Boolean).sort((a, b) => (b.savedAt || b.file).localeCompare(a.savedAt || a.file));
}

// ---------- 書櫃首頁 ----------
async function initShelf() {
  applyLook(); renderBar("閱讀書櫃");
  const data = await (await fetch("books/index.json", { cache: "no-cache" })).json();
  $("#main").innerHTML = `<h1>閱讀書櫃</h1><p class="meta">點書進去看筆記和每日小卡。</p>
    <div class="shelf">${data.books.map((b) => `
      <a class="book" href="book.html?id=${encodeURIComponent(b.id)}"><div class="card">
        <h3>${esc(b.title)}</h3><div class="meta">${esc(b.author)}・${esc(b.tag || "")}</div>
        <p>${esc(b.summary)}</p></div></a>`).join("")}</div>`;
}

// ---------- 單本書 ----------
let BOOK = null;
async function initBook() {
  applyLook();
  const id = new URLSearchParams(location.search).get("id") || "";
  if (!/^[\w-]+$/.test(id)) { $("#main").textContent = "找不到這本書。"; return; }
  BOOK = await (await fetch(`books/${id}.json`, { cache: "no-cache" })).json();
  document.title = BOOK.title + "｜閱讀書櫃";
  renderBar(esc(BOOK.title));
  $("#main").innerHTML = `
    <h1>${esc(BOOK.title)}</h1>
    <div class="meta">${esc(BOOK.author)}｜${esc(BOOK.publisher)}｜整理：${esc(BOOK.updated)}</div>
    <div class="tabs" id="tabs">
      ${[["cards", "每日小卡"], ["methods", "做法"], ["highlights", "劃線"], ["toc", "章節摘要"]].map(([k, v]) =>
        `<button data-tab="${k}">${v}</button>`).join("")}
    </div>
    <div id="tab"></div>`;
  $("#tabs").onclick = (e) => { const b = e.target.closest("button"); if (b) showTab(b.dataset.tab); };
  window.addEventListener("hashchange", () => showTab());
  window.addEventListener("rs-settings", () => { if (currentTab === "cards") showTab("cards"); });
  showTab();
}
let currentTab = "";
function showTab(tab) {
  const [hTab, hCard] = location.hash.slice(1).split("/");
  tab = tab || hTab || LS.get("rs.tab", "cards");
  currentTab = tab; LS.set("rs.tab", tab);
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  const el = $("#tab");
  if (tab === "toc") el.innerHTML = renderToc();
  else if (tab === "methods") el.innerHTML = renderMethods();
  else if (tab === "highlights") el.innerHTML = renderHighlights();
  else renderCards(el, hCard);
}
function renderToc() {
  const lab = { read: "已讀", partial: "部分", unread: "未讀" };
  return `<p class="meta">${esc(BOOK.unread)}</p>` + BOOK.chapters.map((c) => `
    <details class="chap"><summary>${esc(c.title)}<span class="st ${c.status}">${lab[c.status]}</span></summary>
    ${c.summary ? `<p class="chapsum">${esc(c.summary)}</p>` : ""}
    ${c.sections.length ? `<ul>${c.sections.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}</details>`).join("");
}
function renderMethods() {
  return BOOK.methods.map((m, i) => `
    <div class="card"><h3>${i + 1}. ${esc(m.title)}</h3>
      <div class="meta">出處：${esc(m.source)}</div>
      <p><span class="label">書裡怎麼做</span><br>${esc(m.book)}</p>
      <p><span class="label">在家怎麼用</span><br>${esc(m.apply)}</p>
      <div class="say">「${esc(m.say)}」</div></div>`).join("");
}
function renderHighlights() {
  return `<ol>${BOOK.highlights.map((h) => `
    <li><strong>${esc(h.text)}</strong><br><span class="meta">${esc(h.source)}</span>　${esc(h.why)}</li>`).join("")}</ol>`;
}

// 依 cardsStart（第 1 張的日期）算出今天是第幾張；沒設定就是第 1 張
function todayCardIndex() {
  if (!BOOK.cardsStart) return 0;
  const [y, m, d] = BOOK.cardsStart.split("-").map(Number);
  const now = new Date();
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(y, m - 1, d)) / 864e5);
  return Math.min(BOOK.cards.length - 1, Math.max(0, days));
}
function renderCards(el, cardId) {
  const tIdx = todayCardIndex();
  const found = BOOK.cards.findIndex((c) => c.id === cardId);
  const idx = found >= 0 ? found : tIdx;
  const c = BOOK.cards[idx];
  const today = stamp().slice(0, 10);
  el.innerHTML = `
    <div class="cardnav">${BOOK.cards.map((x, i) =>
      `<button data-card="${x.id}" class="${i === idx ? "on" : ""}">第 ${i + 1} 張${i === tIdx ? "・今天" : ""}</button>`).join("")}</div>
    <div class="card">
      <h3>🃏 ${esc(c.title)}</h3>
      <div class="meta">出處：${esc(c.source)}</div>
      <p><span class="label">書裡的做法</span><br>${esc(c.book)}</p>
      <p><span class="label">今天試試</span><br>${esc(c.try)}</p>
      <div class="say">「${esc(c.say)}」</div>
      ${c.avoid ? `<p class="avoid"><span class="label">避免</span><br>${esc(c.avoid)}</p>` : ""}
    </div>
    <h2>寫心得</h2>
    <form id="f">
      <label class="f">日期</label><input type="date" name="date" value="${today}">
      ${c.questions.map((q, i) => `<label class="f">思考題 ${i + 1}：${esc(q)}</label><textarea name="q${i}"></textarea>`).join("")}
      <label class="f">今天做了什麼</label><textarea name="did"></textarea>
      <label class="f">孩子的反應</label><textarea name="reaction"></textarea>
      <label class="f">下次怎麼調整</label><textarea name="next"></textarea>
      <div class="row"><button class="btn primary" type="submit">送出</button><span class="msg" id="fMsg"></span></div>
    </form>
    <h2>之前的心得</h2><div id="hist" class="meta">載入中…</div>`;
  el.querySelector(".cardnav").onclick = (e) => {
    const b = e.target.closest("button"); if (b) location.hash = `cards/${b.dataset.card}`;
  };
  // 草稿暫存在這台電腦，避免沒送出就關掉
  const form = $("#f", el), draftKey = `rs.draft.${BOOK.id}.${c.id}`;
  try { const d = JSON.parse(LS.get(draftKey, "{}")); for (const [k, v] of Object.entries(d)) if (form[k] && k !== "date") form[k].value = v; } catch {}
  form.oninput = () => LS.set(draftKey, JSON.stringify(Object.fromEntries(new FormData(form))));
  form.onsubmit = async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(form));
    const msg = $("#fMsg", el);
    const entry = {
      book: BOOK.id, card: c.id, cardTitle: c.title, date: fd.date || today, savedAt: new Date().toISOString(),
      answers: c.questions.map((q, i) => ({ question: q, answer: fd[`q${i}`] || "" })),
      did: fd.did || "", reaction: fd.reaction || "", next: fd.next || "",
    };
    if (![...entry.answers.map((a) => a.answer), entry.did, entry.reaction, entry.next].some((s) => s.trim())) {
      msg.textContent = "至少寫一格再送出。"; msg.className = "msg err"; return;
    }
    const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
    msg.textContent = "送出中…"; msg.className = "msg";
    try {
      await saveEntry(BOOK.id, c.id, entry);
      LS.del(draftKey); form.reset(); form.date.value = today;
      msg.textContent = "已存到私人 repo ✓"; msg.className = "msg ok";
      loadHist();
    } catch (err) { msg.textContent = "沒存成功（草稿還留著）：" + err.message; msg.className = "msg err"; }
    btn.disabled = false;
  };
  const loadHist = async () => {
    const h = $("#hist", el);
    if (!LS.get("rs.token", "")) { h.innerHTML = `還沒設定 token，所以看不到也存不了心得。<button id="goSet">設定</button>`; $("#goSet", h).onclick = openSettings; return; }
    try {
      const list = await loadEntries(BOOK.id, c.id);
      h.className = "";
      h.innerHTML = list.length ? list.map((x) => `
        <div class="entry"><div class="when">${esc(x.date)}</div><dl>
          ${(x.answers || []).filter((a) => a.answer).map((a) => `<dt>${esc(a.question)}</dt><dd>${esc(a.answer)}</dd>`).join("")}
          ${x.did ? `<dt>今天做了什麼</dt><dd>${esc(x.did)}</dd>` : ""}
          ${x.reaction ? `<dt>孩子的反應</dt><dd>${esc(x.reaction)}</dd>` : ""}
          ${x.next ? `<dt>下次怎麼調整</dt><dd>${esc(x.next)}</dd>` : ""}
        </dl></div>`).join("") : `<p class="meta">這張卡還沒有心得。</p>`;
    } catch (err) { h.textContent = "讀取失敗：" + err.message; }
  };
  loadHist();
}
