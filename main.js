"use strict";

const {
  Plugin,
  ItemView,
  PluginSettingTab,
  Setting,
  Notice,
  TFile,
  normalizePath,
} = require("obsidian");

const VIEW_TYPE_CHRONOSTREAM = "chronostream-calendar-view";

const DEFAULT_CATEGORIES = [
  { key: "work", nameEn: "Work", nameZh: "工作", folder: "Work", color: "#4477ee", isBirthday: false },
  { key: "projects", nameEn: "Projects", nameZh: "项目", folder: "Projects", color: "#7c6ae6", isBirthday: false },
  { key: "personal", nameEn: "Personal", nameZh: "生活", folder: "Personal", color: "#369985", isBirthday: false },
  { key: "birthdays", nameEn: "Birthdays", nameZh: "生日", folder: "Birthdays", color: "#f472b6", isBirthday: true },
];

const DEFAULT_SETTINGS = {
  language: "auto", // "auto" | "en" | "zh"
  calendarFolder: "Calendar",
  holidaysSubfolder: "Holidays",
  backlogFile: "Tasks.md",
  enableMonthlyJournal: false,
  journalFolder: "Journals",
  categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
  viewMode: "month", // "year" | "month" | "week"
  mobileLayout: "split", // "split" (top calendar + bottom agenda cards) | "grid" (7-col bars)
  startOnSunday: false,
  showCompleted: true,
  showAbandoned: true,
  showLunarDay: null, // null = follow locale (true for zh, false for en)
  showBacklog: false,
  backlogTab: "overdue", // "overdue" | "inbox"
  activeFilter: "all",
  birthdayReminderDays: 7,
  bdayDismissedDate: "",
  pomodoroMinutes: 25,
  enableChime: true,
};

const DOW_CODES = [
  { code: "MO", zh: "一", en: "M", js: 1 },
  { code: "TU", zh: "二", en: "T", js: 2 },
  { code: "WE", zh: "三", en: "W", js: 3 },
  { code: "TH", zh: "四", en: "T", js: 4 },
  { code: "FR", zh: "五", en: "F", js: 5 },
  { code: "SA", zh: "六", en: "S", js: 6 },
  { code: "SU", zh: "日", en: "S", js: 0 },
];

/* ========================== Bilingual i18n ========================== */

const STRINGS = {
  en: {
    pluginTitle: "ChronoStream",
    openCalendar: "Open calendar",
    quickAddCmd: "Quick add calendar task",
    syncJournalCmd: "Sync today's monthly journal",
    today: "Today",
    todayShort: "T",
    tomorrow: "Tomorrow",
    nextDay: "+1 day",
    nextWeek: "+7 days",
    nextMonth: "Next mo",
    all: "All",
    searchPlaceholder: "Search (/)",
    backlogBtn: "Backlog",
    backlogTip: "Toggle overdue & unscheduled sidebar (S)",
    addBtn: "+ New",
    addTip: "Create new event (N)",
    moreTip: "Display options & tools",
    viewYear: "Year",
    viewMonth: "Month",
    viewWeek: "Week",
    prevTip: "Previous (←)",
    nextTip: "Next (→)",
    weekdaysMon: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    weekdaysSun: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    miniWdMon: ["M", "T", "W", "T", "F", "S", "S"],
    miniWdSun: ["S", "M", "T", "W", "T", "F", "S"],
    monthNames: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    menuShowCompleted: "Show completed",
    menuShowAbandoned: "Show abandoned",
    menuShowLunar: "Show lunar calendar day",
    menuMobileLayout: "Mobile layout",
    mobileSplitLbl: "Split list",
    mobileGridLbl: "Full grid",
    mobileEmptyDay: "No tasks scheduled for this day",
    mobileAddDay: "+ Add",
    mobileSwipeHint: "Swipe left/right to switch",
    menuWeekStart: "Week starts on",
    weekSun: "Sunday",
    weekMon: "Monday",
    menuMonthlyStats: "Monthly review & stats",
    menuOpenJournal: "Open monthly journal",
    menuFreeFocus: "Start focus timer",
    journalDisabledNotice: "Enable monthly journal sync in ChronoStream settings first.",
    noJournalNotice: "No journal entries for this month yet.",
    journalSyncedNotice: "Today's monthly journal synced.",
    bdayBannerPrefix: "Upcoming birthdays:",
    bdayToday: "Today!",
    bdayTomorrow: "Tomorrow",
    bdayInDays: (n, d) => `in ${n}d (${d})`,
    dismissToday: "Dismiss",
    overdueTab: (n) => `Overdue (${n})`,
    unscheduledTab: (n) => `Unscheduled (${n})`,
    quickDumpPlaceholder: "+ Add unscheduled task, press Enter...",
    filterOverduePlaceholder: "Filter overdue tasks...",
    backlogDragHint: "Drag any item onto a calendar day to schedule",
    noOverdue: "All caught up — no overdue tasks.",
    noUnscheduled: "No unscheduled tasks in your backlog note.",
    overdueBadge: (d) => `${d}d late`,
    addedToBacklog: (t) => `Added to backlog: ${t}`,
    scheduledTo: (d, t) => `Scheduled for ${d}: ${t}`,
    ctxReschedule: "Reschedule",
    ctxPriority: "Priority",
    prioHigh: "High",
    prioMed: "Med",
    prioLow: "Low",
    prioNone: "None",
    prioHighFull: "High priority",
    prioMedFull: "Medium priority",
    prioLowFull: "Low priority",
    prioNoneFull: "No priority",
    markComplete: "Mark complete",
    markIncomplete: "Mark incomplete",
    restoreTask: "Restore task",
    startFocus: (m) => `Focus (${m} min)`,
    duplicateTask: "Duplicate",
    openNote: "Open source note",
    openBdayNote: "Open birthday note",
    abandon: "Abandon",
    abandonEllipsis: "Abandon...",
    abandonTask: "Abandon task",
    delete: "Delete",
    deleteEllipsis: "Delete...",
    deleteTask: "Delete task",
    deleteBday: "Delete birthday reminder",
    skipOnceTitle: "Skip this occurrence",
    skipOnceDesc: "Mark abandoned and generate the next cycle",
    abandonSeriesTitle: "Abandon entire series",
    abandonSeriesDesc: "Mark abandoned and stop future repeats",
    delOnceTitle: "Delete this occurrence only",
    delOnceDesc: "Move this note to trash and generate the next cycle",
    delSeriesTitle: "Delete entire series",
    delSeriesDesc: "Move to trash and stop all future repeats",
    dialogAbandonRec: "Abandon recurring task",
    dialogDeleteRec: "Delete recurring task",
    dialogRescheduleRec: "Move recurring task",
    dialogResizeRec: "Resize recurring task",
    moveOnceTitle: "Move this cycle only",
    moveOnceDesc: (dest, next) =>
      next ? `Move to ${dest}; next cycle stays on ${next}` : `Move to ${dest}; keep original repeat schedule`,
    moveSeriesTitle: "Update entire recurring schedule",
    moveSeriesDesc: (dest, next) =>
      next ? `Move to ${dest} and shift future cycles (next: ${next})` : `Move to ${dest} and update future repeat schedule`,
    resizeOnceTitle: "Resize this cycle only",
    resizeOnceDesc: (endIso, next) =>
      next ? `End on ${endIso}; next cycle (${next}) keeps original duration` : `End on ${endIso}; future cycles keep original duration`,
    resizeSeriesTitle: "Apply duration to future cycles",
    resizeSeriesDesc: (endIso) => `End on ${endIso}; future cycles will also use this duration`,
    dialogDeleteBday: "Delete birthday reminder",
    dialogDeleteSingle: "Delete task",
    dialogDeleteMsg: "This note will be moved to trash according to your Obsidian deletion preferences.",
    confirmDelete: "Delete",
    cancel: "Cancel",
    confirm: "Save",
    dayCtxNew: (lbl) => `New task on ${lbl}`,
    dayCtxJournal: (ym) => `Open ${ym} journal`,
    qaPlaceholder: "Task title (e.g. tomorrow 14:00 Sync #Work !high weekly)",
    qaDescPlaceholder: "Notes or subtasks (use '- [ ] item' for checklist)",
    qaTabSingle: "Date",
    qaTabRange: "Date range",
    qaTime: "Time",
    qaAllDay: "All day",
    qaTimed: "Timed",
    qaRepeat: "Repeat",
    qaRepeatDays: "Days",
    qaNoRepeat: "Does not repeat",
    qaDaily: "Daily",
    qaWeekly: "Weekly (custom days)",
    qaMonthly: (d) => `Monthly on day ${d}`,
    qaYearly: (lbl) => `Yearly (${lbl})`,
    qaLunarYearly: (lbl) => (lbl ? `Lunar yearly (${lbl})` : "Lunar yearly"),
    qaLunarMonthly: (lbl) => (lbl ? `Lunar monthly (${lbl})` : "Lunar monthly"),
    needTitleNotice: "Please enter a title first.",
    statusBday: "Annual birthday",
    statusAbandoned: "Abandoned",
    statusDone: "Completed",
    statusRecurring: "Recurring",
    statusActive: "In progress",
    fieldCategory: "Category",
    fieldPriority: "Priority",
    fieldStart: "Start date",
    fieldEnd: "End date",
    fieldRepeat: "Repeat",
    fieldCalendarType: "Calendar",
    fieldLunarDate: "Lunar date",
    solarYearly: (lbl) => `Solar yearly (${lbl})`,
    subtasksTitle: "Subtasks",
    splitSubtasksBtn: "Split to tasks",
    addSubtaskPlaceholder: "+ Add subtask (append YYYY-MM-DD for date)",
    addSubtaskBtn: "Add",
    notesTitle: "Notes",
    notesPlaceholder: "Meeting notes, links, or details...",
    splitCreatedNotice: (n) => `Created ${n} standalone calendar task(s).`,
    splitNoneNotice: "No unsplit subtasks found.",
    nextCycleNotice: (d, t) => `Next occurrence created: ${d} ${t}`,
    restoredNotice: (t) => `Restored: ${t}`,
    skippedNotice: (t) => `Skipped occurrence & scheduled next: ${t}`,
    terminatedNotice: (t) => `Abandoned recurring series: ${t}`,
    abandonedNotice: (t) => `Abandoned: ${t}`,
    deletedOnceNotice: (t) => `Deleted occurrence & kept next: ${t}`,
    deletedNotice: (t) => `Moved to trash: ${t}`,
    movedOnceNotice: (dest, next) =>
      next ? `Moved this cycle to ${dest} (next cycle kept on ${next})` : `Moved this cycle to ${dest}`,
    movedSeriesNotice: (dest) => `Updated recurring schedule to ${dest}`,
    resizedOnceNotice: (endIso, next) =>
      next ? `Resized this cycle to ${endIso} (next on ${next} kept original span)` : `Resized this cycle to ${endIso}`,
    resizedSeriesNotice: (endIso) => `Updated recurring duration (ends ${endIso})`,
    duplicatedNotice: (t) => `Duplicated: ${t}`,
    pomoStarted: (m, t) => `Focus started (${m} min): ${t}`,
    pomoFinished: (m, t) => `Focus complete (${m} min): ${t}`,
    pomoLogLine: (m, stamp) => `- Focus session: ${m} min (${stamp})`,
    pomoPauseTip: "Pause",
    pomoResumeTip: "Resume",
    pomoFinishTip: "Complete & log session",
    pomoCancelTip: "Cancel timer",
    statsTitle: (lbl) => `Monthly review — ${lbl}`,
    statsDone: "Completed",
    statsActive: "Active",
    statsAbandoned: "Abandoned",
    statsRate: "Rate",
    statsFrequent: "Frequent activities",
    statsItems: (n) => `${n}`,
    statsWriteJournal: "Append to monthly journal",
    statsWrittenNotice: (p) => `Summary appended to ${p}`,
    close: "Close",
    resizeTip: "Drag edge to resize duration",
    parentLabel: "Parent task",
    yearItemsCount: (n) => `${n} items`,
    // Settings tab (Sentence case per Obsidian guidelines)
    setGeneralHeading: "General",
    setLanguageName: "Interface language",
    setLanguageDesc: "Choose display language or follow Obsidian's locale.",
    setLangAuto: "Follow Obsidian",
    setCalFolderName: "Calendar folder",
    setCalFolderDesc: "Root folder where calendar task notes are stored.",
    setHolidayFolderName: "Holidays subfolder",
    setHolidayFolderDesc: "Optional subfolder inside the calendar folder for holiday notes.",
    setWeekStartName: "Start week on Sunday",
    setWeekStartDesc: "Display Sunday as the first column instead of Monday.",
    setLunarName: "Show Chinese lunar day",
    setLunarDesc: "Display subtle lunar dates inside calendar day cells.",
    setBdayDaysName: "Birthday banner lead days",
    setBdayDaysDesc: "Show an in-view reminder banner for birthdays within this many days (0 to disable).",
    setCategoriesHeading: "Categories",
    setCategoriesDesc: "Customize category display names, subfolders, and accent colors.",
    setCatNamePh: "Display name",
    setCatFolderPh: "Subfolder",
    setResetCats: "Reset default categories",
    setBacklogHeading: "Backlog and monthly journal",
    setBacklogFileName: "Backlog note path",
    setBacklogFileDesc: "Markdown note whose unscheduled checklist items appear in the backlog sidebar.",
    setEnableJournalName: "Enable monthly journal sync",
    setEnableJournalDesc: "Automatically append completed or dated tasks to a monthly journal note.",
    setJournalFolderName: "Monthly journal folder",
    setJournalFolderDesc: "Folder for YYYY-MM.md monthly journal files.",
    setFocusHeading: "Focus timer",
    setPomoMinsName: "Default focus duration (minutes)",
    setPomoMinsDesc: "Duration for task and free focus sessions (5–90 minutes).",
    setChimeName: "Play completion chime",
    setChimeDesc: "Play a gentle audio chime when a focus timer finishes.",
  },
  zh: {
    pluginTitle: "ChronoStream",
    openCalendar: "打开 ChronoStream 日历",
    quickAddCmd: "快速新建日历任务",
    syncJournalCmd: "同步今日月度日记",
    today: "今天",
    todayShort: "今",
    tomorrow: "明天",
    nextDay: "顺延",
    nextWeek: "下周",
    nextMonth: "下月",
    all: "全部",
    searchPlaceholder: "搜索 (/)",
    backlogBtn: "待排期",
    backlogTip: "展开左侧逾期与未排期任务栏 (快捷键 S)",
    addBtn: "+ 新建",
    addTip: "新建日程事项 (快捷键 N)",
    moreTip: "更多显示选项与复盘工具",
    viewYear: "年",
    viewMonth: "月",
    viewWeek: "周",
    prevTip: "上一个 (←)",
    nextTip: "下一个 (→)",
    weekdaysMon: ["周一", "周二", "周三", "周四", "周五", "周六", "周日"],
    weekdaysSun: ["周日", "周一", "周二", "周三", "周四", "周五", "周六"],
    miniWdMon: ["一", "二", "三", "四", "五", "六", "日"],
    miniWdSun: ["日", "一", "二", "三", "四", "五", "六"],
    monthNames: ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"],
    menuShowCompleted: "显示已完成事项",
    menuShowAbandoned: "显示已放弃事项",
    menuShowLunar: "格内显示纯农历（无节气）",
    menuMobileLayout: "手机端布局",
    mobileSplitLbl: "上下分屏",
    mobileGridLbl: "全条月格",
    mobileEmptyDay: "当天暂无日程安排",
    mobileAddDay: "+ 添加",
    mobileSwipeHint: "左右滑动可切换月份",
    menuWeekStart: "周起始日",
    weekSun: "周日",
    weekMon: "周一",
    menuMonthlyStats: "本月统计与复盘",
    menuOpenJournal: "打开本月日记（分屏）",
    menuFreeFocus: "开始自由专注",
    journalDisabledNotice: "请先在 ChronoStream 插件设置中开启「月度日记自动同步」。",
    noJournalNotice: "该月份暂无日记记录。",
    journalSyncedNotice: "已同步今日月度日记。",
    bdayBannerPrefix: "近期生日提醒：",
    bdayToday: "今天！",
    bdayTomorrow: "明天",
    bdayInDays: (n, d) => `${n} 天后（${d}）`,
    dismissToday: "今日已知",
    overdueTab: (n) => `已逾期 (${n})`,
    unscheduledTab: (n) => `待排期 (${n})`,
    quickDumpPlaceholder: "+ 速记无日期任务，回车入池...",
    filterOverduePlaceholder: "筛选逾期事项...",
    backlogDragHint: "直接拖到右侧任意日期格子即可排期",
    noOverdue: "当前没有逾期任务。",
    noUnscheduled: "待排期清单暂无无日期任务。",
    overdueBadge: (d) => `超${d}天`,
    addedToBacklog: (t) => `已加入待排期：${t}`,
    scheduledTo: (d, t) => `已排期到 ${d}：${t}`,
    ctxReschedule: "改期",
    ctxPriority: "优先级",
    prioHigh: "高",
    prioMed: "中",
    prioLow: "低",
    prioNone: "无",
    prioHighFull: "高优先级",
    prioMedFull: "中优先级",
    prioLowFull: "低优先级",
    prioNoneFull: "无优先级",
    markComplete: "标记完成",
    markIncomplete: "取消完成",
    restoreTask: "恢复为待办",
    startFocus: (m) => `开始专注（${m}分钟）`,
    duplicateTask: "复制任务",
    openNote: "打开原笔记",
    openBdayNote: "打开生日笔记",
    abandon: "放弃",
    abandonEllipsis: "放弃…",
    abandonTask: "放弃任务",
    delete: "删除",
    deleteEllipsis: "删除…",
    deleteTask: "删除任务",
    deleteBday: "删除该生日提醒",
    skipOnceTitle: "仅放弃本期（跳过）",
    skipOnceDesc: "标为已放弃，自动生成下一期",
    abandonSeriesTitle: "放弃整个周期",
    abandonSeriesDesc: "标为已放弃，终止后续重复",
    delOnceTitle: "仅删除本期",
    delOnceDesc: "删掉本次，保留并生成下一期",
    delSeriesTitle: "删除整个周期",
    delSeriesDesc: "彻底移入回收站并终止重复",
    dialogAbandonRec: "放弃周期任务",
    dialogDeleteRec: "删除周期任务",
    dialogRescheduleRec: "挪动周期性任务",
    dialogResizeRec: "调整周期性任务跨度",
    moveOnceTitle: "仅挪动本周期",
    moveOnceDesc: (dest, next) =>
      next ? `本周期改至 ${dest}，下一期（${next}）仍按原规律生成` : `本周期改至 ${dest}，后续周期按原规律不变`,
    moveSeriesTitle: "修改整个周期规律",
    moveSeriesDesc: (dest, next) =>
      next ? `改至 ${dest}，后续同步按新规律重复（下一期 ${next}）` : `改至 ${dest}，后续周期同步按新日期规律重复`,
    resizeOnceTitle: "仅调整本周期",
    resizeOnceDesc: (endIso, next) =>
      next ? `本周期结束日改为 ${endIso}，下一期（${next}）保持原跨度` : `本周期结束日改为 ${endIso}，后续周期保持原跨度`,
    resizeSeriesTitle: "同步调整后续周期",
    resizeSeriesDesc: (endIso) => `结束日改为 ${endIso}，后续周期同步沿用新跨度`,
    dialogDeleteBday: "删除生日提醒",
    dialogDeleteSingle: "确认删除任务",
    dialogDeleteMsg: "该笔记将按你的 Obsidian 设置移入回收站，不再显示于日历中。",
    confirmDelete: "确认删除",
    cancel: "取消",
    confirm: "确定",
    dayCtxNew: (lbl) => `在 ${lbl} 新建事项`,
    dayCtxJournal: (ym) => `打开 ${ym} 月度日记`,
    qaPlaceholder: "做什么？支持“明天 14:00 组会 #工作 !高 每周”",
    qaDescPlaceholder: "备注或子任务（每行 - [ ] 可建子任务）",
    qaTabSingle: "日期",
    qaTabRange: "时间段",
    qaTime: "时间",
    qaAllDay: "全天",
    qaTimed: "定时",
    qaRepeat: "重复",
    qaRepeatDays: "重复日",
    qaNoRepeat: "不重复",
    qaDaily: "每天",
    qaWeekly: "每周（自定义星期）",
    qaMonthly: (d) => `每月 ${d} 日`,
    qaYearly: (lbl) => `每年（公历 ${lbl}）`,
    qaLunarYearly: (lbl) => (lbl ? `农历每年（农历${lbl}）` : "农历每年"),
    qaLunarMonthly: (lbl) => (lbl ? `农历每月（农历${lbl}）` : "农历每月"),
    needTitleNotice: "请先输入事项标题。",
    statusBday: "年度生日",
    statusAbandoned: "已放弃",
    statusDone: "已完成",
    statusRecurring: "周期进行中",
    statusActive: "进行中",
    fieldCategory: "分类",
    fieldPriority: "优先级",
    fieldStart: "开始日期",
    fieldEnd: "结束日期",
    fieldRepeat: "周期重复",
    fieldCalendarType: "循环历法",
    fieldLunarDate: "农历月日",
    solarYearly: (lbl) => `公历每年（${lbl}）`,
    subtasksTitle: "子任务清单",
    splitSubtasksBtn: "拆分为独立日程",
    addSubtaskPlaceholder: "+ 添加子任务（末尾加 YYYY-MM-DD 可指定日期）",
    addSubtaskBtn: "添加",
    notesTitle: "备注记录",
    notesPlaceholder: "会议纪要、资料链接或推进细节...",
    splitCreatedNotice: (n) => `已拆分为 ${n} 条独立日历任务。`,
    splitNoneNotice: "暂无未拆分的子任务。",
    nextCycleNotice: (d, t) => `已自动生成下一期：${d} ${t}`,
    restoredNotice: (t) => `已恢复待办：${t}`,
    skippedNotice: (t) => `已放弃本期并生成下期：${t}`,
    terminatedNotice: (t) => `已彻底放弃并终止周期：${t}`,
    abandonedNotice: (t) => `已放弃任务：${t}`,
    deletedOnceNotice: (t) => `已删本期并保留下期：${t}`,
    deletedNotice: (t) => `已移入回收站：${t}`,
    movedOnceNotice: (dest, next) =>
      next ? `已仅挪动本周期至 ${dest}（下一期 ${next} 保持原规律）` : `已仅挪动本周期至 ${dest}`,
    movedSeriesNotice: (dest) => `已修改整个周期规律至 ${dest}`,
    resizedOnceNotice: (endIso, next) =>
      next ? `已仅调整本周期至 ${endIso}（下一期 ${next} 保持原跨度）` : `已仅调整本周期至 ${endIso}`,
    resizedSeriesNotice: (endIso) => `已同步调整后续周期跨度（结束日 ${endIso}）`,
    duplicatedNotice: (t) => `已复制：${t}`,
    pomoStarted: (m, t) => `已开始专注 ${m} 分钟：${t}`,
    pomoFinished: (m, t) => `专注完成（${m} 分钟）：${t}`,
    pomoLogLine: (m, stamp) => `- 专注 ${m} 分钟（${stamp}）`,
    pomoPauseTip: "暂停",
    pomoResumeTip: "继续",
    pomoFinishTip: "提前完成并记录时长",
    pomoCancelTip: "取消专注",
    statsTitle: (lbl) => `${lbl} 统计与复盘`,
    statsDone: "已完成",
    statsActive: "进行中",
    statsAbandoned: "已放弃",
    statsRate: "完成率",
    statsFrequent: "本月高频打卡",
    statsItems: (n) => `${n} 项`,
    statsWriteJournal: "写入本月日记末尾",
    statsWrittenNotice: (p) => `已将本月统计写入 ${p}`,
    close: "关闭",
    resizeTip: "拖动右边缘拉长或缩短跨天数",
    parentLabel: "所属主任务",
    yearItemsCount: (n) => `${n} 项`,
    setGeneralHeading: "通用设置",
    setLanguageName: "界面语言",
    setLanguageDesc: "选择插件显示语言，或自动跟随 Obsidian 界面语言。",
    setLangAuto: "自动跟随 Obsidian",
    setCalFolderName: "日程根目录",
    setCalFolderDesc: "存放所有日历任务卡片 Markdown 笔记的目录。",
    setHolidayFolderName: "节假日微标子目录",
    setHolidayFolderDesc: "日程根目录下的可选子目录，用于放置法定节假日标注卡片。",
    setWeekStartName: "每周从周日开始",
    setWeekStartDesc: "开启后日历首列为周日，否则为周一。",
    setLunarName: "格内显示纯农历日期",
    setLunarDesc: "在日期格数字旁显示极淡的中国农历（不含二十四节气）。",
    setBdayDaysName: "生日横幅提前提醒天数",
    setBdayDaysDesc: "提前多少天在日历顶部弹出近期生日提醒条（设为 0 关闭）。",
    setCategoriesHeading: "日程分类",
    setCategoriesDesc: "自定义各分类显示名、对应子目录名与主题色。",
    setCatNamePh: "显示名称",
    setCatFolderPh: "子目录名",
    setResetCats: "恢复默认分类",
    setBacklogHeading: "待排期与月度日记",
    setBacklogFileName: "待排期总池笔记路径",
    setBacklogFileDesc: "左侧「待排期」栏会自动读取该笔记中的无日期复选框任务。",
    setEnableJournalName: "开启月度日记自动同步",
    setEnableJournalDesc: "完成或创建日程时，自动按天汇总写入当月极简日记（YYYY-MM.md）。",
    setJournalFolderName: "月度日记目录",
    setJournalFolderDesc: "存放 YYYY-MM.md 月度日记文件的目录。",
    setFocusHeading: "专注番茄钟",
    setPomoMinsName: "默认专注时长（分钟）",
    setPomoMinsDesc: "单次番茄专注倒计时长度（5–90 分钟）。",
    setChimeName: "专注结束柔和提示音",
    setChimeDesc: "倒计时归零时播放轻柔的双音提示。",
  },
};

/* ========================== Pure Date Utilities ========================== */

function pad2(n) {
  return String(n).padStart(2, "0");
}

