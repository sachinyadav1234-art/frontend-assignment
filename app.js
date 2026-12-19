// Redesigned "All work" screen.
// Loads real data from data/work-items.json and data/people-and-clients.json.

const STATUS_META = {
  blocked: {
    label: "Blocked",
    icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><polygon points="5.2,1.8 10.8,1.8 14.2,5.2 14.2,10.8 10.8,14.2 5.2,14.2 1.8,10.8 1.8,5.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5.4 5.4l5.2 5.2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    rank: 0,
  },
  client_review: {
    label: "Client review",
    icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.8V8l2.2 1.4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    rank: 1,
  },
  in_progress: {
    label: "In progress",
    icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 2a6 6 0 0 1 0 12Z" fill="currentColor"/></svg>`,
    rank: 2,
  },
  todo: {
    label: "To do",
    icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2.5 2"/></svg>`,
    rank: 3,
  },
  done: {
    label: "Done",
    icon: `<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.2 8.2l1.9 1.9 3.8-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    rank: 4,
  },
};

const PRIORITY_RANK = { urgent: 0, high: 1, normal: 2, low: 3 };
const PRIORITY_LABEL = { urgent: "Urgent", high: "High", normal: "Normal", low: "Low" };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const OVERLOAD_ROW_CAP = 12;

const GROUPS = [
  { key: "blocked", title: "Blocked", desc: "Cannot move until unblocked" },
  { key: "overdue", title: "Overdue", desc: "Past due date and still open" },
  { key: "today", title: "Due today", desc: "Scheduled to finish today" },
  { key: "next7", title: "Next 7 days", desc: "Coming up this week" },
  { key: "later", title: "Later", desc: "More than a week out" },
  { key: "done", title: "Done", desc: "Completed jobs" },
];

const appState = {
  today: "",
  rawItems: [],
  people: [],
  peopleByInitials: new Map(),
  clients: [],
  datasets: { normal: [], empty: [], overloaded: [] },
  datasetMode: "normal",
  filters: {
    search: "",
    client: "all",
    status: "all",
    due: "all",
    owner: "all",
    attentionOnly: false,
  },
  groupOpen: {
    blocked: true,
    overdue: true,
    today: true,
    next7: true,
    later: true,
    done: false,
  },
  groupExpandedAll: new Set(),
  activeDrawerId: null,
  lastFocusedBeforeDrawer: null,
};

const els = {};

function cacheElements() {
  const ids = [
    "sidebar",
    "sidebar-backdrop",
    "sidebar-close",
    "mobile-menu-btn",
    "nav-all-work",
    "nav-all-count",
    "nav-attention",
    "nav-attention-count",
    "nav-review",
    "nav-review-count",
    "client-links",
    "team-links",
    "today-eyebrow",
    "subtitle",
    "theme-toggle",
    "theme-label",
    "kpi-blocked",
    "kpi-blocked-count",
    "kpi-blocked-note",
    "kpi-overdue",
    "kpi-overdue-count",
    "kpi-overdue-note",
    "kpi-today",
    "kpi-today-count",
    "kpi-today-note",
    "filter-search",
    "filter-client",
    "filter-status",
    "filter-due",
    "clear-filters",
    "results-summary",
    "active-chips",
    "overload-banner",
    "overload-text",
    "work-sections",
    "drawer-backdrop",
    "detail-drawer",
    "drawer-id",
    "drawer-close",
    "drawer-title",
    "drawer-badges",
    "drawer-callout",
    "drawer-meta",
    "drawer-owners",
    "drawer-filter-client",
    "drawer-copy-id",
  ];
  for (const id of ids) {
    els[id] = document.getElementById(id);
  }
}

/* ---------- Date utilities (UTC-safe so timezone never shifts YYYY-MM-DD) ---------- */

function parseIsoUtc(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

function diffDays(iso, todayIso) {
  return Math.round((parseIsoUtc(iso) - parseIsoUtc(todayIso)) / 86400000);
}

function addDays(iso, offset) {
  const dt = new Date(parseIsoUtc(iso) + offset * 86400000);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatShortDate(iso) {
  const [, month, day] = iso.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

function formatFullDate(iso) {
  const dt = new Date(parseIsoUtc(iso));
  return `${WEEKDAYS[dt.getUTCDay()]}, ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCDate()}, ${dt.getUTCFullYear()}`;
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

/* ---------- Data enrichment & 5x overloaded simulation ---------- */

function getDueBucket(delta) {
  if (delta < 0) return "overdue";
  if (delta === 0) return "today";
  if (delta <= 7) return "next7";
  return "later";
}

function enrichItem(item, today, peopleMap) {
  const delta = diffDays(item.due, today);
  const isDone = item.status === "done";
  const isBlocked = item.status === "blocked";
  const isOverdue = !isDone && delta < 0;
  const isToday = !isDone && delta === 0;
  const dueBucket = getDueBucket(delta);

  let groupKey;
  if (isDone) groupKey = "done";
  else if (isBlocked) groupKey = "blocked";
  else groupKey = dueBucket;

  const ownerNames = item.owners.map((init) => {
    const person = peopleMap.get(init);
    return person ? `${init} ${person.name} ${person.role}` : init;
  });

  const searchText = [
    item.id,
    item.title,
    item.client,
    item.brand,
    item.type,
    STATUS_META[item.status]?.label || item.status,
    item.priority,
    ownerNames.join(" "),
  ].join(" ").toLowerCase();

  return {
    ...item,
    delta,
    isDone,
    isBlocked,
    isOverdue,
    isToday,
    dueBucket,
    groupKey,
    searchText,
  };
}

function buildOverloadedItems(baseItems, today) {
  const dateShifts = [0, -2, 3, -5, 6];
  const waveLabels = ["", " · Cut B", " · Social", " · Retainer", " · Q4 Push"];
  const statusRotation = ["todo", "in_progress", "client_review", "blocked", "done"];
  const priorities = ["low", "normal", "normal", "high", "urgent"];

  const out = [];
  let seq = 101;

  for (let wave = 0; wave < 5; wave++) {
    for (let idx = 0; idx < baseItems.length; idx++) {
      const src = baseItems[idx];
      if (wave === 0) {
        out.push({ ...src });
        seq++;
        continue;
      }

      const id = `WRD-${seq++}`;
      const shiftedDue = addDays(src.due, dateShifts[wave] + ((idx % 3) - 1));
      const newStatus =
        (idx + wave) % 13 === 0
          ? "blocked"
          : (idx + wave) % 7 === 0
            ? statusRotation[(idx + wave) % statusRotation.length]
            : src.status;
      const newPriority = (idx + wave) % 9 === 0 ? priorities[(idx + wave) % priorities.length] : src.priority;

      out.push({
        ...src,
        id,
        title: `${src.title}${waveLabels[wave]}`,
        due: shiftedDue,
        status: newStatus,
        priority: newPriority,
      });
    }
  }
  return out;
}

function getRelativeDueLabel(item) {
  if (item.isDone) return "Completed";
  if (item.delta < 0) return `${Math.abs(item.delta)}d late`;
  if (item.delta === 0) return "Today";
  if (item.delta === 1) return "Tomorrow";
  return `In ${item.delta}d`;
}

function getActiveDataset() {
  return appState.datasets[appState.datasetMode] || [];
}

function hasActiveFilters() {
  const f = appState.filters;
  return (
    f.search.trim() !== "" ||
    f.client !== "all" ||
    f.status !== "all" ||
    f.due !== "all" ||
    f.owner !== "all" ||
    f.attentionOnly
  );
}

function filterItems(items) {
  const f = appState.filters;
  const q = f.search.trim().toLowerCase();

  return items.filter((item) => {
    if (f.attentionOnly && !(item.isBlocked || item.isOverdue || item.isToday)) return false;
    if (f.client !== "all" && item.client !== f.client) return false;
    if (f.status !== "all" && item.status !== f.status) return false;
    if (f.due !== "all") {
      if (item.isDone) return false;
      if (item.dueBucket !== f.due) return false;
    }
    if (f.owner !== "all" && !item.owners.includes(f.owner)) return false;
    if (q && !item.searchText.includes(q)) return false;
    return true;
  });
}

function sortGroupItems(items, groupKey) {
  return [...items].sort((a, b) => {
    if (groupKey === "blocked" || groupKey === "overdue") {
      if (a.due !== b.due) return a.due.localeCompare(b.due);
      const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pDiff !== 0) return pDiff;
      return a.id.localeCompare(b.id);
    }
    if (groupKey === "today") {
      // Surface unstarted todo / urgent items at the top of today's list.
      const aUnstarted = a.status === "todo" ? 0 : a.status === "client_review" ? 1 : 2;
      const bUnstarted = b.status === "todo" ? 0 : b.status === "client_review" ? 1 : 2;
      if (aUnstarted !== bUnstarted) return aUnstarted - bUnstarted;
      const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (pDiff !== 0) return pDiff;
      return a.id.localeCompare(b.id);
    }
    if (groupKey === "done") {
      if (a.due !== b.due) return b.due.localeCompare(a.due);
      return a.id.localeCompare(b.id);
    }
    if (a.due !== b.due) return a.due.localeCompare(b.due);
    return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  });
}

/* ---------- Rendering ---------- */

function renderStatusBadge(status) {
  const meta = STATUS_META[status] || STATUS_META.todo;
  return `<span class="status-badge status-${escapeHtml(status)}">${meta.icon}<span>${escapeHtml(meta.label)}</span></span>`;
}

function renderPriorityIndicator(item, compact = false) {
  if (item.isDone) {
    return compact ? "" : `<span class="priority-badge">${escapeHtml(PRIORITY_LABEL[item.priority])}</span>`;
  }
  if (item.priority === "urgent") {
    return `<span class="priority-badge priority-urgent">Urgent</span>`;
  }
  if (item.priority === "high") {
    return `<span class="priority-badge priority-high">High</span>`;
  }
  if (item.priority === "low") {
    return compact ? "" : `<span class="priority-badge priority-low">Low</span>`;
  }
  return compact ? "" : `<span class="priority-normal-quiet">—</span>`;
}

function renderOwnerChips(owners) {
  return owners
    .map((init) => {
      const person = appState.peopleByInitials.get(init);
      const title = person ? `${person.name} · ${person.role}` : init;
      return `<span class="owner-chip" title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}">${escapeHtml(init)}</span>`;
    })
    .join("");
}

