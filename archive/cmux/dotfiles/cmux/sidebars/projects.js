// projects: a herdr-style sidebar. Workspaces grouped under the repo they run
// in, one letter avatar per project, a session row per workspace with its age
// and a state mark, and an "Active" block at the bottom listing what is
// working right now.
//
// A project is the workspace's directory. Nothing is stored: grouping, order
// of projects (first appearance in workspace order), and colours (hashed from
// the repo name) are all derived from live data, so this sidebar and `agents`
// can be swapped freely.
//
//   cmux sidebar select projects
//
// State words follow the agent lifecycle (see agents.js). A workspace with an
// unread notification you haven't looked at shows the orange mark until viewed.
// A workspace progress bar (the subagent plugin publishes one while delegates
// run) counts as working.

const MAX_ROWS = 60;
const REPO_PREFIX = /^lrl-xai-/;

// Avatar palette, picked by hashing the repo name so a project keeps its
// colour across restarts without any stored state.
const PALETTE = ["#3EA8A2", "#7C6AE0", "#4CAF6E", "#9B6AE0", "#E0894C", "#D9607A", "#4C8FE0", "#C8A64C"];
const WORKING = "#5FCB8A";
const ATTENTION = "#F0A04B";
const DIM = "tertiary";

const list = (v) => (Array.isArray(v) ? v : []);
const num = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);