function fmtIso(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function todayIso() {
  return fmtIso(new Date());
}

function parseIso(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function addDays(iso, delta) {
  const d = parseIso(iso);
  d.setDate(d.getDate() + delta);
  return fmtIso(d);
}

function diffDays(aIso, bIso) {
  return Math.round((parseIso(bIso).getTime() - parseIso(aIso).getTime()) / 86400000);
}

function safeFileName(s, maxLen = 42) {
  return String(s || "Untitled")
    .replace(/[\\/:*?"<>|\r\n]+/g, "_")
    .trim()
    .slice(0, maxLen) || "Untitled";
}

function stripFrontmatter(raw) {
  return raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "");
}

function extractFrontmatterBlock(raw) {
  const m = raw.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/);
  return m ? m[0] : "";
}

function isAbandonedVal(fm) {
  if (!fm) return false;
  return fm.abandoned === true || fm.abandoned === "true" || fm.status === "abandoned" || fm.completed === "abandoned";
}

function isCompletedVal(v) {
  return (
    v !== undefined &&
    v !== null &&
    v !== false &&
    v !== "" &&
    v !== "false" &&
    v !== "null" &&
    v !== "abandoned"
  );
}

function hexToRgba(hex, alpha) {
  const clean = String(hex || "#4477ee").replace("#", "");
  if (clean.length !== 6) return `rgba(68, 119, 238, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/* ========================== GB/T 33661-2017 Chinese Lunar Engine (2020–2060) ========================== */

const LUNAR_BASE_YEAR = 2020;
const LUNAR_BASE_SOLAR = "2020-01-25";
const LUNAR_INFO_2020_2060 = [
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260, 0x0ea65, 0x0d530,
  0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0, 0x1d0b6, 0x0d250, 0x0d520, 0x0dd45,
  0x0b5a0, 0x056d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0,
  0x14b63, 0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06aa0, 0x1a6c4, 0x0aae0,
  0x092e0,
];
const CN_LMONTH = ["", "正", "二", "三", "四", "五", "六", "七", "八", "九", "十", "冬", "腊"];
const CN_LDAY = [
  "", "初一", "初二", "初三", "初四", "初五", "初六", "初七", "初八", "初九", "初十",
  "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八", "十九", "二十",
  "廿一", "廿二", "廿三", "廿四", "廿五", "廿六", "廿七", "廿八", "廿九", "三十",
];

function lunarLeapMonth(ly) {
  const idx = ly - LUNAR_BASE_YEAR;
  if (idx < 0 || idx >= LUNAR_INFO_2020_2060.length) return 0;
  return LUNAR_INFO_2020_2060[idx] & 0xf;
}

function lunarLeapDays(ly) {
  if (!lunarLeapMonth(ly)) return 0;
  return LUNAR_INFO_2020_2060[ly - LUNAR_BASE_YEAR] & 0x10000 ? 30 : 29;
}

function lunarMonthDays(ly, lm) {
  const idx = ly - LUNAR_BASE_YEAR;
  if (idx < 0 || idx >= LUNAR_INFO_2020_2060.length) return 29;
  return LUNAR_INFO_2020_2060[idx] & (0x10000 >> lm) ? 30 : 29;
}

function lunarYearDays(ly) {
  const code = LUNAR_INFO_2020_2060[ly - LUNAR_BASE_YEAR];
  let sum = 348;
  for (let mask = 0x8000; mask > 0x8; mask >>= 1) {
    if (code & mask) sum += 1;
  }
  return sum + lunarLeapDays(ly);
}

function lunarToSolar(ly, lm, ld, isLeap = false) {
  if (ly < LUNAR_BASE_YEAR || ly >= LUNAR_BASE_YEAR + LUNAR_INFO_2020_2060.length) return null;
  let offset = 0;
  for (let y = LUNAR_BASE_YEAR; y < ly; y++) offset += lunarYearDays(y);
  const lp = lunarLeapMonth(ly);
  for (let m = 1; m < lm; m++) {
    offset += lunarMonthDays(ly, m);
    if (lp === m) offset += lunarLeapDays(ly);
  }
  if (isLeap && lp === lm) offset += lunarMonthDays(ly, lm);
  const maxD = isLeap && lp === lm ? lunarLeapDays(ly) : lunarMonthDays(ly, lm);
  offset += Math.min(ld, maxD) - 1;
  return addDays(LUNAR_BASE_SOLAR, offset);
}

function solarToLunar(iso) {
  let offset = diffDays(LUNAR_BASE_SOLAR, iso);
  if (offset < 0) return null;
  let ly = LUNAR_BASE_YEAR;
  while (ly < LUNAR_BASE_YEAR + LUNAR_INFO_2020_2060.length) {
    const yd = lunarYearDays(ly);
    if (offset < yd) break;
    offset -= yd;
    ly++;
  }
  if (ly >= LUNAR_BASE_YEAR + LUNAR_INFO_2020_2060.length) return null;
  const lp = lunarLeapMonth(ly);
  let isLeap = false;
  let lm = 1;
  while (lm <= 12) {
    const md = isLeap ? lunarLeapDays(ly) : lunarMonthDays(ly, lm);
    if (offset < md) break;
    offset -= md;
    if (lp === lm && !isLeap) {
      isLeap = true;
    } else {
      isLeap = false;
      lm++;
    }
  }
  const ld = offset + 1;
  return {
    ly,
    lm,
    ld,
    isLeap,
    label: `${isLeap ? "闰" : ""}${CN_LMONTH[lm]}月${CN_LDAY[ld]}`,
    shortDay: ld === 1 ? `${isLeap ? "闰" : ""}${CN_LMONTH[lm]}月` : CN_LDAY[ld],
    dayLabel: CN_LDAY[ld],
  };
}

function parseLunarRule(ruleStr) {
  if (!ruleStr || !String(ruleStr).toUpperCase().startsWith("LUNAR:")) return null;
  const ru = String(ruleStr).toUpperCase();
  const freq = ru.includes("FREQ=MONTHLY") ? "MONTHLY" : "YEARLY";
  const mm = ru.match(/BYMONTH=(\d+)/);
  const md = ru.match(/BYMONTHDAY=(\d+)/);
  return {
    freq,
    lm: mm ? parseInt(mm[1], 10) : null,
    ld: md ? parseInt(md[1], 10) : null,
  };
}

function computeNextRepeatDate(isoDate, repeatStr) {
  if (!isoDate || !repeatStr) return null;
  const ru = String(repeatStr).toUpperCase();
  const intMatch = ru.match(/INTERVAL=(\d+)/);
  const interval = intMatch ? Math.max(1, parseInt(intMatch[1], 10)) : 1;

  if (ru.startsWith("LUNAR:")) {
    const parsed = parseLunarRule(ru);
    const curL = solarToLunar(isoDate);
    if (!curL) return null;
    if (parsed.freq === "MONTHLY") {
      const wantDay = parsed.ld || curL.ld;
      let ny = curL.ly;
      let nm = curL.lm + interval;
      while (nm > 12) { nm -= 12; ny++; }
      return lunarToSolar(ny, nm, wantDay, false);
    }
    const wantM = parsed.lm || curL.lm;
    const wantD = parsed.ld || curL.ld;
    let cand = lunarToSolar(curL.ly, wantM, wantD, false);
    if (!cand || cand <= isoDate) {
      cand = lunarToSolar(curL.ly + interval, wantM, wantD, false);
    }
    return cand;
  }

  if (ru.includes("FREQ=DAILY")) return addDays(isoDate, interval);
  if (ru.includes("FREQ=WEEKLY")) {
    const byDay = ru.match(/BYDAY=([A-Z,]+)/);
    const map = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
    if (byDay) {
      const targets = byDay[1].split(",").map((k) => map[k]).filter((x) => x !== undefined);
      if (targets.length > 0) {
        const base = parseIso(isoDate);
        for (let step = 1; step <= 7 * interval + 7; step++) {
          const cand = new Date(base.getFullYear(), base.getMonth(), base.getDate() + step);
          if (targets.includes(cand.getDay())) return fmtIso(cand);
        }
      }
    }
    return addDays(isoDate, 7 * interval);
  }
  if (ru.includes("FREQ=MONTHLY")) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const md = ru.match(/BYMONTHDAY=(\d+)/);
    const wantDay = md ? parseInt(md[1], 10) : d;
    const tz = m - 1 + interval;
    const ny = y + Math.floor(tz / 12);
    const nm = (tz % 12) + 1;
    const maxDay = new Date(ny, nm, 0).getDate();
    return `${ny}-${pad2(nm)}-${pad2(Math.min(wantDay, maxDay))}`;
  }
  if (ru.includes("FREQ=YEARLY")) {
    const [y, m, d] = isoDate.split("-").map(Number);
    const ny = y + interval;
    const maxDay = new Date(ny, m, 0).getDate();
    return `${ny}-${pad2(m)}-${pad2(Math.min(d, maxDay))}`;
  }
  return null;
}

function isActiveRecurringFm(fm) {
  if (!fm || fm.type === "rrule" || !fm.repeat) return false;
  if (isAbandonedVal(fm) || isCompletedVal(fm.completed)) return false;
  return true;
}

function shiftRepeatRuleForNewDate(repeatStr, oldIso, newIso) {
  if (!repeatStr || !newIso || oldIso === newIso) return repeatStr;
  const raw = String(repeatStr).trim();
  const ru = raw.toUpperCase();
  const intMatch = ru.match(/INTERVAL=(\d+)/);
  const intPart = intMatch ? `;INTERVAL=${intMatch[1]}` : "";

  if (ru.startsWith("LUNAR:")) {
    const newL = solarToLunar(newIso);
    if (!newL) return raw;
    if (ru.includes("FREQ=MONTHLY")) {
      return `LUNAR:FREQ=MONTHLY${intPart};BYMONTHDAY=${newL.ld}`;
    }
    return `LUNAR:FREQ=YEARLY${intPart};BYMONTH=${newL.lm};BYMONTHDAY=${newL.ld}`;
  }

  if (ru.includes("FREQ=WEEKLY")) {
    const byDay = raw.match(/BYDAY=([A-Za-z,]+)/i);
    if (byDay) {
      const oldDow = oldIso ? DOW_CODES.find((d) => d.js === parseIso(oldIso).getDay())?.code : null;
      const newDow = DOW_CODES.find((d) => d.js === parseIso(newIso).getDay())?.code;
      const codes = byDay[1].toUpperCase().split(",").filter(Boolean);
      if (newDow && codes.length > 0) {
        let updated = codes;
        if (codes.length === 1) {
          updated = [newDow];
        } else if (oldDow && oldDow !== newDow && codes.includes(oldDow) && !codes.includes(newDow)) {
          updated = codes.map((c) => (c === oldDow ? newDow : c));
        }
        return raw.replace(/BYDAY=[A-Za-z,]+/i, `BYDAY=${updated.join(",")}`);
      }
    }
    return raw;
  }

  if (ru.includes("FREQ=MONTHLY")) {
    const newDay = Number(newIso.slice(8));
    if (/BYMONTHDAY=\d+/i.test(raw)) {
      return raw.replace(/BYMONTHDAY=\d+/i, `BYMONTHDAY=${newDay}`);
    }
    return raw;
  }

  if (ru.includes("FREQ=YEARLY")) {
    let out = raw;
    const newMonth = Number(newIso.slice(5, 7));
    const newDay = Number(newIso.slice(8));
    if (/BYMONTH=\d+/i.test(out)) out = out.replace(/BYMONTH=\d+/i, `BYMONTH=${newMonth}`);
    if (/BYMONTHDAY=\d+/i.test(out)) out = out.replace(/BYMONTHDAY=\d+/i, `BYMONTHDAY=${newDay}`);
    return out;
  }

  return raw;
}

/* ========================== Bilingual Natural-Language Parser ========================== */

function parseNaturalInput(rawTitle, baseIso, categories) {
  let text = String(rawTitle || "").trim();
  const res = {
    title: text,
    startIso: null,
    startTime: null,
    priority: null,
    catKey: null,
    repeatMode: null,
  };
  const today = todayIso();

  // 1. Date tokens (Chinese & English)
  if (/(?:^|\s)(?:今天|today)(?=\s|\d|$)/i.test(text)) {
    res.startIso = today;
    text = text.replace(/(?:^|\s)(?:今天|today)(?=\s|\d|$)/i, " ");
  } else if (/(?:^|\s)(?:明天|tomorrow|tmr)(?=\s|\d|$)/i.test(text)) {
    res.startIso = addDays(today, 1);
    text = text.replace(/(?:^|\s)(?:明天|tomorrow|tmr)(?=\s|\d|$)/i, " ");
  } else if (/(?:^|\s)后天(?=\s|\d|$)/.test(text)) {
    res.startIso = addDays(today, 2);
    text = text.replace(/(?:^|\s)后天(?=\s|\d|$)/, " ");
  } else {
    const isom = text.match(/(?:^|\s)(\d{4}-\d{2}-\d{2})(?=\s|$)/);
    if (isom) {
      res.startIso = isom[1];
      text = text.replace(isom[0], " ");
    } else {
      const mdm = text.match(/(?:^|\s)(\d{1,2})月(\d{1,2})[日号]?(?=\s|\d|$)/);
      if (mdm) {
        const y = Number((baseIso || today).slice(0, 4));
        const m = Math.min(12, Math.max(1, Number(mdm[1])));
        const d = Math.min(31, Math.max(1, Number(mdm[2])));
        res.startIso = `${y}-${pad2(m)}-${pad2(d)}`;
        text = text.replace(mdm[0], " ");
      } else {
        const zhWd = text.match(/(?:^|\s)(下)?周([一二三四五六日天])(?=\s|\d|$)/);
        const enWd = !zhWd
          ? text.match(/(?:^|\s)(next\s+)?(mon(?:day)?|tue(?:sday)?|wed(?:nesday)?|thu(?:rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)(?=\s|$)/i)
          : null;
        if (zhWd || enWd) {
          const isNext = Boolean(zhWd ? zhWd[1] : enWd[1]);
          let want = 1;
          if (zhWd) {
            const map = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 日: 0, 天: 0 };
            want = map[zhWd[2]];
          } else {
            const map = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0 };
            want = map[enWd[2].slice(0, 3).toLowerCase()];
          }
          const curJs = parseIso(today).getDay();
          const curMon = (curJs + 6) % 7;
          const wantMon = (want + 6) % 7;
          let diff = wantMon - curMon;
          if (isNext) diff += 7;
          else if (diff < 0) diff += 7;
          res.startIso = addDays(today, diff);
          text = text.replace((zhWd || enWd)[0], " ");
        }
      }
    }
  }

  // 2. Time HH:MM
  const tm = text.match(/(?:^|\s)([01]?\d|2[0-3]):([0-5]\d)(?=\s|$)/);
  if (tm) {
    res.startTime = `${pad2(Number(tm[1]))}:${tm[2]}`;
    text = text.replace(tm[0], " ");
  }

  // 3. Priority (!high / !med / !low / !高 / !中 / !低 / !!! / !!)
  if (/(?:^|\s)(?:!高|！高|!high|!!!)(?=\s|$)/i.test(text)) {
    res.priority = 5;
    text = text.replace(/(?:^|\s)(?:!高|！高|!high|!!!)(?=\s|$)/i, " ");
  } else if (/(?:^|\s)(?:!中|！中|!med(?:ium)?|!!)(?=\s|$)/i.test(text)) {
    res.priority = 3;
    text = text.replace(/(?:^|\s)(?:!中|！中|!med(?:ium)?|!!)(?=\s|$)/i, " ");
  } else if (/(?:^|\s)(?:!低|！低|!low)(?=\s|$)/i.test(text)) {
    res.priority = 1;
    text = text.replace(/(?:^|\s)(?:!低|！低|!low)(?=\s|$)/i, " ");
  }

  // 4. Category hashtag matching configured categories (#Work / #工作 / #folder)
  const tagMatches = [...text.matchAll(/(?:^|\s)#([^\s#]+)/g)];
  if (tagMatches.length > 0 && Array.isArray(categories)) {
    for (const tmItem of tagMatches) {
      const needle = tmItem[1].toLowerCase();
      const hit = categories.find((c) =>
        c.key.toLowerCase() === needle ||
        (c.label && c.label.toLowerCase() === needle) ||
        (c.nameEn && c.nameEn.toLowerCase() === needle) ||
        (c.nameZh && c.nameZh.toLowerCase() === needle) ||
        (c.folder && c.folder.toLowerCase() === needle)
      );
      if (hit) {
        res.catKey = hit.key;
        text = text.replace(tmItem[0], " ");
        break;
      }
    }
  }

  // 5. Recurrence keywords (Chinese & English)
  const rm = text.match(/(?:^|\s)(农历每年|农历每月|每天|每周|每月|每年|daily|weekly|monthly|yearly)(?=\s|$)/i);
  if (rm) {
    const map = {
      每天: "DAILY", daily: "DAILY",
      每周: "WEEKLY", weekly: "WEEKLY",
      每月: "MONTHLY", monthly: "MONTHLY",
      每年: "YEARLY", yearly: "YEARLY",
      农历每年: "LUNAR_YEARLY",
      农历每月: "LUNAR_MONTHLY",
    };
    res.repeatMode = map[rm[1].toLowerCase()] || map[rm[1]] || null;
    text = text.replace(rm[0], " ");
  }

  res.title = text.replace(/\s+/g, " ").trim() || rawTitle.trim();
  return res;
}

/* ========================== Optional Minimal Monthly Journal Sync ========================== */

function buildMonthHeader(ym, lang) {
  const [y, m] = ym.split("-");
  const heading = lang === "zh" ? `# ${y}年${Number(m)}月` : `# ${y}-${m}`;
  return [
    "---",
    `type: ${lang === "zh" ? "月度日记" : "monthly-journal"}`,
    `month: "${ym}"`,
    `tags: [${lang === "zh" ? "日记" : "journal"}]`,
    "---",
    "",
    heading,
    "",
  ].join("\n");
}

function eventBelongsToJournalDate(fm, isoDate, lang) {
  if (!fm || fm.type === "rrule" || fm.type === "recurring") return null;
  if (isAbandonedVal(fm)) return null;
  const dStr = fm.date ? String(fm.date).slice(0, 10) : "";
  const eStr = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
  const pEnd = fm.plannedEndDate ? String(fm.plannedEndDate).slice(0, 10) : "";
  const done = isCompletedVal(fm.completed);
  const compDate =
    typeof fm.completed === "string" && /^\d{4}-\d{2}-\d{2}/.test(fm.completed)
      ? fm.completed.slice(0, 10)
      : "";

  const doneSuffix = lang === "zh" ? "（已完成）" : " (done)";
  if ((eStr && eStr > dStr) || pEnd) {
    if (done && compDate === isoDate) return { done: true, suffix: doneSuffix };
    if (!done && dStr === isoDate) return { done: false, suffix: "" };
    return null;
  }
  if (dStr === isoDate) {
    return { done, suffix: "" };
  }
  return null;
}

async function ensureFolder(app, folderPath) {
  const norm = normalizePath(folderPath);
  if (!norm || app.vault.getAbstractFileByPath(norm)) return;
  const parts = norm.split("/");
  let cur = "";
  for (const part of parts) {
    cur = cur ? `${cur}/${part}` : part;
    if (!app.vault.getAbstractFileByPath(cur)) {
      await app.vault.createFolder(cur);
    }
  }
}

async function syncDateToMinimalJournal(plugin, isoDate, createIfEmpty = false) {
  if (!plugin.settings.enableMonthlyJournal) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return;
  if (isoDate > todayIso()) return;

  const app = plugin.app;
  const lang = plugin.getLang();
  const calRoot = plugin.getCalRoot();
  const holFolder = plugin.getHolidayFolder();
  const bdayFolders = plugin.getResolvedCategories().filter((c) => c.isBirthday).map((c) => c.fullFolder);

  const files = app.vault.getMarkdownFiles().filter((f) => {
    if (!f.path.startsWith(`${calRoot}/`)) return false;
    if (holFolder && f.path.startsWith(`${holFolder}/`)) return false;
    if (bdayFolders.some((bf) => f.path.startsWith(`${bf}/`))) return false;
    if (f.basename.startsWith("00-") || f.basename.startsWith("README")) return false;
    return true;
  });

  const items = [];
  for (const file of files) {
    const fm = app.metadataCache.getFileCache(file)?.frontmatter;
    const hit = eventBelongsToJournalDate(fm, isoDate, lang);
    if (!hit) continue;
    const title = fm.title ? String(fm.title) : file.basename;
    const st = fm.startTime ? String(fm.startTime) : "";
    const timePrefix = st ? `${st} ` : "";
    const bullet = `- ${timePrefix}[[${file.basename}|${title}]]${hit.suffix}`;
    items.push({ sortKey: `${hit.done ? "0" : "1"}_${st || "99:99"}_${title}`, bullet });
  }
  items.sort((a, b) => a.sortKey.localeCompare(b.sortKey));

  const ym = isoDate.slice(0, 7);
  const journalDir = normalizePath(plugin.settings.journalFolder || "Journals");
  const monthPath = normalizePath(`${journalDir}/${ym}.md`);
  const existingFile = app.vault.getAbstractFileByPath(monthPath);
  const [, mNum, dNum] = isoDate.split("-").map(Number);
  const t = plugin.t();
  const wdLbl = t.weekdaysSun[parseIso(isoDate).getDay()];
  const heading = lang === "zh" ? `## ${mNum}月${dNum}日 ${wdLbl}` : `## ${isoDate} (${wdLbl})`;
  const dayHeadRe =
    lang === "zh"
      ? new RegExp(`^##\\s+${mNum}月${dNum}日[^\\n]*$`, "m")
      : new RegExp(`^##\\s+${isoDate}[^\\n]*$`, "m");

  if (items.length === 0 && !createIfEmpty) {
    if (!existingFile) return;
    const existingText = await app.vault.cachedRead(existingFile);
    if (!dayHeadRe.test(existingText)) return;
  }

  await ensureFolder(app, journalDir);
  let monthFile = existingFile;
  if (!monthFile) {
    monthFile = await app.vault.create(monthPath, buildMonthHeader(ym, lang));
  }

  const autoLineRe = /^-\s+(?:\d{2}:\d{2}\s+)?\[\[\d{4}-\d{2}-\d{2}\s+[^\]]+\|[^\]]+\]\](?:（已完成）|\s\(done\))?\s*$/;

  await app.vault.process(monthFile, (content) => {
    const cleaned = content.replace(/\n{3,}/g, "\n\n");
    const hm = dayHeadRe.exec(cleaned);
    const anyHeadRe = lang === "zh" ? /^##\s+\d+月\d+日/m : /^##\s+\d{4}-\d{2}-\d{2}/m;

    if (hm) {
      const secStart = hm.index + hm[0].length;
      const nextM = anyHeadRe.exec(cleaned.slice(secStart));
      const secEnd = nextM ? secStart + nextM.index : cleaned.length;
      const oldBodyLines = cleaned.slice(secStart, secEnd).split(/\r?\n/);

      const manualLines = oldBodyLines.filter((l) => {
        const tr = l.trim();
        if (!tr || tr === "-") return false;
        if (autoLineRe.test(tr)) return false;
        return true;
      });

      const merged = [...items.map((x) => x.bullet), ...manualLines];
      const newSec = `\n${merged.length > 0 ? merged.join("\n") : "- "}\n\n`;
      return (cleaned.slice(0, secStart) + newSec + cleaned.slice(secEnd).replace(/^\n+/, "")).trimEnd() + "\n";
    }

    const newBlock = `${heading}\n${items.length > 0 ? items.map((x) => x.bullet).join("\n") : "- "}\n\n`;
    const allHeadsRe = lang === "zh" ? /^##\s+(\d+)月(\d+)日[^\n]*$/gm : /^##\s+(\d{4}-\d{2}-\d{2})[^\n]*$/gm;
    for (const h of cleaned.matchAll(allHeadsRe)) {
      const hIso = lang === "zh" ? `${ym.slice(0, 4)}-${pad2(Number(h[1]))}-${pad2(Number(h[2]))}` : h[1];
      if (isoDate > hIso) {
        return (cleaned.slice(0, h.index) + newBlock + cleaned.slice(h.index)).trimEnd() + "\n";
      }
    }
    return `${cleaned.trimEnd()}\n\n${newBlock}`.trimEnd() + "\n";
  });
}

async function spawnNextRecurringCard(plugin, file, fm, force = false, silent = false) {
  if (!fm || !fm.repeat) return null;
  if (!force && fm.nextSpawned) return null;
  if (!fm.date) return null;

  const app = plugin.app;
  const baseDate = String(fm.date).slice(0, 10);
  const nextDate = computeNextRepeatDate(baseDate, fm.repeat);
  if (!nextDate) return null;

  if (app.vault.getAbstractFileByPath(file.path)) {
    await app.fileManager.processFrontMatter(file, (f) => {
      f.nextSpawned = true;
    });
  }

  const title = fm.title ? String(fm.title) : file.basename;
  const folder = file.parent?.path || plugin.getResolvedCategories()[0].fullFolder;
  let nextPath = normalizePath(`${folder}/${nextDate} ${safeFileName(title)}.md`);
  const existing = app.vault.getAbstractFileByPath(nextPath);
  if (existing) {
    if (existing.path !== file.path) return null;
    let n = 2;
    while (app.vault.getAbstractFileByPath(nextPath)) {
      nextPath = normalizePath(`${folder}/${nextDate} ${safeFileName(title)}_${n}.md`);
      n++;
    }
  }

  const rawBody = stripFrontmatter(await app.vault.cachedRead(file)).trim();
  const resetBody = rawBody.replace(/^(\s*-\s+)\[x\]/gim, "$1[ ]");
  const oldEnd = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
  const spanLen = oldEnd && oldEnd > baseDate ? diffDays(baseDate, oldEnd) : 0;

  const lines = [
    "---",
    `title: "${title.replace(/"/g, "'")}"`,
    "type: single",
    `date: ${nextDate}`,
    ...(spanLen > 0 ? [`endDate: ${addDays(nextDate, spanLen)}`] : []),
    "completed: false",
    `repeat: "${String(fm.repeat).replace(/"/g, "'")}"`,
    fm.allDay === false && fm.startTime ? "allDay: false" : "allDay: true",
  ];
  if (fm.allDay === false && fm.startTime) {
    lines.push(`startTime: ${fm.startTime}`);
    if (fm.endTime) lines.push(`endTime: ${fm.endTime}`);
  }
  if (fm.priority) lines.push(`priority: ${fm.priority}`);
  if (fm.list) lines.push(`list: "${fm.list}"`);
  lines.push("---", "");
  if (resetBody) lines.push(resetBody, "");

  const created = await app.vault.create(nextPath, lines.join("\n"));
  if (!silent) new Notice(plugin.t().nextCycleNotice(nextDate, title));
  return created;
}

function playSoftChime(winRef) {
  try {
    const w = winRef || window;
    const Ctx = w.AudioContext || w.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.46);
    });
  } catch (_e) {
    // Ignore audio context restriction
  }
}

/* ========================== Continuous Week Stream & Track Packing ========================== */

function getWeekStartIso(iso, startOnSunday) {
  const jsDay = parseIso(iso).getDay();
  const offset = startOnSunday ? jsDay : (jsDay + 6) % 7;
  return addDays(iso, -offset);
}

function buildCalendarWeeks(anchorIso, viewMode, startOnSunday, centerIso = null) {
  if (viewMode === "week") {
    const start = getWeekStartIso(anchorIso, startOnSunday);
    return [Array.from({ length: 7 }, (_, i) => addDays(start, i))];
  }
  const base = centerIso || anchorIso;
  const centerWeekStart = getWeekStartIso(base, startOnSunday);
  const gridStart = addDays(centerWeekStart, -14 * 7);
  const weeks = [];
  for (let w = 0; w < 41; w++) {
    const row = [];
    for (let d = 0; d < 7; d++) row.push(addDays(gridStart, w * 7 + d));
    weeks.push(row);
  }
  return weeks;
}