function renderRow(item) {
  const railClass = item.isDone
    ? ""
    : item.isBlocked
      ? "rail-blocked"
      : item.isOverdue
        ? "rail-overdue"
        : item.isToday
          ? "rail-today"
          : "";

  const dueClass = item.isDone
    ? "is-done"
    : item.isOverdue
      ? "is-overdue"
      : item.isToday
        ? "is-today"
        : "";

  const relLabel = getRelativeDueLabel(item);
  const inlinePriority = renderPriorityIndicator(item, true);

  return `
    <button type="button" class="work-row ${railClass} ${item.isDone ? "is-done" : ""}" data-job-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(`${item.id}: ${item.title}, ${STATUS_META[item.status].label}, ${relLabel}`)}">
      <span class="row-main">
        <span class="row-title-line">
          <span class="row-title">${escapeHtml(item.title)}</span>
          <span class="row-id">${escapeHtml(item.id)}</span>
        </span>
        <span class="row-meta">${escapeHtml(item.client)}<span class="row-meta-sep" aria-hidden="true">·</span>${escapeHtml(item.brand)}<span class="row-meta-sep" aria-hidden="true">·</span>${escapeHtml(item.type)}</span>
      </span>
      <span class="row-status-wrap">
        ${renderStatusBadge(item.status)}
        ${inlinePriority ? `<span class="row-priority-inline">${inlinePriority}</span>` : ""}
      </span>
      <span class="row-priority">${renderPriorityIndicator(item, false)}</span>
      <span class="row-owners">${renderOwnerChips(item.owners)}</span>
      <span class="row-due">
        <span class="due-relative ${dueClass}">${escapeHtml(relLabel)}</span>
        <span class="due-date">${escapeHtml(formatShortDate(item.due))}</span>
      </span>
    </button>
  `;
}

