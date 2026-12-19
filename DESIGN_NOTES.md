# Design Notes — "All work" Redesign

Reference date in `data/work-items.json`: **Friday, November 20, 2026** (`today: "2026-11-20"`).

## Step 1 — The 3 Questions at 10 am

Picture a studio producer or account lead opening **All work** at 10 am with coffee in hand, before standup, looking at 50 jobs across 5 clients and 7 teammates. They are not browsing a catalogue — they are triaging the day.

The 3 questions they most need answered in under 5 seconds are:

1. **What is late right now?**
   *Which open jobs have already missed their deadline, by how many days, and who owns them — so I know where to chase or step in immediately?*
   In the real dataset: **10 open items are overdue** (`due < 2026-11-20`), ranging from 1 to 4 days late — 3 still `todo`, 3 `in_progress`, 3 stuck in `client_review`, and 1 `blocked`.

2. **What is blocked and holding everything up?**
   *Which jobs cannot move forward until someone unblocks them, and are any of those already late?*
   In the real dataset: **4 items are `blocked`**, and **1 of them (`WRD-128`, Bloom Skincare) is both blocked and 4 days overdue**. None of the 4 carry `urgent` or `high` priority labels, so sorting by priority alone would hide them completely.

3. **What is due today (and who needs to act on it)?**
   *What has to ship or get chased before end of day on Friday, Nov 20, and is it actually moving?*
   In the real dataset: **5 open items are due today** (excluding 2 already `done`). Two of them (`WRD-139` and `WRD-142`) are still sitting in `todo`, meaning they have not even started yet.

### Why the starter screen fails these 3 questions

Inspecting the real data alongside `docs/starting-screen.png` exposed five specific problems:

- **Blocked work is visually invisible.** `in_progress`, `client_review`, and `blocked` all render with the exact same amber diamond icon. You cannot find a single blocked job without reading every row's status text.
- **Jobs are grouped by client ID order, not urgency.** The 50 rows sit in `WRD-101`–`WRD-150` order, mixing overdue, blocked, today, future, and done jobs evenly. To answer "what is late?", you have to scan all 50 right-aligned dates.
- **Done jobs create false noise.** 9 items (18% of the list) are already `done`, yet 4 of them (`WRD-108`, `WRD-127`, `WRD-134`, `WRD-148`) still show bold italic `high` or red uppercase `URGENT` priority tags.
- **Raw initials without names force memorisation.** `data/people-and-clients.json` maps initials (`RM`, `PS`, `JT`, `SD`, `MK`, `NV`, `AK`) to full names and roles, but the starter page never loads that file.
- **Duplicate titles need disambiguating IDs.** Eleven titles repeat verbatim — e.g. *"YouTube thumbnails x3 for Halo Bridal"* appears **5 times** — so job IDs must remain accessible even when de-emphasised.

---

## Step 2 — Redesign Plan

### Design goal

Preserve the studio's calm editorial character (warm paper ground, `Newsreader` serif display, `Inter` UI, `JetBrains Mono` IDs, subtle rules) while restructuring the screen so **all 3 questions are answered in under 5 seconds** — without dropping any data field.

### How each question is answered in under 5 seconds

1. **What is late right now?**
   - **Triage card 1 ("Overdue")** shows the exact open overdue count (`10`) at the top left, with a breakdown note (`1 also blocked · 3 in review`). Clicking it filters the list directly to all 10 overdue items.
   - **Overdue section** sits immediately below Blocked, sorted oldest-first so the most overdue items appear at the top. Each row replaces mental date math with an explicit relative label (`4d late`, `3d late`, `1d late`) beside the short date (`Nov 16`).
2. **What is blocked and holding everything up?**
   - **Blocked gets its own unmistakable visual language** (solid octagon stop icon, deep plum/violet badge + left rail, distinct from Overdue's brick red and In Progress's slate blue — distinguishable even without colour).
   - **Blocked section is pinned first** on the screen and sorted by due date ascending, making `WRD-128` (blocked *and* 4 days late) the very first row a producer sees at 10 am.
3. **What is due today (and who needs to act on it)?**
   - **Triage card 3 ("Due today")** shows the exact open count due Fri, Nov 20 (`5`), calling out how many are still unstarted (`2 still to do`).
   - **Due today section** sits right after Overdue, ordered `todo` / `high` first so unstarted risk stands out immediately. Owner initials carry tooltips with full names and roles from `people-and-clients.json`, and clicking any row opens the detail drawer with the full team roster.

### What was removed, grouped, and moved (and why)

#### Removed (from default view — never dropped from data)