function packContinuousWeeks(weeks, events) {
  const results = [];
  let prevTrackMap = new Map();

  const ensureTrack = (tracks, idx) => {
    while (tracks.length <= idx) {
      tracks.push({ occ: [false, false, false, false, false, false, false], items: [] });
    }
  };
  const isRangeFree = (track, c0, c1) => {
    for (let c = c0; c <= c1; c++) if (track.occ[c]) return false;
    return true;
  };
  const placeOnTrack = (tracks, idx, item) => {
    ensureTrack(tracks, idx);
    for (let c = item.colStart; c <= item.colEnd; c++) tracks[idx].occ[c] = true;
    tracks[idx].items.push(item);
  };
  const placeFirstFree = (tracks, item) => {
    for (let r = 0; r < tracks.length; r++) {
      if (isRangeFree(tracks[r], item.colStart, item.colEnd)) {
        placeOnTrack(tracks, r, item);
        return r;
      }
    }
    const r = tracks.length;
    placeOnTrack(tracks, r, item);
    return r;
  };

  for (const weekDays of weeks) {
    const wStart = weekDays[0];
    const wEnd = weekDays[6];
    const tracks = [];
    const nextTrackMap = new Map();

    const overlapping = events
      .filter((ev) => ev.start <= wEnd && ev.endIncl >= wStart)
      .map((ev) => {
        const colStart = ev.start <= wStart ? 0 : diffDays(wStart, ev.start);
        const colEnd = ev.endIncl >= wEnd ? 6 : diffDays(wStart, ev.endIncl);
        return {
          ev,
          colStart,
          colEnd,
          weekSpan: colEnd - colStart + 1,
          contLeft: ev.start < wStart,
          contRight: ev.endIncl > wEnd,
        };
      });

    const stateRank = (ev) => (ev.abandoned ? 2 : ev.done ? 1 : 0);

    // Pass 1: Bars continuing from the previous week preserve row continuity
    const continuing = overlapping
      .filter((x) => x.contLeft)
      .sort((a, b) => {
        if (stateRank(a.ev) !== stateRank(b.ev)) return stateRank(a.ev) - stateRank(b.ev);
        const pa = prevTrackMap.has(a.ev.path) ? prevTrackMap.get(a.ev.path) : 999;
        const pb = prevTrackMap.has(b.ev.path) ? prevTrackMap.get(b.ev.path) : 999;
        if (pa !== pb) return pa - pb;
        return b.weekSpan - a.weekSpan;
      });
    for (const item of continuing) {
      const rowIdx = placeFirstFree(tracks, item);
      if (item.contRight) nextTrackMap.set(item.ev.path, rowIdx);
    }

    // Pass 2: New multi-day spans starting this week
    const newSpans = overlapping
      .filter((x) => !x.contLeft && (x.weekSpan >= 2 || x.contRight))
      .sort((a, b) => {
        if (stateRank(a.ev) !== stateRank(b.ev)) return stateRank(a.ev) - stateRank(b.ev);
        if ((b.ev.priority || 0) !== (a.ev.priority || 0)) return (b.ev.priority || 0) - (a.ev.priority || 0);
        if (a.weekSpan !== b.weekSpan) return b.weekSpan - a.weekSpan;
        if (a.colStart !== b.colStart) return a.colStart - b.colStart;
        return a.ev.title.localeCompare(b.ev.title);
      });
    for (const item of newSpans) {
      const rowIdx = placeFirstFree(tracks, item);
      if (item.contRight) nextTrackMap.set(item.ev.path, rowIdx);
    }

    // Pass 3: Single-day events gravity-packed per column
    const singlesByCol = [[], [], [], [], [], [], []];
    for (const item of overlapping) {
      if (!item.contLeft && !item.contRight && item.weekSpan === 1) {
        singlesByCol[item.colStart].push(item);
      }
    }
    for (let c = 0; c < 7; c++) {
      singlesByCol[c].sort((a, b) => {
        if (stateRank(a.ev) !== stateRank(b.ev)) return stateRank(a.ev) - stateRank(b.ev);
        if ((b.ev.priority || 0) !== (a.ev.priority || 0)) return (b.ev.priority || 0) - (a.ev.priority || 0);
        const aB = a.ev.cat.isBirthday ? 1 : 0;
        const bB = b.ev.cat.isBirthday ? 1 : 0;
        if (aB !== bB) return aB - bB;
        if (a.ev.startTime !== b.ev.startTime) {
          return (a.ev.startTime || "99:99").localeCompare(b.ev.startTime || "99:99");
        }
        return a.ev.title.localeCompare(b.ev.title);
      });
      for (const item of singlesByCol[c]) placeFirstFree(tracks, item);
    }

    // Remove empty tracks and sort left-to-right so CSS Grid never wraps a track
    const compactTracks = [];
    const oldToNew = new Map();
    tracks.forEach((tr, oldIdx) => {
      if (tr.items.length > 0) {
        tr.items.sort((a, b) => a.colStart - b.colStart);
        oldToNew.set(oldIdx, compactTracks.length);
        compactTracks.push(tr.items);
      }
    });
    const remappedNext = new Map();
    for (const [k, oldIdx] of nextTrackMap.entries()) {
      remappedNext.set(k, oldToNew.has(oldIdx) ? oldToNew.get(oldIdx) : oldIdx);
    }
    prevTrackMap = remappedNext;
    results.push(compactTracks);
  }
  return results;
}

/* ========================== Main Calendar View ========================== */