function renderSidebar(allItems) {
  const openItems = allItems.filter((i) => !i.isDone);
  const attentionCount = openItems.filter((i) => i.isBlocked || i.isOverdue || i.isToday).length;
  const reviewCount = openItems.filter((i) => i.status === "client_review").length;

  els["nav-all-count"].textContent = allItems.length;
  els["nav-attention-count"].textContent = attentionCount;
  els["nav-review-count"].textContent = reviewCount;

  const f = appState.filters;
  const isDefaultAll = !f.attentionOnly && f.client === "all" && f.status === "all" && f.owner === "all" && f.due === "all";
  setNavActive(els["nav-all-work"], isDefaultAll);
  setNavActive(els["nav-attention"], f.attentionOnly);
  setNavActive(els["nav-review"], !f.attentionOnly && f.status === "client_review" && f.client === "all" && f.owner === "all");

  // Clients list with live urgency counts
  const clientStats = new Map();
  for (const client of appState.clients) {
    clientStats.set(client.name, { open: 0, late: 0, blocked: 0 });
  }
  for (const item of openItems) {
    const stat = clientStats.get(item.client) || { open: 0, late: 0, blocked: 0 };
    stat.open++;
    if (item.isOverdue) stat.late++;
    if (item.isBlocked) stat.blocked++;
    clientStats.set(item.client, stat);
  }

  els["client-links"].innerHTML = [...clientStats.entries()]
    .map(([name, stat]) => {
      const active = f.client === name;
      const badges = [];
      if (stat.blocked > 0) badges.push(`<span class="nav-count nav-count-blocked" title="${stat.blocked} blocked">${stat.blocked} blk</span>`);
      if (stat.late > 0) badges.push(`<span class="nav-count nav-count-alert" title="${stat.late} overdue">${stat.late} late</span>`);
      if (badges.length === 0) badges.push(`<span class="nav-count">${stat.open}</span>`);

      return `
        <button type="button" class="nav-link ${active ? "is-active" : ""}" data-client-filter="${escapeHtml(name)}" ${active ? 'aria-current="true"' : ""}>
          <span class="nav-link-text">${escapeHtml(name)}</span>
          <span class="nav-link-meta">${badges.join("")}</span>
        </button>
      `;
    })
    .join("");

  // Team list from people-and-clients.json with live open count
  const ownerCounts = new Map();
  for (const p of appState.people) ownerCounts.set(p.initials, 0);
  for (const item of openItems) {
    for (const init of item.owners) {
      ownerCounts.set(init, (ownerCounts.get(init) || 0) + 1);
    }
  }

  els["team-links"].innerHTML = appState.people
    .map((p) => {
      const active = f.owner === p.initials;
      const count = ownerCounts.get(p.initials) || 0;
      return `
        <button type="button" class="nav-link ${active ? "is-active" : ""}" data-owner-filter="${escapeHtml(p.initials)}" title="${escapeHtml(`${p.name} · ${p.role}`)}" ${active ? 'aria-current="true"' : ""}>
          <span class="nav-owner-wrap">
            <span class="nav-owner-badge" aria-hidden="true">${escapeHtml(p.initials)}</span>
            <span class="nav-link-text">${escapeHtml(p.name)}</span>
          </span>
          <span class="nav-count">${count}</span>
        </button>
      `;
    })
    .join("");
}

