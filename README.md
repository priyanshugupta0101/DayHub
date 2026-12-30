# DayMit

**Turn every finished day into a mark of consistency.**

DayMit is a calm, GitHub-inspired daily task tracker launching for **2027**. Instead of noisy charts or account walls, you open directly to a dark, minimal, curved contribution grid and your daily to-do list underneath. As you complete tasks each day, that day's square deepens in color based on how much you finished.

---

## Preview

### Blank Starting Grid (First Launch)

DayMit starts completely empty—no sign-up, no demo clutter, and no pre-filled history. Every day begins as a blank rounded square waiting for your first task.

<p align="center">
  <img src="./docs/assets/daymit-grid-blank.svg" alt="DayMit blank 2027 contribution grid in dark mode" width="100%" />
</p>

### Filled Grid & Sample Progress Report

Below is an **illustrative Q1 2027 example** showing how DayMit visualizes partial days, full 100% days, streaks, and average completion as you build momentum.

<p align="center">
  <img src="./docs/assets/daymit-report-filled.svg" alt="DayMit sample filled contribution grid and stats report for Q1 2027" width="100%" />
</p>

| Metric | Sample Q1 Value | What It Tracks |
| :--- | :---: | :--- |
| **Current streak** | `42 days` | Consecutive active days with at least one task completed |
| **Best streak** | `42 days` | Longest uninterrupted run of active days in the year |
| **Full days (100%)** | `63 days` | Days where every single planned task was completed |
| **Avg completion** | `90%` | Average task completion ratio across all active days |

---

## How It Works

1. **Open and start immediately** — No registration, login, or setup required. Tasks and preferences save privately in your browser via `localStorage`.
2. **Add tasks for any date** — Select a square on the 2027 grid (or use the previous/next day arrows) and list the tasks you want to finish that day.
3. **Earn deeper shades by finishing more** — DayMit colors each square automatically based on your exact completion ratio:

| Completion Ratio | Square Shade | Meaning |
| :--- | :--- | :--- |
| `0%` (or no tasks) | Blank | Unchanged neutral square |
| `1% – 25%` | Light tint | Started making progress |
| `26% – 50%` | Soft tint | Up to half of your daily tasks finished (e.g., 5 of 10) |
| `51% – 99%` | Rich tint | Most of your daily plan completed |
| `100%` | Darkest shade | Every planned task for the day completed |

4. **Track progress at your own pace** — Review your live streak cards below the grid, expand the collapsible **2027 by Month** dropdown whenever you want a monthly breakdown, or copy unfinished tasks forward into the next day.

---

## Key Features

- **Dark-first minimal interface** — Designed with soft curved boxes and restrained visual contrast so the daily grid stays the focal point.
- **No sign-up required** — Instant local-first workflow with JSON backup **export and import** built into the footer.
- **Compact appearance menu** — Located right beside **Add Task** with a collapsible **Color theme** selector (**Meadow**, **Honey**, and **Coastal**) and a **Dark / Light mode** toggle.
- **Interactive yearly calendar** — Hover or focus any square for exact task counts and completion percentages, and click to open that day's list.
- **Thoughtful daily list controls** — Progress bar, live square preview, filter tabs (`All`, `Remaining`, `Done`), inline editing, carryover helper for unfinished tasks, and safe in-page confirmation dialogs.
- **Collapsible monthly overview** — Hidden by default to keep the workspace clean; expands to show verified day counts and completion progress across all 12 months of 2027.

---

## Who DayMit Is For

- **Developers & engineers** who love the simplicity and accountability of GitHub's contribution graph applied beyond code.
- **Students & exam candidates** building steady daily study routines across months.
- **Founders, creators & freelancers** balancing daily priorities without bloated project-management software.
- **Anyone entering 2027** who wants a calm, private, zero-friction place to stay consistent one day at a time.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **Storage:** Client-side `localStorage` with portable JSON backup/restore

---

## Copyright & Proprietary Notice

© 2026–2027 **Priyanshi Gupta**. **All Rights Reserved.**

This repository, including its source code, UI/UX layout, visual assets, branding (**DayMit**), and underlying product concept, is proprietary and protected by copyright law.

**No person or organization is permitted to:**

- Copy, clone, fork, redistribute, or publish this repository or any portion of its code.
- Modify, rebrand, or present this project, design, or idea as their own work (commercial or non-commercial).
- Use the **DayMit** name, visual system, or concept to build derivative products without explicit prior written permission from the author.

For licensing or permission inquiries, please contact the repository owner directly.

---

<p align="center">
  <strong>Made with</strong> ❤️ <strong>by</strong> <strong>Priyanshi Gupta</strong>
</p>