class ChronoStreamView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.anchorIso = todayIso();
    this.selectedMobileDate = todayIso();
    this.streamCenterIso = todayIso();
    this.scrollTargetIso = `${todayIso().slice(0, 7)}-01`;
    this._keepWeekAnchor = null;
    this._titleTextEl = null;
    this._extending = false;
    this.selectedPath = null;
    this.quickAdd = null;
    this._ctxPortalEl = null;
    this._dialogPortalEl = null;
    this.statsModalOpen = false;
    this.moreMenuOpen = false;
    this.mobileSearchOpen = false;
    this._lastMobileState = null;
    this.monthPickerOpen = false;
    this.monthPickerYear = Number(this.anchorIso.slice(0, 4));
    this.searchQuery = "";
    this.backlogFilter = "";
    this.dragSelectStart = null;
    this.dragSelectCur = null;
    this.draggingPayload = null;
    this.resizingEvent = null;
    this._renderTimer = null;
    this._wheelLockUntil = 0;
  }

  getViewType() { return VIEW_TYPE_CHRONOSTREAM; }
  getDisplayText() { return "ChronoStream"; }
  getIcon() { return "calendar-days"; }

  getDoc() { return this.containerEl?.ownerDocument || document; }
  getWin() { return this.containerEl?.ownerDocument?.defaultView || window; }

  isMobileLayout() {
    const w = this.containerEl?.clientWidth || this.getWin()?.innerWidth || 1024;
    const bodyCls = this.getDoc()?.body?.classList;
    if (bodyCls?.contains("is-phone")) return true;
    return w > 0 && w <= 680;
  }

  fmtYearMonth(y, m) {
    return this.plugin.getLang() === "zh" ? `${y}年${m}月` : `${this.plugin.t().monthNames[m - 1]} ${y}`;
  }

  fmtShortDate(iso) {
    const [, m, d] = iso.split("-").map(Number);
    return this.plugin.getLang() === "zh" ? `${m}月${d}日` : `${this.plugin.t().monthNames[m - 1]} ${d}`;
  }

  async onOpen() {
    const win = this.getWin();
    const doc = this.getDoc();

    this.registerDomEvent(win, "mouseup", async () => {
      const rootEl = this.containerEl.querySelector(".cs-root");
      rootEl?.removeClass("is-resizing");
      rootEl?.removeClass("is-selecting");
      if (this.resizingEvent) {
        const { ev, targetEndIso } = this.resizingEvent;
        this.resizingEvent = null;
        if (targetEndIso && targetEndIso >= ev.start) {
          await this.resizeEventEnd(ev, targetEndIso);
        } else {
          this.render();
        }
        return;
      }
      if (this.dragSelectStart) {
        const a = this.dragSelectStart;
        const b = this.dragSelectCur || a;
        this.dragSelectStart = null;
        this.dragSelectCur = null;
        this.openQuickAdd(a <= b ? a : b, a <= b ? b : a);
      }
    });

    this.registerDomEvent(doc, "mousedown", (e) => {
      if (this.monthPickerOpen && !e.target.closest?.(".cs-nav-cluster")) {
        this.monthPickerOpen = false;
        this.render();
      }
      if (this.moreMenuOpen && !e.target.closest?.(".cs-more-wrap")) {
        this.moreMenuOpen = false;
        this.render();
      }
      if (this._ctxPortalEl && !e.target.closest?.(".cs-ctx-portal")) {
        this.closeContextMenu();
      }
    });

    this.registerDomEvent(doc, "keydown", (e) => {
      if (e.key === "Escape") {
        if (this._dialogPortalEl) { e.stopPropagation(); this.closeActionDialog(); return; }
        if (this._ctxPortalEl) { e.stopPropagation(); this.closeContextMenu(); return; }
      }
    });

    this.registerDomEvent(win, "blur", () => this.closeContextMenu());
    this.registerDomEvent(win, "resize", () => {
      const nowMob = this.isMobileLayout();
      if (this._lastMobileState !== null && nowMob !== this._lastMobileState) {
        this.scheduleRender(120);
      }
    });

    this.scheduleRender(0);
  }

  async onClose() {
    if (this._renderTimer) clearTimeout(this._renderTimer);
    this.closeContextMenu();
    this.closeActionDialog();
  }

  scheduleRender(delay = 80) {
    if (this._renderTimer) clearTimeout(this._renderTimer);
    this._renderTimer = setTimeout(() => {
      this._renderTimer = null;
      this.render();
    }, delay);
  }

  navigate(step) {
    const mode = this.plugin.settings.viewMode;
    const isMobSplit = this.isMobileLayout() && this.plugin.settings.mobileLayout !== "grid";
    const d = parseIso(this.anchorIso);
    this.monthPickerOpen = false;
    if (mode === "year") {
      this.anchorIso = fmtIso(new Date(d.getFullYear() + step, d.getMonth(), 1));
      this.render();
      return;
    }
    if (mode === "week") {
      this.anchorIso = addDays(this.anchorIso, step * 7);
      if (isMobSplit) this.selectedMobileDate = addDays(this.selectedMobileDate, step * 7);
      this.render();
      return;
    }
    const nextFirst = fmtIso(new Date(d.getFullYear(), d.getMonth() + step, 1));
    if (isMobSplit) {
      this.anchorIso = nextFirst;
      this.selectedMobileDate = nextFirst.slice(0, 7) === todayIso().slice(0, 7) ? todayIso() : nextFirst;
      this.render();
      return;
    }
    this.jumpToMonthDate(nextFirst, true);
  }

  jumpToMonthDate(targetIso, smooth = true) {
    this.anchorIso = targetIso;
    this.monthPickerOpen = false;
    const scroll = this.containerEl.querySelector(".cs-grid-scroll");
    if (scroll && this.plugin.settings.viewMode === "month") {
      const targetWeekStart = getWeekStartIso(targetIso, this.plugin.settings.startOnSunday);
      const weekEl = scroll.querySelector(`.cs-week[data-week-start="${targetWeekStart}"]`);
      if (weekEl) {
        if (this._titleTextEl) {
          const [y, m] = targetIso.split("-").map(Number);
          this._titleTextEl.setText(this.fmtYearMonth(y, m));
        }
        scroll.scrollTo({ top: weekEl.offsetTop, behavior: smooth ? "smooth" : "auto" });
        return;
      }
    }
    this.streamCenterIso = targetIso;
    this.scrollTargetIso = targetIso;
    this.render();
  }

  collectDataForRange(rangeStart, rangeEnd) {
    const holidays = new Map();
    const events = [];
    const y0 = Number(rangeStart.slice(0, 4));
    const y1 = Number(rangeEnd.slice(0, 4));
    const yearsVisible = [];
    for (let y = y0; y <= y1; y++) yearsVisible.push(y);

    const calRoot = this.plugin.getCalRoot();
    const holFolder = this.plugin.getHolidayFolder();
    const cats = this.plugin.getResolvedCategories();

    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!file.path.startsWith(`${calRoot}/`)) continue;
      if (file.basename.startsWith("00-") || file.basename.startsWith("README")) continue;

      const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
      if (!fm) continue;

      if (holFolder && file.path.startsWith(`${holFolder}/`)) {
        const dStr = fm.date ? String(fm.date).slice(0, 10) : "";
        const eStr = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
        const title = String(fm.title || file.basename);
        const isRest = !title.includes("班") && fm.holidayType !== "work";
        const isZh = this.plugin.getLang() === "zh";
        const shortName = title.replace(/（[休班]）|\(work\)|\(off\)/gi, "").trim().slice(0, isZh ? 3 : 6);
        const firstTag = isZh ? (isRest ? `${shortName} 休` : "班") : shortName;
        const contTag = isZh ? (isRest ? "休" : "班") : (isRest ? "Off" : "Work");
        if (dStr) {
          const endIncl = eStr && eStr > dStr ? addDays(eStr, -1) : dStr;
          let cur = dStr < rangeStart ? rangeStart : dStr;
          const lim = endIncl > rangeEnd ? rangeEnd : endIncl;
          while (cur <= lim) {
            holidays.set(cur, { text: cur === dStr ? firstTag : contTag, isRest });
            cur = addDays(cur, 1);
          }
        }
        continue;
      }

      let cat = cats[0];
      for (const c of cats) {
        if (file.path.startsWith(`${c.fullFolder}/`)) { cat = c; break; }
      }

      const title = fm.title ? String(fm.title) : file.basename;
      const abandoned = isAbandonedVal(fm);
      const done = !abandoned && isCompletedVal(fm.completed);
      const startTime = fm.allDay === false && fm.startTime ? String(fm.startTime) : "";
      const repeat = fm.repeat ? String(fm.repeat) : "";
      const priority = Number(fm.priority || 0);

      if (fm.type === "rrule") {
        const rrUp = String(fm.rrule || "").toUpperCase();
        if (rrUp.startsWith("LUNAR:") && rrUp.includes("FREQ=YEARLY")) {
          const lp = parseLunarRule(rrUp);
          if (lp && lp.lm && lp.ld) {
            for (let ly = y0 - 1; ly <= y1 + 1; ly++) {
              const occ = lunarToSolar(ly, lp.lm, lp.ld, false);
              if (occ && occ >= rangeStart && occ <= rangeEnd) {
                events.push({
                  file, path: file.path, title, cat,
                  start: occ, endIncl: occ, spanDays: 1,
                  done: false, abandoned: false, isTask: false, startTime: "", repeat: rrUp, priority: 0, fm,
                });
              }
            }
          }
          continue;
        }
        if (rrUp.includes("FREQ=YEARLY")) {
          const sd = fm.startDate ? String(fm.startDate).slice(0, 10) : "";
          if (sd.length === 10) {
            const mmdd = sd.slice(5);
            for (const yr of yearsVisible) {
              const occ = `${yr}-${mmdd}`;
              if (occ >= rangeStart && occ <= rangeEnd) {
                events.push({
                  file, path: file.path, title, cat,
                  start: occ, endIncl: occ, spanDays: 1,
                  done: false, abandoned: false, isTask: false, startTime: "", repeat: "FREQ=YEARLY", priority: 0, fm,
                });
              }
            }
          }
          continue;
        }
      }

      const dStr = fm.date ? String(fm.date).slice(0, 10) : "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) continue;
      const eStr = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
      const endIncl = eStr && eStr > dStr ? addDays(eStr, -1) : dStr;
      if (dStr > rangeEnd || endIncl < rangeStart) continue;

      const isTask = !cat.isBirthday && fm.completed !== null && fm.completed !== undefined;

      events.push({
        file, path: file.path, title, cat,
        start: dStr, endIncl, spanDays: diffDays(dStr, endIncl) + 1,
        done, abandoned, isTask, startTime, repeat, priority, fm,
      });
    }

    return { holidays, events };
  }

  collectUpcomingBirthdays(withinDays) {
    if (!withinDays || withinDays <= 0) return [];
    const today = todayIso();
    const limit = addDays(today, withinDays);
    const y0 = Number(today.slice(0, 4));
    const y1 = Number(limit.slice(0, 4));
    const years = y0 === y1 ? [y0] : [y0, y1];
    const bdayFolders = this.plugin.getResolvedCategories().filter((c) => c.isBirthday).map((c) => c.fullFolder);
    const results = [];

    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!bdayFolders.some((bf) => file.path.startsWith(`${bf}/`))) continue;
      const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
      if (!fm) continue;
      const title = String(fm.title || file.basename).replace(/^🎂\s*/, "");
      if (fm.type === "rrule") {
        const rrUp = String(fm.rrule || "").toUpperCase();
        if (rrUp.startsWith("LUNAR:") && rrUp.includes("FREQ=YEARLY")) {
          const lp = parseLunarRule(rrUp);
          if (lp && lp.lm && lp.ld) {
            for (let ly = y0 - 1; ly <= y1 + 1; ly++) {
              const occ = lunarToSolar(ly, lp.lm, lp.ld, false);
              if (occ && occ >= today && occ <= limit) results.push({ title, date: occ, daysLeft: diffDays(today, occ), file });
            }
          }
        } else if (rrUp.includes("FREQ=YEARLY")) {
          const sd = fm.startDate ? String(fm.startDate).slice(0, 10) : "";
          if (sd.length === 10) {
            for (const yr of years) {
              const occ = `${yr}-${sd.slice(5)}`;
              if (occ >= today && occ <= limit) results.push({ title, date: occ, daysLeft: diffDays(today, occ), file });
            }
          }
        }
      } else if (fm.date) {
        const dStr = String(fm.date).slice(0, 10);
        if (dStr >= today && dStr <= limit) results.push({ title, date: dStr, daysLeft: diffDays(today, dStr), file });
      }
    }
    results.sort((a, b) => a.daysLeft - b.daysLeft || a.title.localeCompare(b.title));
    return results;
  }

  collectOverdueEvents() {
    const today = todayIso();
    const calRoot = this.plugin.getCalRoot();
    const holFolder = this.plugin.getHolidayFolder();
    const bdayFolders = this.plugin.getResolvedCategories().filter((c) => c.isBirthday).map((c) => c.fullFolder);
    const out = [];

    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!file.path.startsWith(`${calRoot}/`)) continue;
      if (holFolder && file.path.startsWith(`${holFolder}/`)) continue;
      if (bdayFolders.some((bf) => file.path.startsWith(`${bf}/`))) continue;
      if (file.basename.startsWith("00-") || file.basename.startsWith("README")) continue;
      const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
      if (!fm || fm.type === "rrule" || !fm.date) continue;
      if (isAbandonedVal(fm) || isCompletedVal(fm.completed)) continue;
      const dStr = String(fm.date).slice(0, 10);
      const eStr = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
      const endIncl = eStr && eStr > dStr ? addDays(eStr, -1) : dStr;
      if (endIncl < today) {
        out.push({ file, path: file.path, title: String(fm.title || file.basename), date: dStr, daysOverdue: diffDays(endIncl, today), fm });
      }
    }
    out.sort((a, b) => b.date.localeCompare(a.date));
    return out;
  }

  async collectUnscheduledPoolItems() {
    const poolPath = normalizePath(this.plugin.settings.backlogFile || "Tasks.md");
    const poolFile = this.app.vault.getAbstractFileByPath(poolPath);
    if (!(poolFile instanceof TFile)) return [];
    const text = await this.app.vault.cachedRead(poolFile);
    const lines = text.split(/\r?\n/);
    const out = [];
    let curSection = "Inbox";
    lines.forEach((line, idx) => {
      const hm = line.match(/^##\s+(.+)$/);
      if (hm) { curSection = hm[1].trim(); return; }
      const tm = line.match(/^-\s+\[\s\]\s+(.+)$/);
      if (!tm) return;
      if (/📅\s*\d{4}-\d{2}-\d{2}/.test(tm[1])) return;
      const clean = tm[1].replace(/#[^\s]+/g, "").replace(/[⏫🔼🔽]/g, "").trim();
      if (clean) out.push({ title: clean, section: curSection, lineIndex: idx, rawLine: line });
    });
    return out;
  }

  render() {
    const container = this.containerEl.children[1];
    if (!container) return;

    const oldScroll = container.querySelector(".cs-grid-scroll");
    const prevYearScroll = container.querySelector(".cs-year-scroll")?.scrollTop || 0;
    const prevBlScroll = container.querySelector(".cs-bl-list")?.scrollTop || 0;
    const prevMobAgendaScroll = container.querySelector(".cs-mob-agenda-list")?.scrollTop || 0;
    if (oldScroll && !this.scrollTargetIso && !this._keepWeekAnchor) {
      const topY = oldScroll.scrollTop;
      for (const el of oldScroll.querySelectorAll(".cs-week")) {
        if (el.offsetTop + el.offsetHeight > topY + 2) {
          this._keepWeekAnchor = { weekStart: el.dataset.weekStart, offset: topY - el.offsetTop };
          break;
        }
      }
    }

    container.empty();
    const s = this.plugin.settings;
    const t = this.plugin.t();
    const isMob = this.isMobileLayout();
    this._lastMobileState = isMob;
    const isMobSplit = isMob && s.viewMode !== "year" && s.mobileLayout !== "grid";
    const root = container.createDiv({ cls: `cs-root${isMob ? " is-mobile" : ""}`, attr: { tabindex: "0" } });

    // Keyboard shortcuts
    root.onkeydown = async (e) => {
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/i.test(e.target.tagName)) return;
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); this.navigate(-1); }
      else if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); this.navigate(1); }
      else if (e.key === "t" || e.key === "T") {
        if (s.viewMode === "month") this.jumpToMonthDate(todayIso(), true);
        else { this.anchorIso = todayIso(); this.render(); }
      } else if (e.key === "n" || e.key === "N") {
        e.preventDefault(); this.openQuickAdd(todayIso(), todayIso());
      } else if (e.key === "s" || e.key === "S") {
        e.preventDefault(); s.showBacklog = !s.showBacklog; await this.plugin.saveSettings(); this.render();
      } else if (e.key === "/") {
        e.preventDefault();
        root.querySelector(".cs-search-in")?.focus();
      } else if (e.key === "1" || e.key === "2" || e.key === "3") {
        s.viewMode = e.key === "1" ? "year" : e.key === "2" ? "month" : "week";
        await this.plugin.saveSettings();
        if (s.viewMode === "month") { this.streamCenterIso = this.anchorIso; this.scrollTargetIso = `${this.anchorIso.slice(0, 7)}-01`; }
        this.render();
      } else if (e.key === "Escape") {
        this.closeContextMenu();
        this.closeActionDialog();
        this.quickAdd = null; this.statsModalOpen = false; this.moreMenuOpen = false; this.selectedPath = null;
        this.render();
      }
    };

    root.onwheel = (e) => {
      const horiz = Math.abs(e.deltaX) > 35 && Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const shiftWheel = e.shiftKey && Math.abs(e.deltaY) > 15;
      if (!horiz && !shiftWheel) return;
      const now = Date.now();
      if (now < this._wheelLockUntil) return;
      this._wheelLockUntil = now + 260;
      e.preventDefault();
      this.navigate((horiz ? e.deltaX : e.deltaY) > 0 ? 1 : -1);
    };

    let weeks = null;
    let rangeStart, rangeEnd;
    if (s.viewMode === "year") {
      const yr = this.anchorIso.slice(0, 4);
      rangeStart = `${yr}-01-01`;
      rangeEnd = `${yr}-12-31`;
    } else if (isMobSplit) {
      if (s.viewMode === "week") {
        const ws = getWeekStartIso(this.selectedMobileDate || this.anchorIso, s.startOnSunday);
        weeks = [Array.from({ length: 7 }, (_, i) => addDays(ws, i))];
      } else {
        const [my, mm] = this.anchorIso.split("-").map(Number);
        const firstIso = `${my}-${pad2(mm)}-01`;
        const gridStart = getWeekStartIso(firstIso, s.startOnSunday);
        weeks = [];
        for (let w = 0; w < 6; w++) {
          const row = Array.from({ length: 7 }, (_, d) => addDays(gridStart, w * 7 + d));
          if (w === 5 && Number(row[0].slice(5, 7)) !== mm) break;
          weeks.push(row);
        }
      }
      rangeStart = weeks[0][0];
      rangeEnd = weeks[weeks.length - 1][6];
    } else {
      weeks = buildCalendarWeeks(this.anchorIso, s.viewMode, s.startOnSunday, this.streamCenterIso);
      rangeStart = weeks[0][0];
      rangeEnd = weeks[weeks.length - 1][6];
    }

    const { holidays, events: rawEvents } = this.collectDataForRange(rangeStart, rangeEnd);
    const q = this.searchQuery.trim().toLowerCase();
    const events = rawEvents.filter((ev) => {
      if (!s.showCompleted && ev.done) return false;
      if (!s.showAbandoned && ev.abandoned) return false;
      if (s.activeFilter !== "all" && ev.cat.key !== s.activeFilter) return false;
      if (q && !ev.title.toLowerCase().includes(q)) return false;
      return true;
    });

    if (isMob) this.renderMobileHeader(root, weeks);
    else this.renderHeader(root, weeks);

    // Upcoming birthday banner
    const upcomingBdays = this.collectUpcomingBirthdays(Number(s.birthdayReminderDays || 0));
    if (upcomingBdays.length > 0 && s.bdayDismissedDate !== todayIso()) {
      const banner = root.createDiv({ cls: "cs-bday-banner" });
      const listWrap = banner.createDiv({ cls: "cs-bday-banner-items" });
      listWrap.createSpan({ text: `🎂 ${t.bdayBannerPrefix}` });
      for (const b of upcomingBdays) {
        const when =
          b.daysLeft === 0 ? t.bdayToday :
          b.daysLeft === 1 ? t.bdayTomorrow :
          t.bdayInDays(b.daysLeft, this.fmtShortDate(b.date));
        const pill = listWrap.createSpan({
          cls: `cs-bday-pill${b.daysLeft <= 1 ? " is-urgent" : ""}`,
          text: `${b.title} · ${when}`,
        });
        pill.style.cursor = "pointer";
        pill.onclick = () => { this.selectedPath = b.file.path; this.render(); };
      }
      const dismissBtn = banner.createEl("button", { cls: "cs-btn", text: t.dismissToday });
      dismissBtn.onclick = async () => {
        s.bdayDismissedDate = todayIso();
        await this.plugin.saveSettings();
        this.render();
      };
    }

    const body = root.createDiv({ cls: "cs-body" });

    if (s.showBacklog && s.viewMode !== "year") {
      this.renderBacklogSidebar(body, prevBlScroll);
    }

    const main = body.createDiv({ cls: "cs-main" });

    if (s.viewMode === "year") {
      this._keepWeekAnchor = null;
      this.renderYearView(main, holidays, events, prevYearScroll);
    } else if (isMobSplit) {
      this._keepWeekAnchor = null;
      this.renderMobileSplitView(main, weeks, holidays, events, prevMobAgendaScroll);
    } else {
      const wdRow = main.createDiv({ cls: "cs-weekdays" });
      const wdLabels = s.startOnSunday ? t.weekdaysSun : t.weekdaysMon;
      wdLabels.forEach((lbl, idx) => {
        const isWknd = s.startOnSunday ? (idx === 0 || idx === 6) : (idx === 5 || idx === 6);
        wdRow.createDiv({ cls: `cs-weekday${isWknd ? " is-weekend" : ""}`, text: lbl });
      });

      const scroll = main.createDiv({
        cls: `cs-grid-scroll${s.viewMode === "week" ? " is-week-mode" : ""}`,
      });
      const today = todayIso();
      const packedByWeek = packContinuousWeeks(weeks, events);

      weeks.forEach((weekDays, wIdx) => {
        this.renderWeekRow(scroll, weekDays, packedByWeek[wIdx], today, holidays, s.startOnSunday);
      });

      if (s.viewMode === "month") {
        if (this.scrollTargetIso) {
          const tw = getWeekStartIso(this.scrollTargetIso, s.startOnSunday);
          this.scrollTargetIso = null;
          this._keepWeekAnchor = null;
          const targetEl = scroll.querySelector(`.cs-week[data-week-start="${tw}"]`);
          if (targetEl) scroll.scrollTop = targetEl.offsetTop;
        } else if (this._keepWeekAnchor) {
          const { weekStart, offset } = this._keepWeekAnchor;
          this._keepWeekAnchor = null;
          const keepEl = scroll.querySelector(`.cs-week[data-week-start="${weekStart}"]`);
          if (keepEl) scroll.scrollTop = Math.max(0, keepEl.offsetTop + offset);
        }

        let rafPending = false;
        const win = this.getWin();
        scroll.onscroll = () => {
          this.closeContextMenu();
          if (rafPending) return;
          rafPending = true;
          (win.requestAnimationFrame || ((fn) => fn()))(() => {
            rafPending = false;
            const curTop = scroll.scrollTop;
            const probeY = curTop + 56;
            const weekEls = scroll.querySelectorAll(".cs-week");
            let activeEl = null;
            for (const el of weekEls) {
              if (el.offsetTop + el.offsetHeight >= probeY) { activeEl = el; break; }
            }
            if (activeEl && activeEl.dataset.midIso) {
              const mid = activeEl.dataset.midIso;
              if (mid.slice(0, 7) !== this.anchorIso.slice(0, 7)) {
                this.anchorIso = mid;
                if (this._titleTextEl) {
                  const [yy, mm] = mid.split("-").map(Number);
                  this._titleTextEl.setText(this.fmtYearMonth(yy, mm));
                }
              }
            }
            if (this._extending) return;
            const nearTop = curTop < 220;
            const nearBottom = scroll.scrollHeight - curTop - scroll.clientHeight < 220;
            if ((nearTop || nearBottom) && activeEl) {
              this._extending = true;
              this._keepWeekAnchor = { weekStart: activeEl.dataset.weekStart, offset: curTop - activeEl.offsetTop };
              this.streamCenterIso = addDays(this.streamCenterIso, nearTop ? -14 * 7 : 14 * 7);
              this.render();
              setTimeout(() => { this._extending = false; }, 120);
            }
          });
        };
      }
    }

    if (this.selectedPath && s.viewMode !== "year") {
      const selFile = this.app.vault.getAbstractFileByPath(this.selectedPath);
      if (selFile instanceof TFile) this.renderInspectorDrawer(body, selFile);
      else this.selectedPath = null;
    }

    if (this.quickAdd) this.renderQuickAddModal(root);
    if (this.statsModalOpen) this.renderMonthlyStatsModal(root);
  }

  /* ========================== Header Toolbar ========================== */

  renderHeader(root, weeks) {
    const s = this.plugin.settings;
    const t = this.plugin.t();
    const cats = this.plugin.getResolvedCategories();
    const header = root.createDiv({ cls: "cs-header" });
    const left = header.createDiv({ cls: "cs-header-left" });

    const navCluster = left.createDiv({ cls: "cs-nav-cluster" });
    const prevArrow = navCluster.createEl("button", { cls: "cs-nav-arrow", text: "‹", attr: { title: t.prevTip } });
    prevArrow.onclick = () => this.navigate(-1);

    const [y, m] = this.anchorIso.split("-").map(Number);
    let titleText = this.fmtYearMonth(y, m);
    if (s.viewMode === "year") titleText = this.plugin.getLang() === "zh" ? `${y}年` : String(y);
    else if (s.viewMode === "week" && weeks) {
      titleText = `${this.fmtShortDate(weeks[0][0])} – ${this.fmtShortDate(weeks[0][6])}`;
    }

    const titleBtn = navCluster.createEl("button", { cls: "cs-title-btn" });
    this._titleTextEl = titleBtn.createSpan({ text: titleText });
    titleBtn.createSpan({ cls: "cs-title-caret", text: "▾" });
    titleBtn.onclick = (e) => {
      e.stopPropagation();
      this.monthPickerYear = Number(this.anchorIso.slice(0, 4));
      this.monthPickerOpen = !this.monthPickerOpen;
      this.render();
    };

    const nextArrow = navCluster.createEl("button", { cls: "cs-nav-arrow", text: "›", attr: { title: t.nextTip } });
    nextArrow.onclick = () => this.navigate(1);

    const todayBtn = navCluster.createEl("button", { cls: "cs-btn", text: t.today });
    todayBtn.style.marginLeft = "4px";
    todayBtn.onclick = () => {
      if (s.viewMode === "month") this.jumpToMonthDate(todayIso(), true);
      else { this.anchorIso = todayIso(); this.monthPickerOpen = false; this.render(); }
    };

    if (this.monthPickerOpen) {
      const pop = navCluster.createDiv({ cls: "cs-month-picker" });
      const yRow = pop.createDiv({ cls: "cs-mp-year-row" });
      yRow.createEl("button", { cls: "cs-nav-arrow", text: "‹" }).onclick = () => { this.monthPickerYear--; this.render(); };
      yRow.createSpan({ cls: "cs-mp-year-lbl", text: this.plugin.getLang() === "zh" ? `${this.monthPickerYear}年` : String(this.monthPickerYear) });
      yRow.createEl("button", { cls: "cs-nav-arrow", text: "›" }).onclick = () => { this.monthPickerYear++; this.render(); };

      const mpGrid = pop.createDiv({ cls: "cs-mp-grid" });
      const curYm = this.anchorIso.slice(0, 7);
      const todayYm = todayIso().slice(0, 7);
      for (let mo = 1; mo <= 12; mo++) {
        const targetYm = `${this.monthPickerYear}-${pad2(mo)}`;
        const cell = mpGrid.createEl("button", {
          cls: `cs-mp-cell${targetYm === curYm ? " is-current" : ""}${targetYm === todayYm ? " is-today-month" : ""}`,
          text: t.monthNames[mo - 1],
        });
        cell.onclick = async () => {
          this.monthPickerOpen = false;
          if (s.viewMode === "year") { s.viewMode = "month"; await this.plugin.saveSettings(); }
          this.jumpToMonthDate(`${targetYm}-01`, true);
        };
      }
    }

    const filters = left.createDiv({ cls: "cs-filters" });
    const allChip = filters.createEl("button", { cls: `cs-chip${s.activeFilter === "all" ? " is-active" : ""}`, text: t.all });
    allChip.onclick = async () => { s.activeFilter = "all"; await this.plugin.saveSettings(); this.render(); };
    for (const c of cats) {
      const chip = filters.createEl("button", { cls: `cs-chip${s.activeFilter === c.key ? " is-active" : ""}` });
      chip.createSpan({ cls: "cs-dot" }).style.background = c.color;
      chip.createSpan({ text: c.label });
      chip.onclick = async () => {
        s.activeFilter = s.activeFilter === c.key ? "all" : c.key;
        await this.plugin.saveSettings();
        this.render();
      };
    }

    const right = header.createDiv({ cls: "cs-header-right" });

    // Running Pomodoro pill
    const pomo = this.plugin.pomo;
    if (pomo) {
      const pEl = right.createDiv({ cls: "cs-pomo-pill" });
      const mins = Math.floor(pomo.remainingSec / 60);
      const secs = pomo.remainingSec % 60;
      pEl.createSpan({ text: `🍅 ${pad2(mins)}:${pad2(secs)} ${pomo.title.slice(0, 8)}` });
      const pauseB = pEl.createEl("button", { cls: "cs-pomo-mini-btn", text: pomo.paused ? "▶" : "⏸", attr: { title: pomo.paused ? t.pomoResumeTip : t.pomoPauseTip } });
      pauseB.onclick = () => this.plugin.togglePausePomodoro();
      const finB = pEl.createEl("button", { cls: "cs-pomo-mini-btn", text: "✓", attr: { title: t.pomoFinishTip } });
      finB.onclick = () => this.plugin.finishPomodoro(true);
      const stopB = pEl.createEl("button", { cls: "cs-pomo-mini-btn", text: "✕", attr: { title: t.pomoCancelTip } });
      stopB.onclick = () => this.plugin.cancelPomodoro();
    }

    // Search input
    const sw = right.createDiv({ cls: "cs-search-wrap" });
    sw.createSpan({ cls: "cs-search-ico", text: "⌕" });
    const sIn = sw.createEl("input", {
      cls: "cs-search-in",
      attr: { type: "text", placeholder: t.searchPlaceholder, value: this.searchQuery },
    });
    sIn.oninput = () => {
      this.searchQuery = sIn.value;
      clearTimeout(this._searchTimer);
      this._searchTimer = setTimeout(() => {
        const curPos = sIn.selectionStart;
        this.render();
        const nextIn = this.containerEl.querySelector(".cs-search-in");
        if (nextIn) { nextIn.focus(); nextIn.setSelectionRange(curPos, curPos); }
      }, 160);
    };

    const blBtn = right.createEl("button", {
      cls: `cs-btn${s.showBacklog ? " is-active" : ""}`,
      text: t.backlogBtn,
      attr: { title: t.backlogTip },
    });
    blBtn.onclick = async () => {
      s.showBacklog = !s.showBacklog;
      await this.plugin.saveSettings();
      this.render();
    };

    const addBtn = right.createEl("button", { cls: "cs-btn is-primary", text: t.addBtn, attr: { title: t.addTip } });
    addBtn.onclick = async () => {
      const target = todayIso();
      if (s.viewMode === "year") {
        this.anchorIso = target; this.streamCenterIso = target; this.scrollTargetIso = target;
        s.viewMode = "month"; await this.plugin.saveSettings();
      }
      this.openQuickAdd(target, target);
    };

    const modeGrp = right.createDiv({ cls: "cs-btn-group" });
    for (const [mode, lbl] of [["year", t.viewYear], ["month", t.viewMonth], ["week", t.viewWeek]]) {
      const b = modeGrp.createEl("button", { cls: `cs-btn${s.viewMode === mode ? " is-active" : ""}`, text: lbl });
      b.onclick = async () => {
        s.viewMode = mode;
        await this.plugin.saveSettings();
        if (mode === "month") { this.streamCenterIso = this.anchorIso; this.scrollTargetIso = `${this.anchorIso.slice(0, 7)}-01`; }
        this.render();
      };
    }

    const moreWrap = right.createDiv({ cls: "cs-more-wrap" });
    const moreBtn = moreWrap.createEl("button", { cls: "cs-btn", text: "⋯", attr: { title: t.moreTip } });
    moreBtn.onclick = (e) => {
      e.stopPropagation();
      this.moreMenuOpen = !this.moreMenuOpen;
      this.render();
    };

    if (this.moreMenuOpen) {
      const dd = moreWrap.createDiv({ cls: "cs-dropdown" });
      const addItem = (label, rightTxt, onClick) => {
        const b = dd.createEl("button", { cls: "cs-dd-item" });
        b.createSpan({ text: label });
        if (rightTxt) b.createSpan({ cls: "cs-dd-badge", text: rightTxt });
        b.onclick = async () => { this.moreMenuOpen = false; await onClick(); };
      };

      addItem(t.menuShowCompleted, s.showCompleted ? "✓" : "", async () => {
        s.showCompleted = !s.showCompleted; await this.plugin.saveSettings(); this.render();
      });
      addItem(t.menuShowAbandoned, s.showAbandoned ? "✓" : "", async () => {
        s.showAbandoned = !s.showAbandoned; await this.plugin.saveSettings(); this.render();
      });
      addItem(t.menuShowLunar, this.plugin.isLunarShown() ? "✓" : "", async () => {
        s.showLunarDay = !this.plugin.isLunarShown(); await this.plugin.saveSettings(); this.render();
      });
      addItem(t.menuWeekStart, s.startOnSunday ? t.weekSun : t.weekMon, async () => {
        s.startOnSunday = !s.startOnSunday; await this.plugin.saveSettings(); this.render();
      });
      dd.createDiv({ cls: "cs-dd-sep" });
      addItem(`📊 ${t.menuMonthlyStats}`, "", async () => {
        this.statsModalOpen = true; this.render();
      });
      if (s.enableMonthlyJournal) {
        addItem(`📖 ${t.menuOpenJournal}`, "", async () => {
          await this.openMonthlyJournal(this.anchorIso.slice(0, 7));
        });
      }
      addItem(`🍅 ${t.menuFreeFocus} (${s.pomodoroMinutes || 25}m)`, "", async () => {
        this.plugin.startPomodoro(null, t.menuFreeFocus, s.pomodoroMinutes || 25);
      });
    }
  }

  /* ========================== Mobile-First Compact Header & Split Agenda View ========================== */

  renderMobileHeader(root, weeks) {
    const s = this.plugin.settings;
    const t = this.plugin.t();
    const cats = this.plugin.getResolvedCategories();

    const header = root.createDiv({ cls: "cs-mob-header" });
    const topRow = header.createDiv({ cls: "cs-mob-bar" });

    // Left: Month/Year nav cluster
    const navCluster = topRow.createDiv({ cls: "cs-nav-cluster" });
    navCluster.createEl("button", { cls: "cs-nav-arrow", text: "‹" }).onclick = () => this.navigate(-1);

    const [y, m] = this.anchorIso.split("-").map(Number);
    let titleText = this.fmtYearMonth(y, m);
    if (s.viewMode === "year") titleText = this.plugin.getLang() === "zh" ? `${y}年` : String(y);
    else if (s.viewMode === "week" && weeks) {
      titleText = `${this.fmtShortDate(weeks[0][0])} – ${this.fmtShortDate(weeks[0][6])}`;
    }

    const titleBtn = navCluster.createEl("button", { cls: "cs-title-btn" });
    this._titleTextEl = titleBtn.createSpan({ text: titleText });
    titleBtn.createSpan({ cls: "cs-title-caret", text: "▾" });
    titleBtn.onclick = (e) => {
      e.stopPropagation();
      this.monthPickerYear = Number(this.anchorIso.slice(0, 4));
      this.monthPickerOpen = !this.monthPickerOpen;
      this.render();
    };
    navCluster.createEl("button", { cls: "cs-nav-arrow", text: "›" }).onclick = () => this.navigate(1);

    if (this.monthPickerOpen) {
      const pop = navCluster.createDiv({ cls: "cs-month-picker" });
      const yRow = pop.createDiv({ cls: "cs-mp-year-row" });
      yRow.createEl("button", { cls: "cs-nav-arrow", text: "‹" }).onclick = () => { this.monthPickerYear--; this.render(); };
      yRow.createSpan({ cls: "cs-mp-year-lbl", text: this.plugin.getLang() === "zh" ? `${this.monthPickerYear}年` : String(this.monthPickerYear) });
      yRow.createEl("button", { cls: "cs-nav-arrow", text: "›" }).onclick = () => { this.monthPickerYear++; this.render(); };
      const mpGrid = pop.createDiv({ cls: "cs-mp-grid" });
      const curYm = this.anchorIso.slice(0, 7);
      const todayYm = todayIso().slice(0, 7);
      for (let mo = 1; mo <= 12; mo++) {
        const targetYm = `${this.monthPickerYear}-${pad2(mo)}`;
        const cell = mpGrid.createEl("button", {
          cls: `cs-mp-cell${targetYm === curYm ? " is-current" : ""}${targetYm === todayYm ? " is-today-month" : ""}`,
          text: t.monthNames[mo - 1],
        });
        cell.onclick = async () => {
          this.monthPickerOpen = false;
          if (s.viewMode === "year") { s.viewMode = "month"; await this.plugin.saveSettings(); }
          const pick = targetYm === todayYm ? todayIso() : `${targetYm}-01`;
          this.anchorIso = pick;
          this.selectedMobileDate = pick;
          this.streamCenterIso = pick;
          this.scrollTargetIso = pick;
          this.render();
        };
      }
    }

    // Right: Compact touch-friendly icon actions
    const right = topRow.createDiv({ cls: "cs-mob-actions" });

    const todayBtn = right.createEl("button", { cls: "cs-mob-act-btn", text: t.todayShort, attr: { title: t.today } });
    todayBtn.onclick = () => {
      const td = todayIso();
      this.anchorIso = td;
      this.selectedMobileDate = td;
      if (s.viewMode === "month" && s.mobileLayout === "grid") this.jumpToMonthDate(td, true);
      else this.render();
    };

    const searchBtn = right.createEl("button", {
      cls: `cs-mob-act-btn${this.mobileSearchOpen || this.searchQuery ? " is-active" : ""}`,
      text: "⌕",
    });
    searchBtn.onclick = () => {
      this.mobileSearchOpen = !this.mobileSearchOpen;
      if (!this.mobileSearchOpen) this.searchQuery = "";
      this.render();
      if (this.mobileSearchOpen) setTimeout(() => this.containerEl.querySelector(".cs-mob-search-in")?.focus(), 20);
    };

    const addBtn = right.createEl("button", { cls: "cs-mob-act-btn is-primary", text: "＋", attr: { title: t.addTip } });
    addBtn.onclick = async () => {
      const target = this.selectedMobileDate || todayIso();
      if (s.viewMode === "year") { s.viewMode = "month"; await this.plugin.saveSettings(); }
      this.openQuickAdd(target, target);
    };

    const moreWrap = right.createDiv({ cls: "cs-more-wrap" });
    const moreBtn = moreWrap.createEl("button", { cls: "cs-mob-act-btn", text: "⋯" });
    moreBtn.onclick = (e) => {
      e.stopPropagation();
      this.moreMenuOpen = !this.moreMenuOpen;
      this.render();
    };

    if (this.moreMenuOpen) {
      const dd = moreWrap.createDiv({ cls: "cs-dropdown" });
      const addItem = (label, rightTxt, onClick) => {
        const b = dd.createEl("button", { cls: "cs-dd-item" });
        b.createSpan({ text: label });
        if (rightTxt) b.createSpan({ cls: "cs-dd-badge", text: rightTxt });
        b.onclick = async () => { this.moreMenuOpen = false; await onClick(); };
      };

      // Mobile view mode & split/grid switcher
      const modeLabel = s.viewMode === "year" ? t.viewYear : s.viewMode === "week" ? t.viewWeek : t.viewMonth;
      addItem(`${t.viewMonth} / ${t.viewWeek} / ${t.viewYear}`, modeLabel, async () => {
        s.viewMode = s.viewMode === "month" ? "week" : s.viewMode === "week" ? "year" : "month";
        await this.plugin.saveSettings();
        this.render();
      });
      addItem(
        t.menuMobileLayout,
        s.mobileLayout === "grid" ? t.mobileGridLbl : t.mobileSplitLbl,
        async () => {
          s.mobileLayout = s.mobileLayout === "grid" ? "split" : "grid";
          await this.plugin.saveSettings();
          if (s.mobileLayout === "grid") { this.streamCenterIso = this.anchorIso; this.scrollTargetIso = `${this.anchorIso.slice(0, 7)}-01`; }
          this.render();
        }
      );
      addItem(t.backlogBtn, s.showBacklog ? "✓" : "", async () => {
        s.showBacklog = !s.showBacklog; await this.plugin.saveSettings(); this.render();
      });
      dd.createDiv({ cls: "cs-dd-sep" });
      addItem(t.menuShowCompleted, s.showCompleted ? "✓" : "", async () => {
        s.showCompleted = !s.showCompleted; await this.plugin.saveSettings(); this.render();
      });
      addItem(t.menuShowAbandoned, s.showAbandoned ? "✓" : "", async () => {
        s.showAbandoned = !s.showAbandoned; await this.plugin.saveSettings(); this.render();
      });
      addItem(t.menuShowLunar, this.plugin.isLunarShown() ? "✓" : "", async () => {
        s.showLunarDay = !this.plugin.isLunarShown(); await this.plugin.saveSettings(); this.render();
      });
      addItem(t.menuWeekStart, s.startOnSunday ? t.weekSun : t.weekMon, async () => {
        s.startOnSunday = !s.startOnSunday; await this.plugin.saveSettings(); this.render();
      });
      dd.createDiv({ cls: "cs-dd-sep" });
      addItem(`📊 ${t.menuMonthlyStats}`, "", async () => { this.statsModalOpen = true; this.render(); });
      if (s.enableMonthlyJournal) {
        addItem(`📖 ${t.menuOpenJournal}`, "", async () => { await this.openMonthlyJournal(this.anchorIso.slice(0, 7)); });
      }
      addItem(`🍅 ${t.menuFreeFocus} (${s.pomodoroMinutes || 25}m)`, "", async () => {
        this.plugin.startPomodoro(null, t.menuFreeFocus, s.pomodoroMinutes || 25);
      });
    }

    // Running Pomodoro bar (compact full-width strip on mobile)
    const pomo = this.plugin.pomo;
    if (pomo) {
      const pEl = header.createDiv({ cls: "cs-pomo-pill cs-mob-pomo" });
      const mins = Math.floor(pomo.remainingSec / 60);
      const secs = pomo.remainingSec % 60;
      pEl.createSpan({ text: `🍅 ${pad2(mins)}:${pad2(secs)} ${pomo.title.slice(0, 12)}` });
      const ctrls = pEl.createDiv({ cls: "cs-mob-pomo-ctrls" });
      ctrls.createEl("button", { cls: "cs-pomo-mini-btn", text: pomo.paused ? "▶" : "⏸" }).onclick = () => this.plugin.togglePausePomodoro();
      ctrls.createEl("button", { cls: "cs-pomo-mini-btn", text: "✓" }).onclick = () => this.plugin.finishPomodoro(true);
      ctrls.createEl("button", { cls: "cs-pomo-mini-btn", text: "✕" }).onclick = () => this.plugin.cancelPomodoro();
    }

    // Optional slide-down search bar
    if (this.mobileSearchOpen || this.searchQuery) {
      const sBar = header.createDiv({ cls: "cs-mob-search-bar" });
      const sIn = sBar.createEl("input", {
        cls: "cs-mob-search-in",
        attr: { type: "text", placeholder: t.searchPlaceholder, value: this.searchQuery },
      });
      sIn.oninput = () => {
        this.searchQuery = sIn.value;
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => {
          const pos = sIn.selectionStart;
          this.render();
          const ni = this.containerEl.querySelector(".cs-mob-search-in");
          if (ni) { ni.focus(); ni.setSelectionRange(pos, pos); }
        }, 160);
      };
      sBar.createEl("button", { cls: "cs-icon-btn", text: "✕" }).onclick = () => {
        this.searchQuery = ""; this.mobileSearchOpen = false; this.render();
      };
    }

    // Horizontal single-line swipeable category chip rail
    const rail = header.createDiv({ cls: "cs-mob-cat-rail" });
    const allChip = rail.createEl("button", { cls: `cs-chip${s.activeFilter === "all" ? " is-active" : ""}`, text: t.all });
    allChip.onclick = async () => { s.activeFilter = "all"; await this.plugin.saveSettings(); this.render(); };
    for (const c of cats) {
      const chip = rail.createEl("button", { cls: `cs-chip${s.activeFilter === c.key ? " is-active" : ""}` });
      chip.createSpan({ cls: "cs-dot" }).style.background = c.color;
      chip.createSpan({ text: c.label });
      chip.onclick = async () => {
        s.activeFilter = s.activeFilter === c.key ? "all" : c.key;
        await this.plugin.saveSettings();
        this.render();
      };
    }
  }

  renderMobileSplitView(mainEl, weeks, holidays, events, prevAgendaScroll) {
    const s = this.plugin.settings;
    const t = this.plugin.t();
    const today = todayIso();
    const showLunar = this.plugin.isLunarShown();
    const anchorYm = this.anchorIso.slice(0, 7);

    // Ensure selectedMobileDate stays valid
    if (!this.selectedMobileDate) this.selectedMobileDate = today;

    // Build day -> events lookup across the visible weeks
    const dayEvMap = new Map();
    const wStartAll = weeks[0][0];
    const wEndAll = weeks[weeks.length - 1][6];
    for (const ev of events) {
      let cur = ev.start < wStartAll ? wStartAll : ev.start;
      const lim = ev.endIncl > wEndAll ? wEndAll : ev.endIncl;
      while (cur <= lim) {
        let arr = dayEvMap.get(cur);
        if (!arr) { arr = []; dayEvMap.set(cur, arr); }
        arr.push(ev);
        cur = addDays(cur, 1);
      }
    }

    // 1. Top compact calendar grid (or 1-row week strip) with touch swipe
    const calBox = mainEl.createDiv({ cls: "cs-mob-cal" });
    let touchStartX = 0, touchStartY = 0;
    calBox.ontouchstart = (e) => {
      if (e.touches && e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    };
    calBox.ontouchend = (e) => {
      if (!e.changedTouches || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        this.navigate(dx < 0 ? 1 : -1);
      }
    };

    const wdRow = calBox.createDiv({ cls: "cs-mob-wds" });
    const wdLabels = s.startOnSunday ? t.miniWdSun : t.miniWdMon;
    wdLabels.forEach((lbl, idx) => {
      const isWknd = s.startOnSunday ? (idx === 0 || idx === 6) : (idx === 5 || idx === 6);
      wdRow.createSpan({ cls: isWknd ? "is-weekend" : "", text: lbl });
    });

    const daysGrid = calBox.createDiv({ cls: "cs-mob-days" });
    for (const weekDays of weeks) {
      for (let idx = 0; idx < 7; idx++) {
        const iso = weekDays[idx];
        const isOther = s.viewMode === "month" && !iso.startsWith(anchorYm);
        const isToday = iso === today;
        const isSelected = iso === this.selectedMobileDate;
        const isWknd = s.startOnSunday ? (idx === 0 || idx === 6) : (idx === 5 || idx === 6);
        const hol = holidays.get(iso);
        const dayEvs = dayEvMap.get(iso) || [];

        const cell = daysGrid.createEl("button", {
          cls: [
            "cs-mob-day",
            isOther ? "is-other" : "",
            isWknd ? "is-weekend" : "",
            isToday ? "is-today" : "",
            isSelected ? "is-selected" : "",
          ].filter(Boolean).join(" "),
        });

        cell.createSpan({ cls: "cs-mob-day-num", text: String(Number(iso.slice(8))) });

        // Compact sub-label: holiday short tag OR lunar day
        if (hol) {
          cell.createSpan({
            cls: `cs-mob-day-sub ${hol.isRest ? "is-rest" : "is-work"}`,
            text: hol.text.slice(0, 2),
          });
        } else if (showLunar) {
          const lun = solarToLunar(iso);
          if (lun) cell.createSpan({ cls: "cs-mob-day-sub", text: lun.shortDay });
        }

        // Up to 4 crisp colored event dots
        const dots = cell.createDiv({ cls: "cs-mob-dots" });
        const sortedDots = [...dayEvs]
          .filter((e) => !e.abandoned)
          .sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0))
          .slice(0, 4);
        for (const ev of sortedDots) {
          const dEl = dots.createSpan({ cls: `cs-mob-dot${ev.done ? " is-done" : ""}` });
          if (!ev.done) dEl.style.background = ev.cat.color;
        }

        cell.onclick = () => {
          this.selectedMobileDate = iso;
          if (isOther) this.anchorIso = `${iso.slice(0, 7)}-01`;
          this.render();
        };
      }
    }

    // 2. Bottom Spacious Full-Width Agenda Cards for selectedMobileDate
    const selIso = this.selectedMobileDate;
    const selHol = holidays.get(selIso);
    const selLunar = showLunar ? solarToLunar(selIso) : null;
    const selWd = t.weekdaysSun[parseIso(selIso).getDay()];
    const rawDayEvs = (dayEvMap.get(selIso) || []).slice();
    const stateRank = (ev) => (ev.abandoned ? 2 : ev.done ? 1 : 0);
    rawDayEvs.sort((a, b) => {
      if (stateRank(a) !== stateRank(b)) return stateRank(a) - stateRank(b);
      if ((b.priority || 0) !== (a.priority || 0)) return (b.priority || 0) - (a.priority || 0);
      if (a.startTime !== b.startTime) return (a.startTime || "99:99").localeCompare(b.startTime || "99:99");
      return a.title.localeCompare(b.title);
    });

    const agenda = mainEl.createDiv({ cls: "cs-mob-agenda" });
    const agHead = agenda.createDiv({ cls: "cs-mob-agenda-hd" });
    const agTitle = agHead.createDiv({ cls: "cs-mob-agenda-title" });
    agTitle.createSpan({ cls: "cs-mob-agenda-date", text: `${this.fmtShortDate(selIso)} ${selWd}` });
    if (selLunar) agTitle.createSpan({ cls: "cs-mob-agenda-sub", text: selLunar.label });
    if (selHol) agTitle.createSpan({ cls: `cs-holiday ${selHol.isRest ? "is-rest" : "is-work"}`, text: selHol.text });
    agTitle.createSpan({ cls: "cs-mob-agenda-cnt", text: t.statsItems(rawDayEvs.length) });

    agHead.createEl("button", { cls: "cs-btn is-primary", text: t.mobileAddDay }).onclick = () => {
      this.openQuickAdd(selIso, selIso);
    };

    const list = agenda.createDiv({ cls: "cs-mob-agenda-list" });
    if (rawDayEvs.length === 0) {
      const emptyBox = list.createDiv({ cls: "cs-mob-empty" });
      emptyBox.createDiv({ text: t.mobileEmptyDay });
      emptyBox.createEl("button", { cls: "cs-btn", text: t.addBtn }).onclick = () => this.openQuickAdd(selIso, selIso);
    } else {
      for (const ev of rawDayEvs) {
        const card = list.createDiv({
          cls: [
            "cs-mob-card",
            ev.done ? "is-done" : "",
            ev.abandoned ? "is-abandoned" : "",
          ].filter(Boolean).join(" "),
        });

        const stripe = card.createDiv({ cls: "cs-mob-card-stripe" });
        stripe.style.background = ev.done || ev.abandoned ? "var(--cs-text-faint)" : ev.cat.color;

        if (ev.abandoned) {
          card.createSpan({ cls: "cs-mob-card-ico", text: "⊘" });
        } else if (ev.cat.isBirthday) {
          card.createSpan({ cls: "cs-mob-card-ico", text: "🎂" });
        } else if (ev.isTask) {
          const chkBtn = card.createEl("button", { cls: `cs-mob-check${ev.done ? " is-done" : ""}` });
          if (ev.done) chkBtn.setText("✓");
          chkBtn.onclick = async (e) => { e.stopPropagation(); await this.toggleEventComplete(ev); };
        }

        const mid = card.createDiv({ cls: "cs-mob-card-mid" });
        mid.createDiv({ cls: "cs-mob-card-title", text: ev.title });

        const meta = mid.createDiv({ cls: "cs-mob-card-meta" });
        const catTag = meta.createSpan({ cls: "cs-mob-meta-pill" });
        catTag.createSpan({ cls: "cs-dot" }).style.background = ev.cat.color;
        catTag.createSpan({ text: ev.cat.label });

        if (ev.startTime) meta.createSpan({ cls: "cs-mob-meta-pill", text: `🕒 ${ev.startTime}` });
        if (ev.spanDays > 1) {
          meta.createSpan({ cls: "cs-mob-meta-pill", text: `↔ ${ev.start.slice(5)} → ${ev.endIncl.slice(5)}` });
        }
        if (ev.repeat && !ev.cat.isBirthday) meta.createSpan({ cls: "cs-mob-meta-pill", text: "↻" });
        if (ev.priority >= 5) meta.createSpan({ cls: "cs-mob-meta-pill is-p-high", text: `⚑ ${t.prioHigh}` });
        else if (ev.priority >= 3) meta.createSpan({ cls: "cs-mob-meta-pill is-p-med", text: `⚑ ${t.prioMed}` });
        else if (ev.priority >= 1) meta.createSpan({ cls: "cs-mob-meta-pill is-p-low", text: `⚑ ${t.prioLow}` });

        const actBtn = card.createEl("button", { cls: "cs-mob-card-more", text: "⋯" });
        actBtn.onclick = (e) => {
          e.stopPropagation();
          this.showTaskContextMenu(ev, e);
        };

        card.onclick = () => {
          this.selectedPath = ev.path;
          this.render();
        };
      }
    }
    list.scrollTop = prevAgendaScroll;
  }

  async openMonthlyJournal(ym) {
    const t = this.plugin.t();
    if (!this.plugin.settings.enableMonthlyJournal) {
      new Notice(t.journalDisabledNotice);
      return;
    }
    const dir = normalizePath(this.plugin.settings.journalFolder || "Journals");
    const path = normalizePath(`${dir}/${ym}.md`);
    if (!this.app.vault.getAbstractFileByPath(path)) {
      if (ym === todayIso().slice(0, 7)) await syncDateToMinimalJournal(this.plugin, todayIso(), true);
      else { new Notice(t.noJournalNotice); return; }
    }
    const f = this.app.vault.getAbstractFileByPath(path);
    if (f instanceof TFile) await this.app.workspace.getLeaf("split", "vertical").openFile(f);
  }

  /* ========================== Left Backlog & Overdue Sidebar ========================== */

  async renderBacklogSidebar(bodyEl, prevScroll) {
    const s = this.plugin.settings;
    const t = this.plugin.t();
    const panel = bodyEl.createDiv({ cls: "cs-backlog" });
    const hd = panel.createDiv({ cls: "cs-bl-header" });

    const overdue = this.collectOverdueEvents();
    const unscheduled = await this.collectUnscheduledPoolItems();
    if (!panel.isConnected) return;

    const tabs = hd.createDiv({ cls: "cs-bl-tabs" });
    const t1 = tabs.createEl("button", {
      cls: `cs-bl-tab${s.backlogTab === "overdue" ? " is-active" : ""}`,
      text: t.overdueTab(overdue.length),
    });
    t1.onclick = async () => { s.backlogTab = "overdue"; await this.plugin.saveSettings(); this.render(); };
    const t2 = tabs.createEl("button", {
      cls: `cs-bl-tab${s.backlogTab === "inbox" ? " is-active" : ""}`,
      text: t.unscheduledTab(unscheduled.length),
    });
    t2.onclick = async () => { s.backlogTab = "inbox"; await this.plugin.saveSettings(); this.render(); };

    const quickDump = hd.createEl("input", {
      cls: "cs-input cs-bl-filter",
      attr: { type: "text", placeholder: s.backlogTab === "inbox" ? t.quickDumpPlaceholder : t.filterOverduePlaceholder },
    });
    if (s.backlogTab === "overdue") {
      quickDump.value = this.backlogFilter;
      quickDump.oninput = () => {
        this.backlogFilter = quickDump.value;
        const curPos = quickDump.selectionStart;
        clearTimeout(this._blFilterTimer);
        this._blFilterTimer = setTimeout(() => {
          this.render();
          const nextIn = this.containerEl.querySelector(".cs-bl-filter");
          if (nextIn) { nextIn.focus(); nextIn.setSelectionRange(curPos, curPos); }
        }, 140);
      };
    } else {
      quickDump.onkeydown = async (e) => {
        if (e.key === "Enter" && quickDump.value.trim()) {
          const txt = quickDump.value.trim();
          const poolPath = normalizePath(s.backlogFile || "Tasks.md");
          const pf = this.app.vault.getAbstractFileByPath(poolPath);
          if (pf instanceof TFile) {
            await this.app.vault.process(pf, (c) => `${c.trimEnd()}\n- [ ] ${txt}\n`);
          } else {
            const parent = poolPath.includes("/") ? poolPath.slice(0, poolPath.lastIndexOf("/")) : "";
            if (parent) await ensureFolder(this.app, parent);
            await this.app.vault.create(poolPath, `# Tasks\n\n## Inbox\n\n- [ ] ${txt}\n`);
          }
          quickDump.value = "";
          new Notice(t.addedToBacklog(txt));
          this.scheduleRender(80);
        }
      };
    }

    panel.createDiv({ cls: "cs-bl-tip", text: t.backlogDragHint });

    const list = panel.createDiv({ cls: "cs-bl-list" });
    if (s.backlogTab === "overdue") {
      const kw = this.backlogFilter.trim().toLowerCase();
      const filtered = overdue.filter((x) => !kw || x.title.toLowerCase().includes(kw));
      if (filtered.length === 0) {
        list.createDiv({ cls: "cs-bl-tip", text: t.noOverdue });
      }
      for (const item of filtered) {
        const row = list.createDiv({ cls: "cs-bl-item", attr: { draggable: "true", title: `${item.title} (${item.date})` } });
        row.ondragstart = (e) => {
          this.draggingPayload = { kind: "event", path: item.path };
          e.dataTransfer?.setData("text/plain", item.path);
        };
        row.ondragend = () => { this.draggingPayload = null; };
        row.createSpan({ cls: "cs-bl-item-text", text: item.title });
        row.createSpan({ cls: "cs-bl-badge", text: t.overdueBadge(item.daysOverdue) });
        const toToday = row.createEl("button", { cls: "cs-bl-today-btn", text: t.today });
        toToday.onclick = async (e) => {
          e.stopPropagation();
          await this.moveEventToDate(item.path, todayIso());
        };
        row.onclick = () => { this.selectedPath = item.path; this.render(); };
        row.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const fm = item.fm || {};
          const rawEnd = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
          const endIncl = rawEnd && rawEnd > item.date ? addDays(rawEnd, -1) : item.date;
          const evProxy = {
            file: item.file, path: item.path, title: item.title,
            start: item.date, endIncl, done: false, abandoned: false,
            repeat: String(fm.repeat || ""), priority: Number(fm.priority || 0), fm,
          };
          this.showTaskContextMenu(evProxy, e);
        };
      }
    } else {
      if (unscheduled.length === 0) {
        list.createDiv({ cls: "cs-bl-tip", text: t.noUnscheduled });
      }
      for (const item of unscheduled.slice(0, 120)) {
        const row = list.createDiv({ cls: "cs-bl-item", attr: { draggable: "true", title: `[${item.section}] ${item.title}` } });
        row.ondragstart = (e) => {
          this.draggingPayload = { kind: "backlog", title: item.title, lineIndex: item.lineIndex, section: item.section };
          e.dataTransfer?.setData("text/plain", item.title);
        };
        row.ondragend = () => { this.draggingPayload = null; };
        row.createSpan({ cls: "cs-bl-item-text", text: item.title });
        const toToday = row.createEl("button", { cls: "cs-bl-today-btn", text: t.today });
        toToday.onclick = async (e) => {
          e.stopPropagation();
          await this.scheduleBacklogItemToDate(item, todayIso());
        };
      }
    }
    list.scrollTop = prevScroll;
  }

  async scheduleBacklogItemToDate(item, targetIso) {
    let extraNotes = [];
    const poolPath = normalizePath(this.plugin.settings.backlogFile || "Tasks.md");
    const pf = this.app.vault.getAbstractFileByPath(poolPath);
    if (pf instanceof TFile) {
      const text = await this.app.vault.read(pf);
      const lines = text.split(/\r?\n/);
      let idx = item.lineIndex;
      if (!lines[idx] || !lines[idx].includes(item.title)) {
        idx = lines.findIndex((l) => /^-\s+\[\s\]\s+/.test(l) && l.includes(item.title));
      }
      if (idx >= 0) {
        let endIdx = idx + 1;
        while (endIdx < lines.length && /^\s+\S/.test(lines[endIdx])) {
          extraNotes.push(lines[endIdx].replace(/^\s{2}/, ""));
          endIdx++;
        }
        lines.splice(idx, endIdx - idx);
        await this.app.vault.modify(pf, lines.join("\n"));
      }
    }

    const cats = this.plugin.getResolvedCategories();
    const defaultCat = cats.find((c) => c.key === this.plugin.settings.activeFilter) || cats[0];
    const descParts = [];
    if (item.section) descParts.push(`Source: ${item.section}`);
    if (extraNotes.length > 0) descParts.push("", ...extraNotes);

    await this.createRichEvent({
      title: item.title,
      desc: descParts.join("\n"),
      mode: "single",
      startIso: targetIso,
      endInclIso: targetIso,
      allDay: true,
      repeatMode: "",
      repeatDays: new Set(),
      catKey: defaultCat.key,
      priority: 0,
    });
    new Notice(this.plugin.t().scheduledTo(targetIso, item.title));
    this.scheduleRender(80);
  }

  /* ========================== Year Overview ========================== */

  renderYearView(mainEl, holidays, events, prevScroll) {
    const s = this.plugin.settings;
    const t = this.plugin.t();
    const yr = Number(this.anchorIso.slice(0, 4));
    const today = todayIso();
    const thisMonth = today.slice(0, 7);

    const dayMap = new Map();
    const monthCounts = new Array(13).fill(0);
    for (const ev of events) {
      if (ev.abandoned) continue;
      if (ev.spanDays > 14 && !ev.cat.isBirthday) {
        const arr = dayMap.get(ev.start) || [];
        arr.push(ev);
        dayMap.set(ev.start, arr);
        if (Number(ev.start.slice(0, 4)) === yr) monthCounts[Number(ev.start.slice(5, 7))]++;
        continue;
      }
      let cur = ev.start < `${yr}-01-01` ? `${yr}-01-01` : ev.start;
      const lim = ev.endIncl > `${yr}-12-31` ? `${yr}-12-31` : ev.endIncl;
      const seenMo = new Set();
      while (cur <= lim) {
        const arr = dayMap.get(cur) || [];
        arr.push(ev);
        dayMap.set(cur, arr);
        const mo = Number(cur.slice(5, 7));
        if (!seenMo.has(mo)) { monthCounts[mo]++; seenMo.add(mo); }
        cur = addDays(cur, 1);
      }
    }

    const scroll = mainEl.createDiv({ cls: "cs-year-scroll" });
    const grid = scroll.createDiv({ cls: "cs-year-grid" });
    const wdLabels = s.startOnSunday ? t.miniWdSun : t.miniWdMon;

    for (let mo = 1; mo <= 12; mo++) {
      const ym = `${yr}-${pad2(mo)}`;
      const card = grid.createDiv({ cls: `cs-mini-month${ym === thisMonth ? " is-this-month" : ""}` });
      const hd = card.createDiv({ cls: "cs-mm-header" });
      hd.createSpan({ cls: "cs-mm-title", text: t.monthNames[mo - 1] });
      if (monthCounts[mo] > 0) hd.createSpan({ cls: "cs-mm-count", text: t.yearItemsCount(monthCounts[mo]) });
      hd.onclick = async () => {
        this.anchorIso = `${ym}-01`; this.streamCenterIso = `${ym}-01`; this.scrollTargetIso = `${ym}-01`;
        s.viewMode = "month"; await this.plugin.saveSettings(); this.render();
      };

      const wds = card.createDiv({ cls: "cs-mm-wds" });
      wdLabels.forEach((lbl, idx) => {
        const isWknd = s.startOnSunday ? (idx === 0 || idx === 6) : (idx === 5 || idx === 6);
        wds.createSpan({ cls: isWknd ? "is-weekend" : "", text: lbl });
      });

      const daysEl = card.createDiv({ cls: "cs-mm-days" });
      const firstJs = new Date(yr, mo - 1, 1).getDay();
      const lead = s.startOnSunday ? firstJs : (firstJs + 6) % 7;
      const totalD = new Date(yr, mo, 0).getDate();
      for (let i = 0; i < lead; i++) daysEl.createDiv({ cls: "cs-mm-day is-empty" });
      for (let d = 1; d <= totalD; d++) {
        const iso = `${ym}-${pad2(d)}`;
        const jsd = new Date(yr, mo - 1, d).getDay();
        const isWknd = jsd === 0 || jsd === 6;
        const hol = holidays.get(iso);
        const dayEvs = dayMap.get(iso) || [];
        const cell = daysEl.createDiv({
          cls: ["cs-mm-day", isWknd ? "is-weekend" : "", iso === today ? "is-today" : "", hol?.isRest ? "is-holiday-rest" : ""].filter(Boolean).join(" "),
        });
        cell.createSpan({ text: String(d) });
        const dotsWrap = cell.createDiv({ cls: "cs-mm-dots" });
        if (dayEvs.some((e) => !e.done && !e.cat.isBirthday)) dotsWrap.createSpan({ cls: "cs-mm-dot is-active" });
        if (dayEvs.some((e) => e.done)) dotsWrap.createSpan({ cls: "cs-mm-dot is-done" });
        if (dayEvs.some((e) => e.cat.isBirthday)) dotsWrap.createSpan({ cls: "cs-mm-dot is-bday" });

        const tip = [];
        if (hol) tip.push(`[${hol.text}]`);
        for (const e of dayEvs.slice(0, 6)) tip.push(`${e.done ? "✓ " : "• "}${e.title}`);
        if (dayEvs.length > 6) tip.push(`+${dayEvs.length - 6}`);
        if (tip.length > 0) cell.title = `${this.fmtShortDate(iso)}\n${tip.join("\n")}`;

        cell.onclick = async () => {
          this.anchorIso = iso; this.streamCenterIso = iso; this.scrollTargetIso = iso;
          s.viewMode = "month"; await this.plugin.saveSettings(); this.render();
        };
      }
    }
    scroll.scrollTop = prevScroll;
  }

  /* ========================== Month / Week Grid Rows ========================== */

  renderWeekRow(scroll, weekDays, tracks, today, holidays, startOnSunday) {
    const weekEl = scroll.createDiv({ cls: "cs-week" });
    weekEl.dataset.weekStart = weekDays[0];
    weekEl.dataset.midIso = weekDays[3];
    const s = this.plugin.settings;
    const t = this.plugin.t();
    const isMonthMode = s.viewMode === "month";
    const showLunar = this.plugin.isLunarShown();

    const bgRow = weekEl.createDiv({ cls: "cs-week-bg" });
    weekDays.forEach((iso, idx) => {
      const isWknd = startOnSunday ? (idx === 0 || idx === 6) : (idx === 5 || idx === 6);
      const [, mNum, dNum] = iso.split("-").map(Number);
      const cell = bgRow.createDiv({
        cls: [
          "cs-day-bg",
          isWknd ? "is-weekend" : "",
          isMonthMode && mNum % 2 === 0 ? "is-alt-month" : "",
          isMonthMode && dNum <= 7 ? "is-month-top" : "",
          isMonthMode && dNum === 1 && idx > 0 ? "is-month-left" : "",
        ].filter(Boolean).join(" "),
      });
      cell.dataset.iso = iso;

      cell.onmousedown = (e) => {
        if (e.button !== 0 || this.resizingEvent) return;
        this.dragSelectStart = iso;
        this.dragSelectCur = iso;
        this.containerEl.querySelector(".cs-root")?.addClass("is-selecting");
        this.highlightRange(scroll, iso, iso);
      };
      cell.onmouseenter = () => {
        if (this.resizingEvent) {
          this.resizingEvent.targetEndIso = iso;
          this.highlightRange(scroll, this.resizingEvent.ev.start, iso >= this.resizingEvent.ev.start ? iso : this.resizingEvent.ev.start);
        } else if (this.dragSelectStart) {
          this.dragSelectCur = iso;
          this.highlightRange(scroll, this.dragSelectStart, iso);
        }
      };
      cell.onmouseup = async (e) => {
        const rootEl = this.containerEl.querySelector(".cs-root");
        rootEl?.removeClass("is-resizing");
        rootEl?.removeClass("is-selecting");
        if (this.resizingEvent) {
          e.stopPropagation();
          const { ev } = this.resizingEvent;
          this.resizingEvent = null;
          await this.resizeEventEnd(ev, iso >= ev.start ? iso : ev.start);
          return;
        }
        if (!this.dragSelectStart) return;
        e.stopPropagation();
        const a = this.dragSelectStart, b = this.dragSelectCur || iso;
        this.dragSelectStart = null; this.dragSelectCur = null;
        this.openQuickAdd(a <= b ? a : b, a <= b ? b : a);
      };

      cell.ondragover = (e) => {
        if (!this.draggingPayload) return;
        e.preventDefault();
        cell.addClass("is-drag-over");
      };
      cell.ondragleave = () => cell.removeClass("is-drag-over");
      cell.ondrop = async (e) => {
        e.preventDefault();
        cell.removeClass("is-drag-over");
        const payload = this.draggingPayload;
        this.draggingPayload = null;
        if (!payload) return;
        if (payload.kind === "event") await this.moveEventToDate(payload.path, iso);
        else if (payload.kind === "backlog") await this.scheduleBacklogItemToDate(payload, iso);
      };
      cell.oncontextmenu = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.showDayContextMenu(iso, e);
      };
    });

    const dateRow = weekEl.createDiv({ cls: "cs-week-dates" });
    weekDays.forEach((iso, idx) => {
      const isWknd = startOnSunday ? (idx === 0 || idx === 6) : (idx === 5 || idx === 6);
      const head = dateRow.createDiv({ cls: "cs-date-head" });
      const [, mNum, dNum] = iso.split("-").map(Number);
      const dLeft = head.createSpan({ cls: "cs-date-left" });
      const firstLbl = this.plugin.getLang() === "zh" ? `${mNum}月1日` : `${t.monthNames[mNum - 1]} 1`;
      dLeft.createSpan({
        cls: ["cs-date-num", iso === today ? "is-today" : "", isWknd ? "is-weekend" : "", dNum === 1 && iso !== today ? "is-month-first" : ""].filter(Boolean).join(" "),
        text: dNum === 1 ? firstLbl : String(dNum),
      });
      if (showLunar) {
        const lun = solarToLunar(iso);
        if (lun) dLeft.createSpan({ cls: "cs-lunar-sub", text: lun.shortDay });
      }
      const hol = holidays.get(iso);
      if (hol) head.createSpan({ cls: `cs-holiday ${hol.isRest ? "is-rest" : "is-work"}`, text: hol.text });
    });

    const tracksWrap = weekEl.createDiv({ cls: "cs-week-tracks" });
    for (const trackItems of tracks) {
      const rowEl = tracksWrap.createDiv({ cls: "cs-track-row" });
      for (const item of trackItems) {
        const { ev, colStart, colEnd, contLeft, contRight } = item;
        const prioCls = ev.priority >= 5 ? "prio-high" : ev.priority >= 3 ? "prio-med" : ev.priority >= 1 ? "prio-low" : "";
        const bar = rowEl.createDiv({
          cls: [
            "cs-bar",
            ev.cat.isBirthday ? "is-bday" : "",
            prioCls,
            ev.done ? "is-done" : "",
            ev.abandoned ? "is-abandoned" : "",
            contLeft ? "cont-left" : "",
            contRight ? "cont-right" : "",
            this.selectedPath === ev.path ? "is-selected" : "",
          ].filter(Boolean).join(" "),
        });
        bar.style.gridRow = "1";
        bar.style.gridColumn = `${colStart + 1} / ${colEnd + 2}`;
        if (!ev.done && !ev.abandoned) {
          if (ev.cat.isBirthday) {
            bar.style.setProperty("--cs-bar-bg", hexToRgba(ev.cat.color, 0.22));
            bar.style.setProperty("--cs-bar-fg", ev.cat.color);
          } else {
            bar.style.setProperty("--cs-bar-bg", ev.cat.color);
          }
        }
        bar.draggable = !ev.cat.isBirthday;
        bar.title = ev.spanDays > 1 ? `${ev.title} (${ev.start} → ${ev.endIncl})` : ev.title;

        bar.ondragstart = (e) => {
          if (this.resizingEvent) { e.preventDefault(); return; }
          this.draggingPayload = { kind: "event", path: ev.path };
          e.dataTransfer?.setData("text/plain", ev.path);
        };
        bar.ondragend = () => { this.draggingPayload = null; };
        bar.ondragover = (e) => {
          if (!this.draggingPayload) return;
          e.preventDefault();
        };
        bar.ondrop = async (e) => {
          if (!this.draggingPayload) return;
          e.preventDefault();
          e.stopPropagation();
          const payload = this.draggingPayload;
          this.draggingPayload = null;
          const rect = weekEl.getBoundingClientRect();
          const colIdx = rect.width > 0 ? Math.min(6, Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 7))) : colStart;
          const targetIso = weekDays[colIdx] || weekDays[colStart];
          if (!targetIso) return;
          if (payload.kind === "event") await this.moveEventToDate(payload.path, targetIso);
          else if (payload.kind === "backlog") await this.scheduleBacklogItemToDate(payload, targetIso);
        };

        if (ev.abandoned) {
          bar.createSpan({ cls: "cs-abandon-icon", text: "⊘" });
        } else if (ev.isTask) {
          const chk = bar.createSpan({ cls: "cs-check" });
          chk.onclick = async (e) => { e.stopPropagation(); await this.toggleEventComplete(ev); };
        }

        const displayTitle = ev.startTime ? `${ev.startTime} ${ev.title}` : ev.title;
        bar.createSpan({ cls: "cs-bar-title", text: displayTitle });

        if (ev.repeat && !ev.done && !ev.abandoned && !ev.cat.isBirthday) {
          bar.createSpan({ cls: "cs-bar-meta", text: "↻" });
        }

        if (!ev.cat.isBirthday && !contRight) {
          const handle = bar.createDiv({ cls: "cs-resize-handle", attr: { title: t.resizeTip } });
          handle.onmousedown = (e) => {
            e.stopPropagation();
            e.preventDefault();
            this.resizingEvent = { ev, targetEndIso: ev.endIncl };
            this.containerEl.querySelector(".cs-root")?.addClass("is-resizing");
          };
        }

        bar.onclick = async (e) => {
          e.stopPropagation();
          if (e.ctrlKey || e.metaKey) {
            await this.app.workspace.getLeaf("tab").openFile(ev.file);
            return;
          }
          this.closeContextMenu();
          this.selectedPath = this.selectedPath === ev.path ? null : ev.path;
          this.render();
        };

        bar.oncontextmenu = (e) => {
          e.preventDefault();
          e.stopPropagation();
          this.showTaskContextMenu(ev, e);
        };
      }
    }
  }

  highlightRange(scroll, a, b) {
    const lo = a <= b ? a : b, hi = a <= b ? b : a;
    scroll.querySelectorAll(".cs-day-bg").forEach((el) => {
      const iso = el.dataset.iso;
      if (iso && iso >= lo && iso <= hi) el.addClass("is-range-selecting");
      else el.removeClass("is-range-selecting");
    });
  }

  /* ========================== Standalone Body-Mounted Right-Click Menus ========================== */

  closeContextMenu() {
    if (this._ctxPortalEl) {
      this._ctxPortalEl.remove?.();
      this._ctxPortalEl = null;
    }
  }

  closeActionDialog(triggerCancel = true) {
    if (this._dialogPortalEl) {
      this._dialogPortalEl.remove?.();
      this._dialogPortalEl = null;
    }
    const cb = this._dialogOnCancel;
    this._dialogOnCancel = null;
    if (triggerCancel && typeof cb === "function") cb();
  }

  _positionPortalMenu(menu, x, y, estW = 226, estH = 310) {
    const win = this.getWin();
    const winW = win.innerWidth || 1280;
    const winH = win.innerHeight || 800;
    const rect = menu.getBoundingClientRect ? menu.getBoundingClientRect() : { width: estW, height: estH };
    const w = rect.width || estW;
    const h = rect.height || estH;
    const left = x + w > winW - 8 ? Math.max(8, x - w) : Math.max(8, x);
    const top = y + h > winH - 8 ? Math.max(8, winH - h - 8) : Math.max(8, y);
    menu.style.left = `${left}px`;
    menu.style.top = `${top}px`;
    if (left + w + 220 > winW - 8) menu.addClass("is-flip-sub");
  }

  showDayContextMenu(iso, e) {
    this.closeContextMenu();
    const host = this.getDoc().body || this.containerEl;
    if (!host?.createDiv) return;
    const t = this.plugin.t();

    const menu = host.createDiv({ cls: "cs-ctx-portal" });
    this._ctxPortalEl = menu;

    const addRow = (ico, text, fn) => {
      const b = menu.createEl("button", { cls: "cs-ctx-row" });
      b.createSpan({ cls: "cs-ctx-ico", text: ico });
      b.createSpan({ cls: "cs-ctx-lbl", text });
      b.onclick = async () => { this.closeContextMenu(); await fn(); };
    };

    addRow("＋", t.dayCtxNew(this.fmtShortDate(iso)), () => this.openQuickAdd(iso, iso));
    if (this.plugin.settings.enableMonthlyJournal) {
      addRow("📖", t.dayCtxJournal(iso.slice(0, 7)), () => this.openMonthlyJournal(iso.slice(0, 7)));
    }
    this._positionPortalMenu(menu, e.clientX || 200, e.clientY || 200, 200, 86);
  }

  showTaskContextMenu(ev, e) {
    this.closeContextMenu();
    const host = this.getDoc().body || this.containerEl;
    if (!host?.createDiv) return;
    const t = this.plugin.t();
    const pomoMins = this.plugin.settings.pomodoroMinutes || 25;
    const isMob = this.isMobileLayout();

    let menu;
    if (isMob) {
      const sheetBackdrop = host.createDiv({ cls: "cs-ctx-portal cs-sheet-backdrop" });
      sheetBackdrop.onmousedown = (evt) => { if (evt.target === sheetBackdrop) this.closeContextMenu(); };
      this._ctxPortalEl = sheetBackdrop;
      menu = sheetBackdrop.createDiv({ cls: "cs-mobile-sheet" });
      const shHead = menu.createDiv({ cls: "cs-sheet-head" });
      shHead.createSpan({ cls: "cs-sheet-title", text: ev.title });
      shHead.createEl("button", { cls: "cs-icon-btn", text: "✕" }).onclick = () => this.closeContextMenu();
    } else {
      menu = host.createDiv({ cls: "cs-ctx-portal" });
      this._ctxPortalEl = menu;
    }

    const run = (fn) => async (evt) => {
      evt?.stopPropagation?.();
      this.closeContextMenu();
      await fn();
    };
    const addRow = (ico, text, fn, opts = {}) => {
      const b = menu.createEl("button", {
        cls: `cs-ctx-row${opts.danger ? " is-danger" : ""}${opts.warn ? " is-warn" : ""}`,
      });
      b.createSpan({ cls: "cs-ctx-ico", text: ico });
      b.createSpan({ cls: "cs-ctx-lbl", text });
      b.onclick = run(fn);
      return b;
    };

    const addSubmenuRow = (ico, text, subItems, directFn, opts = {}) => {
      const wrap = menu.createDiv({ cls: "cs-ctx-subwrap" });
      const b = wrap.createEl("button", {
        cls: `cs-ctx-row${opts.danger ? " is-danger" : ""}${opts.warn ? " is-warn" : ""}`,
      });
      b.createSpan({ cls: "cs-ctx-ico", text: ico });
      b.createSpan({ cls: "cs-ctx-lbl", text });
      b.createSpan({ cls: "cs-ctx-chevron", text: "›" });
      b.onclick = run(directFn);

      const fly = wrap.createDiv({ cls: "cs-ctx-flyout" });
      for (const si of subItems) {
        const sb = fly.createEl("button", {
          cls: `cs-ctx-subitem${si.danger ? " is-danger" : ""}${si.warn ? " is-warn" : ""}`,
        });
        sb.createSpan({ cls: "cs-ctx-ico", text: si.ico });
        const txtBox = sb.createDiv({ cls: "cs-ctx-subtxt" });
        txtBox.createDiv({ cls: "cs-ctx-subtitle-main", text: si.title });
        txtBox.createDiv({ cls: "cs-ctx-subtitle-desc", text: si.desc });
        sb.onclick = run(si.fn);
      }
    };

    const isBdayRrule = ev.fm?.type === "rrule";
    const isActiveRecurring = Boolean(ev.repeat && !isBdayRrule && !ev.abandoned && !ev.done);

    if (!isBdayRrule) {
      menu.createDiv({ cls: "cs-ctx-sec-lbl", text: t.ctxReschedule });
      const qRow = menu.createDiv({ cls: "cs-ctx-quick-row" });
      for (const [ico, lbl, dest] of [
        ["☀", t.today, todayIso()],
        ["🌅", t.tomorrow, addDays(todayIso(), 1)],
        ["+1", t.nextDay, addDays(ev.start, 1)],
        ["+7", t.nextWeek, addDays(ev.start, 7)],
      ]) {
        const qb = qRow.createEl("button", { cls: "cs-ctx-qbtn", attr: { title: dest } });
        qb.createSpan({ cls: "cs-ctx-qico", text: ico });
        qb.createSpan({ text: lbl });
        qb.onclick = run(() => this.moveEventToDate(ev.path, dest));
      }

      menu.createDiv({ cls: "cs-ctx-sec-lbl", text: t.ctxPriority });
      const pRow = menu.createDiv({ cls: "cs-ctx-quick-row" });
      const curP = Number(ev.priority || ev.fm?.priority || 0);
      for (const [lbl, pv, col] of [
        [t.prioHigh, 5, "#f87171"],
        [t.prioMed, 3, "#fbbf24"],
        [t.prioLow, 1, "#60a5fa"],
        [t.prioNone, 0, "#7c8da6"],
      ]) {
        const pb = pRow.createEl("button", { cls: `cs-ctx-pbtn${curP === pv ? " is-active" : ""}` });
        const flag = pb.createSpan({ text: "⚑" });
        flag.style.color = col;
        pb.createSpan({ text: lbl });
        pb.onclick = run(async () => {
          await this.app.fileManager.processFrontMatter(ev.file, (f) => {
            if (pv) f.priority = pv; else delete f.priority;
          });
          this.scheduleRender(60);
        });
      }

      menu.createDiv({ cls: "cs-dd-sep" });

      if (ev.abandoned) {
        addRow("↩", t.restoreTask, () => this.abandonEvent(ev, "restore"));
      } else {
        addRow(ev.done ? "↩" : "✓", ev.done ? t.markIncomplete : t.markComplete, () => this.toggleEventComplete(ev));
        addRow("🍅", t.startFocus(pomoMins), () => this.plugin.startPomodoro(ev.file, ev.title, pomoMins));
      }
      addRow("📋", t.duplicateTask, () => this.duplicateEvent(ev));
      addRow("📄", t.openNote, () => this.app.workspace.getLeaf("tab").openFile(ev.file));

      menu.createDiv({ cls: "cs-dd-sep" });

      if (!ev.abandoned) {
        if (isActiveRecurring) {
          addSubmenuRow(
            "⊘",
            t.abandon,
            [
              { ico: "⏭", title: t.skipOnceTitle, desc: t.skipOnceDesc, fn: () => this.abandonEvent(ev, "skip_once") },
              { ico: "⊘", title: t.abandonSeriesTitle, desc: t.abandonSeriesDesc, warn: true, fn: () => this.abandonEvent(ev, "terminate") },
            ],
            () => this.showActionDialog("abandon", ev),
            { warn: true }
          );
        } else {
          addRow("⊘", t.abandonTask, () => this.abandonEvent(ev, "terminate"), { warn: true });
        }
      }

      if (isActiveRecurring) {
        addSubmenuRow(
          "🗑",
          t.delete,
          [
            { ico: "🗑", title: t.delOnceTitle, desc: t.delOnceDesc, fn: () => this.deleteEvent(ev, "this_only") },
            { ico: "⚠", title: t.delSeriesTitle, desc: t.delSeriesDesc, danger: true, fn: () => this.deleteEvent(ev, "all") },
          ],
          () => this.showActionDialog("delete", ev),
          { danger: true }
        );
      } else {
        addRow("🗑", t.deleteTask, () => this.showActionDialog("delete", ev), { danger: true });
      }
    } else {
      addRow("📄", t.openBdayNote, () => this.app.workspace.getLeaf("tab").openFile(ev.file));
      menu.createDiv({ cls: "cs-dd-sep" });
      addRow("🗑", t.deleteBday, () => this.showActionDialog("delete", ev), { danger: true });
    }

    if (!isMob) {
      this._positionPortalMenu(menu, e.clientX || 200, e.clientY || 200, 226, isBdayRrule ? 92 : 340);
    }
  }

  /* ========================== Clean Decision & Confirm Modal ========================== */

  showActionDialog(kind, ev) {
    this.closeContextMenu();
    this.closeActionDialog();
    const host = this.getDoc().body || this.containerEl;
    if (!host?.createDiv) return;
    const t = this.plugin.t();

    const isBdayRrule = ev.fm?.type === "rrule";
    const isActiveRecurring = Boolean(ev.repeat && !isBdayRrule && !ev.abandoned && !ev.done);

    const backdrop = host.createDiv({ cls: "cs-dialog-portal" });
    this._dialogPortalEl = backdrop;
    backdrop.onmousedown = (e) => {
      if (e.target === backdrop) this.closeActionDialog();
    };

    const card = backdrop.createDiv({ cls: "cs-choice-card" });

    const head = card.createDiv({ cls: "cs-choice-head" });
    const iconTone = kind === "delete" ? "is-danger" : "is-warn";
    head.createDiv({ cls: `cs-choice-badge ${iconTone}`, text: kind === "delete" ? "🗑" : "⊘" });
    const headTxt = head.createDiv({ cls: "cs-choice-head-txt" });
    const titleStr =
      kind === "abandon"
        ? t.dialogAbandonRec
        : isActiveRecurring
        ? t.dialogDeleteRec
        : isBdayRrule
        ? t.dialogDeleteBday
        : t.dialogDeleteSingle;
    headTxt.createDiv({ cls: "cs-choice-title", text: titleStr });
    headTxt.createDiv({ cls: "cs-choice-sub", text: `${ev.title}${ev.start ? ` · ${ev.start}` : ""}` });

    const runClose = (fn) => async () => { this.closeActionDialog(false); await fn(); };

    if (isActiveRecurring) {
      const optList = card.createDiv({ cls: "cs-choice-list" });
      const opts =
        kind === "abandon"
          ? [
              { ico: "⏭", title: t.skipOnceTitle, desc: t.skipOnceDesc, tone: "", fn: () => this.abandonEvent(ev, "skip_once") },
              { ico: "⊘", title: t.abandonSeriesTitle, desc: t.abandonSeriesDesc, tone: "is-warn", fn: () => this.abandonEvent(ev, "terminate") },
            ]
          : [
              { ico: "🗑", title: t.delOnceTitle, desc: t.delOnceDesc, tone: "", fn: () => this.deleteEvent(ev, "this_only") },
              { ico: "⚠", title: t.delSeriesTitle, desc: t.delSeriesDesc, tone: "is-danger", fn: () => this.deleteEvent(ev, "all") },
            ];

      for (const opt of opts) {
        const btn = optList.createEl("button", { cls: `cs-choice-opt ${opt.tone}` });
        btn.createSpan({ cls: "cs-choice-opt-ico", text: opt.ico });
        const bodyTxt = btn.createDiv({ cls: "cs-choice-opt-txt" });
        bodyTxt.createDiv({ cls: "cs-choice-opt-title", text: opt.title });
        bodyTxt.createDiv({ cls: "cs-choice-opt-desc", text: opt.desc });
        btn.createSpan({ cls: "cs-choice-opt-arrow", text: "›" });
        btn.onclick = runClose(opt.fn);
      }

      const foot = card.createDiv({ cls: "cs-choice-foot" });
      foot.createEl("button", { cls: "cs-btn", text: t.cancel }).onclick = () => this.closeActionDialog();
    } else {
      card.createDiv({ cls: "cs-choice-confirm-msg", text: t.dialogDeleteMsg });
      const foot = card.createDiv({ cls: "cs-choice-foot" });
      foot.createEl("button", { cls: "cs-btn", text: t.cancel }).onclick = () => this.closeActionDialog();
      foot.createEl("button", { cls: "cs-btn is-danger-solid", text: t.confirmDelete }).onclick = runClose(() =>
        this.deleteEvent(ev, "all")
      );
    }
  }

  showRescheduleDialog({ file, fm, title, oldStart, oldEndIncl, newStart, newEndExcl, newEndIncl, isResizeOnly, onCancel }) {
    this.closeContextMenu();
    this.closeActionDialog();
    const host = this.getDoc().body || this.containerEl;
    if (!host?.createDiv) return;
    const t = this.plugin.t();

    this._dialogOnCancel = typeof onCancel === "function" ? onCancel : null;

    const origNext = computeNextRepeatDate(oldStart, fm.repeat);
    const shiftedRepeat = isResizeOnly ? String(fm.repeat) : shiftRepeatRuleForNewDate(fm.repeat, oldStart, newStart);
    const seriesNext = computeNextRepeatDate(newStart, shiftedRepeat);

    const backdrop = host.createDiv({ cls: "cs-dialog-portal" });
    this._dialogPortalEl = backdrop;
    backdrop.onmousedown = (e) => {
      if (e.target === backdrop) this.closeActionDialog(true);
    };

    const card = backdrop.createDiv({ cls: "cs-choice-card" });

    const head = card.createDiv({ cls: "cs-choice-head" });
    head.createDiv({ cls: "cs-choice-badge is-accent", text: isResizeOnly ? "↔" : "📅" });
    const headTxt = head.createDiv({ cls: "cs-choice-head-txt" });
    headTxt.createDiv({ cls: "cs-choice-title", text: isResizeOnly ? t.dialogResizeRec : t.dialogRescheduleRec });
    const rangeLabel = isResizeOnly ? `${oldEndIncl} → ${newEndIncl}` : `${oldStart} → ${newStart}`;
    headTxt.createDiv({ cls: "cs-choice-sub", text: `${title} · ${rangeLabel}` });

    const runClose = (fn) => async () => { this.closeActionDialog(false); await fn(); };

    const optList = card.createDiv({ cls: "cs-choice-list" });
    const opts = isResizeOnly
      ? [
          {
            ico: "📌",
            title: t.resizeOnceTitle,
            desc: t.resizeOnceDesc(newEndIncl, origNext),
            tone: "is-accent",
            fn: () => this.commitRecurringDateChange(file, fm, oldStart, newStart, newEndExcl, newEndIncl, "this_only", true),
          },
          {
            ico: "↻",
            title: t.resizeSeriesTitle,
            desc: t.resizeSeriesDesc(newEndIncl),
            tone: "",
            fn: () => this.commitRecurringDateChange(file, fm, oldStart, newStart, newEndExcl, newEndIncl, "series", true),
          },
        ]
      : [
          {
            ico: "📌",
            title: t.moveOnceTitle,
            desc: t.moveOnceDesc(newStart, origNext),
            tone: "is-accent",
            fn: () => this.commitRecurringDateChange(file, fm, oldStart, newStart, newEndExcl, newEndIncl, "this_only", false),
          },
          {
            ico: "↻",
            title: t.moveSeriesTitle,
            desc: t.moveSeriesDesc(newStart, seriesNext),
            tone: "",
            fn: () => this.commitRecurringDateChange(file, fm, oldStart, newStart, newEndExcl, newEndIncl, "series", false),
          },
        ];

    for (const opt of opts) {
      const btn = optList.createEl("button", { cls: `cs-choice-opt ${opt.tone}` });
      btn.createSpan({ cls: "cs-choice-opt-ico", text: opt.ico });
      const bodyTxt = btn.createDiv({ cls: "cs-choice-opt-txt" });
      bodyTxt.createDiv({ cls: "cs-choice-opt-title", text: opt.title });
      bodyTxt.createDiv({ cls: "cs-choice-opt-desc", text: opt.desc });
      btn.createSpan({ cls: "cs-choice-opt-arrow", text: "›" });
      btn.onclick = runClose(opt.fn);
    }

    const foot = card.createDiv({ cls: "cs-choice-foot" });
    foot.createEl("button", { cls: "cs-btn", text: t.cancel }).onclick = () => this.closeActionDialog(true);
  }

  /* ========================== Quick-Add Modal ========================== */

  openQuickAdd(startIso, endInclIso) {
    const s = this.plugin.settings;
    const cats = this.plugin.getResolvedCategories();
    const jsd = parseIso(startIso).getDay();
    const dowObj = DOW_CODES.find((x) => x.js === jsd) || DOW_CODES[0];
    const defaultCat = cats.find((c) => c.key === s.activeFilter) || cats[0];
    this.selectedPath = null;
    this.closeContextMenu();
    this.quickAdd = {
      title: "",
      desc: "",
      mode: endInclIso && endInclIso > startIso ? "range" : "single",
      startIso,
      endInclIso: endInclIso && endInclIso >= startIso ? endInclIso : startIso,
      rangeStage: 0,
      miniYm: startIso.slice(0, 7),
      allDay: true,
      startTime: "09:00",
      endTime: "10:00",
      repeatMode: "",
      repeatDays: new Set([dowObj.code]),
      catKey: defaultCat.key,
      priority: 0,
      showCalPanel: true,
    };
    this.render();
  }

  renderQuickAddModal(root) {
    const qa = this.quickAdd;
    if (!qa) return;
    const t = this.plugin.t();
    const lang = this.plugin.getLang();
    const cats = this.plugin.getResolvedCategories();

    const backdrop = root.createDiv({ cls: "cs-qa-backdrop" });
    backdrop.onmousedown = (e) => {
      if (e.target === backdrop) { this.quickAdd = null; this.render(); }
    };

    const card = backdrop.createDiv({ cls: "cs-qa-card" });
    card.onkeydown = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); this.quickAdd = null; this.render(); }
    };

    const top = card.createDiv({ cls: "cs-qa-top" });
    const dateLabel =
      qa.mode === "range" && qa.endInclIso > qa.startIso
        ? `📅 ${this.fmtShortDate(qa.startIso)} – ${this.fmtShortDate(qa.endInclIso)}`
        : `📅 ${this.fmtShortDate(qa.startIso)}`;
    const datePill = top.createEl("button", { cls: "cs-qa-date-pill", text: dateLabel });
    datePill.onclick = () => { qa.showCalPanel = !qa.showCalPanel; this.render(); };

    const topRight = top.createDiv({ cls: "cs-qa-top-right" });
    const prioCycle = [0, 1, 3, 5];
    const prioClsMap = { 0: "", 1: "p-low", 3: "p-med", 5: "p-high" };
    const prioTipMap = { 0: t.prioNoneFull, 1: t.prioLowFull, 3: t.prioMedFull, 5: t.prioHighFull };
    const prioBtn = topRight.createEl("button", {
      cls: `cs-qa-prio ${prioClsMap[qa.priority] || ""}`,
      text: "⚑",
      attr: { title: prioTipMap[qa.priority] },
    });
    prioBtn.onclick = () => {
      qa.priority = prioCycle[(prioCycle.indexOf(qa.priority) + 1) % prioCycle.length];
      qa._skipFocus = true;
      this.render();
    };

    const catSel = topRight.createEl("select", { cls: "cs-select" });
    catSel.style.width = "auto"; catSel.style.height = "26px";
    for (const c of cats) {
      const o = catSel.createEl("option", { value: c.key, text: c.label });
      if (c.key === qa.catKey) o.selected = true;
    }
    catSel.onchange = () => { qa.catKey = catSel.value; };

    const titleIn = card.createEl("input", {
      cls: "cs-qa-title",
      attr: { type: "text", placeholder: t.qaPlaceholder, value: qa.title },
    });
    titleIn.oninput = () => { qa.title = titleIn.value; };
    setTimeout(() => {
      if (titleIn.isConnected && !qa._skipFocus) {
        titleIn.focus();
        titleIn.setSelectionRange(titleIn.value.length, titleIn.value.length);
      }
      qa._skipFocus = false;
    }, 10);

    const descIn = card.createEl("textarea", {
      cls: "cs-qa-desc",
      attr: { placeholder: t.qaDescPlaceholder },
    });
    descIn.value = qa.desc;
    descIn.oninput = () => { qa.desc = descIn.value; };

    if (qa.showCalPanel) {
      const tabs = card.createDiv({ cls: "cs-qa-tabs" });
      for (const [mKey, mLbl] of [["single", t.qaTabSingle], ["range", t.qaTabRange]]) {
        const tb = tabs.createEl("button", { cls: `cs-qa-tab${qa.mode === mKey ? " is-active" : ""}`, text: mLbl });
        tb.onclick = () => {
          qa.mode = mKey; qa.rangeStage = 0;
          if (mKey === "single") qa.endInclIso = qa.startIso;
          qa._skipFocus = true; this.render();
        };
      }

      const scRow = card.createDiv({ cls: "cs-qa-shortcuts" });
      const tToday = todayIso();
      const nextMoDate = (() => { const d = parseIso(tToday); return fmtIso(new Date(d.getFullYear(), d.getMonth() + 1, 1)); })();
      for (const [ico, lbl, target] of [["☀", t.today, tToday], ["🌅", t.tomorrow, addDays(tToday, 1)], ["📆", t.nextWeek, addDays(tToday, 7)], ["🌙", t.nextMonth, nextMoDate]]) {
        const sb = scRow.createEl("button", { cls: "cs-qa-sc-btn" });
        sb.createSpan({ cls: "cs-qa-sc-ico", text: ico });
        sb.createSpan({ text: lbl });
        sb.onclick = () => {
          qa.startIso = target;
          qa.endInclIso = qa.mode === "range" ? addDays(target, 2) : target;
          qa.miniYm = target.slice(0, 7); qa.rangeStage = 0; qa._skipFocus = true;
          this.render();
        };
      }

      const mini = card.createDiv({ cls: "cs-qa-mini" });
      const [my, mm] = qa.miniYm.split("-").map(Number);
      const mHd = mini.createDiv({ cls: "cs-qa-mini-hd" });
      mHd.createSpan({ cls: "cs-qa-mini-title", text: this.fmtYearMonth(my, mm) });
      const mNav = mHd.createDiv({ cls: "cs-qa-mini-nav" });
      mNav.createEl("button", { text: "‹" }).onclick = () => { qa.miniYm = fmtIso(new Date(my, mm - 2, 1)).slice(0, 7); qa._skipFocus = true; this.render(); };
      mNav.createEl("button", { text: "○" }).onclick = () => { qa.miniYm = tToday.slice(0, 7); qa._skipFocus = true; this.render(); };
      mNav.createEl("button", { text: "›" }).onclick = () => { qa.miniYm = fmtIso(new Date(my, mm, 1)).slice(0, 7); qa._skipFocus = true; this.render(); };

      const wds = mini.createDiv({ cls: "cs-qa-mini-wds" });
      (this.plugin.settings.startOnSunday ? t.miniWdSun : t.miniWdMon).forEach((w) => wds.createSpan({ text: w }));

      const mDays = mini.createDiv({ cls: "cs-qa-mini-days" });
      const firstOfM = new Date(my, mm - 1, 1);
      const lead = this.plugin.settings.startOnSunday ? firstOfM.getDay() : (firstOfM.getDay() + 6) % 7;
      const gStart = addDays(fmtIso(firstOfM), -lead);
      for (let i = 0; i < 42; i++) {
        const iso = addDays(gStart, i);
        const isPicked = iso === qa.startIso || (qa.mode === "range" && iso === qa.endInclIso);
        const isInRange = qa.mode === "range" && iso > qa.startIso && iso < qa.endInclIso;
        const db = mDays.createEl("button", {
          cls: ["cs-qa-mini-day", !iso.startsWith(qa.miniYm) ? "is-other" : "", iso === tToday ? "is-today" : "", isInRange ? "is-in-range" : "", isPicked ? "is-picked" : ""].filter(Boolean).join(" "),
          text: String(Number(iso.slice(8))),
        });
        db.onclick = () => {
          if (qa.mode === "single") { qa.startIso = iso; qa.endInclIso = iso; }
          else if (qa.rangeStage === 0) { qa.startIso = iso; qa.endInclIso = iso; qa.rangeStage = 1; }
          else {
            if (iso < qa.startIso) { qa.endInclIso = qa.startIso; qa.startIso = iso; }
            else qa.endInclIso = iso;
            qa.rangeStage = 0;
          }
          qa.miniYm = iso.slice(0, 7); qa._skipFocus = true; this.render();
        };
      }

      const rows = card.createDiv({ cls: "cs-qa-rows" });
      const timeRow = rows.createDiv({ cls: "cs-qa-row" });
      timeRow.createSpan({ text: `🕒 ${t.qaTime}` });
      const timeCtrl = timeRow.createDiv({ cls: "cs-qa-time-pair" });
      const allDayBtn = timeCtrl.createEl("button", { cls: `cs-btn${qa.allDay ? " is-active" : ""}`, text: qa.allDay ? t.qaAllDay : t.qaTimed });
      allDayBtn.onclick = () => { qa.allDay = !qa.allDay; qa._skipFocus = true; this.render(); };
      if (!qa.allDay) {
        const stIn = timeCtrl.createEl("input", { cls: "cs-input", attr: { type: "time", value: qa.startTime } });
        stIn.onchange = () => { qa.startTime = stIn.value; };
        timeCtrl.createSpan({ text: "-" });
        const etIn = timeCtrl.createEl("input", { cls: "cs-input", attr: { type: "time", value: qa.endTime } });
        etIn.onchange = () => { qa.endTime = etIn.value; };
      }

      const repRow = rows.createDiv({ cls: "cs-qa-row" });
      repRow.createSpan({ text: `↻ ${t.qaRepeat}` });
      const repSel = repRow.createEl("select", { cls: "cs-select" });
      const dDay = Number(qa.startIso.slice(8));
      const curLunar = solarToLunar(qa.startIso);
      const repChoices = [
        ["", t.qaNoRepeat],
        ["DAILY", t.qaDaily],
        ["WEEKLY", t.qaWeekly],
        ["MONTHLY", t.qaMonthly(dDay)],
        ["YEARLY", t.qaYearly(this.fmtShortDate(qa.startIso))],
        ["LUNAR_YEARLY", t.qaLunarYearly(curLunar?.label)],
        ["LUNAR_MONTHLY", t.qaLunarMonthly(curLunar?.dayLabel)],
      ];
      for (const [rv, rl] of repChoices) {
        const o = repSel.createEl("option", { value: rv, text: rl });
        if (rv === qa.repeatMode) o.selected = true;
      }
      repSel.onchange = () => { qa.repeatMode = repSel.value; qa._skipFocus = true; this.render(); };

      if (qa.repeatMode === "WEEKLY") {
        const dowRow = rows.createDiv({ cls: "cs-qa-row" });
        dowRow.createSpan({ text: t.qaRepeatDays });
        const dw = dowRow.createDiv({ cls: "cs-dow-bar" });
        for (const item of DOW_CODES) {
          const b = dw.createEl("button", { cls: `cs-dow-btn${qa.repeatDays.has(item.code) ? " is-on" : ""}`, text: lang === "zh" ? item.zh : item.en });
          b.onclick = () => {
            if (qa.repeatDays.has(item.code) && qa.repeatDays.size > 1) qa.repeatDays.delete(item.code);
            else qa.repeatDays.add(item.code);
            qa._skipFocus = true; this.render();
          };
        }
      }
    }

    const footer = card.createDiv({ cls: "cs-qa-footer" });
    const submitQa = async () => {
      const raw = qa.title.trim();
      if (!raw) { new Notice(t.needTitleNotice); titleIn.focus(); return; }
      const parsed = parseNaturalInput(raw, qa.startIso, cats);
      const payload = { ...qa, title: parsed.title };
      if (parsed.startIso && qa.mode === "single") { payload.startIso = parsed.startIso; payload.endInclIso = parsed.startIso; }
      if (parsed.startTime && qa.allDay) {
        payload.allDay = false; payload.startTime = parsed.startTime;
        const [hh, mi] = parsed.startTime.split(":").map(Number);
        payload.endTime = `${pad2(Math.min(23, hh + 1))}:${pad2(mi)}`;
      }
      if (parsed.priority && !qa.priority) payload.priority = parsed.priority;
      if (parsed.catKey) payload.catKey = parsed.catKey;
      if (parsed.repeatMode && !qa.repeatMode) {
        payload.repeatMode = parsed.repeatMode;
        if (parsed.repeatMode === "WEEKLY") {
          const dObj = DOW_CODES.find((x) => x.js === parseIso(payload.startIso).getDay());
          if (dObj) payload.repeatDays = new Set([dObj.code]);
        }
      }
      this.quickAdd = null;
      await this.createRichEvent(payload);
    };
    titleIn.onkeydown = async (e) => { if (e.key === "Enter") { e.preventDefault(); await submitQa(); } };

    footer.createEl("button", { cls: "cs-btn is-primary", text: t.confirm }).onclick = submitQa;
    footer.createEl("button", { cls: "cs-btn", text: t.cancel }).onclick = () => { this.quickAdd = null; this.render(); };
  }

  /* ========================== Monthly Review & Stats Modal ========================== */

  renderMonthlyStatsModal(root) {
    const t = this.plugin.t();
    const cats = this.plugin.getResolvedCategories().filter((c) => !c.isBirthday);
    const ym = this.anchorIso.slice(0, 7);
    const [yr, mo] = ym.split("-").map(Number);
    const mStart = `${ym}-01`;
    const mEnd = fmtIso(new Date(yr, mo, 0));
    const { events } = this.collectDataForRange(mStart, mEnd);
    const real = events.filter((e) => !e.cat.isBirthday);

    const doneList = real.filter((e) => e.done);
    const activeList = real.filter((e) => !e.done && !e.abandoned);
    const abanList = real.filter((e) => e.abandoned);
    const rate = real.length ? Math.round((doneList.length / Math.max(1, doneList.length + activeList.length)) * 100) : 0;

    const catMap = {};
    for (const c of cats) catMap[c.key] = 0;
    for (const e of doneList) if (catMap[e.cat.key] !== undefined) catMap[e.cat.key]++;
    const maxCat = Math.max(1, ...Object.values(catMap));

    const freq = new Map();
    for (const e of doneList) {
      const k = e.title.split(/\s+/)[0];
      freq.set(k, (freq.get(k) || 0) + 1);
    }
    const topHabits = [...freq.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8);

    const backdrop = root.createDiv({ cls: "cs-qa-backdrop" });
    backdrop.onmousedown = (e) => { if (e.target === backdrop) { this.statsModalOpen = false; this.render(); } };

    const card = backdrop.createDiv({ cls: "cs-stats-card" });
    const hd = card.createDiv({ cls: "cs-drawer-top" });
    hd.createSpan({ cls: "cs-stats-heading", text: `📊 ${t.statsTitle(this.fmtYearMonth(yr, mo))}` });
    hd.createEl("button", { cls: "cs-btn", text: "✕" }).onclick = () => { this.statsModalOpen = false; this.render(); };

    const kpis = card.createDiv({ cls: "cs-stats-kpis" });
    for (const [num, lbl, col] of [
      [String(doneList.length), t.statsDone, "#34d399"],
      [String(activeList.length), t.statsActive, "#60a5fa"],
      [String(abanList.length), t.statsAbandoned, "#94a3b8"],
      [`${rate}%`, t.statsRate, "#fbbf24"],
    ]) {
      const k = kpis.createDiv({ cls: "cs-kpi" });
      k.createDiv({ cls: "cs-kpi-num", text: num }).style.color = col;
      k.createDiv({ cls: "cs-kpi-lbl", text: lbl });
    }

    const bars = card.createDiv({ cls: "cs-stat-bars" });
    for (const c of cats) {
      const cnt = catMap[c.key] || 0;
      const row = bars.createDiv({ cls: "cs-sbar-row" });
      row.createSpan({ text: c.label });
      const tr = row.createDiv({ cls: "cs-sbar-track" });
      const fill = tr.createDiv({ cls: "cs-sbar-fill" });
      fill.style.width = `${Math.round((cnt / maxCat) * 100)}%`;
      fill.style.background = c.color;
      row.createSpan({ cls: "cs-sbar-cnt", text: t.statsItems(cnt) });
    }

    if (topHabits.length > 0) {
      card.createDiv({ cls: "cs-section-head", text: t.statsFrequent });
      const chips = card.createDiv({ cls: "cs-habit-chips" });
      for (const [k, n] of topHabits) {
        chips.createSpan({ cls: "cs-habit-chip", text: `${k} × ${n}` });
      }
    }

    const foot = card.createDiv({ cls: "cs-qa-footer" });
    if (this.plugin.settings.enableMonthlyJournal) {
      const writeBtn = foot.createEl("button", { cls: "cs-btn is-primary", text: t.statsWriteJournal });
      writeBtn.onclick = async () => {
        const jDir = normalizePath(this.plugin.settings.journalFolder || "Journals");
        await ensureFolder(this.app, jDir);
        const mPath = normalizePath(`${jDir}/${ym}.md`);
        let mf = this.app.vault.getAbstractFileByPath(mPath);
        if (!mf) mf = await this.app.vault.create(mPath, buildMonthHeader(ym, this.plugin.getLang()));
        const habitStr = topHabits.map(([k, n]) => `${k} ×${n}`).join(" · ") || "-";
        const catSummary = cats.map((c) => `${c.label} ${catMap[c.key] || 0}`).join(" · ");
        const summary = [
          "",
          `## ${t.statsTitle(this.fmtYearMonth(yr, mo))}`,
          `- ${t.statsDone}: **${doneList.length}** · ${t.statsActive}: ${activeList.length} · ${t.statsAbandoned}: ${abanList.length} (${rate}%)`,
          `- ${catSummary}`,
          `- ${t.statsFrequent}: ${habitStr}`,
          "",
        ].join("\n");
        await this.app.vault.process(mf, (c) => `${c.trimEnd()}\n${summary}`);
        new Notice(t.statsWrittenNotice(mPath));
        this.statsModalOpen = false;
        this.render();
      };
    }
    const closeBtn = foot.createEl("button", { cls: "cs-btn", text: t.close });
    if (!this.plugin.settings.enableMonthlyJournal) closeBtn.style.gridColumn = "1 / -1";
    closeBtn.onclick = () => { this.statsModalOpen = false; this.render(); };
  }

  /* ========================== Core Task Operations ========================== */

  async createRichEvent(qa) {
    const cats = this.plugin.getResolvedCategories();
    const cat = cats.find((c) => c.key === qa.catKey) || cats[0];
    await ensureFolder(this.app, cat.fullFolder);

    const base = `${qa.startIso} ${safeFileName(qa.title)}`;
    let path = normalizePath(`${cat.fullFolder}/${base}.md`);
    let idx = 2;
    while (this.app.vault.getAbstractFileByPath(path)) {
      path = normalizePath(`${cat.fullFolder}/${base}_${idx}.md`);
      idx++;
    }

    let repeatStr = "";
    const lInfo = solarToLunar(qa.startIso);
    if (qa.repeatMode === "DAILY") repeatStr = "FREQ=DAILY";
    else if (qa.repeatMode === "WEEKLY") repeatStr = `FREQ=WEEKLY;INTERVAL=1;BYDAY=${[...qa.repeatDays].join(",")}`;
    else if (qa.repeatMode === "MONTHLY") repeatStr = `FREQ=MONTHLY;BYMONTHDAY=${Number(qa.startIso.slice(8))}`;
    else if (qa.repeatMode === "YEARLY") repeatStr = "FREQ=YEARLY";
    else if (qa.repeatMode === "LUNAR_YEARLY" && lInfo) repeatStr = `LUNAR:FREQ=YEARLY;BYMONTH=${lInfo.lm};BYMONTHDAY=${lInfo.ld}`;
    else if (qa.repeatMode === "LUNAR_MONTHLY" && lInfo) repeatStr = `LUNAR:FREQ=MONTHLY;BYMONTHDAY=${lInfo.ld}`;

    const isYearlyBdayCard = cat.isBirthday && (qa.repeatMode === "YEARLY" || qa.repeatMode === "LUNAR_YEARLY");
    const lines = ["---"];
    if (isYearlyBdayCard) {
      const bTitle = qa.title.startsWith("🎂") ? qa.title : `🎂 ${qa.title}`;
      lines.push(`title: "${bTitle.replace(/"/g, "'")}"`, "type: rrule", `rrule: "${repeatStr}"`, `startDate: ${qa.startIso}`, "skipDates: []", "allDay: true", "---", "");
      if (qa.repeatMode === "LUNAR_YEARLY" && lInfo) lines.push(`- Lunar: ${lInfo.label}`);
      if (qa.desc && qa.desc.trim()) lines.push(qa.desc.trim(), "");
    } else {
      lines.push(`title: "${qa.title.replace(/"/g, "'")}"`, "type: single", `date: ${qa.startIso}`);
      if (qa.mode === "range" && qa.endInclIso && qa.endInclIso > qa.startIso) lines.push(`endDate: ${addDays(qa.endInclIso, 1)}`);
      lines.push("completed: false");
      if (qa.allDay) lines.push("allDay: true");
      else {
        lines.push("allDay: false", `startTime: ${qa.startTime || "09:00"}`);
        if (qa.endTime) lines.push(`endTime: ${qa.endTime}`);
      }
      if (repeatStr) lines.push(`repeat: "${repeatStr}"`);
      if (qa.priority) lines.push(`priority: ${qa.priority}`);
      lines.push("---", "");
      if (qa.desc && qa.desc.trim()) lines.push(qa.desc.trim(), "");
    }

    await this.app.vault.create(path, lines.join("\n"));
    this.plugin.scheduleJournalSync(qa.startIso);
    this.scheduleRender(60);
  }

  async toggleEventComplete(ev, explicitDoneDate = null) {
    const doneDate =
      explicitDoneDate && /^\d{4}-\d{2}-\d{2}$/.test(explicitDoneDate) ? explicitDoneDate : todayIso();
    const newVal = ev.done ? false : doneDate;
    const prevComp =
      typeof ev.fm?.completed === "string" && /^\d{4}-\d{2}-\d{2}/.test(ev.fm.completed)
        ? ev.fm.completed.slice(0, 10)
        : "";
    const syncedDates = new Set([ev.start]);
    if (prevComp) syncedDates.add(prevComp);
    if (newVal) syncedDates.add(newVal);

    await this.app.fileManager.processFrontMatter(ev.file, (fm) => {
      const curStart = fm.date ? String(fm.date).slice(0, 10) : ev.start;
      const curEndRaw = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
      const isLongTask = Boolean(curEndRaw && curEndRaw > curStart && diffDays(curStart, curEndRaw) > 1);

      fm.completed = newVal;
      delete fm.abandoned;

      if (newVal) {
        if (isLongTask) {
          if (!fm.plannedEndDate) fm.plannedEndDate = curEndRaw;
          if (doneDate < curStart) {
            if (!fm.plannedDate) fm.plannedDate = curStart;
            fm.date = doneDate;
            delete fm.endDate;
          } else if (doneDate === curStart) {
            delete fm.endDate;
          } else {
            fm.endDate = addDays(doneDate, 1);
          }
        }
      } else {
        delete fm.nextSpawned;
        if (fm.plannedDate) {
          fm.date = String(fm.plannedDate).slice(0, 10);
          syncedDates.add(fm.date);
          delete fm.plannedDate;
        }
        if (fm.plannedEndDate) {
          fm.endDate = String(fm.plannedEndDate).slice(0, 10);
          delete fm.plannedEndDate;
        }
      }
    });

    if (newVal) {
      await spawnNextRecurringCard(this.plugin, ev.file, { ...ev.fm, completed: newVal }, false);
    }
    for (const d of syncedDates) {
      if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) this.plugin.scheduleJournalSync(d);
    }
    this.scheduleRender(80);
  }

  async abandonEvent(ev, mode) {
    const file = ev.file;
    const t = this.plugin.t();
    if (mode === "restore") {
      await this.app.fileManager.processFrontMatter(file, (f) => {
        delete f.abandoned;
        if (f.completed === "abandoned") f.completed = false;
      });
      new Notice(t.restoredNotice(ev.title));
    } else if (mode === "skip_once") {
      await spawnNextRecurringCard(this.plugin, file, ev.fm, false);
      await this.app.fileManager.processFrontMatter(file, (f) => {
        f.abandoned = true;
        f.completed = false;
        f.nextSpawned = true;
        delete f.repeat;
      });
      new Notice(t.skippedNotice(ev.title));
    } else {
      await this.app.fileManager.processFrontMatter(file, (f) => {
        f.abandoned = true;
        f.completed = false;
        f.nextSpawned = true;
        delete f.repeat;
      });
      new Notice(ev.repeat ? t.terminatedNotice(ev.title) : t.abandonedNotice(ev.title));
    }
    this.plugin.scheduleJournalSync(ev.start);
    this.scheduleRender(80);
  }

  async deleteEvent(ev, mode) {
    const t = this.plugin.t();
    if (mode === "this_only" && ev.repeat) {
      await spawnNextRecurringCard(this.plugin, ev.file, ev.fm, true);
    }
    if (this.selectedPath === ev.path) this.selectedPath = null;
    await this.app.fileManager.trashFile(ev.file);
    this.plugin.scheduleJournalSync(ev.start);
    new Notice(mode === "this_only" ? t.deletedOnceNotice(ev.title) : t.deletedNotice(ev.title));
    this.scheduleRender(80);
  }

  async duplicateEvent(ev) {
    const raw = await this.app.vault.read(ev.file);
    const folder = ev.file.parent?.path || this.plugin.getResolvedCategories()[0].fullFolder;
    let n = 2;
    let newPath = normalizePath(`${folder}/${ev.file.basename}_copy.md`);
    while (this.app.vault.getAbstractFileByPath(newPath)) {
      newPath = normalizePath(`${folder}/${ev.file.basename}_copy${n}.md`);
      n++;
    }
    const clean = raw
      .replace(/^completed:.*$/m, "completed: false")
      .replace(/^abandoned:.*\r?\n/m, "")
      .replace(/^nextSpawned:.*\r?\n/m, "")
      .replace(/^plannedDate:.*\r?\n/m, "")
      .replace(/^plannedEndDate:.*\r?\n/m, "");
    await this.app.vault.create(newPath, clean);
    new Notice(this.plugin.t().duplicatedNotice(ev.title));
    this.scheduleRender(60);
  }

  async commitRecurringDateChange(file, fmSnapshot, oldStart, newStart, newEndExcl, newEndIncl, mode, isResizeOnly) {
    const t = this.plugin.t();
    if (mode === "this_only") {
      const origNext = computeNextRepeatDate(oldStart, fmSnapshot.repeat);
      await spawnNextRecurringCard(this.plugin, file, fmSnapshot, true, true);
      await this.app.fileManager.processFrontMatter(file, (f) => {
        f.date = newStart;
        if (newEndExcl && newEndExcl > newStart) f.endDate = newEndExcl;
        else delete f.endDate;
        delete f.repeat;
        delete f.plannedDate;
        delete f.plannedEndDate;
        f.nextSpawned = true;
      });
      new Notice(isResizeOnly ? t.resizedOnceNotice(newEndIncl, origNext) : t.movedOnceNotice(newStart, origNext));
    } else {
      const shiftedRepeat = isResizeOnly
        ? String(fmSnapshot.repeat || "")
        : shiftRepeatRuleForNewDate(fmSnapshot.repeat, oldStart, newStart);
      await this.app.fileManager.processFrontMatter(file, (f) => {
        f.date = newStart;
        if (newEndExcl && newEndExcl > newStart) f.endDate = newEndExcl;
        else delete f.endDate;
        if (shiftedRepeat) f.repeat = shiftedRepeat;
        delete f.nextSpawned;
        delete f.plannedDate;
        delete f.plannedEndDate;
      });
      new Notice(isResizeOnly ? t.resizedSeriesNotice(newEndIncl) : t.movedSeriesNotice(newStart));
    }
    this.plugin.scheduleJournalSync(oldStart);
    if (newStart !== oldStart) this.plugin.scheduleJournalSync(newStart);
    this.scheduleRender(80);
  }

  async applyEventDateChange(file, newStart, newEndExcl, onCancel = null) {
    if (!(file instanceof TFile)) return;
    const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
    if (!fm || !fm.date) return;
    const oldStart = String(fm.date).slice(0, 10);
    const oldEndRaw = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
    const oldEndExcl = oldEndRaw && oldEndRaw > oldStart ? oldEndRaw : "";
    const oldEndIncl = oldEndExcl ? addDays(oldEndExcl, -1) : oldStart;
    const normNewEndExcl = newEndExcl && newEndExcl > newStart ? newEndExcl : "";
    const newEndIncl = normNewEndExcl ? addDays(normNewEndExcl, -1) : newStart;

    if (newStart === oldStart && normNewEndExcl === oldEndExcl) {
      this.scheduleRender(40);
      return;
    }

    if (isActiveRecurringFm(fm)) {
      const title = fm.title ? String(fm.title) : file.basename;
      const isResizeOnly = newStart === oldStart && normNewEndExcl !== oldEndExcl;
      this.showRescheduleDialog({
        file,
        fm: { ...fm },
        title,
        oldStart,
        oldEndIncl,
        newStart,
        newEndExcl: normNewEndExcl,
        newEndIncl,
        isResizeOnly,
        onCancel: () => {
          if (typeof onCancel === "function") onCancel();
          this.scheduleRender(40);
        },
      });
      return;
    }

    await this.app.fileManager.processFrontMatter(file, (f) => {
      f.date = newStart;
      if (normNewEndExcl) f.endDate = normNewEndExcl;
      else delete f.endDate;
      delete f.plannedDate;
      delete f.plannedEndDate;
    });
    this.plugin.scheduleJournalSync(oldStart);
    if (newStart !== oldStart) this.plugin.scheduleJournalSync(newStart);
    this.scheduleRender(80);
  }

  async moveEventToDate(path, targetIso) {
    const file = this.app.vault.getAbstractFileByPath(path);
    if (!(file instanceof TFile)) return;
    const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
    if (!fm || !fm.date) return;
    const oldStart = String(fm.date).slice(0, 10);
    if (oldStart === targetIso) return;
    const delta = diffDays(oldStart, targetIso);
    const oldEnd = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
    const newEndExcl = oldEnd && oldEnd > oldStart ? addDays(oldEnd, delta) : "";
    await this.applyEventDateChange(file, targetIso, newEndExcl);
  }

  async resizeEventEnd(ev, newEndInclIso) {
    const newEndExcl = newEndInclIso > ev.start ? addDays(newEndInclIso, 1) : "";
    await this.applyEventDateChange(ev.file, ev.start, newEndExcl);
  }

  /* ========================== Minimalist Inspector Drawer ========================== */

  async renderInspectorDrawer(bodyEl, file) {
    const drawer = bodyEl.createDiv({ cls: "cs-drawer" });
    const fm = this.app.metadataCache.getFileCache(file)?.frontmatter || {};
    const rawContent = await this.app.vault.read(file);
    if (!drawer.isConnected) return;

    const t = this.plugin.t();
    const lang = this.plugin.getLang();
    const cats = this.plugin.getResolvedCategories();
    const bodyText = stripFrontmatter(rawContent);

    const isBdayRrule = fm.type === "rrule";
    const abandoned = isAbandonedVal(fm);
    const done = !abandoned && isCompletedVal(fm.completed);
    const curStart = fm.date ? String(fm.date).slice(0, 10) : (fm.startDate ? String(fm.startDate).slice(0, 10) : todayIso());
    const rawEnd = fm.endDate ? String(fm.endDate).slice(0, 10) : "";
    const curEndIncl = rawEnd && rawEnd > curStart ? addDays(rawEnd, -1) : curStart;
    const curCat = cats.find((c) => file.path.startsWith(`${c.fullFolder}/`)) || cats[0];
    const hasRepeat = Boolean(fm.repeat && !isBdayRrule);
    const evProxy = {
      file, path: file.path, title: String(fm.title || file.basename),
      start: curStart, endIncl: curEndIncl, done, abandoned,
      repeat: String(fm.repeat || ""), priority: Number(fm.priority || 0), fm,
    };

    const top = drawer.createDiv({ cls: "cs-drawer-top" });
    const pillCls = isBdayRrule ? "is-bday" : abandoned ? "is-abandoned" : done ? "is-done" : "is-active";
    const statusTxt = isBdayRrule
      ? `🎂 ${t.statusBday}`
      : abandoned
      ? `⊘ ${t.statusAbandoned}`
      : done
      ? `✓ ${t.statusDone}${typeof fm.completed === "string" ? ` · ${fm.completed.slice(5)}` : ""}${
          fm.plannedEndDate
            ? (lang === "zh"
                ? `（原计划至 ${addDays(String(fm.plannedEndDate).slice(0, 10), -1).slice(5)}）`
                : ` (planned ${addDays(String(fm.plannedEndDate).slice(0, 10), -1).slice(5)})`)
            : ""
        }`
      : hasRepeat
      ? `↻ ${t.statusRecurring}`
      : `○ ${t.statusActive}`;
    top.createSpan({ cls: `cs-status-pill ${pillCls}`, text: statusTxt });

    const topBtns = top.createDiv({ cls: "cs-drawer-iconbar" });
    const pomoMins = this.plugin.settings.pomodoroMinutes || 25;
    if (!isBdayRrule && !abandoned) {
      topBtns.createEl("button", { cls: "cs-icon-btn", text: "🍅", attr: { title: t.startFocus(pomoMins) } }).onclick =
        () => this.plugin.startPomodoro(file, evProxy.title, pomoMins);
    }
    if (!isBdayRrule) {
      topBtns.createEl("button", { cls: "cs-icon-btn", text: "📋", attr: { title: t.duplicateTask } }).onclick =
        () => this.duplicateEvent(evProxy);
    }
    topBtns.createEl("button", { cls: "cs-icon-btn", text: "📄", attr: { title: t.openNote } }).onclick = async () => {
      await this.app.workspace.getLeaf("tab").openFile(file);
    };
    topBtns.createEl("button", { cls: "cs-icon-btn", text: "✕", attr: { title: t.close } }).onclick = () => {
      this.selectedPath = null; this.render();
    };

    const titleRow = drawer.createDiv({ cls: "cs-drawer-title-row" });
    if (!isBdayRrule && !abandoned) {
      const chk = titleRow.createEl("input", { attr: { type: "checkbox" } });
      chk.checked = done;
      chk.onchange = async () => { await this.toggleEventComplete(evProxy); };
    }

    const titleInput = titleRow.createEl("input", {
      cls: "cs-drawer-title",
      attr: { type: "text", value: evProxy.title },
    });
    const saveTitle = async () => {
      const v = titleInput.value.trim();
      if (!v || v === String(fm.title || "")) return;
      await this.app.fileManager.processFrontMatter(file, (f) => { f.title = v; });
      this.plugin.scheduleJournalSync(curStart);
      this.scheduleRender(80);
    };
    titleInput.onblur = saveTitle;
    titleInput.onkeydown = (e) => { if (e.key === "Enter") titleInput.blur(); };

    const grid = drawer.createDiv({ cls: "cs-field-grid cs-field-card" });
    grid.createSpan({ text: t.fieldCategory });
    const catSel = grid.createEl("select", { cls: "cs-select" });
    for (const c of cats) {
      const opt = catSel.createEl("option", { value: c.key, text: c.label });
      if (c.key === curCat.key) opt.selected = true;
    }
    catSel.onchange = async () => {
      const targetCat = cats.find((c) => c.key === catSel.value);
      if (!targetCat || targetCat.key === curCat.key) return;
      await ensureFolder(this.app, targetCat.fullFolder);
      let newPath = normalizePath(`${targetCat.fullFolder}/${file.name}`);
      let idx = 2;
      while (this.app.vault.getAbstractFileByPath(newPath)) {
        newPath = normalizePath(`${targetCat.fullFolder}/${file.basename}_${idx}.md`);
        idx++;
      }
      await this.app.fileManager.renameFile(file, newPath);
      this.selectedPath = newPath;
      this.scheduleRender(80);
    };

    if (isBdayRrule) {
      const curRr = String(fm.rrule || "").toUpperCase();
      const isLunarBday = curRr.startsWith("LUNAR:");
      const curLp = parseLunarRule(curRr);
      const curSl = solarToLunar(curStart);

      grid.createSpan({ text: t.fieldCalendarType });
      const bCalSel = grid.createEl("select", { cls: "cs-select" });
      for (const [v, lbl] of [
        ["SOLAR", t.solarYearly(this.fmtShortDate(curStart))],
        ["LUNAR", isLunarBday && curLp?.lm ? t.qaLunarYearly(`${CN_LMONTH[curLp.lm]}月${CN_LDAY[curLp.ld]}`) : t.qaLunarYearly(curSl?.label)],
      ]) {
        const o = bCalSel.createEl("option", { value: v, text: lbl });
        if ((v === "LUNAR") === isLunarBday) o.selected = true;
      }
      bCalSel.onchange = async () => {
        if (bCalSel.value === "LUNAR") {
          const sl = solarToLunar(curStart);
          if (sl) await this.app.fileManager.processFrontMatter(file, (f) => { f.rrule = `LUNAR:FREQ=YEARLY;BYMONTH=${sl.lm};BYMONTHDAY=${sl.ld}`; });
        } else {
          await this.app.fileManager.processFrontMatter(file, (f) => { f.rrule = "FREQ=YEARLY"; });
        }
        this.scheduleRender(80);
      };

      if (isLunarBday && curLp?.lm && curLp?.ld) {
        grid.createSpan({ text: t.fieldLunarDate });
        const lPair = grid.createDiv({ cls: "cs-qa-time-pair" });
        const mSel = lPair.createEl("select", { cls: "cs-select" });
        for (let m = 1; m <= 12; m++) {
          const o = mSel.createEl("option", { value: String(m), text: `${CN_LMONTH[m]}月` });
          if (m === curLp.lm) o.selected = true;
        }
        const dSel = lPair.createEl("select", { cls: "cs-select" });
        for (let d = 1; d <= 30; d++) {
          const o = dSel.createEl("option", { value: String(d), text: CN_LDAY[d] });
          if (d === curLp.ld) o.selected = true;
        }
        const saveL = async () => {
          const nm = Number(mSel.value), nd = Number(dSel.value);
          const mapped = lunarToSolar(Number(todayIso().slice(0, 4)), nm, nd, false) || curStart;
          await this.app.fileManager.processFrontMatter(file, (f) => { f.rrule = `LUNAR:FREQ=YEARLY;BYMONTH=${nm};BYMONTHDAY=${nd}`; f.startDate = mapped; });
          this.scheduleRender(80);
        };
        mSel.onchange = saveL; dSel.onchange = saveL;
      }
    } else {
      grid.createSpan({ text: t.fieldPriority });
      const prioSel = grid.createEl("select", { cls: "cs-select" });
      const curP = Number(fm.priority || 0);
      for (const [pv, pl] of [[0, t.prioNoneFull], [1, t.prioLowFull], [3, t.prioMedFull], [5, t.prioHighFull]]) {
        const o = prioSel.createEl("option", { value: String(pv), text: pl });
        if (pv === curP) o.selected = true;
      }
      prioSel.onchange = async () => {
        const v = Number(prioSel.value);
        await this.app.fileManager.processFrontMatter(file, (f) => { if (v) f.priority = v; else delete f.priority; });
        this.scheduleRender(60);
      };

      grid.createSpan({ text: t.fieldStart });
      const startIn = grid.createEl("input", { cls: "cs-input", attr: { type: "date", value: curStart } });
      grid.createSpan({ text: t.fieldEnd });
      const endIn = grid.createEl("input", { cls: "cs-input", attr: { type: "date", value: curEndIncl } });
      const saveDates = async (changedField) => {
        const sVal = startIn.value;
        let eVal = endIn.value;
        if (!sVal) return;
        if (changedField === "start" && sVal !== curStart) {
          const spanDelta = diffDays(curStart, curEndIncl);
          eVal = spanDelta > 0 ? addDays(sVal, spanDelta) : sVal;
          endIn.value = eVal;
        } else if (!eVal || eVal < sVal) {
          eVal = sVal;
          endIn.value = sVal;
        }
        const newEndExcl = eVal > sVal ? addDays(eVal, 1) : "";
        await this.applyEventDateChange(file, sVal, newEndExcl, () => {
          startIn.value = curStart;
          endIn.value = curEndIncl;
        });
      };
      startIn.onchange = () => saveDates("start");
      endIn.onchange = () => saveDates("end");

      grid.createSpan({ text: t.fieldRepeat });
      const curRep = String(fm.repeat || "");
      const curRepUp = curRep.toUpperCase();
      const curL = solarToLunar(curStart);
      const lunarYVal = curL ? `LUNAR:FREQ=YEARLY;BYMONTH=${curL.lm};BYMONTHDAY=${curL.ld}` : "LUNAR:FREQ=YEARLY";
      const lunarMVal = curL ? `LUNAR:FREQ=MONTHLY;BYMONTHDAY=${curL.ld}` : "LUNAR:FREQ=MONTHLY";
      const repSel = grid.createEl("select", { cls: "cs-select" });
      const repOpts = [
        ["", t.qaNoRepeat],
        ["FREQ=DAILY", t.qaDaily],
        ["WEEKLY_CUSTOM", t.qaWeekly],
        [`FREQ=MONTHLY;BYMONTHDAY=${Number(curStart.slice(8))}`, t.qaMonthly(Number(curStart.slice(8)))],
        ["FREQ=YEARLY", t.qaYearly(this.fmtShortDate(curStart))],
        [lunarYVal, t.qaLunarYearly(curL?.label)],
        [lunarMVal, t.qaLunarMonthly(curL?.dayLabel)],
      ];
      let selVal = "";
      if (curRepUp.startsWith("LUNAR:") && curRepUp.includes("FREQ=YEARLY")) selVal = lunarYVal;
      else if (curRepUp.startsWith("LUNAR:") && curRepUp.includes("FREQ=MONTHLY")) selVal = lunarMVal;
      else if (curRepUp.includes("FREQ=DAILY")) selVal = "FREQ=DAILY";
      else if (curRepUp.includes("FREQ=WEEKLY")) selVal = "WEEKLY_CUSTOM";
      else if (curRepUp.includes("FREQ=MONTHLY")) selVal = repOpts[3][0];
      else if (curRepUp.includes("FREQ=YEARLY")) selVal = "FREQ=YEARLY";

      for (const [val, txt] of repOpts) {
        const o = repSel.createEl("option", { value: val, text: txt });
        if (val === selVal) o.selected = true;
      }

      const dowRowLabel = grid.createSpan({ text: selVal === "WEEKLY_CUSTOM" ? t.qaRepeatDays : "" });
      const dowWrap = grid.createDiv({ cls: "cs-dow-bar" });
      const initCodes = new Set();
      const bm = curRepUp.match(/BYDAY=([A-Z,]+)/);
      if (bm) bm[1].split(",").forEach((x) => initCodes.add(x));
      if (initCodes.size === 0) {
        const found = DOW_CODES.find((d) => d.js === parseIso(curStart).getDay());
        if (found) initCodes.add(found.code);
      }
      const renderDowBtns = () => {
        dowWrap.empty();
        if (repSel.value !== "WEEKLY_CUSTOM") { dowRowLabel.setText(""); return; }
        dowRowLabel.setText(t.qaRepeatDays);
        for (const item of DOW_CODES) {
          const b = dowWrap.createEl("button", { cls: `cs-dow-btn${initCodes.has(item.code) ? " is-on" : ""}`, text: lang === "zh" ? item.zh : item.en });
          b.onclick = async () => {
            if (initCodes.has(item.code) && initCodes.size > 1) initCodes.delete(item.code);
            else initCodes.add(item.code);
            await this.app.fileManager.processFrontMatter(file, (f) => { f.repeat = `FREQ=WEEKLY;INTERVAL=1;BYDAY=${[...initCodes].join(",")}`; });
            renderDowBtns(); this.scheduleRender(80);
          };
        }
      };
      renderDowBtns();

      repSel.onchange = async () => {
        await this.app.fileManager.processFrontMatter(file, (f) => {
          if (repSel.value === "WEEKLY_CUSTOM") f.repeat = `FREQ=WEEKLY;INTERVAL=1;BYDAY=${[...initCodes].join(",")}`;
          else if (repSel.value === "") delete f.repeat;
          else f.repeat = repSel.value;
        });
        renderDowBtns(); this.scheduleRender(80);
      };
    }

    // Subtasks & 1-click split
    const subHead = drawer.createDiv({ cls: "cs-section-head" });
    subHead.createSpan({ text: t.subtasksTitle });
    subHead.createEl("button", { cls: "cs-btn", text: t.splitSubtasksBtn }).onclick = async () => {
      await this.splitSubtasksToCards(file, curCat, curStart);
    };

    const lines = bodyText.split(/\r?\n/);
    const subList = drawer.createDiv({ cls: "cs-subtasks" });
    const noteLines = [];
    lines.forEach((line, lineIdx) => {
      const m = line.match(/^(\s*-\s+\[)([ xX])(\]\s+)(.+)$/);
      if (m) {
        const subDone = m[2].toLowerCase() === "x";
        const row = subList.createDiv({ cls: `cs-subtask-item${subDone ? " is-done" : ""}` });
        const cb = row.createEl("input", { attr: { type: "checkbox" } });
        cb.checked = subDone;
        cb.onchange = async () => {
          const fresh = await this.app.vault.read(file);
          const fmPart = extractFrontmatterBlock(fresh);
          const bLines = stripFrontmatter(fresh).split(/\r?\n/);
          if (bLines[lineIdx] !== undefined) {
            bLines[lineIdx] = bLines[lineIdx].replace(/^(\s*-\s+\[)[ xX](\])/, `$1${cb.checked ? "x" : " "}$2`);
            await this.app.vault.modify(file, fmPart + bLines.join("\n"));
            this.render();
          }
        };
        row.createSpan({ text: m[4] });
      } else noteLines.push(line);
    });

    const addSubWrap = drawer.createDiv({ cls: "cs-subtask-add" });
    const addSubIn = addSubWrap.createEl("input", { cls: "cs-input", attr: { type: "text", placeholder: t.addSubtaskPlaceholder } });
    const commitSub = async () => {
      const txt = addSubIn.value.trim();
      if (!txt) return;
      const fresh = await this.app.vault.read(file);
      await this.app.vault.modify(file, `${fresh.trimEnd()}\n- [ ] ${txt.replace(/\s(\d{4}-\d{2}-\d{2})$/, " 📅 $1")}\n`);
      addSubIn.value = ""; this.render();
    };
    addSubWrap.createEl("button", { cls: "cs-btn", text: t.addSubtaskBtn }).onclick = commitSub;
    addSubIn.onkeydown = (e) => { if (e.key === "Enter") commitSub(); };

    const noteHead = drawer.createDiv({ cls: "cs-section-head" });
    noteHead.createSpan({ text: t.notesTitle });
    const notesArea = drawer.createEl("textarea", { cls: "cs-notes", attr: { placeholder: t.notesPlaceholder } });
    notesArea.value = noteLines.join("\n").trim();
    notesArea.onblur = async () => {
      const fresh = await this.app.vault.read(file);
      const fmPart = extractFrontmatterBlock(fresh);
      const curTasks = stripFrontmatter(fresh).split(/\r?\n/).filter((l) => /^\s*-\s+\[[ xX]\]\s+/.test(l));
      const newNote = notesArea.value.trim();
      const rebuilt = [...curTasks, ...(curTasks.length && newNote ? [""] : []), ...(newNote ? [newNote] : [])].join("\n");
      await this.app.vault.modify(file, `${fmPart}${rebuilt}${rebuilt ? "\n" : ""}`);
    };

    // Clean symmetrical 2-button footer
    const isActiveRec = hasRepeat && !abandoned && !done;
    const footer = drawer.createDiv({ cls: "cs-drawer-footer" });

    if (isBdayRrule) {
      footer.createEl("button", { cls: "cs-footer-btn is-danger is-full", text: `🗑 ${t.deleteBday}` }).onclick =
        () => this.showActionDialog("delete", evProxy);
    } else if (abandoned) {
      footer.createEl("button", { cls: "cs-footer-btn is-primary", text: `↩ ${t.restoreTask}` }).onclick =
        () => this.abandonEvent(evProxy, "restore");
      footer.createEl("button", { cls: "cs-footer-btn is-danger", text: `🗑 ${t.delete}` }).onclick =
        () => this.showActionDialog("delete", evProxy);
    } else {
      footer.createEl("button", {
        cls: "cs-footer-btn is-warn",
        text: isActiveRec ? `⊘ ${t.abandonEllipsis}` : `⊘ ${t.abandon}`,
      }).onclick = () => {
        if (isActiveRec) this.showActionDialog("abandon", evProxy);
        else this.abandonEvent(evProxy, "terminate");
      };

      footer.createEl("button", {
        cls: "cs-footer-btn is-danger",
        text: isActiveRec ? `🗑 ${t.deleteEllipsis}` : `🗑 ${t.delete}`,
      }).onclick = () => this.showActionDialog("delete", evProxy);
    }
  }

  async splitSubtasksToCards(file, cat, parentStartIso) {
    const t = this.plugin.t();
    const raw = await this.app.vault.read(file);
    const fmPart = extractFrontmatterBlock(raw);
    const lines = stripFrontmatter(raw).split(/\r?\n/);
    const outLines = [];
    const today = todayIso();
    const defaultDate = parentStartIso >= today ? parentStartIso : today;
    let created = 0;

    await ensureFolder(this.app, cat.fullFolder);

    for (const line of lines) {
      const m = line.match(/^(\s*-\s+\[\s\]\s+)(.+)$/);
      if (!m || m[2].includes("[[")) { outLines.push(line); continue; }
      const dm = m[2].match(/(?:📅\s*)?(\d{4}-\d{2}-\d{2})/);
      const subDate = dm ? dm[1] : defaultDate;
      const cleanTitle = m[2].replace(/📅\s*\d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2}/g, "").trim();
      if (!cleanTitle) { outLines.push(line); continue; }

      let base = `${subDate} ${safeFileName(cleanTitle)}`;
      let path = normalizePath(`${cat.fullFolder}/${base}.md`);
      let n = 2;
      while (this.app.vault.getAbstractFileByPath(path)) {
        base = `${subDate} ${safeFileName(cleanTitle)}_${n}`;
        path = normalizePath(`${cat.fullFolder}/${base}.md`);
        n++;
      }

      const card = [
        "---",
        `title: "${cleanTitle.replace(/"/g, "'")}"`,
        "type: single",
        `date: ${subDate}`,
        "completed: false",
        "allDay: true",
        `parent: "[[${file.basename}]]"`,
        "---",
        "",
        `${t.parentLabel}: [[${file.basename}]]`,
        "",
      ].join("\n");
      await this.app.vault.create(path, card);
      outLines.push(`${m[1]}[[${base}|${cleanTitle}]]`);
      this.plugin.scheduleJournalSync(subDate);
      created++;
    }

    if (created > 0) {
      await this.app.vault.modify(file, fmPart + outLines.join("\n"));
      new Notice(t.splitCreatedNotice(created));
      this.scheduleRender(80);
    } else {
      new Notice(t.splitNoneNotice);
    }
  }
}