function setNavActive(el, active) {
  el.classList.toggle("is-active", active);
  if (active) el.setAttribute("aria-current", "page");
  else el.removeAttribute("aria-current");
}

function renderTriageStrip(allItems) {
  const open = allItems.filter((i) => !i.isDone);
  const blocked = open.filter((i) => i.isBlocked);
  const blockedLate = blocked.filter((i) => i.isOverdue).length;
  const overdue = open.filter((i) => i.isOverdue);
  const overdueReview = overdue.filter((i) => i.status === "client_review").length;
  const today = open.filter((i) => i.isToday);
  const todayTodo = today.filter((i) => i.status === "todo").length;

  els["kpi-blocked-count"].textContent = blocked.length;
  els["kpi-blocked-note"].textContent =
    blocked.length === 0
      ? "Nothing blocked right now"
      : blockedLate > 0
        ? `${blockedLate} also overdue · pinned first`
        : "Upcoming jobs waiting on blockers";

  els["kpi-overdue-count"].textContent = overdue.length;
  els["kpi-overdue-note"].textContent =
    overdue.length === 0
      ? "All open jobs on schedule"
      : `${blockedLate > 0 ? `${blockedLate} in Blocked · ` : ""}${overdueReview} in client review`;

  els["kpi-today-count"].textContent = today.length;
  els["kpi-today-note"].textContent =
    today.length === 0
      ? "No open jobs due today"
      : todayTodo > 0
        ? `${todayTodo} still to do · ${today.length - todayTodo} moving`
        : "All active and moving";

  const f = appState.filters;
  const blockedSelected = f.status === "blocked" && !f.attentionOnly;
  const overdueSelected = f.due === "overdue" && f.status === "all" && !f.attentionOnly;
  const todaySelected = f.due === "today" && f.status === "all" && !f.attentionOnly;

  els["kpi-blocked"].classList.toggle("is-selected", blockedSelected);
  els["kpi-blocked"].setAttribute("aria-pressed", String(blockedSelected));
  els["kpi-overdue"].classList.toggle("is-selected", overdueSelected);
  els["kpi-overdue"].setAttribute("aria-pressed", String(overdueSelected));
  els["kpi-today"].classList.toggle("is-selected", todaySelected);
  els["kpi-today"].setAttribute("aria-pressed", String(todaySelected));
}

function renderFilterChips() {
  const f = appState.filters;
  const chips = [];
  if (f.attentionOnly) chips.push({ key: "attention", label: "Needs attention" });
  if (f.client !== "all") chips.push({ key: "client", label: `Client: ${f.client}` });
  if (f.status !== "all") chips.push({ key: "status", label: `Status: ${STATUS_META[f.status].label}` });
  if (f.due !== "all") {
    const dueLabels = { overdue: "Overdue", today: "Due today", next7: "Next 7 days", later: "Later" };
    chips.push({ key: "due", label: `Due: ${dueLabels[f.due]}` });
  }
  if (f.owner !== "all") {
    const person = appState.peopleByInitials.get(f.owner);
    chips.push({ key: "owner", label: `Owner: ${person ? person.name : f.owner}` });
  }
  if (f.search.trim()) chips.push({ key: "search", label: `"${f.search.trim()}"` });

  els["active-chips"].innerHTML = chips
    .map(
      (c) =>
        `<button type="button" class="filter-chip" data-remove-filter="${c.key}" aria-label="Remove filter ${escapeHtml(c.label)}"><span>${escapeHtml(c.label)}</span><span class="filter-chip-x" aria-hidden="true">×</span></button>`
    )
    .join("");
}

