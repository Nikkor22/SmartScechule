const STORAGE_KEY = "smart-schedule:v1";

const STATUS = {
  todo: { label: "План", dot: "○" },
  inProgress: { label: "В работе", dot: "◐" },
  blocked: { label: "На стопе", dot: "◇" },
  done: { label: "Готово", dot: "●" },
};

const VIEW_META = {
  today: ["Сегодня", "Дневной канбан, ближайшие цели и быстрый помодоро."],
  week: ["Неделя", "Сетка понедельник-воскресенье с делами по дням."],
  month: ["Месяц", "Общий календарь: количество дел по дням и раскрытие дня."],
  goals: ["Цели", "Все дела как цели: стратегия, сроки, KPI, обоснование и подзадачи."],
  pomodoro: ["Помодоро", "Фокус-сессии 25/5/15 с уведомлениями и звуком."],
  recurring: ["Регулярные", "Отдельный режим добавления и редактирования повторяющихся дел."],
  settings: ["Настройки", "Локальное хранение, экспорт данных и локальный AI API key."],
};

const AI_PROVIDER_PRESETS = {
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    model: "deepseek/deepseek-v4-flash",
  },
  deepseek: {
    label: "DeepSeek напрямую",
    baseUrl: "https://api.deepseek.com",
    model: "deepseek-v4-flash",
  },
};

const WEEKDAY_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const MONTHS = [
  "январь",
  "февраль",
  "март",
  "апрель",
  "май",
  "июнь",
  "июль",
  "август",
  "сентябрь",
  "октябрь",
  "ноябрь",
  "декабрь",
];

let state = loadState();
let dragTaskId = null;
let timerInterval = null;

const els = {
  viewContainer: document.querySelector("#viewContainer"),
  viewTitle: document.querySelector("#viewTitle"),
  viewCaption: document.querySelector("#viewCaption"),
  searchInput: document.querySelector("#searchInput"),
  modalRoot: document.querySelector("#modalRoot"),
  toastRoot: document.querySelector("#toastRoot"),
  successPercent: document.querySelector("#successPercent"),
  successFill: document.querySelector("#successFill"),
  successMeta: document.querySelector("#successMeta"),
  sidebarFocus: document.querySelector("#sidebarFocus"),
  sidebarDoneText: document.querySelector("#sidebarDoneText"),
  sidebarDoneBar: document.querySelector("#sidebarDoneBar"),
};

init();

function init() {
  normalizeState();
  materializeRecurringRange(startOfWeek(new Date()), addDays(startOfWeek(new Date()), 41));
  bindEvents();
  resetTimerRemainingIfNeeded();
  render();
  timerInterval = window.setInterval(tickTimer, 1000);
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (error) {
    console.warn("Не удалось прочитать локальные данные", error);
  }

  const today = toISODate(new Date());
  return {
    tasks: [],
    recurring: [],
    ui: {
      activeView: "today",
      search: "",
      weekStart: toISODate(startOfWeek(new Date())),
      monthCursor: today.slice(0, 7),
      selectedDate: today,
      goalFilter: "all",
    },
    settings: {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      sessionsBeforeLongBreak: 4,
      notifications: false,
      aiProvider: "openrouter",
      deepseekEnabled: false,
      deepseekApiKey: "",
      deepseekBaseUrl: AI_PROVIDER_PRESETS.openrouter.baseUrl,
      deepseekModel: AI_PROVIDER_PRESETS.openrouter.model,
    },
    timer: {
      mode: "focus",
      running: false,
      remaining: 25 * 60,
      cycle: 0,
      taskId: null,
      lastTick: null,
    },
  };
}

function normalizeState() {
  state.tasks = Array.isArray(state.tasks) ? state.tasks : [];
  state.recurring = Array.isArray(state.recurring) ? state.recurring : [];
  const rawSettings = state.settings || {};
  state.settings = {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsBeforeLongBreak: 4,
    notifications: false,
    aiProvider: "openrouter",
    deepseekEnabled: false,
    deepseekApiKey: "",
    deepseekBaseUrl: AI_PROVIDER_PRESETS.openrouter.baseUrl,
    deepseekModel: AI_PROVIDER_PRESETS.openrouter.model,
    ...rawSettings,
  };
  if (!rawSettings.aiProvider && !rawSettings.deepseekApiKey) {
    state.settings.aiProvider = "openrouter";
    state.settings.deepseekBaseUrl = AI_PROVIDER_PRESETS.openrouter.baseUrl;
    state.settings.deepseekModel = AI_PROVIDER_PRESETS.openrouter.model;
  }
  state.ui = {
    activeView: "today",
    search: "",
    weekStart: toISODate(startOfWeek(new Date())),
    monthCursor: toISODate(new Date()).slice(0, 7),
    selectedDate: toISODate(new Date()),
    goalFilter: "all",
    ...(state.ui || {}),
  };
  state.timer = {
    mode: "focus",
    running: false,
    remaining: state.settings.focusMinutes * 60,
    cycle: 0,
    taskId: null,
    lastTick: null,
    ...(state.timer || {}),
  };
  state.tasks = state.tasks.map((task) => normalizeTask(task));
  state.recurring = state.recurring.map((rule) => normalizeRecurring(rule));
  saveState();
}

function normalizeTask(task) {
  return {
    id: task.id || makeId(),
    title: task.title || "Новое дело",
    description: task.description || "",
    date: task.date || "",
    startTime: task.startTime || "",
    endTime: task.endTime || "",
    deadline: task.deadline || "",
    status: STATUS[task.status] ? task.status : "todo",
    category: task.category || "",
    strategy: task.strategy || "",
    plan: task.plan || "",
    kpi: task.kpi || "",
    justification: task.justification || "",
    priorityMethod: task.priorityMethod === "RICE" ? "RICE" : "ICE",
    priority: {
      impact: Number(task.priority?.impact || 5),
      confidence: Number(task.priority?.confidence || 5),
      ease: Number(task.priority?.ease || 5),
      reach: Number(task.priority?.reach || 5),
      effort: Number(task.priority?.effort || 5),
    },
    subtasks: Array.isArray(task.subtasks)
      ? task.subtasks.map((subtask) => ({
          id: subtask.id || makeId(),
          title: subtask.title || "Подзадача",
          done: Boolean(subtask.done),
        }))
      : [],
    recurrenceId: task.recurrenceId || "",
    createdAt: task.createdAt || new Date().toISOString(),
    updatedAt: task.updatedAt || new Date().toISOString(),
  };
}