function hashColor(s) {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

const dirOf = (w) => String((w && (w.current_directory || w.directory || w.cwd)) || "").replace(/\/+$/, "");
const dirBaseOf = (w) => dirOf(w).split("/").pop() || "";
const repoName = (w) => dirBaseOf(w).replace(REPO_PREFIX, "") || "untitled";

// cmux composes the title as `<glyph> - <chat> - <repo-basename>`; the repo is
// the project header, so the row keeps just the chat part.
function cleanTitle(w) {
  let t = (w && w.title) || "untitled";
  t = t.replace(/^π\s*-\s*/, "");
  const base = dirBaseOf(w);
  if (base) {
    const suf = " - " + base;
    if (t.endsWith(suf)) t = t.slice(0, -suf.length);
  }
  return t;
}

function fmtAge(secs) {
  const s = Math.max(0, Math.floor(secs));
  if (s < 60) return s + "s";
  const m = Math.floor(s / 60);
  if (m < 60) return m + "m";
  const h = Math.floor(m / 60);
  return h < 48 ? h + "h" : Math.floor(h / 24) + "d";
}

// ---------------------------------------------------------------------------
// Agent state. The hook store can emit several records for one surface with
// conflicting lifecycles; keep the freshest, and a live turn on a tie.
const LIVE = { working: 4, needs_input: 2, idle: 1, ended: 0 };
const RANK = { needs_input: 4, working: 3, idle: 2, ended: 1 };

function dedupeSurfaces(agents) {
  const best = new Map();
  for (const a of agents) {
    const key = a.surfaceId ?? a.pid ?? a.id ?? a;
    const t = num(a.lastActivityAt) ?? num(a.sinceEpoch) ?? 0;
    const cur = best.get(key);
    if (!cur) { best.set(key, a); continue; }
    const ct = num(cur.lastActivityAt) ?? num(cur.sinceEpoch) ?? 0;
    if (t > ct || (t === ct && (LIVE[a.status] ?? -1) > (LIVE[cur.status] ?? -1))) best.set(key, a);
  }
  return Array.from(best.values());
}

function lead(agents) {
  let best = null;
  let bestT = -Infinity;
  for (const a of agents) {
    const t = num(a.lastActivityAt) ?? num(a.sinceEpoch) ?? 0;
    const better = t > bestT || (t === bestT && (RANK[a.status] ?? 0) > (RANK[best?.status] ?? 0));
    if (!best || better) { best = a; bestT = t; }
  }
  return best;
}

const hasProgress = (w) => !!(w && w.progress && num(w.progress.value) !== null);

function rowModel(w, now) {
  const agents = dedupeSurfaces(list(w.agents));
  const top = lead(agents);
  const unread = num(w.unread) || 0;
  const attention = unread > 0 && !w.selected;
  const working = hasProgress(w) || agents.some((a) => a.status === "working");
  const state = working ? "working" : top && top.status === "needs_input" ? "needs_input" : top ? top.status : "none";
  const since = top ? num(top.sinceEpoch) ?? num(top.lastActivityAt) : null;
  return {
    id: w.id,
    dir: dirOf(w),
    repo: repoName(w),
    branch: typeof w.branch === "string" ? w.branch : "",
    title: cleanTitle(w),
    selected: !!w.selected,
    working,
    attention,
    state,
    unread,
    age: since !== null && now > 0 ? fmtAge(now - since) : "",
    prURL: w.pr && num(w.pr.number) !== null ? w.pr.url || "" : "",
    prLabel: w.pr && num(w.pr.number) !== null ? "#" + w.pr.number : "",
  };
}

// ---------------------------------------------------------------------------
// Search and collapse state.
const [query, setQuery] = signal("");
const [searching, setSearching] = signal(false);
const collapsed = new Set();
const [collapseTick, setCollapseTick] = signal(0);
const isCollapsed = (dir) => { collapseTick(); return collapsed.has(dir); };
function toggleCollapse(dir) {
  if (collapsed.has(dir)) collapsed.delete(dir); else collapsed.add(dir);
  setCollapseTick(collapseTick() + 1);
}

// ---------------------------------------------------------------------------
// Snapshot: rows by id, projects in first-appearance order, active rows.
const snapshot = computed(() => {
  const now = Math.floor(num(data.clock()?.epoch) ?? 0);
  const q = query().trim().toLowerCase();
  const rows = list(data.workspaces()).slice(0, MAX_ROWS).map((w) => rowModel(w, now));
  const projects = new Map();
  for (const r of rows) {
    if (q && !(r.title.toLowerCase().includes(q) || r.repo.toLowerCase().includes(q))) continue;
    let p = projects.get(r.dir);
    if (!p) {
      p = { dir: r.dir, repo: r.repo, color: hashColor(r.repo), branch: "", rows: [], working: 0 };
      projects.set(r.dir, p);
    }
    p.rows.push(r);
    if (r.working) p.working += 1;
    if (!p.branch || r.selected) p.branch = r.branch || p.branch;
  }
  const active = rows.filter((r) => r.working);
  const waiting = rows.filter((r) => r.attention && !r.working);
  return { now, rows, projects: Array.from(projects.values()), active, waiting };
});

const rowsById = computed(() => new Map(snapshot().rows.map((r) => [r.id, r])));
const projectsByDir = computed(() => new Map(snapshot().projects.map((p) => [p.dir, p])));

// Flat entries for the one Reorderable: a fixed header per project, then its
// rows unless collapsed. Searching never collapses.
const flatEntries = computed(() => {
  const out = [];
  const q = query().trim();
  for (const p of snapshot().projects) {
    out.push({ kind: "project", id: "p:" + p.dir, dir: p.dir });
    if (!q && isCollapsed(p.dir)) continue;
    for (const r of p.rows) out.push({ kind: "ws", id: r.id, dir: p.dir });
  }
  return out;
});

// A drop only reorders within the row's own project. The row lands before the
// next staying row of the same project, or at the end of the project when it
// was dropped on or past the last one.
function move(id, index) {
  const row = rowsById().get(id);
  if (!row) return;
  const staying = flatEntries().filter((e) => e.id !== id);
  const below = staying[index];
  const above = staying[index - 1];
  const inside = (e) => e && e.dir === row.dir;
  if (!inside(below) && !inside(above)) return;
  const allIds = list(data.workspaces()).map((w) => w.id);
  const rest = allIds.filter((x) => x !== id);
  let at;
  if (inside(below) && below.kind === "ws") at = rest.indexOf(below.id);
  else {
    const siblings = projectsByDir().get(row.dir).rows.filter((r) => r.id !== id);
    const last = siblings[siblings.length - 1];
    at = last ? rest.indexOf(last.id) + 1 : rest.length;
  }
  cmux("workspace.reorder", { workspace_id: id, index: Math.max(0, at) });
}

function newSession(dir) {
  const params = { focus: true };
  if (dir) params.cwd = dir;
  cmux("workspace.create", params);
}

// New project: a workspace whose terminal runs ~/.local/bin/cmux-pick-project
// (dotfiles/bin in llm-garden): an fzf directory navigator starting at
// PROJECT_ROOT that execs a login shell in the directory you pick. The
// sidebar runtime has no filesystem access, so the listing lives in the shell.
const PROJECT_ROOT = "$HOME/dev";

function newProject() {
  cmux("workspace.create", {
    cwd: PROJECT_ROOT,
    focus: true,
    initial_command: '"$HOME/.local/bin/cmux-pick-project" "' + PROJECT_ROOT + '"',
  });
}

// ---------------------------------------------------------------------------
// Views.

// State mark on the right of a row: a slowly turning dotted ring while
// working, an orange dot when the workspace wants a look, a faint ring at
// rest, nothing when no agent has run.
function mark(r, size = 11) {
  const deg = () => (r().working ? (snapshot().now % 10) * 36 : 0);
  return ZStack({}, [
    Image("circle.dotted").font(size).weight("semibold").color(WORKING)
      .rotation(deg)
      .opacity(() => (r().working ? 1 : 0)),
    Circle({ size: 7 }).fill(ATTENTION)
      .opacity(() => (!r().working && r().attention ? 1 : 0)),
    Image("circle").font(size - 2).color("quaternary")
      .opacity(() => (!r().working && !r().attention && r().state !== "none" ? 1 : 0)),
  ]).frame({ width: 16, height: 16 });
}

function avatar(p) {
  return ZStack({}, [
    RoundedRectangle({ width: 20, height: 20, cornerRadius: 6 }).fill(() => p().color + "cc"),
    Text(() => (p().repo[0] || "?").toUpperCase()).font(11).weight("bold").color("white"),
  ]);
}

function projectHeader(dir) {
  const p = () => projectsByDir().get(dir) ?? { repo: "", color: "#888888", branch: "", rows: [], working: 0 };
  const first = () => p().rows[0];
  return HStack({ spacing: 8 }, [
    avatar(p).onTap(() => toggleCollapse(dir)),
    Text(() => p().repo).font(14).weight("semibold").color("primary")
      .lineLimit(1).truncation("tail").layoutPriority(2),
    Text(() => {
      const base = dir.split("/").pop() || "";
      return p().branch ? base + " · " + p().branch : base;
    }).font(11).color(DIM).lineLimit(1).truncation("tail").fade(14),
    Spacer({ minLength: 0 }),
    Text(() => (isCollapsed(dir) && p().working ? String(p().working) : ""))
      .font(10).monospaced().color(WORKING),
    Image("plus").font(10).weight("semibold").color("secondary")
      .padding(3).cornerRadius(6).hoverBackground("#7f7f7f4a")
      .showOnHover()
      .onTap(() => newSession(dir)),
  ])
    .paddingHorizontal(8).paddingVertical(5)
    .cornerRadius(7)
    .hoverBackground("#7f7f7f1c")
    .frame({ maxWidth: "infinity" })
    .fixed()
    .onTap(() => { const f = first(); if (f) cmux("workspace.select", { workspace_id: f.id }); })
    .onDoubleTap(() => toggleCollapse(dir))
    .contextMenu([
      Button("New Session Here", () => newSession(dir)),
      Button(() => (isCollapsed(dir) ? "Expand" : "Collapse"), () => toggleCollapse(dir)),
    ]);
}

function sessionRow(r) {
  return HStack({ spacing: 7 }, [
    Image("terminal").font(10).color(() => (r().selected ? "secondary" : DIM))
      .frame({ width: 14 }),
    Text(() => r().title).font(13)
      .weight(() => (r().selected ? "medium" : "regular"))
      .color(() => (r().selected || r().working || r().attention ? "primary" : "secondary"))
      .lineLimit(1).truncation("tail").fade(10),
    Spacer({ minLength: 4 }),
    Text(() => r().prLabel).font(10).monospaced().color("secondary")
      .onTap(() => { if (r().prURL) openURL(r().prURL); }),
    Text(() => r().age).font(11).color(DIM).lineLimit(1),
    mark(r),
  ])
    .paddingLeading(30).paddingTrailing(8).paddingVertical(5)
    .cornerRadius(7)
    .background(() => (r().selected ? "#7f7f7f2e" : null))
    .hoverBackground(() => (r().selected ? "#7f7f7f2e" : "#7f7f7f1c"))
    .frame({ maxWidth: "infinity" })
    .onTap(() => cmux("workspace.select", { workspace_id: r().id }))
    .contextMenu([
      ...(r().prURL ? [Button("Open PR " + r().prLabel, () => openURL(r().prURL)), Divider()] : []),
      Button("Mark Read", () => cmux("workspace.action", { workspace_id: r().id, action: "mark_read" })),
      Divider(),
      Button("Close", () => cmux("workspace.close", { workspace_id: r().id })).destructive(),
    ]);
}

// Active block: what is working right now, with the project it belongs to.
function activeRow(r) {
  return HStack({ spacing: 7 }, [
    Image("terminal").font(10).color(DIM).frame({ width: 14 }),
    Text(() => r().title).font(12).color("primary").lineLimit(1).truncation("tail").fade(10),
    Text(() => r().repo).font(11).color(DIM).lineLimit(1).layoutPriority(2),
    Spacer({ minLength: 4 }),
    Text(() => r().age).font(11).color(DIM),
    mark(r, 10),
  ])
    .paddingHorizontal(8).paddingVertical(4)
    .cornerRadius(7)
    .hoverBackground("#7f7f7f1c")
    .frame({ maxWidth: "infinity" })
    .onTap(() => cmux("workspace.select", { workspace_id: r().id }));
}

function topBar() {
  return VStack({ spacing: 6 }, [
    HStack({ spacing: 8 }, [
      Spacer({ minLength: 0 }),
      Image("magnifyingglass").font(12).weight("medium")
        .color(() => (searching() ? "primary" : "secondary"))
        .padding(4).cornerRadius(6).hoverBackground("#7f7f7f33")
        .onTap(() => { if (searching()) setQuery(""); setSearching(!searching()); }),
    ]).paddingHorizontal(10),
    HStack({ spacing: 8 }, [
      TextField(query, {
        placeholder: "Search sessions",
        autofocus: false,
        onEdit: (t) => setQuery(t ?? ""),
        onSubmit: (t) => setQuery(t ?? ""),
        onCancel: () => { setQuery(""); setSearching(false); },
      }).font(12).paddingHorizontal(8).paddingVertical(4).cornerRadius(6)
        .background("#7f7f7f22").frame({ maxWidth: "infinity" }),
    ]).paddingHorizontal(10)
      .frame(() => ({ height: searching() ? 28 : 0, maxWidth: "infinity" }))
      .opacity(() => (searching() ? 1 : 0)),
    HStack({ spacing: 6 }, [
      Text("Projects").font(12).weight("medium").color("secondary"),
      Spacer({ minLength: 0 }),
      Image("plus").font(11).weight("semibold").color("secondary")
        .padding(4).cornerRadius(6).hoverBackground("#7f7f7f33")
        .onTap(newProject),
    ]).paddingHorizontal(12),
  ]);
}

function activeBlock() {
  const n = () => snapshot().active.length;
  const waiting = () => snapshot().waiting.length;
  return VStack({ spacing: 4 }, [
    Divider().paddingHorizontal(8),
    HStack({ spacing: 6 }, [
      Text("Active").font(12).weight("medium").color("secondary"),
      Text(() => String(n() + waiting())).font(11).monospaced().color(DIM),
      Spacer({ minLength: 0 }),
      Text(() => data.clock()?.time?.slice(0, 5) ?? "").font(11).monospaced().color(DIM),
    ]).paddingHorizontal(12).paddingTop(6),
    HStack({ spacing: 6 }, [
      Text(() => (n() ? "Working" : waiting() ? "Waiting" : "Quiet")).font(11)
        .color(() => (n() ? WORKING : waiting() ? ATTENTION : DIM)),
      Text(() => (n() ? String(n()) : waiting() ? String(waiting()) : ""))
        .font(11).monospaced().color(DIM),
      Spacer({ minLength: 0 }),
    ]).paddingHorizontal(12),
    ForEach({ items: () => snapshot().active.concat(snapshot().waiting), key: (r) => r.id }, (r) => activeRow(r))
      .paddingHorizontal(4),
  ]).frame({ maxWidth: "infinity" }).paddingBottom(10);
}

sidebar(() =>
  VStack({ spacing: 6 }, [
    topBar().paddingTop(12),
    Reorderable({ items: flatEntries, key: (e) => e.id, onMove: move, spacing: 1 }, (e) => {
      const entry = e();
      if (entry.kind === "project") return projectHeader(entry.dir);
      let last = rowsById().get(entry.id);
      const r = () => (last = rowsById().get(entry.id) ?? last);
      return sessionRow(r);
    }).paddingHorizontal(4),
    Text(() => (snapshot().projects.length ? "" : query().trim() ? "no matches" : "no workspaces"))
      .font(11).color(DIM).paddingHorizontal(12),
    Spacer({ minLength: 0 }),
    activeBlock(),
  ]).frame({ maxWidth: "infinity", maxHeight: "infinity", alignment: "top" }),
  { surface: "glass" }
)
