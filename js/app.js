(() => {
  const app = document.getElementById("app");
  const toastEl = document.getElementById("toast");
  const KEY = "hieudan.state.v3";
  const DAY = 86400000;
  const REPLY_DELAY = 1500;
  const SAMPLE_REPLY = "Bạn thử chọn một bước mình chưa hiểu rõ, rồi áp dụng bước đó vào một ví dụ đơn giản. Nếu vẫn vướng, bạn có thể ghi lại bước đó để hỏi cụ thể hơn.";
  const PREVIOUS_SAMPLE_REPLY = "Mình cũng từng vướng kiểu này. Bạn thử chia nhỏ phần đó và làm một ví dụ đơn giản trước.";
  const MIN_EXPLAIN = 15;
  const memory = {};

  const storage = {
    read() {
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) return JSON.parse(raw);
      } catch (_) { /* dùng bộ nhớ tạm */ }
      return memory.state || null;
    },
    write(value) {
      memory.state = value;
      try { localStorage.setItem(KEY, JSON.stringify(value)); return true; } catch (_) { return false; }
    }
  };

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plain = (v) => v.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/\s+/g, " ").trim();
  const pad = (n) => String(n).padStart(2, "0");
  const icon = (id, cls = "") => `<svg class="icon ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const topicById = (id) => TOPICS.find((t) => t.id === id);
  const shortSession = (s) => s.split(" · ")[0];
  const startOfDay = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const dayDiff = (iso) => Math.round((startOfDay(iso) - startOfDay(Date.now())) / DAY);
  const ddmm = (iso) => { const d = new Date(iso); return `${d.getDate()}/${d.getMonth() + 1}`; };

  const owl = (cls = "") => `<svg class="owl ${cls}" viewBox="0 0 150 130" role="img" aria-label="Cú đọc sách"><path d="M42 72C35 43 39 24 44 13l20 12c7-2 15-2 22 0l20-12c5 11 9 30 2 59v18H42Z" fill="#a9c2a3" stroke="#234133" stroke-width="3" stroke-linejoin="round"/><ellipse cx="62" cy="55" rx="17" ry="15" fill="#fbf4e4"/><ellipse cx="88" cy="55" rx="17" ry="15" fill="#fbf4e4"/><circle cx="64" cy="55" r="4.5" fill="#234133"/><circle cx="86" cy="55" r="4.5" fill="#234133"/><path d="m75 62 5 3-5 5-5-5Z" fill="#c99168" stroke="#234133" stroke-width="1.5"/><ellipse cx="50" cy="68" rx="6" ry="3" fill="#efbda6"/><ellipse cx="100" cy="68" rx="6" ry="3" fill="#efbda6"/><path d="M75 91C60 82 40 82 26 87v30c16-5 34-4 49 6 15-10 33-11 49-6V87c-14-5-34-5-49 4Z" fill="#fbf4e4" stroke="#234133" stroke-width="3" stroke-linejoin="round"/><path d="M75 91v32M38 97c9-1 17 0 26 4M38 106c9-1 17 0 26 4M112 97c-9-1-17 0-26 4M112 106c-9-1-17 0-26 4" fill="none" stroke="#b9c7b4" stroke-width="2"/><path d="M132 105c8-8 9-17 6-24-7 4-13 13-10 23l-3 7" fill="#e6a783" stroke="#234133" stroke-width="2"/></svg>`;

  function weekStart(value) {
    const d = new Date(value);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getTime();
  }

  /* ---------- Dữ liệu ---------- */

  function newEntry(subject, session, title, note, topic, image = null) {
    return { id: `id${state.seq++}`, subject, session, title, note, image, topicId: topic ? topic.id : null, status: "todo", retries: 0, passes: 0, interval: 0, dueAt: null, lastCheck: null, createdAt: new Date().toISOString() };
  }

  function seedState() {
    const seeded = { seq: 1, subjects: ["net", "ml", "web"].map((id) => ({ id, name: SUBJECTS[id] })), entries: [], questions: [], events: [] };
    state = seeded;
    const now = Date.now();
    const thisWeek = weekStart(now);
    // offset = số tuần trước tuần này; trong tuần này dùng thời điểm vừa qua.
    const at = (offset, i = 0) => new Date(offset === 0 ? Math.max(thisWeek, now - (i + 1) * 3600000) : thisWeek - offset * 7 * DAY + DAY + i * 3600000).toISOString();
    const iso = (ms) => new Date(ms).toISOString();

    const tcp = newEntry("net", "Buổi 6 · Tầng giao vận", "TCP và UDP", "Mình vẫn nhầm khi nào cần dùng TCP, khi nào dùng UDP. Vì sao gọi video thường dùng UDP, còn gửi tệp lại dùng TCP?", topicById("net-tcp"), SAMPLE_SLIDE);
    const overfit = newEntry("ml", "Buổi 4 · Đánh giá mô hình", "Quá khớp và cách nhận biết", "Vì sao học tốt trên dữ liệu cũ nhưng dự đoán lại sai?", topicById("ml-overfit"));
    const asyncEntry = newEntry("web", "Buổi 5 · JavaScript", "Bất đồng bộ trong JavaScript", "Chưa phân biệt được lời hứa (Promise) và chờ kết quả (await).", topicById("web-async"));
    const keys = newEntry("web", "Buổi 4 · Cơ sở dữ liệu", "Khóa chính và khóa ngoại", "Không biết nối hai bảng bằng cột nào.", topicById("web-keys"));
    const hand = newEntry("net", "Buổi 5 · Tầng mạng", "Bắt tay 3 bước", "Vì sao cần bước ACK cuối?", topicById("net-handshake"));

    overfit.status = "doing";
    overfit.retries = 1;
    overfit.lastCheck = { ok: false, text: "Mình chưa giải thích được vì sao test lại kém hơn train.", at: at(0, 2) };

    Object.assign(asyncEntry, { status: "done", retries: 2, passes: 2, interval: 3, dueAt: iso(startOfDay(now) + DAY + 9 * 3600000), lastCheck: { ok: true, text: "await chờ Promise có kết quả rồi mới chạy dòng tiếp theo.", at: at(0, 1) } });
    Object.assign(keys, { status: "done", passes: 2, interval: 7, dueAt: iso(now - 3600000), lastCheck: { ok: true, text: "Khóa ngoại ở bảng Sinh viên trỏ tới khóa chính của bảng Lớp.", at: at(1) } });
    Object.assign(hand, { status: "done", passes: 1, interval: 3, dueAt: iso(startOfDay(now) + 3 * DAY + 9 * 3600000), lastCheck: { ok: true, text: "Bước ACK cuối cho server biết client đã nhận được phản hồi.", at: at(0, 3) } });
    seeded.entries.push(tcp, overfit, asyncEntry, keys, hand);

    seeded.events.push(
      { type: "pass", at: at(3), entryId: keys.id },
      { type: "retry", at: at(2), entryId: asyncEntry.id },
      { type: "retry", at: at(2, 1), entryId: asyncEntry.id },
      { type: "pass", at: at(2, 2), entryId: asyncEntry.id },
      { type: "pass", at: at(1), entryId: keys.id },
      { type: "pass", at: at(0, 1), entryId: asyncEntry.id },
      { type: "retry", at: at(0, 2), entryId: overfit.id },
      { type: "pass", at: at(0, 3), entryId: hand.id }
    );

    const entryKey = { tcp };
    let aid = 1;
    seeded.questions = BOARD.map((b) => ({
      id: `id${seeded.seq++}`, subject: b.subject, topicId: b.topicId, entryId: b.entry ? entryKey[b.entry].id : null,
      who: b.who, title: b.title, body: b.body, mine: !!b.mine, wonder: b.wonder, following: false, resolved: !!b.resolved,
      at: new Date(now - b.minutes * 60000).toISOString(),
      answers: b.answers.map((a) => ({ id: `a${aid++}`, who: a.who, text: a.text, mine: false, helpful: !!a.helpful }))
    }));
    return seeded;
  }

  let state = storage.read();
  if (!state || !Array.isArray(state.events)) { state = seedState(); storage.write(state); }
  // Dữ liệu cũ chưa có danh sách môn của người dùng: lấy từ các ghi chú đã có.
  if (!Array.isArray(state.subjects)) {
    state.subjects = [...new Set(state.entries.map((e) => e.subject))].map((id) => ({ id, name: SUBJECTS[id] || id }));
    storage.write(state);
  }

  state.groups ??= {};

  const filters = { status: "", subject: "" };
  let boardSubject = "";
  let replyTo = null; // id bình luận đang mở ô trả lời
  const freshDraft = () => ({ subject: draft && state.subjects.some((x) => x.id === draft.subject) ? draft.subject : (state.subjects[0] || {}).id || "", session: "", title: "", note: "", image: null, adding: !state.subjects.length, newSubject: "" });
  let draft = null;
  draft = freshDraft();

  const save = () => { if (!storage.write(state)) toast("Bộ nhớ trình duyệt đã đầy. Hãy thử ảnh nhỏ hơn."); };
  const route = () => (location.hash || "#/").slice(2).split("/");
  const entryById = (id) => state.entries.find((e) => e.id === id);
  const groupIdFor = (entry) => entry.topicId || entry.id;
  function groupById(id) {
    const topic = topicById(id);
    if (topic) return { id, name: topic.name, subject: topic.subject, peers: topic.peers };
    const entry = entryById(id);
    return entry && !entry.topicId ? { id, name: entry.title, subject: entry.subject, peers: 0 } : null;
  }

  const questionById = (id) => state.questions.find((x) => x.id === id);
  const peersOf = (entry) => (entry.topicId && topicById(entry.topicId) ? topicById(entry.topicId).peers + 1 : 1);
  const qStatus = (x) => (x.resolved ? "solved" : x.answers.length ? "answered" : "open");
  const wonderOf = (x) => x.wonder + (x.following ? 1 : 0);
  const logEvent = (type, entryId) => state.events.push({ type, at: new Date().toISOString(), entryId });
  const statusPill = (status) => `<span class="pill ${status}">${STATUS[status].label}</span>`;
  const qPill = (x) => { const s = qStatus(x); return `<span class="pill q-${s}">${Q_STATUS[s].label}</span>`; };
  const isDue = (e) => e.status === "done" && e.dueAt && new Date(e.dueAt).getTime() < startOfDay(Date.now()) + DAY;
  const dueEntries = () => state.entries.filter(isDue).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const soonEntries = () => state.entries.filter((e) => e.status === "done" && e.dueAt && !isDue(e) && dayDiff(e.dueAt) <= 7).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  // Tên môn: ưu tiên môn người dùng tự thêm, sau đó đến danh sách môn có sẵn.
  const subj = (id) => esc((state.subjects.find((x) => x.id === id) || {}).name || SUBJECTS[id] || "Môn khác");
  const allSubjects = () => [...new Set([...state.subjects.map((x) => x.id), ...Object.keys(SUBJECTS)])];
  const subjectsInUse = () => allSubjects().filter((k) => state.entries.some((e) => e.subject === k));
  const sessionHints = (id) => [...new Set([...state.entries.filter((e) => e.subject === id && e.session).map((e) => e.session), ...(SESSIONS[id] || [])])];
  const where = (e) => `${subj(e.subject)}${e.session ? ` · ${esc(shortSession(e.session))}` : ""}`;

  // Bố cục chung
  const head = (title, sub, action = "") => `<header class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}</div>${action}</header>`;
  const back = (href, label) => `<a class="back" href="${href}">‹ ${label}</a>`;
  const split = (main, side) => `<div class="split"><div class="col">${main}</div><aside class="col">${side}</aside></div>`;

  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => toastEl.classList.remove("show"), 2800);
  }

  function timeAgo(iso) {
    const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 1) return "vừa xong";
    if (minutes < 60) return `${minutes} phút trước`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} giờ trước`;
    return `${Math.floor(minutes / 1440)} ngày trước`;
  }

  function dueLabel(iso) {
    const d = dayDiff(iso);
    if (d < 0) return `Quá hạn ${-d} ngày`;
    if (d === 0) return "Hôm nay";
    if (d === 1) return "Ngày mai";
    return `${ddmm(iso)} · sau ${d} ngày`;
  }

  function matchTopic(subject, text) {
    const value = plain(text);
    if (value.length < 3) return null;
    return TOPICS.find((t) => t.subject === subject && (plain(t.name) === value || t.match.some((m) => value.includes(m)))) || null;
  }

  // Ghi chú người dùng viết cho chỗ chưa hiểu. Dữ liệu cũ chỉ có lời giải thích lần tự kiểm tra gần nhất.
  const notesOf = (e) => e.notes || (e.lastCheck && e.lastCheck.ok && e.lastCheck.text ? [{ text: e.lastCheck.text, at: e.lastCheck.at }] : []);

  function checkLine(e) {
    if (e.status === "done") return "✓ Đã xử lý được";
    const n = notesOf(e).length;
    return n ? `${n} ghi chú` : "Chưa có ghi chú";
  }

  function peersLine(e) {
    const others = peersOf(e) - 1;
    if (others <= 0) return "";
    return `${others} bạn khác cũng vướng`;
  }

  /* ---------- Thành phần cột phải ---------- */

  const owlCard = (title, text, extra = "", soft = true) => `<section class="card pad side-card ${soft ? "soft-card" : ""}">${owl()}<h2>${title}</h2>${text ? `<p>${text}</p>` : ""}${extra}</section>`;
  const box = (title, text, extra = "", cls = "soft-card") => `<section class="card pad ${cls}"><h2>${title}</h2>${text ? `<p>${text}</p>` : ""}${extra}</section>`;
  const secHead = (title, sub) => `<div class="sec-head"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ""}</div>`;
  const chipRow = (items, action, current) => `<div class="filter-row"><span class="filter-label">Môn học</span><div class="chips">${items.map(([v, l]) => `<button class="chip ${current === v ? "on" : ""}" data-action="${action}" data-value="${v}" aria-pressed="${current === v}">${l}</button>`).join("")}</div></div>`;

  /* ---------- Sổ tay ---------- */

  function entryCard(e) {
    const peers = peersLine(e);
    return `<a class="card entry-card" href="#/entry/${e.id}">
      <div class="entry-top"><div><small>${where(e)}</small><h3>${esc(e.title)}</h3></div>${statusPill(e.status)}</div>
      ${e.note ? `<p class="clamp">${esc(e.note)}</p>` : ""}
      <div class="row-between foot"><small>${e.image ? `${icon("i-image", "tiny")} ` : ""}${checkLine(e)}</small>${peers ? `<small>${peers}</small>` : ""}</div></a>`;
  }

  function viewNotebook() {
    // Số đếm theo trạng thái tính trong môn đang lọc, để khớp với danh sách bên dưới.
    const count = (s) => state.entries.filter((e) => e.status === s && (!filters.subject || e.subject === filters.subject)).length;
    const shown = state.entries.filter((e) => (!filters.status || e.status === filters.status) && (!filters.subject || e.subject === filters.subject));
    const action = `<a class="btn primary" href="#/new">${icon("i-plus")}Ghi chỗ chưa hiểu</a>`;
    const title = head("Sổ tay chỗ chưa hiểu", "Chỉ bạn nhìn thấy sổ tay này.", action);
    const hero = `<section class="hero"><div><h2>Không cần hiểu hết,<br>chỉ cần hiểu thêm.</h2><p>Sau mỗi buổi học, ghi lại một chỗ bạn còn băn khoăn.</p></div>${owl()}</section>`;
    if (!state.entries.length) return `${title}<div class="stack">${hero}<p class="empty">Sổ tay đang trống. Hãy ghi chỗ chưa hiểu đầu tiên của bạn.</p></div>`;
    const stats = `<div class="stats" role="group" aria-label="Lọc theo trạng thái">${Object.keys(STATUS).map((s) => {
      const on = filters.status === s;
      return `<button class="card stat ${on ? "on" : ""}" data-action="filter-status" data-value="${on ? "" : s}" aria-pressed="${on}"><b>${pad(count(s))}</b><span>${STATUS[s].label}</span></button>`;
    }).join("")}</div>`;
    const chips = chipRow([["", "Tất cả"], ...subjectsInUse().map((k) => [k, subj(k)])], "filter-subject", filters.subject);
    const viewing = [filters.subject && `môn <b>${subj(filters.subject)}</b>`, filters.status && `<b>${STATUS[filters.status].label}</b>`].filter(Boolean).join(" · ");
    const note = viewing ? `<p class="filter-note">Đang xem: ${viewing} · <button class="link" data-action="clear-filters">Bỏ lọc</button></p>` : "";
    const emptyMsg = filters.subject && filters.status
      ? `Môn ${subj(filters.subject)} chưa có ghi chú nào ở trạng thái “${STATUS[filters.status].label}”.`
      : filters.subject ? `Môn ${subj(filters.subject)} chưa có ghi chú nào.` : "Không có ghi chú nào khớp bộ lọc.";
    const list = shown.length ? shown.map(entryCard).join("") : `<p class="empty">${emptyMsg}</p>`;
    return `${title}<div class="stack">${hero}${stats}${chips}${note}${list}</div>`;
  }

  function viewNew() {
    const used = (id) => state.entries.some((e) => e.subject === id) || state.questions.some((x) => x.subject === id);
    const tiles = state.subjects.map((x) => `<button type="button" class="tile ${draft.subject === x.id ? "on" : ""}" data-action="pick-subject" data-value="${x.id}" aria-pressed="${draft.subject === x.id}">${icon(SUBJECT_ICON[x.id] || "i-book")}<span>${esc(x.name)}</span></button>`).join("");
    const addTile = draft.adding ? "" : `<button type="button" class="tile tile-add" data-action="add-subject-open">${icon("i-plus")}<span>Thêm môn</span></button>`;
    const addRow = draft.adding ? `<div class="add-subject"><label class="sr-only" for="new-subject">Tên môn mới</label><input id="new-subject" name="newSubject" maxlength="60" placeholder="Tên môn, ví dụ: Giải tích 2" value="${esc(draft.newSubject)}" data-subject-input autofocus><button type="button" class="btn small primary" data-action="add-subject">Thêm</button>${state.subjects.length ? `<button type="button" class="btn small ghost" data-action="add-subject-cancel">Hủy</button>` : ""}</div>` : "";
    const removable = draft.subject && !used(draft.subject) ? `<button type="button" class="link small-link" data-action="remove-subject" data-value="${draft.subject}">Xóa môn “${subj(draft.subject)}” khỏi danh sách</button>` : "";
    const topics = TOPICS.filter((t) => t.subject === draft.subject);
    const hints = sessionHints(draft.subject);
    const form = `<form class="card pad form" data-form="entry">
        <fieldset><legend><span class="step">1</span>Môn của bạn</legend>
          ${state.subjects.length || !draft.adding ? `<div class="tiles">${tiles}${addTile}</div>` : `<p class="hint">Bạn chưa có môn nào. Thêm môn đầu tiên để bắt đầu.</p>`}
          ${addRow}${removable}</fieldset>
        <fieldset><legend><span class="step">2</span>Chỗ chưa hiểu</legend>
        <div class="field-row"><label><span>Buổi <span class="opt">(không bắt buộc)</span></span><input name="session" maxlength="60" list="session-hints" placeholder="Ví dụ: Buổi 6 · Tầng giao vận" value="${esc(draft.session)}"></label>
        <label>Chỗ chưa hiểu<input name="title" maxlength="80" required placeholder="Ví dụ: TCP và UDP" value="${esc(draft.title)}"></label></div>
        <datalist id="session-hints">${hints.map((h) => `<option value="${esc(h)}">`).join("")}</datalist></fieldset>
        ${topics.length ? `<div class="suggest"><small>Gợi ý:</small>${topics.map((t) => `<button type="button" class="chip" data-action="use-topic" data-value="${esc(t.name)}">${esc(t.name)}</button>`).join("")}</div>` : ""}
        <label><span>Ghi chú <span class="opt">(không bắt buộc)</span></span><textarea name="note" rows="3" maxlength="300" placeholder="Bạn đang vướng ở đâu?">${esc(draft.note)}</textarea></label>
        <div class="attach">${draft.image
          ? `<figure class="thumb"><img src="${esc(draft.image)}" alt="Ảnh đính kèm"><button type="button" class="link" data-action="remove-image">Bỏ ảnh</button></figure>`
          : `<label class="btn small">${icon("i-image", "tiny")}Đính kèm ảnh<input type="file" accept="image/*" data-change="image" hidden></label><small>Ảnh slide hoặc bài tập, không bắt buộc.</small>`}</div>
        <div class="form-actions"><button class="btn primary">Lưu vào sổ tay</button><a class="btn ghost" href="#/">Hủy</a></div>
      </form>`;
    return `${back("#/", "Sổ tay")}${head("Ghi chỗ chưa hiểu", "Chỉ bạn nhìn thấy ghi chú này. Chưa cần viết hoàn hảo.")}
      ${split(form, owlCard("Ghi lại để mai còn nhớ.", "Chỉ cần vài chữ. Khi đã hiểu, bạn ghi lại lời giải thích và đánh dấu là đã xử lý được."))}`;
  }

  /* ---------- Chi tiết ghi chú + Tự kiểm tra ---------- */

  function checkBlock(e, review) {
    if (e.status === "done" && !review) {
      return `<section class="card pad check is-done"><div class="row-between"><h2>Tự kiểm tra</h2><span class="ok">✓ Đã hiểu</span></div>
        ${e.lastCheck && e.lastCheck.ok ? `<p class="small-label">Lời giải thích của bạn</p><blockquote>${esc(e.lastCheck.text)}</blockquote>` : ""}
        <div class="next-check"><span>Kiểm tra lại: <b>${e.dueAt ? dueLabel(e.dueAt) : "chưa đặt lịch"}</b></span><a class="btn small" href="#/review/${e.id}">Kiểm tra lại ngay</a></div></section>`;
    }
    const failed = e.lastCheck && !e.lastCheck.ok && e.retries > 0;
    return `<form class="card pad check form" data-form="check" data-id="${e.id}" data-review="${review ? 1 : ""}">
      <div><h2>${review ? "Kiểm tra lại" : "Tự kiểm tra"}</h2><p>Không nhìn tài liệu, viết lại bằng lời của bạn: phần này là gì, vì sao lại như vậy?</p></div>
      ${failed && !review ? `<div class="note warm">Lần trước bạn chọn “Chưa được”${e.retries > 1 ? ` (${e.retries} lần)` : ""}. Không sao cả, xem lại rồi thử lần nữa nhé.${e.lastCheck.text ? `<span>Lần trước bạn viết: “${esc(e.lastCheck.text)}”</span>` : ""}</div>` : ""}
      <label>Lời giải thích của bạn<textarea name="text" rows="4" maxlength="600" placeholder="Ví dụ: UDP không gửi lại gói bị mất nên…"></textarea></label>
      <div class="form-actions"><button class="btn primary" name="result" value="pass">Mình làm được</button><button class="btn" name="result" value="fail">Chưa được, thử lại sau</button></div>
      <small>“Mình làm được” chuyển ghi chú sang “Đã hiểu” và hẹn kiểm tra lại. “Chưa được” giữ ghi chú ở “Đang tìm hiểu”.</small></form>`;
  }

  function notesBlock(e) {
    const done = e.status === "done";
    const notes = notesOf(e);
    const list = notes.length ? `<div class="my-notes">${notes.map((n) => `<blockquote>${esc(n.text)}<small>${ddmm(n.at)}</small></blockquote>`).join("")}</div>` : "";
    return `<form class="card pad check form ${done ? "is-done" : ""}" data-form="note" data-id="${e.id}">
      <div><h2>Ghi chú cho chỗ chưa hiểu</h2>${done ? `<span class="tag ok done-tag">✓ Đã xử lý được</span>` : ""}
      <p>${done ? "Bạn đã xử lý được chỗ này. Có thể ghi thêm khi hiểu sâu hơn." : "Ghi lại những gì bạn tìm hiểu được: lời giải thích, ví dụ, nguồn tham khảo."}</p></div>
      ${list}
      <label>${notes.length ? "Thêm ghi chú" : "Ghi chú của bạn"}<textarea name="text" rows="4" maxlength="600" placeholder="Ví dụ: UDP không gửi lại gói bị mất nên…"></textarea></label>
      <div class="form-actions">${done
        ? `<button class="btn primary" name="result" value="save">Lưu ghi chú</button><button type="button" class="btn" data-action="reopen" data-id="${e.id}">Chưa hiểu hết, mở lại</button>`
        : `<button class="btn primary" name="result" value="done">${icon("i-leaf", "tiny")}Đánh dấu đã xử lý được</button><button class="btn" name="result" value="save">Lưu ghi chú</button>`}</div>
      ${done ? `<div class="next-check"><span>Kiểm tra lại: <b>${e.dueAt ? dueLabel(e.dueAt) : "chưa đặt lịch"}</b></span><a class="btn small" href="#/review/${e.id}">Kiểm tra lại ngay</a></div>`
        : `<small>Đánh dấu đã xử lý được thì chỗ này chuyển sang “Đã hiểu” và được hẹn ôn lại trong Ôn tập.</small>`}</form>`;
  }

  function viewEntry(id, review = false) {
    const e = entryById(id);
    if (!e) return viewMissing();
    const related = state.questions.filter((x) => x.entryId === e.id || (e.topicId && x.topicId === e.topicId));
    const others = peersOf(e) - 1;
    const ask = box(others > 0 ? `${others} người cùng vướng` : "Cần hỏi thêm?",
      `${others > 0 ? "Bạn không phải người duy nhất thấy chỗ này khó. " : ""}Hỏi ẩn danh, không hiện tên hay mã sinh viên.`,
      `<div class="form-actions"><a class="btn small primary" href="#/ask/${e.id}">${icon("i-lock", "tiny")}Hỏi ẩn danh</a></div>${related.length ? `<div class="link-list" style="margin-top:14px">${related.map((x) => `<a href="#/q/${x.id}">${qPill(x)}<span>${esc(x.title)}</span><small>${x.answers.length} trả lời</small></a>`).join("")}</div>` : ""}`);
    const note = `<section class="card pad"><h2>Thắc mắc của bạn</h2><p class="body-text">${esc(e.note || "Chưa có ghi chú.")}</p>${e.image ? `<figure class="photo"><img src="${esc(e.image)}" alt="Ảnh đính kèm của ghi chú ${esc(e.title)}"><figcaption>Ảnh đính kèm${e.session ? ` · ${esc(shortSession(e.session))}` : ""}</figcaption></figure>` : ""}</section>`;
    return `${review ? back("#/review", "Ôn tập") : back("#/", "Sổ tay")}
      <header class="detail-head"><h1>${review ? "Kiểm tra lại: " : ""}${esc(e.title)}</h1><p>${subj(e.subject)}${e.session ? ` · ${esc(e.session)}` : ""}</p><div class="head-pills">${statusPill(e.status)}</div></header>
      ${split(note + ask, review ? checkBlock(e, true) : notesBlock(e))}`;
  }

  /* ---------- Hỏi đáp ---------- */

  function viewAsk(id) {
    const e = id ? entryById(id) : null;
    if (id && !e) return viewMissing();
    const sample = e && e.topicId && topicById(e.topicId) && topicById(e.topicId).ask;
    const subjectField = e
      ? `<p class="linked">Từ ghi chú <a href="#/entry/${e.id}">${esc(e.title)}</a> · ${subj(e.subject)}</p>`
      : `<label>Môn học<select name="subject" required><option value="">Chọn môn học</option>${allSubjects().map((s) => `<option value="${s}" ${s === boardSubject ? "selected" : ""}>${subj(s)}</option>`).join("")}</select></label>`;
    const form = `<form class="card pad form" data-form="ask" data-id="${e ? e.id : ""}">${subjectField}
        <label>Câu hỏi<input name="title" maxlength="120" required placeholder="Bạn đang thắc mắc điều gì?" value="${esc(sample ? sample.title : e ? `Mình chưa hiểu: ${e.title}` : "")}"></label>
        <label><span>Mô tả thêm <span class="opt">(không bắt buộc)</span></span><textarea name="body" rows="4" maxlength="400" placeholder="Điều bạn đã thử, hoặc ví dụ bạn còn vướng…">${esc(sample ? sample.body : e ? e.note : "")}</textarea></label>
        <small>Đừng tự ghi tên, mã sinh viên hay thông tin cá nhân vào câu hỏi nhé.</small>
        <div class="form-actions"><button class="btn primary">${icon("i-lock", "tiny")}Đăng ẩn danh</button></div></form>`;
    return `${e ? back(`#/entry/${e.id}`, "Ghi chú") : back("#/board", "Hỏi đáp")}${head("Hỏi ẩn danh", "Hỏi điều bạn chưa hiểu, không cần ngại.")}
      ${split(form, owlCard("Bạn luôn được ẩn danh.", "Không hiện tên thật hay mã sinh viên. Mọi người chỉ thấy một biệt danh như Bạn Cú, Bạn Mèo."))}`;
  }

  function wonderButton(x) {
    if (x.mine) return `<span class="tag">Câu hỏi của bạn</span>`;
    return `<button class="btn small ${x.following ? "is-on" : ""}" data-action="wonder" data-id="${x.id}" aria-pressed="${x.following}">${x.following ? "✓ Cũng thắc mắc" : "Mình cũng thắc mắc"}</button>`;
  }

  function questionCard(x) {
    return `<article class="card q-card"><div class="q-meta">${qPill(x)}<small>${subj(x.subject)} · ${timeAgo(x.at)}</small></div>
      <a class="q-title" href="#/q/${x.id}"><h3>${esc(x.title)}</h3>${x.body ? `<p class="clamp">${esc(x.body)}</p>` : ""}</a>
      <div class="row-between foot"><small>${wonderOf(x)} người cùng thắc mắc · ${x.answers.length} trả lời</small>${wonderButton(x)}</div></article>`;
  }

  function groupList() {
    const joined = Object.keys(state.groups).filter((id) => state.groups[id].joined).map(groupById).filter(Boolean);
    return box("Nhóm học theo chủ đề", joined.length ? "Xem lại các nhóm bạn đã tham gia." : "Mở một ghi chú có người cùng vướng để tìm nhóm theo chủ đề.",
      joined.length ? `<div class="mini-list">${joined.map((topic) => `<a class="mini" href="#/group/${topic.id}"><small>${subj(topic.subject)}</small><b>${esc(topic.name)}</b></a>`).join("")}</div>`
        : `<div class="form-actions"><a class="btn small" href="#/">Mở sổ tay</a></div>`);
  }

  function viewGroup(id) {
    const topic = groupById(id);
    if (!topic) return viewMissing();
    const group = state.groups[id];
    const messages = (group?.messages || []).map((message) => `<article class="card answer"><small><b>Bạn</b> · Ẩn danh · ${timeAgo(message.at)}</small><p class="body-text">${esc(message.text)}</p></article>`).join("");
    const composer = group?.joined
      ? `<form class="card pad form" data-form="groupMessage" data-id="${id}"><label>Viết chia sẻ ẩn danh<textarea name="text" rows="3" maxlength="400" required placeholder="Bạn đang vướng ở bước nào?"></textarea></label><div class="form-actions"><button class="btn primary">Gửi chia sẻ</button></div></form>`
      : box("Tham gia để trao đổi", "Chia sẻ bước bạn đang vướng hoặc cách bạn đã hiểu chủ đề này.", `<div class="form-actions"><button class="btn primary" data-action="toggle-group" data-id="${id}">Tham gia ẩn danh</button></div>`);
    const questions = state.questions.filter((question) => question.topicId === id || question.entryId === id);
    const related = box("Hỏi đáp cùng chủ đề", "", questions.length
      ? `<div class="mini-list">${questions.map((question) => `<a class="mini" href="#/q/${question.id}"><b>${esc(question.title)}</b><small>${question.answers.length} câu trả lời</small></a>`).join("")}</div>`
      : `<p class="empty small">Chưa có câu hỏi nào về chủ đề này.</p>`);
    const leave = group?.joined ? `<button class="btn small" data-action="toggle-group" data-id="${id}">Rời nhóm</button>` : "";
    const main = `<h2 class="section-title">Trao đổi trong nhóm</h2>${messages || '<p class="empty small">Chưa có chia sẻ nào.</p>'}${composer}`;
    return `${back("#/board", "Hỏi đáp")}${head(topic.name, `${subj(topic.subject)}${topic.peers ? ` · ${topic.peers} bạn cùng vướng (dữ liệu mẫu)` : ""}`, leave)}
      ${split(main, related)}`;
  }

  function viewBoard() {
    const subjects = allSubjects().filter((k) => state.questions.some((x) => x.subject === k));
    if (boardSubject && !subjects.includes(boardSubject)) subjects.push(boardSubject);
    const list = state.questions.filter((x) => !boardSubject || x.subject === boardSubject).sort((a, b) => b.at.localeCompare(a.at));
    const chips = chipRow([["", "Tất cả"], ...subjects.map((k) => [k, subj(k)])], "board-subject", boardSubject);
    const main = list.map(questionCard).join("") || `<p class="empty">Chưa có câu hỏi trong môn này. Bạn có thể là người hỏi đầu tiên.</p>`;
    return `${head("Hỏi đáp", "Hỏi ẩn danh, trả lời ẩn danh. Người hỏi đánh dấu câu trả lời giúp mình hiểu.", `<a class="btn primary" href="#/ask">${icon("i-plus")}Đặt câu hỏi</a>`)}${chips}${split(main, groupList())}`;
  }

  function viewQuestion(id) {
    const x = questionById(id);
    if (!x) return viewMissing();
    const entry = x.entryId && entryById(x.entryId);
    const answers = x.answers.map((a) => {
      const answerText = !a.mine && a.who === ALIASES[1] && a.text === PREVIOUS_SAMPLE_REPLY ? SAMPLE_REPLY : a.text;
      const helpful = x.mine
        ? `<button class="btn small ${a.helpful ? "is-on" : ""}" data-action="helpful" data-id="${x.id}" data-value="${a.id}" aria-pressed="${a.helpful}">${a.helpful ? "✓ Đã đánh dấu hữu ích" : "Đánh dấu hữu ích"}</button>`
        : a.helpful ? `<span class="tag ok">✓ Hữu ích với người hỏi</span>` : "";
      const replies = (a.replies || []).map((r) => `<li class="post-reply"><small><b>${r.mine ? "Bạn" : esc(r.who)}</b> · Ẩn danh · ${timeAgo(r.at)}</small><p>${esc(r.text)}</p></li>`).join("");
      const replyForm = replyTo === a.id
        ? `<form class="form reply-composer" data-form="reply" data-id="${x.id}" data-answer="${a.id}"><textarea name="text" rows="2" maxlength="400" required placeholder="Trả lời ${a.mine ? "bình luận của bạn" : esc(a.who)}…" aria-label="Nội dung trả lời"></textarea><div class="form-actions"><button class="btn small primary">Gửi trả lời</button><button type="button" class="btn small ghost" data-action="reply" data-value="${a.id}">Hủy</button></div></form>`
        : "";
      const actions = `<div class="comment-actions">${helpful}<button class="btn small ghost" data-action="reply" data-value="${a.id}" aria-expanded="${replyTo === a.id}">Trả lời${a.replies?.length ? ` (${a.replies.length})` : ""}</button></div>`;
      return `<li class="answer post-comment"><small><b>${a.mine ? "Bạn" : esc(a.who)}</b> · Ẩn danh</small><p>${esc(answerText)}</p>${actions}${replies ? `<ul class="post-replies" role="list">${replies}</ul>` : ""}${replyForm}</li>`;
    }).join("");
    const groupId = x.topicId || (entry && groupIdFor(entry));
    const groupLink = groupId && groupById(groupId)
      ? `<a class="btn small" href="#/group/${groupId}">Xem nhóm học</a>`
      : "";
    const postAction = x.mine
      ? `<button class="btn small" data-action="resolve" data-id="${x.id}" ${!x.resolved && !x.answers.length ? "disabled" : ""}>${x.resolved ? "Mở lại" : "Đánh dấu đã giải quyết"}</button>`
      : wonderButton(x);
    const fromEntry = entry ? `<p class="side-link">Ghi chú liên quan <a href="#/entry/${entry.id}">${esc(entry.title)}</a></p>` : "";
    return `<div class="post-thread">
      ${back("#/board", "Hỏi đáp")}
      <article class="card pad post">
        <header>
          <div class="q-meta"><small><b>${x.mine ? "Bạn" : esc(x.who)}</b> · Ẩn danh · ${timeAgo(x.at)}</small></div>
          <h1>${esc(x.title)}</h1>
          <div class="q-meta"><small>${subj(x.subject)}</small>${qPill(x)}</div>
        </header>
        ${x.body ? `<p class="body-text">${esc(x.body)}</p>` : ""}
        ${fromEntry}
        <footer class="post-actions"><small>${wonderOf(x)} người cùng thắc mắc</small><div class="form-actions">${groupLink}${postAction}</div></footer>
      </article>
      <section class="card pad post-discussion" aria-labelledby="post-comments">
        <h2 id="post-comments">Bình luận${x.answers.length ? ` (${x.answers.length})` : ""}</h2>
        ${answers ? `<ul class="post-comments" role="list">${answers}</ul>` : `<p class="empty small">Chưa có bình luận.</p>`}
        <form class="form post-composer" data-form="answer" data-id="${x.id}">
          <label>${x.mine ? "Hỏi thêm hoặc bổ sung" : "Bình luận ẩn danh"}<textarea name="text" rows="2" maxlength="400" required placeholder="${x.mine ? "Bạn muốn bổ sung điều gì?" : "Chia sẻ lời giải thích của bạn…"}"></textarea></label>
          <div class="form-actions"><button class="btn primary">Gửi bình luận</button></div>
        </form>
      </section>
    </div>`;
  }

  /* ---------- Ôn tập ---------- */

  function viewReview() {
    const due = dueEntries();
    const soon = soonEntries();
    const dueCard = (e) => `<article class="card pad review-card"><span class="pill todo">${dueLabel(e.dueAt)}</span><h3>${esc(e.title)}</h3><small>${where(e)}</small>
      ${e.lastCheck && e.lastCheck.text ? `<p class="clamp">Lần trước bạn viết: “${esc(e.lastCheck.text)}”</p>` : ""}
      <div class="form-actions"><a class="btn small primary" href="#/review/${e.id}">Kiểm tra lại</a></div></article>`;
    const row = (e) => `<a class="review-row" href="#/entry/${e.id}"><span><b>${esc(e.title)}</b><small>${where(e)}</small></span><span class="when">${dueLabel(e.dueAt)}</span></a>`;
    const main = `${secHead("Đến hạn kiểm tra lại", "Viết lại bằng lời của bạn, không cần mở tài liệu.")}
      ${due.length ? due.map(dueCard).join("") : `<section class="card pad"><p>Hôm nay chưa có mục nào đến hạn. Bạn có thể nghỉ ngơi hoặc ôn thêm theo môn.</p></section>`}
      ${soon.length ? `<section class="card pad"><h2>Sắp đến hạn</h2><div class="rows">${soon.map(row).join("")}</div></section>` : ""}
      ${box("Chưa làm được cũng không sao", "Ghi chú sẽ quay về “Đang tìm hiểu” để bạn xem lại. Mục đã hiểu được hẹn kiểm tra lại sau 3 ngày, rồi giãn dần.")}`;
    const groups = allSubjects().map((k) => ({ k, items: state.entries.filter((e) => e.subject === k).sort((a, b) => (a.status === "done") - (b.status === "done")) })).filter((g) => g.items.length);
    const side = `${secHead("Ôn thi theo môn", "Mục chưa hiểu xếp lên trước.")}${groups.map((g) => {
      const left = g.items.filter((e) => e.status !== "done").length;
      return `<section class="card pad exam"><div class="row-between"><h3>${subj(g.k)}</h3><small>${left ? `còn ${left} mục` : "đã hiểu hết"}</small></div>${g.items.map((e) => `<a href="#/entry/${e.id}"><i class="dot ${e.status}" title="${STATUS[e.status].label}"></i>${esc(e.title)}</a>`).join("")}</section>`;
    }).join("") || `<section class="card pad"><p>Chưa có ghi chú nào.</p></section>`}`;
    return `${head("Ôn tập", "Ôn lại những gì bạn đã hiểu, để không quên trước kỳ thi.")}${split(main, side)}`;
  }

  /* ---------- Tiến bộ ---------- */

  function viewProgress() {
    const start = weekStart(Date.now());
    const weeks = [3, 2, 1, 0].map((offset) => {
      const from = start - offset * 7 * DAY;
      const events = state.events.filter((ev) => { const t = new Date(ev.at).getTime(); return t >= from && t < from + 7 * DAY; });
      return { label: offset === 0 ? "Tuần này" : `${offset} tuần trước`, pass: events.filter((ev) => ev.type === "pass").length, retry: events.filter((ev) => ev.type === "retry").length, current: offset === 0 };
    });
    const totalPass = state.events.filter((ev) => ev.type === "pass").length;
    const totalRetry = state.events.filter((ev) => ev.type === "retry").length;
    const done = state.entries.filter((e) => e.status === "done").sort((a, b) => (b.lastCheck ? b.lastCheck.at : "").localeCompare(a.lastCheck ? a.lastCheck.at : ""));
    const max = Math.max(...weeks.map((w) => w.pass), 1);
    const now = weeks[3];
    const chart = `<div class="bars" role="img" aria-label="Số lần tự kiểm tra đạt mỗi tuần: ${weeks.map((w) => `${w.label} ${w.pass}`).join(", ")}">${weeks.map((w) => `<div class="bar-col" title="${w.label}: ${w.pass} lần đạt, ${w.retry} lần thử lại"><b>${w.pass}</b><div class="bar-track"><i class="${w.current ? "current" : ""}" style="height:${(w.pass / max) * 100}%"></i></div><small>${w.label}</small></div>`).join("")}</div>`;
    const main = `<section class="card pad"><h2>Từng chút một, qua mỗi tuần</h2><p>Số lần tự kiểm tra đạt mỗi tuần.</p>${chart}</section>
      ${secHead("Những điều đã sáng tỏ", "Những chỗ bạn đã tự giải thích được bằng lời của mình.")}
      ${done.length ? done.map((e) => `<a class="card done-card" href="#/entry/${e.id}"><small class="ok">✓ ${e.lastCheck ? ddmm(e.lastCheck.at) : "Đã hiểu"}</small><b>${esc(e.title)}</b><small>${where(e)}</small></a>`).join("") : `<p class="empty small">Khi bạn tự kiểm tra đạt một mục, nó sẽ xuất hiện ở đây.</p>`}`;
    const side = owlCard("Bạn đã không bỏ cuộc.", now.retry
      ? `Tuần này bạn đã thử lại ${now.retry} lần. Mỗi lần thử giúp bạn biết mình cần xem lại phần nào.`
      : `Bạn đã thử lại ${totalRetry} lần từ trước đến nay. Mỗi lần thử là một bước để hiểu thêm.`);
    return `${head("Tiến bộ của bạn", "Chỉ so với chính bạn. Không điểm số, không bảng xếp hạng.")}
      <div class="stats"><div class="card stat"><b>${pad(totalPass)}</b><span>Lần tự kiểm tra đạt</span></div><div class="card stat"><b>${pad(done.length)}</b><span>Ghi chú đã hiểu</span></div><div class="card stat"><b>${pad(totalRetry)}</b><span>Lần thử lại</span></div></div>
      ${split(main, side)}`;
  }

  function viewMissing() {
    return `<section class="empty-state"><h1>Không tìm thấy trang</h1><a class="btn" href="#/">Về sổ tay</a></section>`;
  }

  /* ---------- Hiển thị ---------- */

  function render(scroll = true) {
    const [name = "", a] = route();
    const views = {
      "": viewNotebook, new: viewNew, entry: () => viewEntry(a), ask: () => viewAsk(a), board: viewBoard, q: () => viewQuestion(a), group: () => viewGroup(a),
      review: () => (a ? viewEntry(a, true) : viewReview()), progress: viewProgress
    };
    app.innerHTML = (views[name] || viewMissing)();
    const tab = { ask: "board", board: "board", q: "board", group: "board", review: "review", progress: "progress" }[name] || "";
    document.querySelectorAll("[data-nav]").forEach((n) => {
      const active = n.dataset.nav === tab;
      n.classList.toggle("active", active);
      if (active) n.setAttribute("aria-current", "page"); else n.removeAttribute("aria-current");
    });
    const crumbs = { "": "Sổ tay", new: "Sổ tay / Ghi chỗ chưa hiểu", entry: "Sổ tay / Ghi chú", ask: "Hỏi đáp / Hỏi ẩn danh", board: "Hỏi đáp", q: "Hỏi đáp / Câu hỏi", group: "Hỏi đáp / Nhóm học theo chủ đề", review: a ? "Ôn tập / Kiểm tra lại" : "Ôn tập", progress: "Tiến bộ" };
    document.getElementById("crumb").textContent = crumbs[name] || "HUST Aha";
    const badge = document.getElementById("due-badge");
    const due = dueEntries().length;
    badge.textContent = due;
    badge.hidden = !due;
    if (scroll) window.scrollTo(0, 0);
  }

  function selfCheck(e, ok, text, review) {
    if (ok) {
      const firstPass = e.status !== "done";
      e.status = "done";
      e.passes += 1;
      e.interval = review && e.interval ? Math.min(e.interval * 2, 30) : 3;
      e.dueAt = new Date(startOfDay(Date.now()) + e.interval * DAY + 9 * 3600000).toISOString();
      e.lastCheck = { ok: true, text, at: new Date().toISOString() };
      logEvent("pass", e.id);
      save();
      toast(firstPass ? "Tuyệt! Ghi chú đã chuyển sang “Đã hiểu”." : `Bạn vẫn nhớ. Lần kiểm tra tiếp theo sau ${e.interval} ngày.`);
    } else {
      e.status = "doing";
      e.retries += 1;
      e.interval = 0;
      e.dueAt = null;
      e.lastCheck = { ok: false, text, at: new Date().toISOString() };
      logEvent("retry", e.id);
      save();
      toast("Đã ghi lại. Chưa được cũng không sao.");
    }
    if (location.hash === `#/entry/${e.id}`) render(false); else location.hash = `#/entry/${e.id}`;
  }

  function refreshAfterReply(routeName, id, message) {
    save();
    const active = document.activeElement;
    const typing = active && /INPUT|TEXTAREA/.test(active.tagName) && active.value;
    const [name, a] = route();
    if (name === routeName && a === id && !typing) render(false);
    else toast(message);
  }

  function readImage(file) {
    if (!file || !file.type.startsWith("image/")) return toast("Hãy chọn một tệp ảnh.");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        draft.image = canvas.toDataURL("image/jpeg", 0.75);
        render(false);
      };
      img.onerror = () => toast("Không đọc được ảnh này.");
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-action]");
    if (!el) return;
    const { action, id, value } = el.dataset;
    if (action === "filter-status") { filters.status = value; render(false); }
    if (action === "filter-subject") { filters.subject = value; render(false); }
    if (action === "clear-filters") { Object.assign(filters, { status: "", subject: "" }); render(false); }
    if (action === "pick-subject") { if (draft.subject !== value) draft.session = ""; draft.subject = value; render(false); }
    if (action === "add-subject-open") { draft.adding = true; render(false); focusNewSubject(); }
    if (action === "add-subject-cancel") { draft.adding = false; draft.newSubject = ""; render(false); }
    if (action === "add-subject") addSubject();
    if (action === "remove-subject") {
      state.subjects = state.subjects.filter((x) => x.id !== value);
      save();
      draft.subject = (state.subjects[0] || {}).id || "";
      draft.adding = !state.subjects.length;
      render(false);
      toast("Đã xóa môn khỏi danh sách.");
    }
    if (action === "use-topic") { draft.title = value; app.querySelector("[name=title]").value = value; }
    if (action === "remove-image") { draft.image = null; render(false); }
    if (action === "board-subject") { boardSubject = value; render(false); }
    if (action === "toggle-group") {
      if (!groupById(id)) return;
      const group = state.groups[id] ??= { joined: false, messages: [] };
      group.joined = !group.joined;
      save();
      render(false);
      app.querySelector(group.joined ? '[data-form="groupMessage"] textarea' : '[data-action="toggle-group"]')?.focus();
      toast(group.joined ? "Đã tham gia nhóm ẩn danh." : "Đã rời nhóm.");
    }
    if (action === "wonder") {
      const x = questionById(id);
      x.following = !x.following;
      save();
      render(false);
      if (x.following) toast("Bạn sẽ thấy câu trả lời mới trong câu hỏi này.");
    }
    if (action === "helpful") {
      const a = questionById(id).answers.find((y) => y.id === value);
      a.helpful = !a.helpful;
      save();
      render(false);
    }
    if (action === "reply") {
      replyTo = replyTo === value ? null : value;
      render(false);
      if (replyTo) app.querySelector(`[data-answer="${replyTo}"] textarea`)?.focus();
    }
    if (action === "reopen") {
      const e = entryById(id);
      e.notes = notesOf(e);
      Object.assign(e, { status: "doing", interval: 0, dueAt: null });
      save();
      render(false);
      toast("Đã mở lại. Chỗ này quay về “Đang tìm hiểu”.");
    }
    if (action === "resolve") {
      const x = questionById(id);
      x.resolved = !x.resolved;
      save();
      render(false);
      if (x.resolved) toast("Đã đánh dấu đã giải quyết.");
    }
    if (action === "reset" && confirm("Đặt lại dữ liệu mẫu để bắt đầu demo mới?")) {
      state = seedState();
      save();
      boardSubject = "";
      draft = freshDraft();
      Object.assign(filters, { status: "", subject: "" });
      if (location.hash === "#/" || !location.hash) render(); else location.hash = "#/";
      toast("Đã đặt lại dữ liệu mẫu.");
    }
  });

  function focusNewSubject() {
    const input = document.getElementById("new-subject");
    if (input) input.focus();
  }

  // Thêm môn do người dùng tự nhập. Tên trùng môn có sẵn thì dùng lại môn đó để giữ gợi ý chủ đề.
  function addSubject() {
    const name = (draft.newSubject || "").trim().replace(/\s+/g, " ");
    if (!name) { toast("Hãy nhập tên môn."); return focusNewSubject(); }
    const mine = state.subjects.find((x) => plain(x.name) === plain(name));
    if (mine) {
      draft.subject = mine.id;
      toast("Môn này đã có trong danh sách.");
    } else {
      const known = Object.keys(SUBJECTS).find((k) => plain(SUBJECTS[k]) === plain(name));
      const item = { id: known || `s${state.seq++}`, name: known ? SUBJECTS[known] : name };
      state.subjects.push(item);
      save();
      draft.subject = item.id;
      toast(`Đã thêm môn “${item.name}”.`);
    }
    draft.session = "";
    draft.adding = false;
    draft.newSubject = "";
    render(false);
  }

  // Enter trong ô tên môn mới chỉ thêm môn, không gửi cả form ghi chú.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && event.target.matches("[data-subject-input]")) {
      event.preventDefault();
      addSubject();
    }
  });

  // Giữ nội dung đang gõ ở form ghi chú khi đổi ngành, môn hoặc thêm ảnh.
  document.addEventListener("input", (event) => {
    const form = event.target.closest("[data-form=entry]");
    if (form && event.target.name in draft) draft[event.target.name] = event.target.value;
  });

  document.addEventListener("change", (event) => {
    const type = event.target.dataset.change;
    if (type === "image") readImage(event.target.files[0]);
  });

  const handlers = {
    entry(data) {
      if (!draft.subject) { toast("Hãy chọn hoặc thêm môn học."); return focusNewSubject(); }
      const typed = data.get("title").trim();
      const topic = matchTopic(draft.subject, typed);
      const existing = topic && state.entries.find((e) => e.topicId === topic.id);
      if (existing) {
        toast("Chỗ này đã có trong sổ tay của bạn.");
        location.hash = `#/entry/${existing.id}`;
        return;
      }
      const entry = newEntry(draft.subject, data.get("session").trim(), topic ? topic.name : typed, data.get("note").trim(), topic, draft.image);
      state.entries.unshift(entry);
      save();
      draft = freshDraft();
      toast("Đã lưu vào sổ tay.");
      location.hash = `#/entry/${entry.id}`;
    },
    note(data, id, submitter) {
      const e = entryById(id);
      const text = (data.get("text") || "").trim();
      const markDone = submitter && submitter.value === "done";
      if (!text && !markDone) return toast("Hãy viết ghi chú trước nhé.");
      const now = new Date().toISOString();
      if (text) e.notes = [...notesOf(e), { text, at: now }];
      if (markDone) {
        e.notes = notesOf(e);
        e.status = "done";
        e.passes += 1;
        e.interval = 3;
        e.dueAt = new Date(startOfDay(Date.now()) + e.interval * DAY + 9 * 3600000).toISOString();
        e.lastCheck = { ok: true, text: text || (e.notes.length ? e.notes[e.notes.length - 1].text : ""), at: now };
        logEvent("pass", e.id);
        toast("Tuyệt! Chỗ này đã được đánh dấu là đã xử lý được.");
      } else {
        if (e.status === "todo") e.status = "doing";
        toast("Đã lưu ghi chú.");
      }
      save();
      render(false);
    },
    check(data, id, submitter, form) {
      const ok = submitter && submitter.value === "pass";
      const text = (data.get("text") || "").trim();
      if (ok && text.length < MIN_EXPLAIN) return toast("Hãy viết vài dòng giải thích bằng lời của bạn trước nhé.");
      selfCheck(entryById(id), ok, text, !!form.dataset.review);
    },
    ask(data, id) {
      const entry = id ? entryById(id) : null;
      const subject = entry ? entry.subject : data.get("subject");
      if (!subject) return toast("Hãy chọn môn học.");
      const title = data.get("title").trim();
      const topic = entry && entry.topicId ? topicById(entry.topicId) : matchTopic(subject, title);
      const item = { id: `id${state.seq++}`, subject, topicId: topic ? topic.id : null, entryId: entry ? entry.id : null, who: "Bạn", title, body: data.get("body").trim(), mine: true, wonder: 0, following: false, resolved: false, at: new Date().toISOString(), answers: [] };
      state.questions.unshift(item);
      if (entry && entry.status === "todo") entry.status = "doing";
      save();
      location.hash = `#/q/${item.id}`;
      toast("Đã đăng ẩn danh.");
      setTimeout(() => {
        item.answers.push({ id: `a${state.seq++}`, who: ALIASES[1], text: topic ? topic.peerAnswer : SAMPLE_REPLY, mine: false, helpful: false });
        refreshAfterReply("q", item.id, "Câu hỏi của bạn có câu trả lời mới.");
      }, REPLY_DELAY);
    },
    groupMessage(data, id) {
      const group = state.groups[id];
      if (!group?.joined) return;
      const text = data.get("text").trim();
      if (!text || text.length > 400) return toast("Hãy viết chia sẻ từ 1 đến 400 ký tự.");
      group.messages.push({ text, at: new Date().toISOString() });
      save();
      render(false);
      app.querySelector('[data-form="groupMessage"] textarea')?.focus();
      toast("Đã gửi chia sẻ ẩn danh.");
    },
    answer(data, id) {
      questionById(id).answers.push({ id: `a${state.seq++}`, text: data.get("text").trim(), mine: true, helpful: false });
      save();
      render(false);
      toast("Đã gửi trả lời ẩn danh.");
    },
    reply(data, id, submitter, form) {
      const a = questionById(id)?.answers.find((y) => y.id === form.dataset.answer);
      if (!a) return;
      (a.replies ??= []).push({ id: `r${state.seq++}`, text: data.get("text").trim(), mine: true, at: new Date().toISOString() });
      replyTo = null;
      save();
      render(false);
      toast("Đã gửi trả lời ẩn danh.");
    }
  };

  document.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-form]");
    if (!form) return;
    event.preventDefault();
    const data = new FormData(form);
    if (data.has("title") && !data.get("title").trim()) return toast("Hãy nhập nội dung.");
    if ((form.dataset.form === "answer" || form.dataset.form === "reply") && !data.get("text").trim()) return toast("Hãy nhập nội dung.");
    handlers[form.dataset.form](data, form.dataset.id, event.submitter, form);
  });

  window.addEventListener("hashchange", () => render());
  render();
})();