function renderWorkSections(allItems, filtered) {
  const filtering = hasActiveFilters();
  const isOverloaded = appState.datasetMode === "overloaded";

  // Header subtitle
  const openCount = allItems.filter((i) => !i.isDone).length;
  const doneCount = allItems.length - openCount;
  const clientCount = new Set(allItems.map((i) => i.client)).size;
  els["subtitle"].textContent =
    allItems.length === 0
      ? "No jobs in this workspace yet"
      : `${openCount} open across ${clientCount} clients · ${doneCount} done`;

  // Overloaded notice
  els["overload-banner"].hidden = !isOverloaded;
  if (isOverloaded) {
    els["overload-text"].textContent = `Overloaded view: ${allItems.length} jobs (5x normal data). Sections show up to ${OVERLOAD_ROW_CAP} rows at a time and lower-urgency groups start collapsed.`;
  }

  // Results bar
  els["clear-filters"].hidden = !filtering;
  els["results-summary"].textContent =
    allItems.length === 0
      ? "Showing 0 jobs."
      : filtering
        ? `Showing ${filtered.length} of ${allItems.length} jobs.`
        : `Showing all ${allItems.length} jobs, grouped by urgency.`;
  renderFilterChips();

  // Empty dataset state
  if (allItems.length === 0) {
    els["work-sections"].innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="6" y="9" width="28" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <path d="M6 16h28M14 23h12M14 28h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
        <h2>Nothing scheduled yet</h2>
        <p>This empty state simulates a clean workspace with zero active or completed jobs. Switch back to Normal to inspect the studio's 50 real jobs.</p>
        <button type="button" class="empty-action" id="empty-restore-normal">Load normal data (50 jobs)</button>
      </div>
    `;
    document.getElementById("empty-restore-normal")?.addEventListener("click", () => setDatasetMode("normal"));
    return;
  }

  // Filtered-empty state
  if (filtered.length === 0) {
    els["work-sections"].innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="18" cy="18" r="10" fill="none" stroke="currentColor" stroke-width="1.8"/>
          <path d="M25.5 25.5L33 33M14.5 18h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
        <h2>No jobs match these filters</h2>
        <p>Try widening your search or clearing one of the active filters to see matching work again.</p>
        <button type="button" class="empty-action" id="empty-clear-filters">Clear all filters</button>
      </div>
    `;
    document.getElementById("empty-clear-filters")?.addEventListener("click", clearFilters);
    return;
  }

  // Bucket items into mutually exclusive urgency groups
  const buckets = new Map(GROUPS.map((g) => [g.key, []]));
  for (const item of filtered) {
    buckets.get(item.groupKey).push(item);
  }

  const sectionsHtml = GROUPS.map((g) => {
    const items = sortGroupItems(buckets.get(g.key), g.key);
    if (items.length === 0) return "";

    // Auto-open relevant groups when user explicitly filters for them
    const forceOpen =
      (g.key === "done" && appState.filters.status === "done") ||
      (filtering && items.length <= 25 && g.key !== "done") ||
      (g.key === "blocked" && appState.filters.status === "blocked") ||
      (g.key === "overdue" && appState.filters.due === "overdue") ||
      (g.key === "today" && appState.filters.due === "today") ||
      (g.key === "next7" && appState.filters.due === "next7") ||
      (g.key === "later" && appState.filters.due === "later");

    const isOpen = forceOpen || appState.groupOpen[g.key];
    const shouldCap = isOverloaded && !appState.groupExpandedAll.has(g.key) && items.length > OVERLOAD_ROW_CAP;
    const visibleItems = shouldCap ? items.slice(0, OVERLOAD_ROW_CAP) : items;

    const extraBtn =
      isOverloaded && items.length > OVERLOAD_ROW_CAP
        ? `<button type="button" class="group-more-btn" data-toggle-more="${g.key}">${
            shouldCap ? `Show all ${items.length} ${g.title.toLowerCase()} jobs` : `Show fewer (top ${OVERLOAD_ROW_CAP})`
          }</button>`
        : "";

    return `
      <section class="work-group work-group-${g.key} ${isOpen ? "is-open" : ""}" aria-labelledby="group-heading-${g.key}">
        <button type="button" class="group-header" data-toggle-group="${g.key}" aria-expanded="${String(isOpen)}" aria-controls="group-body-${g.key}">
          <span class="group-header-left">
            <svg class="group-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
            <h2 class="group-title" id="group-heading-${g.key}">${escapeHtml(g.title)}</h2>
            <span class="group-count">${items.length}</span>
          </span>
          <span class="group-desc">${escapeHtml(g.desc)}</span>
        </button>
        <div class="group-body" id="group-body-${g.key}">
          ${visibleItems.map(renderRow).join("")}
          ${extraBtn}
        </div>
      </section>
    `;
  }).join("");

  els["work-sections"].innerHTML = sectionsHtml;
}