| What | Why |
| --- | --- |
| Dead sidebar links (`Shoots`, `Post`, `Deliveries`, `Admin`, `Hiring`) | They were non-functional placeholders competing with real client filtering. Removing them lets the sidebar focus on what actually works here (views, clients, and team workload). |
| Separate `Client`, `Brand`, and `Type` column headers repeated on every row | Nine wide horizontal columns forced eye-scanning and caused horizontal overflow on phones. The values stay visible, merged into a single quiet meta line. |
| Visual priority alarm (`URGENT` red, `high` italic) on `done` jobs | Four completed jobs still shouted `URGENT` or `high` in the starter table, pulling attention away from live deadlines. Completed jobs now use calm, muted styling (full priority remains in the detail drawer). |
| `normal` priority text clutter on every open row | Nearly half the items (24/50) are `normal` priority; repeating the word creates visual noise that hides `urgent` and `high`. It stays filterable and visible inside the detail drawer. |

#### Grouped

| What | Why |
| --- | --- |
| **Jobs grouped into 6 mutually exclusive triage buckets**: `Blocked` (4), `Overdue` (9), `Due today` (5), `Next 7 days` (12), `Later` (11), `Done` (9) | Replaces the flat client-ordered list (`WRD-101`–`WRD-150`). A person no longer scans 50 mixed rows to separate fires from next month's work or finished jobs. |
| **`Client · Brand · Type` merged into one secondary metadata line** under the title | Three of five clients have a single brand and the other two repeat the client prefix; grouping them cuts horizontal clutter by two columns while keeping every field readable on laptop and phone. |
| **Three KPI triage cards** (`Overdue`, `Blocked`, `Due today`) | Clusters the answers to all 3 morning questions into one scannable strip at the top; each card doubles as a one-click filter. |
| **Per-client urgency counts in the sidebar** | Every client has 10 jobs in the flat dataset, making them look equally calm. Showing live `late` and `blocked` badges beside each client immediately highlights Sunrise Foods (4 late) and Bloom Skincare (3 late, 2 blocked). |
| **Secondary detail fields inside a click-to-open Detail Drawer** | Clicking or pressing Enter on any row shows the full ID, client, brand, deliverable type, priority, exact date + relative lag, synthesized triage note, and full owner names + roles from `people-and-clients.json` without crowding every list row. |

#### Moved

| What | Why |
| --- | --- |
| **Blocked items moved to the top** (ahead of client order, with overdue-blocked `WRD-128` first) | Previously `WRD-128` sat buried at row 28 looking identical to `in_progress` work. Now the highest-risk blocker is row 1. |
| **Overdue and Due today items moved directly beneath Blocked** | Answers questions 1 and 3 above the fold before upcoming work even starts. |
| **`Done` items moved to the bottom and collapsed by default** | 9 completed jobs (18% of rows) no longer dilute the active workspace; they remain one click away (or visible via the Status filter). |
| **Job ID (`WRD-xxx`) moved inline next to the title in quiet monospace** | Keeps duplicate titles distinguishable (e.g. the 5 separate *"YouTube thumbnails x3 for Halo Bridal"* jobs) without spending an entire left-hand column on it. |
| **Relative due timing (`4d late`, `Today`, `In 3d`) moved to lead each due cell** | Translates raw dates into instant urgency cues without needing to subtract from `2026-11-20` in your head. |

### Responsive, theme, states & accessibility plan

- **Responsive (laptop → ~375px phone):** Fixed sidebar on desktop collapses to an accessible filter/client drawer trigger on viewports ≤ 900px. Rows smoothly reflow from compact single-line grid rows into stacked cards with no horizontal page overflow.
- **Themes:** Warm studio light palette (default when system prefers light) and low-glare charcoal-olive dark palette (respects `prefers-color-scheme: dark`), with a visible header toggle persisted in `localStorage`. All text and badge pairings target WCAG AA (≥ 4.5:1) contrast.
- **Three states via visible segmented control:**
  - `Normal` — 50 real items from `data/work-items.json` + `data/people-and-clients.json`.
  - `Empty` — 0 items, calm zero-state cards and clear recovery CTA (distinct from the "no matches for current filters" state).
  - `Overloaded` — 250 items (5× deterministic expansion of the real data with unique IDs and varied shifted dates/statuses). Caps initial rows per section at 12 with a `"Show all"` toggle and collapses lower-urgency sections (`Next 7 days`, `Later`, `Done`) by default so the screen stays fast and readable.
- **Accessibility:** Semantic landmarks (`header`, `nav`, `main`, `section`, `aside`), skip-to-content link, `<label>` associations on all filters, `aria-live="polite"` result announcements, `aria-pressed` on toggle/filter buttons, `aria-expanded` on collapsible sections, visible `:focus-visible` outlines, Escape-to-close detail drawer with focus restoration, and shape+text status indicators so meaning never depends on colour alone.
