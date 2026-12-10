# ChronoStream for Obsidian

[简体中文文档](./README_zh.md)

**ChronoStream** is a lightweight, local-first continuous calendar plugin for Obsidian. Every scheduled task, multi-day project, recurring habit, and birthday lives as a plain Markdown note in your vault—compatible with both **Desktop and Mobile**, in both **Dark and Light themes**.

## Key Features

- **Continuous Seamless Month Stream + Week & Year Views**: Scroll smoothly across consecutive months without hard page breaks, or switch between Year / Month / Week views (`1` / `2` / `3`).
- **Smart Multi-Day Bar Packing**: Multi-day spans stay aligned across week boundaries with zero visual collisions or wrapping glitches.
- **Direct Manipulation**:
  - Click or drag across empty cells to create single-day or multi-day tasks.
  - Drag bars onto another day to reschedule while preserving multi-day duration.
  - Drag the **right edge** of any bar to extend or shorten its duration.
- **Right-Click Context Menu**: Reschedule (`Today`, `Tomorrow`, `+1d`, `+7d`), set priority flags, complete, duplicate, start a focus timer, or skip/abandon/delete recurring series via hover submenus.
- **Complete Recurring Lifecycle (Solar & Chinese Lunar)**:
  - Supports daily, custom-weekday weekly, monthly, yearly, and **GB/T 33661-2017 Chinese Lunar** yearly/monthly recurrence (2020–2060).
  - Single-next-occurrence spawning keeps future weeks clutter-free.
  - Clean two-option choice dialogs distinguish **Skip this occurrence** vs. **Abandon entire series**, and **Delete this occurrence** vs. **Delete entire series**.
- **Bilingual Natural-Language Quick Add**:
  - English: `tomorrow 14:00 Team sync #Work !high weekly`
  - Chinese: `明天 14:00 组会 #工作 !高 每周`
- **Overdue & Unscheduled Backlog Sidebar (`S`)**: Drag overdue tasks or unscheduled checklist items from your backlog note straight onto any calendar date (indented sub-bullets are migrated automatically).
- **Inspector Drawer & Subtask Splitting**: Edit metadata, check off subtasks, write notes, and split subtasks into standalone calendar notes in one click.
- **Built-in Focus Timer & Monthly Review**: Run Pomodoro focus sessions that log minutes straight to the task note, and inspect monthly completion rates & frequent activities.
- **Optional Monthly Journal Sync**: Opt-in clean `YYYY-MM.md` monthly logs that preserve all handwritten notes.

## Markdown Note Format

ChronoStream stores every event as a standard YAML-frontmatter Markdown note inside your configured calendar folder (default `Calendar/`):

```markdown
---
title: "Design review"
type: single
date: 2026-12-10
endDate: 2026-12-13
completed: false
allDay: true
priority: 5
repeat: "FREQ=WEEKLY;INTERVAL=1;BYDAY=MO,TH"
---

- [ ] Prepare slides
- [ ] Share agenda
```

For recurring annual birthdays (solar or lunar):

```markdown
---
title: "🎂 Alex's Birthday"
type: rrule
rrule: "LUNAR:FREQ=YEARLY;BYMONTH=5;BYMONTHDAY=7"
startDate: 2026-06-21
skipDates: []
allDay: true
---
```

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `N` | Quick add task |
| `S` | Toggle overdue / backlog sidebar |
| `/` | Focus search input |
| `1` / `2` / `3` | Switch Year / Month / Week view |
| `T` | Jump to today |
| `←` / `→` | Navigate previous / next period |
| `Esc` | Close active popup or drawer |

## Installation

### From Obsidian Community Plugins (Recommended)
1. Open **Settings → Community plugins → Browse**.
2. Search for **ChronoStream**.
3. Click **Install**, then **Enable**.

### Via BRAT (Beta Testing)
1. Install the **BRAT** plugin from Community plugins.
2. Open BRAT settings → **Add Beta plugin** and enter `https://github.com/HolaOrca/ChronoStream`.

### Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest GitHub Release.
2. Place them inside `<YourVault>/.obsidian/plugins/chronostream/`.
3. Reload Obsidian and enable **ChronoStream** in Community plugins.

## License

MIT License — see [LICENSE](./LICENSE).