/* ========================== Obsidian Settings Tab ========================== */

class ChronoStreamSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    const s = this.plugin.settings;
    const t = this.plugin.t();

    new Setting(containerEl).setName(t.setGeneralHeading).setHeading();

    new Setting(containerEl)
      .setName(t.setLanguageName)
      .setDesc(t.setLanguageDesc)
      .addDropdown((dd) =>
        dd
          .addOption("auto", t.setLangAuto)
          .addOption("en", "English")
          .addOption("zh", "简体中文")
          .setValue(s.language || "auto")
          .onChange(async (val) => {
            s.language = val;
            await this.plugin.saveSettings();
            this.plugin.refreshAllViews(0);
            this.display();
          })
      );

    new Setting(containerEl)
      .setName(t.setCalFolderName)
      .setDesc(t.setCalFolderDesc)
      .addText((tx) =>
        tx.setPlaceholder("Calendar").setValue(s.calendarFolder).onChange(async (val) => {
          s.calendarFolder = val.trim() || "Calendar";
          await this.plugin.saveSettings();
          this.plugin.refreshAllViews(100);
        })
      );

    new Setting(containerEl)
      .setName(t.setHolidayFolderName)
      .setDesc(t.setHolidayFolderDesc)
      .addText((tx) =>
        tx.setPlaceholder("Holidays").setValue(s.holidaysSubfolder).onChange(async (val) => {
          s.holidaysSubfolder = val.trim();
          await this.plugin.saveSettings();
          this.plugin.refreshAllViews(100);
        })
      );

    new Setting(containerEl)
      .setName(t.setWeekStartName)
      .setDesc(t.setWeekStartDesc)
      .addToggle((tg) =>
        tg.setValue(Boolean(s.startOnSunday)).onChange(async (val) => {
          s.startOnSunday = val;
          await this.plugin.saveSettings();
          this.plugin.refreshAllViews(0);
        })
      );

    new Setting(containerEl)
      .setName(t.setLunarName)
      .setDesc(t.setLunarDesc)
      .addToggle((tg) =>
        tg.setValue(this.plugin.isLunarShown()).onChange(async (val) => {
          s.showLunarDay = val;
          await this.plugin.saveSettings();
          this.plugin.refreshAllViews(0);
        })
      );

    new Setting(containerEl)
      .setName(t.setBdayDaysName)
      .setDesc(t.setBdayDaysDesc)
      .addText((tx) =>
        tx.setValue(String(s.birthdayReminderDays ?? 7)).onChange(async (val) => {
          const n = Math.max(0, Math.min(30, parseInt(val, 10) || 0));
          s.birthdayReminderDays = n;
          await this.plugin.saveSettings();
          this.plugin.refreshAllViews(0);
        })
      );

    new Setting(containerEl).setName(t.setCategoriesHeading).setDesc(t.setCategoriesDesc).setHeading();

    const lang = this.plugin.getLang();
    s.categories.forEach((cat) => {
      const nameField = lang === "zh" ? "nameZh" : "nameEn";
      new Setting(containerEl)
        .setName(cat[nameField] || cat.nameEn || cat.key)
        .addText((tx) =>
          tx.setPlaceholder(t.setCatNamePh).setValue(cat[nameField] || "").onChange(async (val) => {
            cat[nameField] = val.trim() || cat.key;
            await this.plugin.saveSettings();
            this.plugin.refreshAllViews(100);
          })
        )
        .addText((tx) =>
          tx.setPlaceholder(t.setCatFolderPh).setValue(cat.folder || "").onChange(async (val) => {
            cat.folder = val.trim() || cat.key;
            await this.plugin.saveSettings();
            this.plugin.refreshAllViews(100);
          })
        )
        .addColorPicker((cp) =>
          cp.setValue(cat.color || "#4477ee").onChange(async (val) => {
            cat.color = val;
            await this.plugin.saveSettings();
            this.plugin.refreshAllViews(60);
          })
        );
    });

    new Setting(containerEl).addButton((btn) =>
      btn.setButtonText(t.setResetCats).onClick(async () => {
        s.categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
        await this.plugin.saveSettings();
        this.plugin.refreshAllViews(0);
        this.display();
      })
    );

    new Setting(containerEl).setName(t.setBacklogHeading).setHeading();

    new Setting(containerEl)
      .setName(t.setBacklogFileName)
      .setDesc(t.setBacklogFileDesc)
      .addText((tx) =>
        tx.setPlaceholder("Tasks.md").setValue(s.backlogFile).onChange(async (val) => {
          s.backlogFile = val.trim() || "Tasks.md";
          await this.plugin.saveSettings();
          this.plugin.refreshAllViews(100);
        })
      );

    new Setting(containerEl)
      .setName(t.setEnableJournalName)
      .setDesc(t.setEnableJournalDesc)
      .addToggle((tg) =>
        tg.setValue(Boolean(s.enableMonthlyJournal)).onChange(async (val) => {
          s.enableMonthlyJournal = val;
          await this.plugin.saveSettings();
          this.plugin.refreshAllViews(0);
        })
      );

    new Setting(containerEl)
      .setName(t.setJournalFolderName)
      .setDesc(t.setJournalFolderDesc)
      .addText((tx) =>
        tx.setPlaceholder("Journals").setValue(s.journalFolder).onChange(async (val) => {
          s.journalFolder = val.trim() || "Journals";
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl).setName(t.setFocusHeading).setHeading();

    new Setting(containerEl)
      .setName(t.setPomoMinsName)
      .setDesc(t.setPomoMinsDesc)
      .addText((tx) =>
        tx.setValue(String(s.pomodoroMinutes || 25)).onChange(async (val) => {
          const n = Math.max(5, Math.min(90, parseInt(val, 10) || 25));
          s.pomodoroMinutes = n;
          await this.plugin.saveSettings();
        })
      );

    new Setting(containerEl)
      .setName(t.setChimeName)
      .setDesc(t.setChimeDesc)
      .addToggle((tg) =>
        tg.setValue(s.enableChime !== false).onChange(async (val) => {
          s.enableChime = val;
          await this.plugin.saveSettings();
        })
      );
  }
}