function normalizeRecurring(rule) {
  return {
    id: rule.id || makeId(),
    title: rule.title || "Регулярное дело",
    description: rule.description || "",
    category: rule.category || "",
    frequency: rule.frequency || "weekly",
    weekdays: Array.isArray(rule.weekdays) && rule.weekdays.length ? rule.weekdays : [weekdayIndex(new Date())],
    monthDay: Number(rule.monthDay || new Date().getDate()),
    startTime: rule.startTime || "",
    endTime: rule.endTime || "",
    active: rule.active !== false,
    strategy: rule.strategy || "",
    plan: rule.plan || "",
    kpi: rule.kpi || "",
    justification: rule.justification || "",
    priorityMethod: rule.priorityMethod === "RICE" ? "RICE" : "ICE",
    priority: {
      impact: Number(rule.priority?.impact || 5),
      confidence: Number(rule.priority?.confidence || 5),
      ease: Number(rule.priority?.ease || 5),
      reach: Number(rule.priority?.reach || 5),
      effort: Number(rule.priority?.effort || 5),
    },
    subtasks: Array.isArray(rule.subtasks)
      ? rule.subtasks.map((subtask) => ({
          id: subtask.id || makeId(),
          title: subtask.title || "Подзадача",
          done: Boolean(subtask.done),
        }))
      : [],
    createdAt: rule.createdAt || new Date().toISOString(),
    updatedAt: rule.updatedAt || new Date().toISOString(),
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function bindEvents() {
  document.addEventListener("click", handleClick);
  document.addEventListener("input", handleInput);
  document.addEventListener("change", handleChange);
  document.addEventListener("submit", handleSubmit);
  document.addEventListener("dragstart", handleDragStart);
  document.addEventListener("dragend", handleDragEnd);
  document.addEventListener("dragover", handleDragOver);
  document.addEventListener("dragleave", handleDragLeave);
  document.addEventListener("drop", handleDrop);

  els.searchInput.addEventListener("input", (event) => {
    state.ui.search = event.target.value;
    saveState();
    render();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && els.modalRoot.classList.contains("is-open")) {
      closeModal();
    }
  });
}

async function handleClick(event) {
  const navButton = event.target.closest("[data-view]");
  if (navButton) {
    state.ui.activeView = navButton.dataset.view;
    saveState();
    render();
    return;
  }

  const actionEl = event.target.closest("[data-action]");
  if (!actionEl) {
    const card = event.target.closest(".task-card");
    if (card && !event.target.closest("button, a, input, textarea, select, summary, details")) {
      openTaskModal(card.dataset.taskId);
    }
    return;
  }

  const action = actionEl.dataset.action;
  const taskId = actionEl.dataset.taskId;
  const ruleId = actionEl.dataset.ruleId;
  const date = actionEl.dataset.date;

  if (action === "add-task") openTaskModal(null, { date: date || state.ui.selectedDate || toISODate(new Date()) });
  if (action === "edit-task") openTaskModal(taskId);
  if (action === "delete-task") deleteTask(taskId);
  if (action === "toggle-done") toggleDone(taskId, event);
  if (action === "toggle-subtask") toggleSubtask(taskId, actionEl.dataset.subtaskId, event);
  if (action === "start-pomodoro") startPomodoroForTask(taskId);
  if (action === "close-modal") closeModal();
  if (action === "ai-fill-task") await fillTaskWithAssistantDraft(actionEl);
  if (action === "ai-priority") await fillPriorityWithAssistantDraft(actionEl);
  if (action === "week-prev") moveWeek(-7);
  if (action === "week-next") moveWeek(7);
  if (action === "week-current") setCurrentWeek();
  if (action === "month-prev") moveMonth(-1);
  if (action === "month-next") moveMonth(1);
  if (action === "month-current") setCurrentMonth();
  if (action === "select-date") selectDate(date);
  if (action === "goal-filter") setGoalFilter(actionEl.dataset.filter);
  if (action === "add-recurring") openRecurringModal();
  if (action === "edit-recurring") openRecurringModal(ruleId);
  if (action === "delete-recurring") deleteRecurring(ruleId);
  if (action === "toggle-recurring") toggleRecurring(ruleId);
  if (action === "materialize-recurring") {
    materializeRecurringRange(startOfWeek(new Date()), addDays(startOfWeek(new Date()), 41), true);
    render();
  }
  if (action === "timer-start") startTimer();
  if (action === "timer-pause") pauseTimer();
  if (action === "timer-reset") resetTimer();
  if (action === "timer-mode") setTimerMode(actionEl.dataset.mode);
  if (action === "request-notifications") requestNotifications();
  if (action === "test-deepseek") await testDeepSeekConnection(actionEl);
  if (action === "clear-deepseek-key") clearDeepSeekKey();
  if (action === "apply-ai-preset") applyAiPreset(actionEl.dataset.provider);
  if (action === "export-json") exportData();
  if (action === "import-json") document.querySelector("#importFile")?.click();
  if (action === "clear-all") clearAllData();
}

function handleInput(event) {
  if (event.target.matches("[data-priority-range]")) {
    refreshPriorityPreview();
  }

  if (event.target.matches("[data-pomodoro-setting]")) {
    const key = event.target.name;
    const value = clamp(Number(event.target.value || 1), 1, 120);
    state.settings[key] = value;
    if (!state.timer.running) {
      state.timer.remaining = timerSecondsForMode(state.timer.mode);
    }
    saveState();
    renderTimerWidgets();
  }
}

function handleChange(event) {
  if (event.target.matches("#priorityMethod")) {
    refreshPriorityMethodVisibility();
    refreshPriorityPreview();
  }

  if (event.target.matches("#importFile")) {
    importData(event.target.files?.[0]);
  }
}

function handleSubmit(event) {
  if (event.target.matches("#taskForm")) {
    event.preventDefault();
    saveTaskFromForm(event.target);
  }
  if (event.target.matches("#recurringForm")) {
    event.preventDefault();
    saveRecurringFromForm(event.target);
  }
  if (event.target.matches("#aiSettingsForm")) {
    event.preventDefault();
    saveAiSettingsFromForm(event.target);
  }
}

function handleDragStart(event) {
  const card = event.target.closest(".task-card");
  if (event.target.closest("button, summary, details, input, textarea, select")) return;
  if (!card) return;
  dragTaskId = card.dataset.taskId;
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", dragTaskId);
}

function handleDragEnd() {
  dragTaskId = null;
  document.querySelectorAll(".drag-over").forEach((element) => element.classList.remove("drag-over"));
}

function handleDragOver(event) {
  const zone = event.target.closest(".drop-zone");
  if (!zone || !dragTaskId) return;
  event.preventDefault();
  zone.classList.add("drag-over");
}

function handleDragLeave(event) {
  const zone = event.target.closest(".drop-zone");
  if (zone) zone.classList.remove("drag-over");
}

function handleDrop(event) {
  const zone = event.target.closest(".drop-zone");
  if (!zone || !dragTaskId) return;
  event.preventDefault();
  zone.classList.remove("drag-over");
  const task = findTask(dragTaskId);
  if (!task) return;

  if (zone.dataset.dropStatus) {
    task.status = zone.dataset.dropStatus;
    if (task.status === "done") celebrate(event.clientX, event.clientY);
  }
  if (zone.dataset.dropDate !== undefined) {
    task.date = zone.dataset.dropDate;
    if (state.ui.activeView === "month") state.ui.selectedDate = zone.dataset.dropDate;
  }
  task.updatedAt = new Date().toISOString();
  saveState();
  render();
}

function render() {
  const [title, caption] = VIEW_META[state.ui.activeView] || VIEW_META.today;
  els.viewTitle.textContent = title;
  els.viewCaption.textContent = caption;
  els.searchInput.value = state.ui.search || "";
  document.querySelectorAll(".nav-item").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.view === state.ui.activeView);
  });

  if (state.ui.activeView === "today") renderToday();
  if (state.ui.activeView === "week") renderWeek();
  if (state.ui.activeView === "month") renderMonth();
  if (state.ui.activeView === "goals") renderGoals();
  if (state.ui.activeView === "pomodoro") renderPomodoro();
  if (state.ui.activeView === "recurring") renderRecurring();
  if (state.ui.activeView === "settings") renderSettings();
  renderGlobalProgress();
}

function renderToday() {
  const today = toISODate(new Date());
  const tasks = filteredTasks().filter((task) => task.date === today);
  const columns = Object.keys(STATUS)
    .map((status) => {
      const columnTasks = tasks.filter((task) => task.status === status).sort(sortByPriorityAndTime);
      return `
        <section class="kanban-column drop-zone" data-drop-status="${status}">
          <div class="column-header">
            <h2 class="column-title"><span>${STATUS[status].dot}</span>${STATUS[status].label}</h2>
            <span class="column-count">${columnTasks.length}</span>
          </div>
          <div class="column-body">
            ${columnTasks.length ? columnTasks.map(renderTaskCard).join("") : renderEmpty("Пока пусто")}
          </div>
        </section>
      `;
    })
    .join("");

  const doneCount = tasks.filter((task) => task.status === "done").length;
  const blockedCount = tasks.filter((task) => task.status === "blocked").length;
  const topTask = tasks.filter((task) => task.status !== "done").sort(sortByPriorityAndTime)[0];

  els.viewContainer.innerHTML = `
    <div class="stats-row">
      ${renderStat("Сегодня", tasks.length, "дел в дневном канбане")}
      ${renderStat("Готово", doneCount, "закрытые дела")}
      ${renderStat("На стопе", blockedCount, "нужны решения")}
      ${renderStat("Фокус", topTask ? escapeHTML(topTask.title) : "—", "самое приоритетное дело")}
    </div>
    <div class="view-grid dashboard-grid">
      <div class="kanban-board">${columns}</div>
      <aside>
        ${renderPomodoroWidget()}
        ${renderTopPriorityWidget(topTask)}
      </aside>
    </div>
  `;
}

function renderWeek() {
  const weekStart = parseISODate(state.ui.weekStart || toISODate(startOfWeek(new Date())));
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const title = `${formatDayMonth(days[0])} — ${formatDayMonth(days[6])}`;

  els.viewContainer.innerHTML = `
    <div class="week-header">
      <div>
        <h2>${title}</h2>
        <p class="hint-text">Перетащи дело в другой день, чтобы быстро перенести его в календаре.</p>
      </div>
      <div class="week-toolbar">
        <button class="icon-button" data-action="week-prev" type="button" title="Предыдущая неделя">‹</button>
        <button class="button button-quiet" data-action="week-current" type="button">Эта неделя</button>
        <button class="icon-button" data-action="week-next" type="button" title="Следующая неделя">›</button>
      </div>
    </div>
    <div class="week-grid">
      ${days.map(renderWeekDay).join("")}
    </div>
  `;
}

function renderWeekDay(date) {
  const iso = toISODate(date);
  const tasks = filteredTasks()
    .filter((task) => task.date === iso)
    .sort(sortByTimeThenPriority);
  const isToday = iso === toISODate(new Date());

  return `
    <section class="day-column drop-zone ${isToday ? "is-today" : ""}" data-drop-date="${iso}">
      <div>
        <div class="day-name">${WEEKDAY_SHORT[weekdayIndex(date)]}</div>
        <div class="day-number">${date.getDate()}</div>
      </div>
      <button class="button button-quiet" data-action="add-task" data-date="${iso}" type="button">＋ Добавить</button>
      <div class="day-list">
        ${tasks.length ? tasks.map(renderTaskCard).join("") : renderEmpty("Нет дел")}
      </div>
    </section>
  `;
}