function renderAll() {
  const allItems = getActiveDataset();
  const filtered = filterItems(allItems);
  renderSidebar(allItems);
  renderTriageStrip(allItems);
  renderWorkSections(allItems, filtered);
}

/* ---------- Detail Drawer ---------- */

function buildTriageCallout(item) {
  if (item.isDone) {
    return {
      cls: "is-done",
      text: `Completed. Due date was ${formatFullDate(item.due)}. Priority (${PRIORITY_LABEL[item.priority]}) is muted here so it doesn't compete with active deadlines.`,
    };
  }
  if (item.isBlocked && item.isOverdue) {
    return {
      cls: "is-blocked",
      text: `Highest risk: ${Math.abs(item.delta)} day${Math.abs(item.delta) === 1 ? "" : "s"} overdue and currently blocked. Needs unblocking before the team can move it forward.`,
    };
  }
  if (item.isBlocked) {
    return {
      cls: "is-blocked",
      text: `Blocked and waiting on an external dependency or decision. Due in ${item.delta} day${item.delta === 1 ? "" : "s"} (${formatShortDate(item.due)}).`,
    };
  }
  if (item.isOverdue) {
    const statusHint =
      item.status === "client_review"
        ? "Waiting on client review past deadline — follow up with the client."
        : item.status === "todo"
          ? "Has not started yet and is past deadline."
          : "Work is in progress past deadline.";
    return {
      cls: "",
      text: `${Math.abs(item.delta)} day${Math.abs(item.delta) === 1 ? "" : "s"} overdue. ${statusHint}`,
    };
  }
  if (item.isToday) {
    const statusHint =
      item.status === "todo"
        ? "Still in To do — confirm owner availability today."
        : item.status === "client_review"
          ? "In client review and due end of day."
          : "Actively in progress for today's deadline.";
    return {
      cls: "is-today",
      text: `Due today (${formatFullDate(item.due)}). ${statusHint}`,
    };
  }
  return null;
}

function openDrawer(jobId, triggerEl) {
  const item = getActiveDataset().find((i) => i.id === jobId);
  if (!item) return;

  appState.activeDrawerId = jobId;
  appState.lastFocusedBeforeDrawer = triggerEl || document.activeElement;

  els["drawer-id"].textContent = item.id;
  els["drawer-title"].textContent = item.title;
  els["drawer-badges"].innerHTML = `
    ${renderStatusBadge(item.status)}
    <span class="priority-badge ${!item.isDone && (item.priority === "urgent" || item.priority === "high") ? `priority-${item.priority}` : ""}">
      ${escapeHtml(PRIORITY_LABEL[item.priority])} priority
    </span>
  `;

  const callout = buildTriageCallout(item);
  if (callout) {
    els["drawer-callout"].hidden = false;
    els["drawer-callout"].className = `drawer-callout ${callout.cls}`;
    els["drawer-callout"].textContent = callout.text;
  } else {
    els["drawer-callout"].hidden = true;
  }

  els["drawer-meta"].innerHTML = `
    <div><dt>Client</dt><dd>${escapeHtml(item.client)}</dd></div>
    <div><dt>Brand</dt><dd>${escapeHtml(item.brand)}</dd></div>
    <div><dt>Deliverable</dt><dd>${escapeHtml(item.type)}</dd></div>
    <div><dt>Due date</dt><dd>${escapeHtml(formatFullDate(item.due))}<br><span class="due-date">${escapeHtml(getRelativeDueLabel(item))}</span></dd></div>
  `;

  els["drawer-owners"].innerHTML = item.owners
    .map((init) => {
      const person = appState.peopleByInitials.get(init);
      return `
        <li class="team-detail-item">
          <span class="nav-owner-badge" aria-hidden="true">${escapeHtml(init)}</span>
          <span>
            <span class="team-detail-name">${escapeHtml(person ? person.name : init)}</span><br>
            <span class="team-detail-role">${escapeHtml(person ? person.role : "Team member")}</span>
          </span>
        </li>
      `;
    })
    .join("");

  els["drawer-filter-client"].textContent = `Filter by ${item.client}`;
  els["drawer-filter-client"].onclick = () => {
    appState.filters.client = item.client;
    appState.filters.attentionOnly = false;
    els["filter-client"].value = item.client;
    closeDrawer();
    renderAll();
  };

  els["drawer-copy-id"].textContent = "Copy job ID";
  els["drawer-copy-id"].onclick = async () => {
    try {
      await navigator.clipboard.writeText(item.id);
      els["drawer-copy-id"].textContent = `Copied ${item.id}`;
    } catch {
      els["drawer-copy-id"].textContent = item.id;
    }
  };

  els["drawer-backdrop"].hidden = false;
  els["detail-drawer"].hidden = false;
  els["drawer-close"].focus();
}

