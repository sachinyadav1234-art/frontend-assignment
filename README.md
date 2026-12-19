# Frontend assignment: "What do I do first?"

This repo is a redesigned version of the production studio's **All work** screen (`50` jobs across `5` clients and `7` teammates). Every job originally carried the same visual weight, hiding late and blocked work inside a flat client-ordered table.

All names, clients, and brands in this repo are made up.

![The starting screen](docs/starting-screen.png)

## The 3 questions at 10 am

See [DESIGN_NOTES.md](DESIGN_NOTES.md) for the full notes and data audit.

1. **What is late right now?** (`10` open jobs overdue — `1` also blocked, `3` in client review)
2. **What is blocked and holding everything up?** (`4` blocked jobs, including `WRD-128` which is 4 days late)
3. **What is due today (and who needs to act on it)?** (`5` open jobs due Fri, Nov 20 — `2` still `todo`)

## Redesign rationale

### 1. What I removed (from the default view — nothing dropped from data)

- **Dead sidebar links** (`Shoots`, `Post`, `Deliveries`, `Admin`, `Hiring`): they did nothing and competed with real navigation. Replaced with working views (`All work`, `Needs attention`, `Client review`), live `Clients`, and `Team` filters.
- **Three repeated table columns** (`Client`, `Brand`, `Type`): 9 horizontal columns forced scanning and overflowed on phones. Merged into one quiet metadata line under each title while keeping every field visible.
- **Alarming priority labels on `done` jobs**: 4 completed jobs still displayed bold `high` or red uppercase `URGENT` badges, distracting from live deadlines. Completed items now use calm muted styling (priority remains inside the detail drawer).
- **`normal` priority noise on open rows**: almost half of all jobs (24/50) are `normal`, which drowned out `urgent` and `high`. It remains filterable and visible in the detail drawer.

### 2. What I grouped

- **6 mutually exclusive urgency sections**: `Blocked` (`4`), `Overdue` (`9`), `Due today` (`5`), `Next 7 days` (`12`), `Later` (`11`), and `Done` (`9`). No more scanning 50 mixed rows to separate fires from next month's tasks.
- **`Client · Brand · Type` metadata line**: keeps all three fields readable on laptop and phone without wasting horizontal space.
- **3 triage summary cards** (`Blocked`, `Overdue`, `Due today`): answer all 3 morning questions in one glance and double as one-click filters.
- **Live client urgency counts in the sidebar**: surfaces which clients actually need attention (Sunrise Foods: `4 late`; Bloom Skincare: `3 late`, `2 blk`) rather than showing all 5 as equal lists of 10 jobs.
- **Detail drawer on click / Enter**: reveals full ID, client, brand, type, priority, exact date + relative timing, a synthesized triage note, and full owner names + roles from `data/people-and-clients.json`.

### 3. What I moved

- **`Blocked` moved to the very top** (sorted oldest due date first): puts `WRD-128` (blocked *and* 4 days late) as Row 1 instead of burying it at Row 28 with the same amber diamond as `in_progress`.
- **`Overdue` and `Due today` moved directly below `Blocked`**: puts today's fires above the fold before upcoming work.
- **`Done` moved to the bottom and collapsed by default**: removes 9 completed rows (18% of the screen) from active triage while keeping them one click away.
- **Job ID (`WRD-xxx`) moved inline next to the title** in subtle monospace: keeps the 11 repeated job titles distinguishable (e.g. 5 separate *"YouTube thumbnails x3 for Halo Bridal"* jobs) without spending a full column.
- **Relative due timing (`4d late`, `Today`, `In 3d`) moved ahead of the calendar date**: eliminates mental subtraction against `2026-11-20`.

## Key features built

- **Real data**: reads both `data/work-items.json` and `data/people-and-clients.json`.
- **Working filters**: search (ID, title, client, brand, type, owner initials *and* full names/roles), Client, Status, Due date, sidebar client/team links, and clickable triage cards.
- **Three switchable states**: `Normal` (`50` real items), `Empty` (`0` items with helpful zero-state), and `Overloaded (5x)` (`250` deterministically expanded items with unique IDs, section capping at 12 rows, and smart default collapsing).
- **Light & dark themes**: visible header toggle that respects `prefers-color-scheme` and persists in `localStorage`.
- **Responsive**: works cleanly from laptop down to ~375px phone width (collapsible sidebar drawer + stacked card rows, no horizontal overflow).
- **Accessible**: semantic landmarks, skip link, labeled controls, `aria-live` filter counts, `aria-pressed` / `aria-expanded`, `:focus-visible` outlines, Escape-to-close drawer, unique icon + text + color for every status, and WCAG AA+ verified contrast in both themes.

## How I used AI tools

An AI coding agent was used to assist with implementation (HTML/CSS/JS scaffolding, responsive styling, dataset state switching, accessibility checks, and automated logic assertions), while I defined the 3 triage questions, steered the design priorities, and reviewed the resulting layout and tradeoffs.

## Run it locally

No install or build step needed. From this folder:

```bash
python -m http.server 8000
# or: python3 -m http.server 8000
# or: npx serve .
```

Then open `http://localhost:8000`. (Opening `index.html` directly via `file://` won't load the JSON files because browsers block `fetch` from `file://`.)

## Deploy

Because this is a static HTML/CSS/JS site with no build step:

- **Netlify**: Drag and drop the repo folder onto Netlify Drop, or connect the Git repo with Build command blank and Publish directory `.`.
- **Vercel**: Import the Git repo with Framework Preset `Other`, Build command blank, and Output Directory `.` (or run `npx vercel --prod` from this folder).
- **GitHub Pages**: Push to GitHub, open **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, and save.

## The data

- `data/work-items.json`: `today` (`2026-11-20`, treated as the current date) and `50` `items` with `id`, `title`, `client`, `brand`, `type`, `status` (`todo`, `in_progress`, `client_review`, `blocked`, `done`), `priority` (`low`, `normal`, `high`, `urgent`), `owners` (initials), and `due` (`YYYY-MM-DD`).
- `data/people-and-clients.json`: full names and roles for each owner initial, plus each client's brands.