/* ========================== Main Plugin Class ========================== */

class ChronoStreamPlugin extends Plugin {
  async onload() {
    await this.loadSettings();
    this._journalTimers = new Map();
    this.pomo = null;

    this.registerView(VIEW_TYPE_CHRONOSTREAM, (leaf) => new ChronoStreamView(leaf, this));
    this.addSettingTab(new ChronoStreamSettingTab(this.app, this));

    this.addRibbonIcon("calendar-days", this.t().openCalendar, () => this.activateView());

    this.addCommand({
      id: "open-calendar",
      name: this.t().openCalendar,
      callback: () => this.activateView(),
    });

    this.addCommand({
      id: "quick-add-task",
      name: this.t().quickAddCmd,
      callback: async () => {
        await this.activateView();
        const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_CHRONOSTREAM)[0];
        if (leaf?.view instanceof ChronoStreamView) leaf.view.openQuickAdd(todayIso(), todayIso());
      },
    });

    this.addCommand({
      id: "sync-today-journal",
      name: this.t().syncJournalCmd,
      callback: async () => {
        if (!this.settings.enableMonthlyJournal) {
          new Notice(this.t().journalDisabledNotice);
          return;
        }
        await syncDateToMinimalJournal(this, todayIso(), true);
        new Notice(this.t().journalSyncedNotice);
      },
    });