function closeDrawer() {
  if (els["detail-drawer"].hidden) return;
  els["detail-drawer"].hidden = true;
  els["drawer-backdrop"].hidden = true;
  appState.activeDrawerId = null;
  if (appState.lastFocusedBeforeDrawer && typeof appState.lastFocusedBeforeDrawer.focus === "function") {
    appState.lastFocusedBeforeDrawer.focus();
  }
}

/* ---------- Mobile sidebar ---------- */

function openMobileSidebar() {
  els["sidebar"].classList.add("is-open");
  els["sidebar-backdrop"].hidden = false;
  els["mobile-menu-btn"].setAttribute("aria-expanded", "true");
  els["sidebar-close"].focus();
}

function closeMobileSidebar() {
  if (!els["sidebar"].classList.contains("is-open")) return;
  els["sidebar"].classList.remove("is-open");
  els["sidebar-backdrop"].hidden = true;
  els["mobile-menu-btn"].setAttribute("aria-expanded", "false");
}

/* ---------- Filter & State actions ---------- */

function syncFilterInputs() {
  els["filter-search"].value = appState.filters.search;
  els["filter-client"].value = appState.filters.client;
  els["filter-status"].value = appState.filters.status;
  els["filter-due"].value = appState.filters.due;
}

function clearFilters() {
  appState.filters = {
    search: "",
    client: "all",
    status: "all",
    due: "all",
    owner: "all",
    attentionOnly: false,
  };
  syncFilterInputs();
  renderAll();
}

function setDatasetMode(mode) {
  appState.datasetMode = mode;
  appState.groupExpandedAll.clear();

  if (mode === "overloaded") {
    appState.groupOpen = { blocked: true, overdue: true, today: true, next7: false, later: false, done: false };
  } else {
    appState.groupOpen = { blocked: true, overdue: true, today: true, next7: true, later: true, done: false };
  }

  document.querySelectorAll(".state-btn").forEach((btn) => {
    const active = btn.dataset.state === mode;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  closeDrawer();
  renderAll();
}

/* ---------- Theme ---------- */

function updateThemeButton() {
  const isDark = document.documentElement.dataset.theme === "dark";
  els["theme-label"].textContent = isDark ? "Light" : "Dark";
  els["theme-toggle"].setAttribute("aria-label", `Switch to ${isDark ? "light" : "dark"} theme`);
  els["theme-toggle"].setAttribute("aria-pressed", String(isDark));
}

function bindTheme() {
  updateThemeButton();
  els["theme-toggle"].addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("workspace-theme", next);
    } catch {
      // Ignore storage errors in private browsing.
    }
    updateThemeButton();
  });

  const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
  mq?.addEventListener?.("change", (e) => {
    try {
      if (localStorage.getItem("workspace-theme")) return;
    } catch {
      // Ignore.
    }
    document.documentElement.dataset.theme = e.matches ? "dark" : "light";
    updateThemeButton();
  });
}

/* ---------- Events ---------- */