function renderMonth() {
  const [year, monthIndex] = state.ui.monthCursor.split("-").map(Number);
  const monthDate = new Date(year, monthIndex - 1, 1);
  const gridStart = startOfWeek(new Date(year, monthIndex - 1, 1));
  const days = Array.from({ length: 42 }, (_, index) => addDays(gridStart, index));
  const selected = state.ui.selectedDate || toISODate(new Date());
  const selectedTasks = filteredTasks()
    .filter((task) => task.date === selected)
    .sort(sortByTimeThenPriority);

  els.viewContainer.innerHTML = `
    <div class="month-header">
      <div>
        <h2>${capitalize(MONTHS[monthDate.getMonth()])} ${monthDate.getFullYear()}</h2>
        <p class="hint-text">Число в кружке показывает количество дел. Нажми на день, чтобы раскрыть список.</p>
      </div>
      <div class="month-toolbar">
        <button class="icon-button" data-action="month-prev" type="button" title="Предыдущий месяц">‹</button>
        <button class="button button-quiet" data-action="month-current" type="button">Этот месяц</button>
        <button class="icon-button" data-action="month-next" type="button" title="Следующий месяц">›</button>
      </div>
    </div>
    <div class="month-layout">
      <div class="month-grid">
        ${WEEKDAY_SHORT.map((day) => `<div class="weekday-label">${day}</div>`).join("")}
        ${days.map((day) => renderMonthDay(day, monthDate)).join("")}
      </div>
      <aside class="widget day-detail">
        <div class="section-header">
          <div>
            <div class="small-label">Выбранный день</div>
            <h2>${formatFullDate(parseISODate(selected))}</h2>
          </div>
          <button class="button button-primary" data-action="add-task" data-date="${selected}" type="button">＋ Дело</button>
        </div>
        <div class="goal-details" style="margin-top: 14px;">
          ${selectedTasks.length ? selectedTasks.map(renderTaskCard).join("") : renderEmpty("На этот день ничего не назначено")}
        </div>
      </aside>
    </div>
  `;
}

function renderMonthDay(date, monthDate) {
  const iso = toISODate(date);
  const tasks = filteredTasks().filter((task) => task.date === iso);
  const isOutside = date.getMonth() !== monthDate.getMonth();
  const isToday = iso === toISODate(new Date());
  const isSelected = iso === state.ui.selectedDate;
  const preview = tasks
    .slice(0, 3)
    .map((task) => `<div class="month-dotline">• ${escapeHTML(task.title)}</div>`)
    .join("");

  return `
    <button class="month-day drop-zone ${isOutside ? "is-outside" : ""} ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}"
      data-action="select-date"
      data-date="${iso}"
      data-drop-date="${iso}"
      type="button">
      <span class="month-day-top">
        <span class="month-date">${date.getDate()}</span>
        ${tasks.length ? `<span class="month-count">${tasks.length}</span>` : ""}
      </span>
      <span class="month-preview">${preview}</span>
    </button>
  `;
}