    // Register a managed 1-second tick for Pomodoro timer (automatically cleaned up on unload)
    this.registerInterval(
      window.setInterval(() => {
        if (!this.pomo || this.pomo.paused) return;
        this.pomo.remainingSec--;
        if (this.pomo.remainingSec <= 0) {
          this.finishPomodoro(false);
        } else {
          const mins = Math.floor(this.pomo.remainingSec / 60);
          const secs = this.pomo.remainingSec % 60;
          for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_CHRONOSTREAM)) {
            const span = leaf.view.containerEl?.querySelector(".cs-pomo-pill span");
            if (span) span.setText(`🍅 ${pad2(mins)}:${pad2(secs)} ${this.pomo.title.slice(0, 8)}`);
          }
        }
      }, 1000)
    );

    const refreshViews = () => this.refreshAllViews();

    this.registerEvent(
      this.app.metadataCache.on("changed", (file) => {
        if (!file) return;
        const poolPath = normalizePath(this.settings.backlogFile || "Tasks.md");
        if (file.path === poolPath) { refreshViews(); return; }
        const calRoot = this.getCalRoot();
        if (!file.path.startsWith(`${calRoot}/`)) return;
        refreshViews();
        const holFolder = this.getHolidayFolder();
        const bdayFolders = this.getResolvedCategories().filter((c) => c.isBirthday).map((c) => c.fullFolder);
        if ((holFolder && file.path.startsWith(`${holFolder}/`)) || bdayFolders.some((bf) => file.path.startsWith(`${bf}/`))) return;
        const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
        if (fm?.date) this.scheduleJournalSync(String(fm.date).slice(0, 10));
        if (typeof fm?.completed === "string" && /^\d{4}-\d{2}-\d{2}/.test(fm.completed)) {
          this.scheduleJournalSync(fm.completed.slice(0, 10));
        }
      })
    );

    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (!file || !file.path.startsWith(`${this.getCalRoot()}/`)) return;
        refreshViews();
        const m = file.name.match(/^(\d{4}-\d{2}-\d{2})/);
        if (m) this.scheduleJournalSync(m[1]);
      })
    );

    this.registerEvent(
      this.app.vault.on("rename", (file) => {
        if (file && file.path.startsWith(`${this.getCalRoot()}/`)) refreshViews();
      })
    );

    this.app.workspace.onLayoutReady(() => {
      if (this.settings.enableMonthlyJournal) {
        syncDateToMinimalJournal(this, todayIso(), true).catch(() => {});
      }
      refreshViews();
      if (Number(this.settings.birthdayReminderDays || 0) > 0) {
        this.notifyTodayTomorrowBirthdays();
      }
    });
  }

  notifyTodayTomorrowBirthdays() {
    const today = todayIso();
    const tomorrow = addDays(today, 1);
    const ySet = new Set([Number(today.slice(0, 4)), Number(tomorrow.slice(0, 4))]);
    const bdayFolders = this.getResolvedCategories().filter((c) => c.isBirthday).map((c) => c.fullFolder);
    const t = this.t();
    const urgent = [];
    for (const file of this.app.vault.getMarkdownFiles()) {
      if (!bdayFolders.some((bf) => file.path.startsWith(`${bf}/`))) continue;
      const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;
      if (!fm) continue;
      const title = String(fm.title || file.basename).replace(/^🎂\s*/, "");
      if (fm.type === "rrule") {
        const rrUp = String(fm.rrule || "").toUpperCase();
        if (rrUp.startsWith("LUNAR:") && rrUp.includes("FREQ=YEARLY")) {
          const lp = parseLunarRule(rrUp);
          if (lp && lp.lm && lp.ld) {
            const curY = Number(today.slice(0, 4));
            for (let ly = curY - 1; ly <= curY + 1; ly++) {
              const occ = lunarToSolar(ly, lp.lm, lp.ld, false);
              if (occ === today) urgent.push(`${t.bdayToday} ${title}`);
              else if (occ === tomorrow) urgent.push(`${t.bdayTomorrow}: ${title}`);
            }
          }
        } else if (rrUp.includes("FREQ=YEARLY")) {
          const sd = fm.startDate ? String(fm.startDate).slice(0, 10) : "";
          if (sd.length === 10) {
            for (const yr of ySet) {
              const occ = `${yr}-${sd.slice(5)}`;
              if (occ === today) urgent.push(`${t.bdayToday} ${title}`);
              else if (occ === tomorrow) urgent.push(`${t.bdayTomorrow}: ${title}`);
            }
          }
        }
      } else if (fm.date) {
        const dStr = String(fm.date).slice(0, 10);
        if (dStr === today) urgent.push(`${t.bdayToday} ${title}`);
        else if (dStr === tomorrow) urgent.push(`${t.bdayTomorrow}: ${title}`);
      }
    }
    if (urgent.length > 0) new Notice(`🎂 ${t.bdayBannerPrefix}\n${urgent.join("\n")}`, 12000);
  }

  onunload() {
    for (const timer of this._journalTimers.values()) clearTimeout(timer);
    this._journalTimers.clear();
  }

  async loadSettings() {
    const saved = await this.loadData();
    this.settings = Object.assign({}, DEFAULT_SETTINGS, saved || {});
    if (!Array.isArray(this.settings.categories) || this.settings.categories.length === 0) {
      this.settings.categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
    }
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  getLang() {
    if (this.settings.language === "zh" || this.settings.language === "en") return this.settings.language;
    try {
      const obsLang = window.localStorage?.getItem("language") || navigator?.language || "en";
      return String(obsLang).toLowerCase().startsWith("zh") ? "zh" : "en";
    } catch (_e) {
      return "en";
    }
  }

  t() {
    return STRINGS[this.getLang()] || STRINGS.en;
  }

  isLunarShown() {
    if (typeof this.settings.showLunarDay === "boolean") return this.settings.showLunarDay;
    return this.getLang() === "zh";
  }

  getCalRoot() {
    return normalizePath(this.settings.calendarFolder || "Calendar");
  }

  getHolidayFolder() {
    const sub = String(this.settings.holidaysSubfolder || "").trim();
    return sub ? normalizePath(`${this.getCalRoot()}/${sub}`) : "";
  }

  getResolvedCategories() {
    const calRoot = this.getCalRoot();
    const lang = this.getLang();
    return (this.settings.categories || DEFAULT_CATEGORIES).map((c) => ({
      ...c,
      label: (lang === "zh" ? c.nameZh : c.nameEn) || c.nameEn || c.nameZh || c.key,
      fullFolder: normalizePath(`${calRoot}/${c.folder || c.key}`),
    }));
  }

  refreshAllViews(delay = 80) {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_CHRONOSTREAM)) {
      if (leaf.view instanceof ChronoStreamView) leaf.view.scheduleRender(delay);
    }
  }

  startPomodoro(file, title, minutes = 25) {
    this.pomo = {
      file,
      title: title || "Focus",
      totalSec: minutes * 60,
      remainingSec: minutes * 60,
      paused: false,
    };
    new Notice(this.t().pomoStarted(minutes, this.pomo.title));
    this.refreshAllViews(0);
  }

  togglePausePomodoro() {
    if (!this.pomo) return;
    this.pomo.paused = !this.pomo.paused;
    this.refreshAllViews(0);
  }

  async finishPomodoro(_early = false) {
    if (!this.pomo) return;
    const p = this.pomo;
    this.pomo = null;
    if (this.settings.enableChime !== false) playSoftChime(window);

    const spentMin = Math.max(1, Math.round((p.totalSec - p.remainingSec) / 60));
    const now = new Date();
    const stamp = `${todayIso()} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    if (p.file instanceof TFile && this.app.vault.getAbstractFileByPath(p.file.path)) {
      await this.app.vault.process(p.file, (c) => `${c.trimEnd()}\n${this.t().pomoLogLine(spentMin, stamp)}\n`);
    }
    new Notice(this.t().pomoFinished(spentMin, p.title), 8000);
    this.refreshAllViews(0);
  }

  cancelPomodoro() {
    this.pomo = null;
    this.refreshAllViews(0);
  }

  scheduleJournalSync(isoDate) {
    if (!this.settings.enableMonthlyJournal) return;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return;
    if (isoDate > todayIso()) return;
    if (this._journalTimers.has(isoDate)) clearTimeout(this._journalTimers.get(isoDate));
    this._journalTimers.set(
      isoDate,
      setTimeout(async () => {
        this._journalTimers.delete(isoDate);
        try { await syncDateToMinimalJournal(this, isoDate, false); }
        catch (err) { console.error("[ChronoStream] Journal sync error:", err); }
      }, 800)
    );
  }

  async activateView() {
    const { workspace } = this.app;
    let leaf = workspace.getLeavesOfType(VIEW_TYPE_CHRONOSTREAM)[0];
    if (!leaf) {
      leaf = workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE_CHRONOSTREAM, active: true });
    }
    workspace.revealLeaf(leaf);
  }
}

module.exports = ChronoStreamPlugin;
