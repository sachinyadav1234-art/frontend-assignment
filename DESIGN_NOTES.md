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