function renderGoals() {
  const filters = [
    ["all", "Все"],
    ["active", "Активные"],
    ["backlog", "Без даты"],
    ["done", "Готово"],
  ];
  const tasks = filteredTasks()
    .filter((task) => {
      if (state.ui.goalFilter === "active") return task.status !== "done";
      if (state.ui.goalFilter === "backlog") return !task.date;
      if (state.ui.goalFilter === "done") return task.status === "done";
      return true;
    })
    .sort(sortByPriorityAndTime);

  els.viewContainer.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Цели и остальные дела</h2>
        <p class="hint-text">Каждое дело здесь можно раскрыть и дополнить стратегией, KPI, планом, сроками и обоснованием.</p>
      </div>
      <div class="segmented">
        ${filters
          .map(
            ([value, label]) =>
              `<button class="${state.ui.goalFilter === value ? "is-active" : ""}" data-action="goal-filter" data-filter="${value}" type="button">${label}</button>`,
          )
          .join("")}
      </div>
    </div>
    <div class="goal-list">
      ${tasks.length ? tasks.map(renderGoalCard).join("") : renderEmpty("Нет дел в этом фильтре")}
    </div>
  `;
}

function renderPomodoro() {
  const activeTask = state.timer.taskId ? findTask(state.timer.taskId) : null;
  const activeTasks = state.tasks.filter((task) => task.status !== "done").sort(sortByPriorityAndTime);

  els.viewContainer.innerHTML = `
    <div class="view-grid dashboard-grid">
      <section class="widget">
        ${renderTimerCore()}
        <div class="toolbar-row" style="justify-content:center;">
          <button class="button button-primary" data-action="timer-start" type="button">▶ Старт</button>
          <button class="button" data-action="timer-pause" type="button">Ⅱ Пауза</button>
          <button class="button button-quiet" data-action="timer-reset" type="button">↺ Сброс</button>
        </div>
        <p class="timer-mode">
          ${activeTask ? `Фокус на деле: ${escapeHTML(activeTask.title)}` : "Можно запускать отдельно или из карточки дела."}
        </p>
      </section>
      <aside>
        <section class="widget">
          <div class="section-header">
            <h2>Настройка циклов</h2>
            <button class="button button-quiet" data-action="request-notifications" type="button">Уведомления</button>
          </div>
          <div class="form-grid" style="margin-top: 14px;">
            ${renderNumberSetting("focusMinutes", "Фокус, мин")}
            ${renderNumberSetting("shortBreakMinutes", "Короткий перерыв, мин")}
            ${renderNumberSetting("longBreakMinutes", "Длинный перерыв, мин")}
            ${renderNumberSetting("sessionsBeforeLongBreak", "Сессий до длинного")}
          </div>
        </section>
        <section class="widget">
          <h2>Запустить с делом</h2>
          <div class="goal-details" style="margin-top: 12px;">
            ${
              activeTasks.length
                ? activeTasks.slice(0, 8).map((task) => renderTaskCard(task, { compact: true })).join("")
                : renderEmpty("Активных дел нет")
            }
          </div>
        </section>
      </aside>
    </div>
  `;
}

function renderRecurring() {
  const rules = state.recurring.sort((a, b) => Number(b.active) - Number(a.active) || a.title.localeCompare(b.title, "ru"));
  els.viewContainer.innerHTML = `
    <div class="section-header">
      <div>
        <h2>Регулярные дела</h2>
        <p class="hint-text">Правила автоматически создают экземпляры дел на ближайшие недели без дублей.</p>
      </div>
      <div class="toolbar-row">
        <button class="button" data-action="materialize-recurring" type="button">↻ Обновить 6 недель</button>
        <button class="button button-primary" data-action="add-recurring" type="button">＋ Правило</button>
      </div>
    </div>
    <div class="recurring-list">
      ${rules.length ? rules.map(renderRecurringCard).join("") : renderEmpty("Пока нет регулярных дел")}
    </div>
  `;
}

function renderSettings() {
  const storageSize = new Blob([JSON.stringify(state)]).size;
  els.viewContainer.innerHTML = `
    <div class="settings-grid">
      <section class="settings-card">
        <h2>Локальные данные</h2>
        <p class="hint-text">Данные живут в localStorage этого браузера. Экспорт JSON нужен как локальный бэкап, похожий по духу на Obsidian.</p>
        <div class="settings-actions">
          <button class="button button-primary" data-action="export-json" type="button">Экспорт JSON</button>
          <button class="button" data-action="import-json" type="button">Импорт JSON</button>
          <input class="hidden" id="importFile" type="file" accept="application/json" />
          <button class="button button-danger" data-action="clear-all" type="button">Очистить всё</button>
        </div>
        <p class="form-hint">Сейчас занято: ${(storageSize / 1024).toFixed(1)} КБ.</p>
      </section>
      <section class="settings-card">
        <div class="section-header">
          <div>
            <h2>Локальный AI-провайдер</h2>
            <p class="hint-text">Можно использовать OpenRouter с DeepSeek V4 Flash или прямой DeepSeek API. Ключ хранится только в localStorage этого браузера.</p>
          </div>
          <span class="badge">${state.settings.deepseekEnabled && state.settings.deepseekApiKey ? `${aiProviderLabel()} включён` : "Локальный режим"}</span>
        </div>
        <form id="aiSettingsForm" class="ai-settings-form">
          <label class="checkbox-field">
            <input name="deepseekEnabled" type="checkbox" ${state.settings.deepseekEnabled ? "checked" : ""} />
            <span>Использовать API для ИИ-кнопок</span>
          </label>
          <div class="form-grid">
            ${selectField(
              "aiProvider",
              "Провайдер",
              state.settings.aiProvider || "openrouter",
              [
                ["openrouter", "OpenRouter"],
                ["deepseek", "DeepSeek напрямую"],
                ["custom", "Другой OpenAI-compatible"],
              ],
            )}
            <label class="form-field full">
              <span>API key</span>
              <input name="deepseekApiKey" type="password" value="${escapeAttr(state.settings.deepseekApiKey || "")}" placeholder="sk-..." autocomplete="off" />
            </label>
            <label class="form-field">
              <span>Base URL</span>
              <input name="deepseekBaseUrl" type="url" value="${escapeAttr(state.settings.deepseekBaseUrl || AI_PROVIDER_PRESETS.openrouter.baseUrl)}" />
            </label>
            <label class="form-field">
              <span>Модель</span>
              <input name="deepseekModel" type="text" value="${escapeAttr(state.settings.deepseekModel || AI_PROVIDER_PRESETS.openrouter.model)}" />
            </label>
          </div>
          <div class="settings-actions">
            <button class="button" data-action="apply-ai-preset" data-provider="openrouter" type="button">Пресет OpenRouter</button>
            <button class="button" data-action="apply-ai-preset" data-provider="deepseek" type="button">Пресет DeepSeek</button>
            <button class="button button-primary" type="submit">Сохранить AI</button>
            <button class="button" data-action="test-deepseek" type="button">Проверить API</button>
            <button class="button button-quiet" data-action="clear-deepseek-key" type="button">Очистить ключ</button>
          </div>
          <p class="form-hint">Для твоего OpenRouter: Base URL ${AI_PROVIDER_PRESETS.openrouter.baseUrl}, модель ${AI_PROVIDER_PRESETS.openrouter.model}. Если браузер заблокирует запрос, приложение вернётся к локальной эвристике.</p>
        </form>
      </section>
      <section class="settings-card">
        <h2>Desktop-first</h2>
        <p class="hint-text">Приложение уже работает локально как файл. Следующий шаг продукта — упаковать этот интерфейс в Electron или Tauri и заменить localStorage на локальную файловую базу.</p>
      </section>
    </div>
  `;
}

function renderStat(label, value, note) {
  return `
    <div class="stat-card">
      <div class="small-label">${label}</div>
      <div class="stat-value">${value}</div>
      <div class="stat-note">${note}</div>
    </div>
  `;
}

function renderTopPriorityWidget(task) {
  if (!task) {
    return `
      <section class="widget">
        <h2>Следующий шаг</h2>
        ${renderEmpty("Добавь дело на сегодня, и здесь появится самый важный фокус.")}
      </section>
    `;
  }

  return `
    <section class="widget">
      <div class="small-label">Следующий шаг</div>
      <h2>${escapeHTML(task.title)}</h2>
      <div class="goal-details" style="margin-top: 12px;">
        <div class="detail-row">
          <strong>Стратегия</strong>
          <span class="hint-text">${escapeHTML(task.strategy || "Пока не заполнена")}</span>
        </div>
        <div class="detail-row">
          <strong>KPI</strong>
          <span class="hint-text">${escapeHTML(task.kpi || "Пока не заполнен")}</span>
        </div>
        <button class="button button-primary" data-action="start-pomodoro" data-task-id="${task.id}" type="button">▶ Включить помодоро</button>
      </div>
    </section>
  `;
}

function renderPomodoroWidget() {
  return `
    <section class="widget">
      <div class="section-header">
        <h2>Помодоро</h2>
        <button class="button button-quiet" data-view="pomodoro" type="button">Открыть</button>
      </div>
      ${renderTimerCore({ compact: true })}
      <div class="toolbar-row" style="justify-content:center;">
        <button class="button button-primary" data-action="timer-start" type="button">▶</button>
        <button class="button" data-action="timer-pause" type="button">Ⅱ</button>
        <button class="button button-quiet" data-action="timer-reset" type="button">↺</button>
      </div>
    </section>
  `;
}

function renderTimerCore() {
  return `
    <div class="segmented" style="margin: 0 auto; display: flex; width: max-content;">
      ${[
        ["focus", "Фокус"],
        ["short", "5 мин"],
        ["long", "15 мин"],
      ]
        .map(
          ([mode, label]) =>
            `<button class="${state.timer.mode === mode ? "is-active" : ""}" data-action="timer-mode" data-mode="${mode}" type="button">${label}</button>`,
        )
        .join("")}
    </div>
    <div class="timer-face">
      <div>
        <div class="timer-value" data-timer-value>${formatSeconds(state.timer.remaining)}</div>
        <div class="timer-mode" data-timer-label>${timerModeLabel(state.timer.mode)} · цикл ${state.timer.cycle + 1}</div>
      </div>
    </div>
  `;
}

function renderNumberSetting(name, label) {
  return `
    <label class="form-field">
      <span>${label}</span>
      <input data-pomodoro-setting name="${name}" type="number" min="1" max="120" value="${state.settings[name]}" />
    </label>
  `;
}

function renderTaskCard(task, options = {}) {
  const score = priorityScore(task);
  const level = priorityLevel(task);
  const subtasksDone = task.subtasks.filter((subtask) => subtask.done).length;
  const subtaskTotal = task.subtasks.length;
  const subtaskProgress = subtaskTotal ? Math.round((subtasksDone / subtaskTotal) * 100) : 0;
  const time = [task.startTime, task.endTime].filter(Boolean).join("–");
  const dateLine = task.date ? formatShortDate(parseISODate(task.date)) : "без даты";

  return `
    <article class="task-card priority-${level} ${task.status === "done" ? "is-done" : ""}" draggable="true" data-task-id="${task.id}">
      <div class="task-topline">
        <div class="card-line" style="min-width: 0;">
          <button class="check-button ${task.status === "done" ? "is-checked" : ""}" data-action="toggle-done" data-task-id="${task.id}" type="button" title="Переключить готовность">
            ${task.status === "done" ? "✓" : ""}
          </button>
          <div class="task-title">${escapeHTML(task.title)}</div>
        </div>
        <span class="score-pill">${task.priorityMethod} ${score}</span>
      </div>
      ${task.description && !options.compact ? `<div class="task-description">${escapeHTML(task.description)}</div>` : ""}
      <div class="task-meta">
        ${escapeHTML(dateLine)}${time ? ` · ${escapeHTML(time)}` : ""}${task.category ? ` · ${escapeHTML(task.category)}` : ""} · ${STATUS[task.status].label}
      </div>
      ${
        subtaskTotal && !options.compact
          ? `${renderSubtaskProgress(subtasksDone, subtaskTotal, subtaskProgress)}${renderSubtaskDrawer(task)}`
          : ""
      }
      <div class="task-actions">
        <button class="button button-quiet" data-action="edit-task" data-task-id="${task.id}" type="button">Открыть</button>
        <button class="button" data-action="start-pomodoro" data-task-id="${task.id}" type="button">▶</button>
      </div>
    </article>
  `;
}

function renderGoalCard(task) {
  const done = task.subtasks.filter((subtask) => subtask.done).length;
  const total = task.subtasks.length;
  const progress = total ? Math.round((done / total) * 100) : 0;

  return `
    <article class="goal-card">
      ${renderTaskCard(task, { compact: true })}
      ${renderSubtaskProgress(done, total, progress)}
      ${renderSubtaskDrawer(task)}
      <div class="goal-details">
        ${renderDetail("Стратегия", task.strategy)}
        ${renderDetail("План", task.plan)}
        ${renderDetail("KPI", task.kpi)}
        ${renderDetail("Обоснование", task.justification)}
      </div>
    </article>
  `;
}

function renderSubtaskProgress(done, total, progress) {
  if (!total) return "";
  return `
    <div class="subtask-summary">
      <div class="task-meta">${done}/${total} подзадач</div>
      <div class="subtask-track"><div class="subtask-fill" style="width:${progress}%"></div></div>
    </div>
  `;
}

function renderSubtaskDrawer(task) {
  const total = task.subtasks.length;
  const done = task.subtasks.filter((subtask) => subtask.done).length;

  return `
    <details class="subtask-drawer" ${total ? "open" : ""}>
      <summary>
        <span>Подзадачи</span>
        <span class="badge">${done}/${total}</span>
      </summary>
      <div class="subtask-list">
        ${
          total
            ? task.subtasks.map((subtask) => renderSubtaskItem(task.id, subtask)).join("")
            : `<div class="empty-state">Подзадачи пока не добавлены</div>`
        }
      </div>
    </details>
  `;
}

function renderSubtaskItem(taskId, subtask) {
  return `
    <div class="subtask-item ${subtask.done ? "is-done" : ""}">
      <button class="subtask-check" data-action="toggle-subtask" data-task-id="${taskId}" data-subtask-id="${subtask.id}" type="button" title="Переключить подзадачу">
        ${subtask.done ? "✓" : ""}
      </button>
      <span>${escapeHTML(subtask.title)}</span>
    </div>
  `;
}

function renderDetail(label, value) {
  return `
    <div class="detail-row">
      <strong>${label}</strong>
      <span class="hint-text">${escapeHTML(value || "Не заполнено")}</span>
    </div>
  `;
}

function renderRecurringCard(rule) {
  return `
    <article class="recurring-card">
      <div class="section-header">
        <div>
          <div class="small-label">${rule.active ? "Активно" : "На паузе"}</div>
          <h3>${escapeHTML(rule.title)}</h3>
        </div>
        <span class="score-pill">${rule.priorityMethod} ${priorityScore(rule)}</span>
      </div>
      <div class="task-meta">${recurringLabel(rule)}${rule.startTime ? ` · ${escapeHTML(rule.startTime)}` : ""}</div>
      <div class="task-description">${escapeHTML(rule.description || rule.strategy || "Описание не заполнено")}</div>
      <div class="task-actions">
        <button class="button" data-action="edit-recurring" data-rule-id="${rule.id}" type="button">Редактировать</button>
        <button class="button button-quiet" data-action="toggle-recurring" data-rule-id="${rule.id}" type="button">${rule.active ? "Пауза" : "Включить"}</button>
        <button class="button button-danger" data-action="delete-recurring" data-rule-id="${rule.id}" type="button">Удалить</button>
      </div>
    </article>
  `;
}

function renderEmpty(text) {
  return `<div class="empty-state">${escapeHTML(text)}</div>`;
}

function openTaskModal(taskId, defaults = {}) {
  const existing = taskId ? findTask(taskId) : null;
  const task = normalizeTask({
    title: "",
    date: "",
    ...defaults,
    ...(existing || {}),
  });
  if (!existing && !defaults.title) task.title = "";
  const subtasksText = task.subtasks.map((subtask) => subtask.title).join("\n");

  els.modalRoot.innerHTML = `
    <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="taskModalTitle">
      <div class="modal-header">
        <div>
          <div class="small-label">${existing ? "Редактирование" : "Новое дело"}</div>
          <h2 id="taskModalTitle">${existing ? escapeHTML(task.title) : "Создать дело"}</h2>
        </div>
        <button class="icon-button" data-action="close-modal" type="button" title="Закрыть">×</button>
      </div>
      <form id="taskForm" data-task-id="${existing ? existing.id : ""}">
        <div class="form-grid">
          ${inputField("title", "Название дела", task.title, "text", true)}
          ${inputField("category", "Категория", task.category, "text", false, "здоровье, работа, учеба")}
          ${inputField("date", "День выполнения", task.date, "date")}
          ${inputField("deadline", "Срок / дедлайн", task.deadline, "date")}
          ${inputField("startTime", "Начало", task.startTime, "time")}
          ${inputField("endTime", "Конец", task.endTime, "time")}
          ${selectField("status", "Статус", task.status, Object.entries(STATUS).map(([value, meta]) => [value, meta.label]))}
          ${selectField("priorityMethod", "Метод приоритизации", task.priorityMethod, [["ICE", "ICE"], ["RICE", "RICE"]], "priorityMethod")}
          ${textareaField("description", "Описание", task.description, "Что нужно сделать и какой результат ожидается")}
          ${textareaField("strategy", "Стратегия", task.strategy, "Как подойти к цели")}
          ${textareaField("plan", "План", task.plan, "Шаги выполнения")}
          ${textareaField("kpi", "KPI", task.kpi, "Как понять, что дело выполнено хорошо")}
          ${textareaField("justification", "Обоснование", task.justification, "Почему это важно сейчас")}
          ${textareaField("subtasksText", "Подзадачи", subtasksText, "Каждая подзадача с новой строки")}
        </div>

        <section class="priority-panel">
          <div class="priority-head">
            <div>
              <div class="small-label">Приоритетность</div>
              <div class="score-large" id="priorityPreview">0</div>
            </div>
            <div class="toolbar-row">
              <button class="button" data-action="ai-priority" type="button">ИИ-автооценка</button>
              <button class="button" data-action="ai-fill-task" type="button">ИИ-дозаполнение</button>
            </div>
          </div>
          <div class="range-grid">
            ${rangeField("impact", "Impact / Влияние", task.priority.impact)}
            ${rangeField("confidence", "Confidence / Уверенность", task.priority.confidence)}
            ${rangeField("ease", "Ease / Простота", task.priority.ease, "ice-only")}
            ${rangeField("reach", "Reach / Охват", task.priority.reach, "rice-only")}
            ${rangeField("effort", "Effort / Усилие", task.priority.effort, "rice-only")}
          </div>
          <p class="form-hint">ICE = Impact × Confidence × Ease. RICE = Reach × Impact × Confidence / Effort.</p>
        </section>

        <div class="form-actions">
          ${existing ? `<button class="button button-danger" data-action="delete-task" data-task-id="${existing.id}" type="button">Удалить</button>` : ""}
          <button class="button button-quiet" data-action="close-modal" type="button">Отмена</button>
          <button class="button button-primary" type="submit">Сохранить</button>
        </div>
      </form>
    </div>
  `;
  els.modalRoot.classList.add("is-open");
  refreshPriorityMethodVisibility();
  refreshPriorityPreview();
  document.querySelector("#taskForm [name='title']")?.focus();
}

function openRecurringModal(ruleId) {
  const existing = ruleId ? state.recurring.find((rule) => rule.id === ruleId) : null;
  const rule = normalizeRecurring(existing || {});
  const subtasksText = rule.subtasks.map((subtask) => subtask.title).join("\n");

  els.modalRoot.innerHTML = `
    <div class="modal-panel modal-narrow" role="dialog" aria-modal="true" aria-labelledby="recurringModalTitle">
      <div class="modal-header">
        <div>
          <div class="small-label">${existing ? "Редактирование" : "Новое правило"}</div>
          <h2 id="recurringModalTitle">${existing ? escapeHTML(rule.title) : "Регулярное дело"}</h2>
        </div>
        <button class="icon-button" data-action="close-modal" type="button" title="Закрыть">×</button>
      </div>
      <form id="recurringForm" data-rule-id="${existing ? existing.id : ""}">
        <div class="form-grid">
          ${inputField("title", "Название", rule.title, "text", true)}
          ${inputField("category", "Категория", rule.category, "text")}
          ${selectField(
            "frequency",
            "Повтор",
            rule.frequency,
            [
              ["daily", "Каждый день"],
              ["weekdays", "По будням"],
              ["weekly", "По выбранным дням"],
              ["monthly", "Каждый месяц"],
            ],
          )}
          ${inputField("monthDay", "День месяца", String(rule.monthDay), "number")}
          ${inputField("startTime", "Начало", rule.startTime, "time")}
          ${inputField("endTime", "Конец", rule.endTime, "time")}
          ${textareaField("weekdaysText", "Дни недели для weekly", rule.weekdays.map((day) => WEEKDAY_SHORT[day]).join(", "), "Например: Пн, Ср, Пт")}
          ${textareaField("description", "Описание", rule.description)}
          ${textareaField("strategy", "Стратегия", rule.strategy)}
          ${textareaField("plan", "План", rule.plan)}
          ${textareaField("kpi", "KPI", rule.kpi)}
          ${textareaField("justification", "Обоснование", rule.justification)}
          ${textareaField("subtasksText", "Подзадачи", subtasksText)}
        </div>
        <div class="form-actions">
          <button class="button button-quiet" data-action="close-modal" type="button">Отмена</button>
          <button class="button button-primary" type="submit">Сохранить правило</button>
        </div>
      </form>
    </div>
  `;
  els.modalRoot.classList.add("is-open");
  document.querySelector("#recurringForm [name='title']")?.focus();
}

function closeModal() {
  els.modalRoot.classList.remove("is-open");
  els.modalRoot.innerHTML = "";
}

function saveTaskFromForm(form) {
  const id = form.dataset.taskId;
  const existing = id ? findTask(id) : null;
  const data = readTaskForm(form, existing);

  if (existing) {
    Object.assign(existing, data, { updatedAt: new Date().toISOString() });
  } else {
    state.tasks.push(
      normalizeTask({
        ...data,
        id: makeId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }),
    );
  }
  saveState();
  closeModal();
  render();
  showToast(existing ? "Дело обновлено" : "Дело создано");
}

function readTaskForm(form, existing) {
  const formData = new FormData(form);
  const priority = {
    impact: Number(formData.get("impact") || 5),
    confidence: Number(formData.get("confidence") || 5),
    ease: Number(formData.get("ease") || 5),
    reach: Number(formData.get("reach") || 5),
    effort: Number(formData.get("effort") || 5),
  };
  const existingSubtasks = existing?.subtasks || [];
  const subtaskLines = String(formData.get("subtasksText") || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const subtasks = subtaskLines.map((title) => {
    const old = existingSubtasks.find((subtask) => subtask.title === title);
    return { id: old?.id || makeId(), title, done: Boolean(old?.done) };
  });

  return {
    title: String(formData.get("title") || "Новое дело").trim(),
    description: String(formData.get("description") || "").trim(),
    date: String(formData.get("date") || ""),
    startTime: String(formData.get("startTime") || ""),
    endTime: String(formData.get("endTime") || ""),
    deadline: String(formData.get("deadline") || ""),
    status: String(formData.get("status") || "todo"),
    category: String(formData.get("category") || "").trim(),
    strategy: String(formData.get("strategy") || "").trim(),
    plan: String(formData.get("plan") || "").trim(),
    kpi: String(formData.get("kpi") || "").trim(),
    justification: String(formData.get("justification") || "").trim(),
    priorityMethod: String(formData.get("priorityMethod") || "ICE"),
    priority,
    subtasks,
  };
}

function saveRecurringFromForm(form) {
  const id = form.dataset.ruleId;
  const existing = id ? state.recurring.find((rule) => rule.id === id) : null;
  const formData = new FormData(form);
  const subtaskLines = String(formData.get("subtasksText") || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const data = normalizeRecurring({
    ...(existing || {}),
    title: String(formData.get("title") || "Регулярное дело").trim(),
    category: String(formData.get("category") || "").trim(),
    frequency: String(formData.get("frequency") || "weekly"),
    monthDay: clamp(Number(formData.get("monthDay") || 1), 1, 31),
    weekdays: parseWeekdays(String(formData.get("weekdaysText") || "")),
    startTime: String(formData.get("startTime") || ""),
    endTime: String(formData.get("endTime") || ""),
    description: String(formData.get("description") || "").trim(),
    strategy: String(formData.get("strategy") || "").trim(),
    plan: String(formData.get("plan") || "").trim(),
    kpi: String(formData.get("kpi") || "").trim(),
    justification: String(formData.get("justification") || "").trim(),
    subtasks: subtaskLines.map((title) => ({ id: makeId(), title, done: false })),
    updatedAt: new Date().toISOString(),
  });

  if (existing) Object.assign(existing, data);
  else state.recurring.push({ ...data, id: makeId(), createdAt: new Date().toISOString() });

  materializeRecurringRange(startOfWeek(new Date()), addDays(startOfWeek(new Date()), 41));
  saveState();
  closeModal();
  render();
  showToast(existing ? "Правило обновлено" : "Регулярное дело создано");
}

function deleteTask(id) {
  if (!id) return;
  const task = findTask(id);
  const confirmed = task ? window.confirm(`Удалить дело «${task.title}»?`) : true;
  if (!confirmed) return;
  state.tasks = state.tasks.filter((item) => item.id !== id);
  if (state.timer.taskId === id) state.timer.taskId = null;
  saveState();
  closeModal();
  render();
  showToast("Дело удалено");
}

function toggleDone(id, event) {
  const task = findTask(id);
  if (!task) return;
  task.status = task.status === "done" ? "todo" : "done";
  task.updatedAt = new Date().toISOString();
  saveState();
  if (task.status === "done") celebrate(event?.clientX || window.innerWidth / 2, event?.clientY || window.innerHeight / 2);
  render();
}

function toggleSubtask(taskId, subtaskId, event) {
  const task = findTask(taskId);
  const subtask = task?.subtasks.find((item) => item.id === subtaskId);
  if (!task || !subtask) return;

  subtask.done = !subtask.done;
  task.updatedAt = new Date().toISOString();
  saveState();
  if (subtask.done) celebrate(event?.clientX || window.innerWidth / 2, event?.clientY || window.innerHeight / 2);
  render();
}

function deleteRecurring(id) {
  const rule = state.recurring.find((item) => item.id === id);
  if (!rule || !window.confirm(`Удалить регулярное дело «${rule.title}»? Уже созданные дела останутся.`)) return;
  state.recurring = state.recurring.filter((item) => item.id !== id);
  saveState();
  render();
  showToast("Правило удалено");
}

function toggleRecurring(id) {
  const rule = state.recurring.find((item) => item.id === id);
  if (!rule) return;
  rule.active = !rule.active;
  rule.updatedAt = new Date().toISOString();
  saveState();
  render();
}

async function fillTaskWithAssistantDraft(button) {
  const form = document.querySelector("#taskForm");
  if (!form) return;
  const title = form.elements.title.value || "цель";
  const deadline = form.elements.deadline.value || form.elements.date.value;
  let draft = null;
  const localDraft = createAssistantDraft(title, deadline);

  await withButtonLoading(button, "Генерирую...", async () => {
    draft = await getDeepSeekTaskDraft(form).catch((error) => {
      console.warn("DeepSeek task draft failed", error);
      if (isDeepSeekConfigured()) {
        showToast(`${aiProviderLabel()} недоступен: ${friendlyAIError(error)}. Использую локальный черновик.`);
      }
      return null;
    });
  });

  draft = normalizeTaskDraft(draft) || localDraft;
  fillIfEmpty(form.elements.strategy, draft.strategy);
  fillIfEmpty(form.elements.plan, draft.plan);
  fillIfEmpty(form.elements.kpi, draft.kpi);
  fillIfEmpty(form.elements.justification, draft.justification);
  fillIfEmpty(form.elements.subtasksText, draft.subtasks.join("\n"));
  showToast(draft === localDraft ? "Локальный черновик разложения добавлен." : `${aiProviderLabel()} разложил цель. Проверь черновик перед сохранением.`);
}

async function fillPriorityWithAssistantDraft(button) {
  const form = document.querySelector("#taskForm");
  if (!form) return;
  const method = form.elements.priorityMethod.value;
  const localDraft = createPriorityDraft(form.elements.title.value, method, form.elements.deadline.value || form.elements.date.value);
  let draft = null;

  await withButtonLoading(button, "Оцениваю...", async () => {
    draft = await getDeepSeekPriorityDraft(form).catch((error) => {
      console.warn("DeepSeek priority failed", error);
      if (isDeepSeekConfigured()) {
        showToast(`${aiProviderLabel()} недоступен: ${friendlyAIError(error)}. Использую локальную оценку.`);
      }
      return null;
    });
  });

  draft = normalizePriorityDraft(draft) || localDraft;
  Object.entries(draft).forEach(([key, value]) => {
    if (form.elements[key]) {
      form.elements[key].value = value;
      const output = form.querySelector(`[data-range-value="${key}"]`);
      if (output) output.textContent = value;
    }
  });
  refreshPriorityPreview();
  showToast(draft === localDraft ? "Приоритет заполнен локальной эвристикой." : `${aiProviderLabel()} оценил приоритет. Числа можно поправить вручную.`);
}

function fillIfEmpty(element, value) {
  if (!element) return;
  if (!element.value.trim()) element.value = value;
}

function saveAiSettingsFromForm(form, options = {}) {
  const formData = new FormData(form);
  state.settings.aiProvider = String(formData.get("aiProvider") || "openrouter");
  state.settings.deepseekEnabled = formData.get("deepseekEnabled") === "on";
  state.settings.deepseekApiKey = String(formData.get("deepseekApiKey") || "").trim();
  state.settings.deepseekBaseUrl = String(formData.get("deepseekBaseUrl") || providerPreset(state.settings.aiProvider).baseUrl)
    .trim()
    .replace(/\/+$/, "");
  state.settings.deepseekModel = String(formData.get("deepseekModel") || providerPreset(state.settings.aiProvider).model).trim();
  saveState();
  if (options.render !== false) render();
  if (!options.silent) {
    showToast(state.settings.deepseekEnabled && state.settings.deepseekApiKey ? `${aiProviderLabel()} сохранён локально` : "AI-настройки сохранены");
  }
}

function clearDeepSeekKey() {
  state.settings.deepseekApiKey = "";
  state.settings.deepseekEnabled = false;
  saveState();
  render();
  showToast("API key удалён из локального хранилища");
}

function applyAiPreset(provider) {
  const preset = providerPreset(provider);
  state.settings.aiProvider = provider;
  state.settings.deepseekBaseUrl = preset.baseUrl;
  state.settings.deepseekModel = preset.model;
  saveState();
  render();
  showToast(`Пресет ${preset.label} применён`);
}

async function testDeepSeekConnection(button) {
  const form = document.querySelector("#aiSettingsForm");
  if (form) saveAiSettingsFromForm(form, { silent: true, render: false });
  if (!isDeepSeekConfigured()) {
    showToast("Вставь API key и включи API в настройках.");
    return;
  }

  await withButtonLoading(button, "Проверяю...", async () => {
    const result = await callDeepSeekJson(
      [
        {
          role: "system",
          content:
            'Ответь только валидным json. Формат: {"ok":true,"message":"короткая фраза на русском"}.',
        },
        { role: "user", content: `Проверь подключение к ${aiProviderLabel()} API. Верни json.` },
      ],
      160,
    );
    showToast(result?.ok ? `${aiProviderLabel()} работает: ${result.message || "подключение успешно"}` : "API ответил, но формат проверки неожиданный");
  }).catch((error) => {
    showToast(`Проверка API не прошла: ${friendlyAIError(error)}`);
  });
}

async function getDeepSeekTaskDraft(form) {
  if (!isDeepSeekConfigured()) return null;
  const payload = taskFormPayload(form);
  return callDeepSeekJson(
    [
      {
        role: "system",
        content:
          'Ты продуктовый ассистент для русскоязычного приложения тайм-менеджмента. Ответь только валидным json. Формат: {"strategy":"...","plan":"...","kpi":"...","justification":"...","subtasks":["..."]}. Не добавляй markdown.',
      },
      {
        role: "user",
        content: `Разложи дело на стратегию, план, KPI, обоснование и 3-6 подзадач. Верни json.\n\nДело:\n${JSON.stringify(payload, null, 2)}`,
      },
    ],
    1100,
  );
}

async function getDeepSeekPriorityDraft(form) {
  if (!isDeepSeekConfigured()) return null;
  const payload = taskFormPayload(form);
  const method = form.elements.priorityMethod.value;
  return callDeepSeekJson(
    [
      {
        role: "system",
        content:
          'Ты ассистент по приоритизации задач. Ответь только валидным json. Все числовые поля должны быть целыми от 1 до 10. Формат: {"impact":1,"confidence":1,"ease":1,"reach":1,"effort":1,"explanation":"..."}. Не добавляй markdown.',
      },
      {
        role: "user",
        content: `Оцени дело методом ${method}. Для ICE важны impact/confidence/ease. Для RICE важны reach/impact/confidence/effort. Верни json.\n\nДело:\n${JSON.stringify(payload, null, 2)}`,
      },
    ],
    520,
  );
}

async function callDeepSeekJson(messages, maxTokens = 900) {
  const settings = getDeepSeekSettings();
  const body = {
    model: settings.model,
    messages,
    temperature: 0.2,
    max_tokens: maxTokens,
  };

  let response = await sendAIRequest(settings, { ...body, response_format: { type: "json_object" } });
  if (!response.ok && settings.provider === "openrouter" && response.status === 400) {
    response = await sendAIRequest(settings, body);
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`HTTP ${response.status}${errorText ? `: ${errorText.slice(0, 180)}` : ""}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error("Пустой ответ модели");
  return JSON.parse(stripJsonFence(content));
}