function bindEvents() {
  bindTheme();

  // State switcher
  document.querySelectorAll(".state-btn").forEach((btn) => {
    btn.addEventListener("click", () => setDatasetMode(btn.dataset.state));
  });

  // Mobile sidebar
  els["mobile-menu-btn"].addEventListener("click", openMobileSidebar);
  els["sidebar-close"].addEventListener("click", closeMobileSidebar);
  els["sidebar-backdrop"].addEventListener("click", closeMobileSidebar);

  // Sidebar primary views
  els["nav-all-work"].addEventListener("click", () => {
    clearFilters();
    closeMobileSidebar();
  });
  els["nav-attention"].addEventListener("click", () => {
    clearFilters();
    appState.filters.attentionOnly = true;
    renderAll();
    closeMobileSidebar();
  });
  els["nav-review"].addEventListener("click", () => {
    clearFilters();
    appState.filters.status = "client_review";
    syncFilterInputs();
    renderAll();
    closeMobileSidebar();
  });

  // Sidebar dynamic client & team clicks
  els["client-links"].addEventListener("click", (e) => {
    const btn = e.target.closest("[data-client-filter]");
    if (!btn) return;
    const client = btn.dataset.clientFilter;
    appState.filters.client = appState.filters.client === client ? "all" : client;
    appState.filters.attentionOnly = false;
    syncFilterInputs();
    renderAll();
    closeMobileSidebar();
  });

  els["team-links"].addEventListener("click", (e) => {
    const btn = e.target.closest("[data-owner-filter]");
    if (!btn) return;
    const owner = btn.dataset.ownerFilter;
    appState.filters.owner = appState.filters.owner === owner ? "all" : owner;
    appState.filters.attentionOnly = false;
    renderAll();
    closeMobileSidebar();
  });

  // Triage KPI card quick filters
  els["kpi-blocked"].addEventListener("click", () => {
    const active = appState.filters.status === "blocked" && !appState.filters.attentionOnly;
    clearFilters();
    if (!active) {
      appState.filters.status = "blocked";
      syncFilterInputs();
      renderAll();
    }
  });
  els["kpi-overdue"].addEventListener("click", () => {
    const active = appState.filters.due === "overdue" && appState.filters.status === "all" && !appState.filters.attentionOnly;
    clearFilters();
    if (!active) {
      appState.filters.due = "overdue";
      syncFilterInputs();
      renderAll();
    }
  });
  els["kpi-today"].addEventListener("click", () => {
    const active = appState.filters.due === "today" && appState.filters.status === "all" && !appState.filters.attentionOnly;
    clearFilters();
    if (!active) {
      appState.filters.due = "today";
      syncFilterInputs();
      renderAll();
    }
  });

  // Filter controls
  els["filter-search"].addEventListener("input", (e) => {
    appState.filters.search = e.target.value;
    renderAll();
  });
  els["filter-client"].addEventListener("change", (e) => {
    appState.filters.client = e.target.value;
    renderAll();
  });
  els["filter-status"].addEventListener("change", (e) => {
    appState.filters.status = e.target.value;
    renderAll();
  });
  els["filter-due"].addEventListener("change", (e) => {
    appState.filters.due = e.target.value;
    renderAll();
  });
  els["clear-filters"].addEventListener("click", clearFilters);

  // Removable filter chips
  els["active-chips"].addEventListener("click", (e) => {
    const chip = e.target.closest("[data-remove-filter]");
    if (!chip) return;
    const key = chip.dataset.removeFilter;
    if (key === "attention") appState.filters.attentionOnly = false;
    else if (key === "search") appState.filters.search = "";
    else appState.filters[key] = "all";
    syncFilterInputs();
    renderAll();
  });

  // Delegated work section interactions
  els["work-sections"].addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-toggle-group]");
    if (toggle) {
      const key = toggle.dataset.toggleGroup;
      appState.groupOpen[key] = !appState.groupOpen[key];
      renderAll();
      return;
    }

    const more = e.target.closest("[data-toggle-more]");
    if (more) {
      const key = more.dataset.toggleMore;
      if (appState.groupExpandedAll.has(key)) appState.groupExpandedAll.delete(key);
      else appState.groupExpandedAll.add(key);
      renderAll();
      return;
    }

    const row = e.target.closest("[data-job-id]");
    if (row) {
      openDrawer(row.dataset.jobId, row);
    }
  });

  // Detail drawer close
  els["drawer-close"].addEventListener("click", closeDrawer);
  els["drawer-backdrop"].addEventListener("click", closeDrawer);

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDrawer();
      closeMobileSidebar();
    }
  });
}

/* ---------- Boot ---------- */

async function main() {
  cacheElements();
  bindEvents();

  try {
    const [workRes, metaRes] = await Promise.all([
      fetch("data/work-items.json"),
      fetch("data/people-and-clients.json"),
    ]);
    if (!workRes.ok || !metaRes.ok) throw new Error("Failed to load data files.");

    const workData = await workRes.json();
    const metaData = await metaRes.json();

    appState.today = workData.today;
    appState.rawItems = workData.items;
    appState.people = metaData.people;
    appState.peopleByInitials = new Map(metaData.people.map((p) => [p.initials, p]));
    appState.clients = metaData.clients;

    const normal = workData.items.map((item) => enrichItem(item, workData.today, appState.peopleByInitials));
    const overloaded = buildOverloadedItems(workData.items, workData.today).map((item) =>
      enrichItem(item, workData.today, appState.peopleByInitials)
    );
    appState.datasets = { normal, empty: [], overloaded };

    els["today-eyebrow"].textContent = `Production · ${formatFullDate(workData.today)}`;

    // Populate client filter select from real data
    els["filter-client"].innerHTML =
      `<option value="all">All clients</option>` +
      metaData.clients.map((c) => `<option value="${escapeHtml(c.name)}">${escapeHtml(c.name)}</option>`).join("");

    renderAll();
  } catch (err) {
    els["subtitle"].textContent = "Could not load data";
    els["work-sections"].innerHTML = `
      <div class="empty-state">
        <h2>Could not load work data</h2>
        <p>Serve this folder over HTTP (for example <code>python3 -m http.server 8000</code> or <code>npx serve .</code>) so the browser can fetch <code>data/work-items.json</code>.</p>
      </div>
    `;
  }
}

main();