async function sendAIRequest(settings, body) {
  const response = await fetch(settings.endpoint, {
    method: "POST",
    headers: buildAIHeaders(settings),
    body: JSON.stringify(body),
  });
  return response;
}

function buildAIHeaders(settings) {
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${settings.apiKey}`,
  };

  if (settings.provider === "openrouter") {
    headers["X-Title"] = "Smart Schedule";
    if (window.location.origin && window.location.origin !== "null") {
      headers["HTTP-Referer"] = window.location.origin;
    }
  }

  return headers;
}

function taskFormPayload(form) {
  return {
    title: form.elements.title.value,
    description: form.elements.description.value,
    category: form.elements.category.value,
    date: form.elements.date.value,
    deadline: form.elements.deadline.value,
    startTime: form.elements.startTime.value,
    endTime: form.elements.endTime.value,
    status: form.elements.status.value,
    strategy: form.elements.strategy.value,
    plan: form.elements.plan.value,
    kpi: form.elements.kpi.value,
    justification: form.elements.justification.value,
    subtasks: form.elements.subtasksText.value,
  };
}

function getDeepSeekSettings() {
  const provider = state.settings.aiProvider || "openrouter";
  const preset = providerPreset(provider);
  const baseUrl = (state.settings.deepseekBaseUrl || preset.baseUrl).replace(/\/+$/, "");
  const endpoint = baseUrl.endsWith("/chat/completions") ? baseUrl : `${baseUrl}/chat/completions`;
  return {
    provider,
    apiKey: state.settings.deepseekApiKey || "",
    endpoint,
    model: state.settings.deepseekModel || preset.model,
  };
}

function providerPreset(provider) {
  return AI_PROVIDER_PRESETS[provider] || AI_PROVIDER_PRESETS.openrouter;
}

function aiProviderLabel() {
  return providerPreset(state.settings.aiProvider || "openrouter").label;
}

function isDeepSeekConfigured() {
  return Boolean(state.settings.deepseekEnabled && state.settings.deepseekApiKey);
}

function normalizeTaskDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  return {
    strategy: String(draft.strategy || "").trim(),
    plan: String(draft.plan || "").trim(),
    kpi: String(draft.kpi || "").trim(),
    justification: String(draft.justification || "").trim(),
    subtasks: Array.isArray(draft.subtasks)
      ? draft.subtasks.map((item) => String(item).trim()).filter(Boolean).slice(0, 8)
      : [],
  };
}

function normalizePriorityDraft(draft) {
  if (!draft || typeof draft !== "object") return null;
  return {
    impact: clamp(Math.round(Number(draft.impact || 5)), 1, 10),
    confidence: clamp(Math.round(Number(draft.confidence || 5)), 1, 10),
    ease: clamp(Math.round(Number(draft.ease || 5)), 1, 10),
    reach: clamp(Math.round(Number(draft.reach || 5)), 1, 10),
    effort: clamp(Math.round(Number(draft.effort || 5)), 1, 10),
  };
}

function stripJsonFence(content) {
  return content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
}

function friendlyAIError(error) {
  const message = String(error?.message || error || "неизвестная ошибка");
  if (message.includes("Failed to fetch")) return "браузер заблокировал запрос или нет сети";
  if (message.includes("401")) return "ключ не принят";
  if (message.includes("402")) return "недостаточно средств или лимитов";
  if (message.includes("429")) return "слишком много запросов";
  if (message.includes("Пустой ответ")) return "модель вернула пустой ответ";
  return message.slice(0, 120);
}

async function withButtonLoading(button, label, callback) {
  if (!button) return callback();
  const original = button.textContent;
  button.disabled = true;
  button.textContent = label;
  try {
    return await callback();
  } finally {
    button.disabled = false;
    button.textContent = original;
  }
}

function refreshPriorityMethodVisibility() {
  const method = document.querySelector("#priorityMethod")?.value || "ICE";
  document.querySelectorAll(".ice-only").forEach((element) => element.classList.toggle("hidden", method !== "ICE"));
  document.querySelectorAll(".rice-only").forEach((element) => element.classList.toggle("hidden", method !== "RICE"));
}

function refreshPriorityPreview() {
  const form = document.querySelector("#taskForm");
  if (!form) return;
  const task = {
    priorityMethod: form.elements.priorityMethod.value,
    priority: {
      impact: Number(form.elements.impact.value),
      confidence: Number(form.elements.confidence.value),
      ease: Number(form.elements.ease.value),
      reach: Number(form.elements.reach.value),
      effort: Number(form.elements.effort.value),
    },
  };
  form.querySelectorAll("[data-priority-range]").forEach((input) => {
    const output = form.querySelector(`[data-range-value="${input.name}"]`);
    if (output) output.textContent = input.value;
  });
  const preview = form.querySelector("#priorityPreview");
  if (preview) preview.textContent = `${task.priorityMethod} ${priorityScore(task)}`;
}

function materializeRecurringRange(start, end, notify = false) {
  let created = 0;
  for (const rule of state.recurring) {
    if (!rule.active) continue;
    for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 1)) {
      if (!recurringOccursOn(rule, cursor)) continue;
      const date = toISODate(cursor);
      const duplicate = state.tasks.some((task) => task.recurrenceId === rule.id && task.date === date);
      if (duplicate) continue;
      state.tasks.push(
        normalizeTask({
          title: rule.title,
          description: rule.description,
          date,
          startTime: rule.startTime,
          endTime: rule.endTime,
          status: "todo",
          category: rule.category,
          strategy: rule.strategy,
          plan: rule.plan,
          kpi: rule.kpi,
          justification: rule.justification,
          priorityMethod: rule.priorityMethod,
          priority: { ...rule.priority },
          subtasks: rule.subtasks.map((subtask) => ({ id: makeId(), title: subtask.title, done: false })),
          recurrenceId: rule.id,
        }),
      );
      created += 1;
    }
  }
  if (created) saveState();
  if (notify) showToast(created ? `Создано дел: ${created}` : "Новых повторов нет");
}

function recurringOccursOn(rule, date) {
  const day = weekdayIndex(date);
  if (rule.frequency === "daily") return true;
  if (rule.frequency === "weekdays") return day >= 0 && day <= 4;
  if (rule.frequency === "weekly") return rule.weekdays.includes(day);
  if (rule.frequency === "monthly") return date.getDate() === Number(rule.monthDay);
  return false;
}

function recurringLabel(rule) {
  if (rule.frequency === "daily") return "Каждый день";
  if (rule.frequency === "weekdays") return "По будням";
  if (rule.frequency === "monthly") return `${rule.monthDay} числа каждого месяца`;
  return `Еженедельно: ${rule.weekdays.map((day) => WEEKDAY_SHORT[day]).join(", ")}`;
}

function startPomodoroForTask(id) {
  state.timer.taskId = id;
  state.timer.mode = "focus";
  state.timer.remaining = timerSecondsForMode("focus");
  state.timer.running = true;
  state.timer.lastTick = Date.now();
  saveState();
  render();
  showToast("Помодоро запущен");
}

function startTimer() {
  state.timer.running = true;
  state.timer.lastTick = Date.now();
  saveState();
  renderTimerWidgets();
}

function pauseTimer() {
  state.timer.running = false;
  state.timer.lastTick = null;
  saveState();
  renderTimerWidgets();
}

function resetTimer() {
  state.timer.running = false;
  state.timer.remaining = timerSecondsForMode(state.timer.mode);
  state.timer.lastTick = null;
  saveState();
  renderTimerWidgets();
}

function setTimerMode(mode) {
  if (!["focus", "short", "long"].includes(mode)) return;
  state.timer.mode = mode;
  state.timer.running = false;
  state.timer.remaining = timerSecondsForMode(mode);
  state.timer.lastTick = null;
  saveState();
  render();
}

function tickTimer() {
  if (!state.timer.running) return;
  const now = Date.now();
  const last = state.timer.lastTick || now;
  const elapsed = Math.max(1, Math.floor((now - last) / 1000));
  if (elapsed <= 0) return;
  state.timer.remaining -= elapsed;
  state.timer.lastTick = now;

  if (state.timer.remaining <= 0) completeTimerSession();
  saveState();
  renderTimerWidgets();
}

function completeTimerSession() {
  beep();
  notify("Помодоро завершён", nextTimerMessage());
  if (state.timer.mode === "focus") {
    state.timer.cycle += 1;
    const isLong = state.timer.cycle % state.settings.sessionsBeforeLongBreak === 0;
    state.timer.mode = isLong ? "long" : "short";
  } else {
    state.timer.mode = "focus";
  }
  state.timer.remaining = timerSecondsForMode(state.timer.mode);
  state.timer.running = false;
  state.timer.lastTick = null;
  showToast(nextTimerMessage());
}

function nextTimerMessage() {
  if (state.timer.mode === "focus") return "Фокус завершён. Время перерыва.";
  return "Перерыв завершён. Можно вернуться к фокусу.";
}

function renderTimerWidgets() {
  document.querySelectorAll("[data-timer-value]").forEach((element) => {
    element.textContent = formatSeconds(state.timer.remaining);
  });
  document.querySelectorAll("[data-timer-label]").forEach((element) => {
    element.textContent = `${timerModeLabel(state.timer.mode)} · цикл ${state.timer.cycle + 1}`;
  });
}

function resetTimerRemainingIfNeeded() {
  if (!Number.isFinite(state.timer.remaining) || state.timer.remaining <= 0) {
    state.timer.remaining = timerSecondsForMode(state.timer.mode);
  }
}

function timerSecondsForMode(mode) {
  if (mode === "short") return state.settings.shortBreakMinutes * 60;
  if (mode === "long") return state.settings.longBreakMinutes * 60;
  return state.settings.focusMinutes * 60;
}

function timerModeLabel(mode) {
  if (mode === "short") return "Короткий перерыв";
  if (mode === "long") return "Длинный перерыв";
  return "Фокус";
}

function requestNotifications() {
  if (!("Notification" in window)) {
    showToast("Браузер не поддерживает уведомления");
    return;
  }
  Notification.requestPermission().then((permission) => {
    state.settings.notifications = permission === "granted";
    saveState();
    showToast(permission === "granted" ? "Уведомления включены" : "Уведомления не включены");
  });
}

function notify(title, body) {
  if (state.settings.notifications && "Notification" in window && Notification.permission === "granted") {
    new Notification(title, { body });
  }
}

function beep() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 720;
    gain.gain.setValueAtTime(0.001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.36);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.4);
  } catch (error) {
    console.warn("Не удалось проиграть звук", error);
  }
}

function renderGlobalProgress() {
  const total = state.tasks.length;
  const done = state.tasks.filter((task) => task.status === "done").length;
  const blocked = state.tasks.filter((task) => task.status === "blocked").length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const todayTop = state.tasks
    .filter((task) => task.date === toISODate(new Date()) && task.status !== "done")
    .sort(sortByPriorityAndTime)[0];

  els.successPercent.textContent = `${percent}%`;
  els.successFill.style.width = `${percent}%`;
  els.successMeta.textContent = `${done} готово · ${blocked} на стопе · ${total} всего`;
  els.sidebarDoneText.textContent = `${percent}% готово`;
  els.sidebarDoneBar.style.width = `${percent}%`;
  els.sidebarFocus.textContent = todayTop ? todayTop.title : "Нет выбранной задачи";
}

function filteredTasks() {
  const query = (state.ui.search || "").trim().toLowerCase();
  if (!query) return [...state.tasks];
  return state.tasks.filter((task) =>
    [task.title, task.description, task.category, task.strategy, task.plan, task.kpi, task.justification]
      .join(" ")
      .toLowerCase()
      .includes(query),
  );
}

function priorityScore(item) {
  const p = item.priority || {};
  if (item.priorityMethod === "RICE") {
    return Math.round((Number(p.reach || 1) * Number(p.impact || 1) * Number(p.confidence || 1)) / Math.max(Number(p.effort || 1), 1));
  }
  return Math.round(Number(p.impact || 1) * Number(p.confidence || 1) * Number(p.ease || 1));
}

function priorityLevel(item) {
  const score = priorityScore(item);
  if (item.priorityMethod === "RICE") {
    if (score >= 70) return "high";
    if (score >= 30) return "medium";
    return "low";
  }
  if (score >= 420) return "high";
  if (score >= 160) return "medium";
  return "low";
}

function createPriorityDraft(title, method, deadline) {
  const text = `${title} ${deadline || ""}`.toLowerCase();
  const urgent = /(срочно|дедлайн|экзамен|завтра|сегодня|клиент|релиз)/.test(text);
  const strategic = /(проект|цель|стратег|портфолио|здоров|карьер|продукт)/.test(text);
  const easy = /(позвонить|написать|купить|отправить|проверить)/.test(text);
  const impact = clamp((urgent ? 8 : 5) + (strategic ? 1 : 0), 1, 10);
  const confidence = urgent || easy ? 8 : 6;
  const ease = easy ? 8 : strategic ? 4 : 6;
  const reach = strategic ? 8 : urgent ? 7 : 5;
  const effort = easy ? 3 : strategic ? 7 : 5;

  if (method === "RICE") return { reach, impact, confidence, effort, ease };
  return { impact, confidence, ease, reach, effort };
}

function createAssistantDraft(title, deadline) {
  const safeTitle = title.trim() || "цель";
  const timeBox = deadline ? `до ${formatShortDate(parseISODate(deadline))}` : "в ближайшем рабочем цикле";
  return {
    strategy: `Сначала определить минимальный полезный результат по цели «${safeTitle}», затем выполнить работу короткими проверяемыми шагами.`,
    plan: `1. Уточнить критерий готовности.\n2. Разбить цель на 3-5 малых шагов.\n3. Выполнить первый шаг в помодоро-сессии.\n4. Проверить результат и перенести остаток в календарь.`,
    kpi: `Готовый результат можно проверить без дополнительных объяснений; ключевые подзадачи закрыты; срок ${timeBox}.`,
    justification: `Цель важна, потому что двигает основной результат и снижает неопределенность следующего действия.`,
    subtasks: [
      `Сформулировать результат для «${safeTitle}»`,
      "Собрать исходные материалы",
      "Сделать первый черновой проход",
      "Проверить KPI и закрыть хвосты",
    ],
  };
}

function inputField(name, label, value, type = "text", required = false, placeholder = "") {
  return `
    <label class="form-field">
      <span>${label}</span>
      <input name="${name}" type="${type}" value="${escapeAttr(value)}" ${required ? "required" : ""} placeholder="${escapeAttr(placeholder)}" />
    </label>
  `;
}

function textareaField(name, label, value = "", placeholder = "") {
  return `
    <label class="form-field full">
      <span>${label}</span>
      <textarea name="${name}" placeholder="${escapeAttr(placeholder)}">${escapeHTML(value)}</textarea>
    </label>
  `;
}

function selectField(name, label, value, options, id = "") {
  return `
    <label class="form-field">
      <span>${label}</span>
      <select name="${name}" ${id ? `id="${id}"` : ""}>
        ${options.map(([optionValue, optionLabel]) => `<option value="${optionValue}" ${value === optionValue ? "selected" : ""}>${optionLabel}</option>`).join("")}
      </select>
    </label>
  `;
}

function rangeField(name, label, value, className = "") {
  return `
    <label class="range-field ${className}">
      <span class="range-meta">
        <span>${label}</span>
        <strong data-range-value="${name}">${value}</strong>
      </span>
      <input data-priority-range name="${name}" type="range" min="1" max="10" value="${value}" />
    </label>
  `;
}

function sortByPriorityAndTime(a, b) {
  return priorityScore(b) - priorityScore(a) || sortByTimeThenPriority(a, b);
}

function sortByTimeThenPriority(a, b) {
  const timeA = a.startTime || "99:99";
  const timeB = b.startTime || "99:99";
  return timeA.localeCompare(timeB) || priorityScore(b) - priorityScore(a);
}

function moveWeek(days) {
  state.ui.weekStart = toISODate(addDays(parseISODate(state.ui.weekStart), days));
  saveState();
  render();
}

function setCurrentWeek() {
  state.ui.weekStart = toISODate(startOfWeek(new Date()));
  saveState();
  render();
}

function moveMonth(delta) {
  const [year, month] = state.ui.monthCursor.split("-").map(Number);
  const next = new Date(year, month - 1 + delta, 1);
  state.ui.monthCursor = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
  state.ui.selectedDate = toISODate(next);
  saveState();
  render();
}

function setCurrentMonth() {
  const now = new Date();
  state.ui.monthCursor = toISODate(now).slice(0, 7);
  state.ui.selectedDate = toISODate(now);
  saveState();
  render();
}

function selectDate(date) {
  state.ui.selectedDate = date;
  saveState();
  render();
}

function setGoalFilter(filter) {
  state.ui.goalFilter = filter;
  saveState();
  render();
}

function exportData() {
  const exportState = JSON.parse(JSON.stringify(state));
  if (exportState.settings) exportState.settings.deepseekApiKey = "";
  const blob = new Blob([JSON.stringify(exportState, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `smart-schedule-${toISODate(new Date())}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(String(reader.result || "{}"));
      state = imported;
      normalizeState();
      render();
      showToast("Импорт выполнен");
    } catch (error) {
      showToast("Не удалось импортировать JSON");
    }
  };
  reader.readAsText(file);
}

function clearAllData() {
  if (!window.confirm("Очистить все локальные данные Smart Schedule?")) return;
  localStorage.removeItem(STORAGE_KEY);
  state = loadState();
  normalizeState();
  render();
  showToast("Данные очищены");
}

function findTask(id) {
  return state.tasks.find((task) => task.id === id);
}

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  els.toastRoot.appendChild(toast);
  window.setTimeout(() => {
    toast.remove();
  }, 3600);
}

function celebrate(x, y) {
  for (let index = 0; index < 12; index += 1) {
    const burst = document.createElement("span");
    const angle = (Math.PI * 2 * index) / 12;
    const distance = 38 + Math.random() * 28;
    burst.className = "burst";
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    burst.style.setProperty("--x", `${Math.cos(angle) * distance}px`);
    burst.style.setProperty("--y", `${Math.sin(angle) * distance}px`);
    document.body.appendChild(burst);
    window.setTimeout(() => burst.remove(), 760);
  }
}

function parseWeekdays(text) {
  const map = {
    пн: 0,
    понедельник: 0,
    вт: 1,
    вторник: 1,
    ср: 2,
    среда: 2,
    чт: 3,
    четверг: 3,
    пт: 4,
    пятница: 4,
    сб: 5,
    суббота: 5,
    вс: 6,
    воскресенье: 6,
  };
  const result = text
    .toLowerCase()
    .split(/[,\s]+/)
    .map((part) => map[part.trim()])
    .filter((value) => Number.isInteger(value));
  return result.length ? [...new Set(result)] : [weekdayIndex(new Date())];
}

function startOfWeek(date) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = weekdayIndex(copy);
  copy.setDate(copy.getDate() - day);
  return copy;
}

function weekdayIndex(date) {
  return (date.getDay() + 6) % 7;
}

function addDays(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function parseISODate(value) {
  if (!value) return new Date();
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatFullDate(date) {
  return new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatDayMonth(date) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatShortDate(date) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function formatSeconds(seconds) {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const rest = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function makeId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function capitalize(value) {
  return value ? value[0].toUpperCase() + value.slice(1) : "";
}

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHTML(value).replaceAll("\n", " ");
}
