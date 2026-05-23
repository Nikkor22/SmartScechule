import React, { useState, useEffect } from "react";
import {
  Plus,
  ListTodo,
  Star,
  Calendar,
  RefreshCw,
  BarChart3,
  HelpCircle,
  CheckSquare,
  Settings,
  Sparkles,
  Cpu,
  Database,
  KeyRound,
  ShieldAlert,
  Flame,
  Trash2,
  Sliders,
  Timer,
  Play
} from "lucide-react";
import WidgetHeader from "./components/WidgetHeader";
import KanbanBoard from "./components/KanbanBoard";
import CalendarSection from "./components/CalendarSection";
import PomodoroWidget from "./components/PomodoroWidget";
import RecurringSection from "./components/RecurringSection";
import SidebarMenu from "./components/SidebarMenu";
import BottomSuccessBar from "./components/BottomSuccessBar";
import TaskModal from "./components/TaskModal";
import { Task, RecurringRule, UserSettings, TaskStatus } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "calendar" | "recurring" | "backlog" | "settings">("dashboard");

  const [tasks, setTasks] = useState<Task[]>(() => {
    const local = localStorage.getItem("smart_schedule_tasks");
    return local ? JSON.parse(local) : [];
  });

  const [rules, setRules] = useState<RecurringRule[]>(() => {
    const local = localStorage.getItem("smart_schedule_rules");
    return local ? JSON.parse(local) : [];
  });

  const [settings, setSettings] = useState<UserSettings>(() => {
    const local = localStorage.getItem("smart_schedule_settings");
    return local
      ? JSON.parse(local)
      : {
          useCustomAi: false,
          providerUrl: "https://openrouter.ai/api/v1",
          customApiKey: "",
          customModel: "deepseek/deepseek-v4-flash",
          pomodoroWork: 25,
          pomodoroShortBreak: 5,
          pomodoroLongBreak: 15,
        };
  });

  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0];
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [newBacklogTitle, setNewBacklogTitle] = useState("");
  const [newBacklogCategory, setNewBacklogCategory] = useState("Идея");
  const [loadingPrioritizeId, setLoadingPrioritizeId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem("smart_schedule_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("smart_schedule_rules", JSON.stringify(rules));
  }, [rules]);

  useEffect(() => {
    localStorage.setItem("smart_schedule_settings", JSON.stringify(settings));
  }, [settings]);

  const handleAddTask = (initialStatus: TaskStatus = "план", explicitDate: string = "") => {
    const newTask: Task = {
      id: String(Date.now()),
      title: "Новая задача",
      description: "",
      category: explicitDate ? "План" : "Бэклог",
      date: explicitDate || (initialStatus !== "план" ? new Date().toISOString().split("T")[0] : ""),
      deadline: "",
      time: "",
      status: initialStatus,
      strategy: "",
      plan: "",
      kpi: "",
      justification: "",
      subtasks: [],
      prioritization: {
        type: "RICE",
        reach: 5,
        impact: 5,
        confidence: 5,
        ease: 5,
        effort: 5,
        score: 125,
        justification: "",
      },
      createdAt: new Date().toISOString(),
    };
    setTasks([newTask, ...tasks]);
    setEditingTask(newTask);
  };

  const handleCreateBacklog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBacklogTitle.trim()) return;
    const newTask: Task = {
      id: String(Date.now()),
      title: newBacklogTitle.trim(),
      description: "",
      category: newBacklogCategory,
      date: "",
      deadline: "",
      time: "",
      status: "план",
      strategy: "",
      plan: "",
      kpi: "",
      justification: "",
      subtasks: [],
      prioritization: {
        type: "RICE",
        reach: 5,
        impact: 5,
        confidence: 5,
        ease: 5,
        effort: 5,
        score: 125,
        justification: "",
      },
      createdAt: new Date().toISOString(),
    };
    setTasks([newTask, ...tasks]);
    setNewBacklogTitle("");
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
  };

  const handleSaveTask = (updatedTask: Task) => {
    setTasks(tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t)));
    setEditingTask(null);
  };

  const handleDeleteTask = (id: string) => {
    if (confirm("Вы уверены, что хотите удалить эту задачу?")) {
      setTasks(tasks.filter((t) => t.id !== id));
      if (editingTask?.id === id) {
        setEditingTask(null);
      }
    }
  };

  const handleStatusChange = (id: string, newStatus: TaskStatus) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, status: newStatus } : t)));
  };

  const handleDateChange = (id: string, newDate: string) => {
    setTasks(tasks.map((t) => (t.id === id ? { ...t, date: newDate } : t)));
  };

  const handleScoreAdjust = (taskId: string, key: "reach" | "impact" | "confidence" | "effort" | "ease" | "type", value: any) => {
    setTasks(tasks.map((t) => {
      if (t.id !== taskId) return t;
      const prio = { ...t.prioritization };
      if (key === "type") {
        prio.type = value as "ICE" | "RICE";
      } else {
        prio[key] = value as number;
      }
      prio.score = prio.type === "ICE"
        ? prio.impact * prio.confidence * prio.ease
        : (prio.reach * prio.impact * prio.confidence) / Math.max(1, prio.effort);
      return { ...t, prioritization: prio };
    }));
  };

  const triggerInlineAiPrioritization = async (task: Task) => {
    setLoadingPrioritizeId(task.id);
    try {
      const response = await fetch("/api/ai/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: task.title,
          description: task.description,
          category: task.category,
          metricType: task.prioritization?.type || "RICE",
          customApiKey: settings.useCustomAi ? settings.customApiKey : undefined,
          providerUrl: settings.useCustomAi ? settings.providerUrl : undefined,
          customModel: settings.useCustomAi ? settings.customModel : undefined,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setTasks(prev => prev.map(t => {
          if (t.id !== task.id) return t;
          const updatedPrio = {
            type: task.prioritization?.type || "RICE",
            reach: data.reach ?? task.prioritization?.reach ?? 5,
            impact: data.impact ?? task.prioritization?.impact ?? 5,
            confidence: data.confidence ?? task.prioritization?.confidence ?? 5,
            ease: data.ease ?? task.prioritization?.ease ?? 5,
            effort: data.effort ?? task.prioritization?.effort ?? 5,
            justification: data.justification ?? "AI заполнение выполнено.",
            score: 0
          };
          updatedPrio.score = updatedPrio.type === "ICE"
            ? updatedPrio.impact * updatedPrio.confidence * updatedPrio.ease
            : (updatedPrio.reach * updatedPrio.impact * updatedPrio.confidence) / Math.max(1, updatedPrio.effort);
          return { ...t, prioritization: updatedPrio };
        }));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPrioritizeId(null);
    }
  };

  const handleAddRule = (newRule: Omit<RecurringRule, "id" | "createdAt">) => {
    const rule: RecurringRule = {
      ...newRule,
      id: String(Date.now()),
      createdAt: new Date().toISOString(),
    };
    setRules([...rules, rule]);
  };

  const handleDeleteRule = (id: string) => {
    if (confirm("Вы уверены, что хотите удалить это регулярное правило?")) {
      setRules(rules.filter((r) => r.id !== id));
    }
  };

  const generateRecurringInstancesForRule = (rule: RecurringRule, currentTasks: Task[]): Task[] => {
    const today = new Date();
    const newTasks: Task[] = [];

    for (let i = 0; i < 42; i++) {
      const d = new Date();
      d.setDate(today.getDate() + i);
      const dayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

      let matches = false;
      if (rule.frequency === "daily") {
        matches = true;
      } else if (rule.frequency === "weekly") {
        matches = rule.daysOfWeek.includes(d.getDay());
      } else if (rule.frequency === "monthly") {
        matches = d.getDate() === rule.dayOfMonth;
      }

      if (matches) {
        const duplicate = currentTasks.some(
          (t) => t.title.toLowerCase() === rule.title.toLowerCase() && t.date === dayStr
        ) || newTasks.some(
          (t) => t.title.toLowerCase() === rule.title.toLowerCase() && t.date === dayStr
        );

        if (!duplicate) {
          newTasks.push({
            id: `rec-${rule.id}-${dayStr}`,
            title: rule.title,
            description: rule.description,
            category: rule.category || "Рутина",
            date: dayStr,
            deadline: "",
            time: "",
            status: "план",
            strategy: "",
            plan: "",
            kpi: "",
            justification: "",
            subtasks: [],
            prioritization: {
              type: "RICE",
              reach: 5,
              impact: 5,
              confidence: 5,
              ease: 5,
              effort: 5,
              score: 125,
              justification: "",
            },
            createdAt: new Date().toISOString(),
          });
        }
      }
    }

    return newTasks;
  };

  const handleGenerateInstances = (ruleId: string) => {
    const rule = rules.find((r) => r.id === ruleId);
    if (!rule) return;
    const newInstances = generateRecurringInstancesForRule(rule, tasks);
    if (newInstances.length > 0) {
      setTasks([...tasks, ...newInstances]);
      alert(`Сгенерировано ${newInstances.length} новых экземпляров на ближайшие 6 недель!`);
    } else {
      alert("Все дела на ближайшие 6 недель уже сгенерированы.");
    }
  };

  const handleGenerateAllInstances = () => {
    let accumulatedNewInstances: Task[] = [];
    let updatedTasksList = [...tasks];

    for (const rule of rules) {
      const ruleInstances = generateRecurringInstancesForRule(rule, updatedTasksList);
      accumulatedNewInstances = [...accumulatedNewInstances, ...ruleInstances];
      updatedTasksList = [...updatedTasksList, ...ruleInstances];
    }

    if (accumulatedNewInstances.length > 0) {
      setTasks(updatedTasksList);
      alert(`Успех! Сгенерировано всего ${accumulatedNewInstances.length} дел по всем правилам на 6 недель.`);
    } else {
      alert("Все запланированные сессии уже существуют в календаре.");
    }
  };

  const handleExportBackup = () => {
    const sanitizedSettings = { ...settings, customApiKey: "" };
    const backupData = { version: "1.0", tasks, rules, settings: sanitizedSettings };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `smart_schedule_backup_${new Date().toISOString().split("T")[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.tasks || data.rules) {
          if (data.tasks) setTasks(data.tasks);
          if (data.rules) setRules(data.rules);
          if (data.settings) {
            setSettings({ ...data.settings, customApiKey: settings.customApiKey });
          }
          alert("Импорт резервной копии завершен успешно!");
        } else {
          alert("Неверный формат файла резервной копии.");
        }
      } catch (err) {
        alert("Ошибка парсинга резервной копии: " + err);
      }
    };
    reader.readAsText(file);
  };

  const filteredTasks = tasks.filter((task) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      task.title.toLowerCase().includes(query) ||
      task.description.toLowerCase().includes(query) ||
      task.category.toLowerCase().includes(query)
    );
  });

  const backlogUnscheduledTasks = filteredTasks
    .filter((t) => !t.date)
    .sort((a, b) => {
      const bScore = b.prioritization ? b.prioritization.score : 0;
      const aScore = a.prioritization ? a.prioritization.score : 0;
      return bScore - aScore;
    });

  const sessionsMetric = Math.floor(tasks.filter(t => t.status === "готово").length / 2);

  return (
    <div className="flex h-screen w-screen bg-[#070709] text-neutral-200 overflow-hidden font-sans select-none antialiased">

      <SidebarMenu
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        tasks={tasks}
        sessionsCompleted={sessionsMetric}
      />

      <div className="flex-1 flex flex-col justify-between overflow-hidden relative">

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6 pb-20">

          {activeTab === "dashboard" && (
            <div className="space-y-6">
              <WidgetHeader
                tasks={tasks}
                onOpenSettings={() => setActiveTab("settings")}
                onExport={handleExportBackup}
                onImport={handleImportBackup}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
              />

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-8">
                  <KanbanBoard
                    tasks={filteredTasks}
                    onAddTask={(status) => handleAddTask(status, new Date().toISOString().split("T")[0])}
                    onEditTask={handleEditTask}
                    onDeleteTask={handleDeleteTask}
                    onStatusChange={handleStatusChange}
                  />
                </div>

                <div className="xl:col-span-4 sticky top-0">
                  <PomodoroWidget
                    tasks={tasks}
                    workMin={settings.pomodoroWork}
                    shortBreakMin={settings.pomodoroShortBreak}
                    longMin={settings.pomodoroLongBreak}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === "calendar" && (
            <div className="space-y-5">
              <div className="border-b border-white/5 pb-3">
                <h2 className="text-base font-bold text-white tracking-tight">Календарь-планировщик дней</h2>
                <p className="text-[11px] text-neutral-500 mt-1">Определяйте даты выполнения в недельной ленте или интерактивной месячной сетке задач</p>
              </div>

              <CalendarSection
                tasks={filteredTasks}
                onAddTask={(date) => handleAddTask("план", date)}
                onEditTask={handleEditTask}
                onDeleteTask={handleDeleteTask}
                onStatusChange={handleStatusChange}
                onDateChange={handleDateChange}
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
              />
            </div>
          )}

          {activeTab === "recurring" && (
            <div className="space-y-4">
              <div className="border-b border-white/5 pb-3">
                <h2 className="text-base font-bold text-white tracking-tight">Расписание циклов и рутины</h2>
                <p className="text-[11px] text-neutral-500 mt-1">Запланируйте циклические регулярные спортивные созвоны, рутины и генерируйте их скопом</p>
              </div>

              <RecurringSection
                rules={rules}
                tasks={tasks}
                onAddRule={handleAddRule}
                onDeleteRule={handleDeleteRule}
                onGenerateInstances={handleGenerateInstances}
                onGenerateAllInstances={handleGenerateAllInstances}
              />
            </div>
          )}

          {activeTab === "backlog" && (
            <div className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 border-b border-white/5 pb-4">
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight">Бэклог и приоритизация ICE / RICE</h2>
                  <p className="text-[11px] text-neutral-500 mt-1">Влияние, охват и сложность для взвешенного выбора самых многообещающих дел</p>
                </div>

                <form onSubmit={handleCreateBacklog} className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={newBacklogTitle}
                    onChange={(e) => setNewBacklogTitle(e.target.value)}
                    placeholder="Новая идея / дело в бэклог..."
                    className="px-3 py-1.5 bg-black/40 border border-white/8 rounded-xl text-xs text-neutral-200 focus:outline-none focus:border-white/20 w-52"
                    style={{ userSelect: "text" }}
                  />
                  <select
                    value={newBacklogCategory}
                    onChange={(e) => setNewBacklogCategory(e.target.value)}
                    className="px-2 py-1.5 bg-black/40 border border-[#23232c] text-neutral-400 text-xs rounded-xl focus:outline-none"
                  >
                    <option value="Идея">Идея</option>
                    <option value="Работа">Работа</option>
                    <option value="Развитие">Развитие</option>
                    <option value="Спорт">Спорт</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/15 hover:bg-emerald-500/20 text-emerald-400 text-xs font-bold rounded-xl cursor-pointer transition-all"
                  >
                    + Создать
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {backlogUnscheduledTasks.length === 0 ? (
                  <div className="lg:col-span-2 text-center py-16 border border-dashed border-white/5 rounded-3xl flex flex-col justify-center items-center bg-black/10">
                    <Sliders className="w-10 h-10 text-neutral-600 mb-2" />
                    <p className="text-xs text-neutral-550 font-medium">Ваш бэклог пуст</p>
                    <p className="text-[10px] text-neutral-600 mt-1 max-w-xs leading-normal">
                      Добавьте идеи справа сверху без указания даты в календаре, затем оцените их баллы!
                    </p>
                  </div>
                ) : (
                  backlogUnscheduledTasks.map((t) => {
                    const typeVal = t.prioritization?.type || "RICE";
                    const reachVal = t.prioritization?.reach || 5;
                    const impactVal = t.prioritization?.impact || 5;
                    const confidenceVal = t.prioritization?.confidence || 5;
                    const easeVal = t.prioritization?.ease || 5;
                    const effortVal = t.prioritization?.effort || 5;
                    const scoreVal = t.prioritization ? t.prioritization.score : 125;
                    const comment = t.prioritization?.justification || "";

                    return (
                      <div
                        key={t.id}
                        className="bg-[#111113] border border-white/5 rounded-3xl p-5 flex flex-col justify-between hover:border-white/12 transition-all shadow-lg"
                      >
                        <div className="space-y-4">
                          <div className="flex justify-between items-start gap-4 border-b border-white/5 pb-2.5">
                            <div className="min-w-0">
                              <span className="text-[9px] font-mono bg-black/45 border border-white/5 text-neutral-550 px-2 py-0.5 rounded-lg font-bold">
                                {t.category || "Идея"}
                              </span>
                              <h3 className="text-xs font-bold text-white mt-2 truncate max-w-[200px]">{t.title}</h3>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="flex bg-black p-0.5 rounded-lg text-[9px] border border-white/5">
                                <button
                                  onClick={() => handleScoreAdjust(t.id, "type", "ICE")}
                                  className={`px-2 py-0.5 rounded transition-all font-bold ${typeVal === "ICE" ? "bg-white/10 text-white" : "text-neutral-500"}`}
                                >
                                  ICE
                                </button>
                                <button
                                  onClick={() => handleScoreAdjust(t.id, "type", "RICE")}
                                  className={`px-2 py-0.5 rounded transition-all font-bold ${typeVal === "RICE" ? "bg-white/10 text-white" : "text-neutral-500"}`}
                                >
                                  RICE
                                </button>
                              </div>
                              <span className="text-xs font-mono font-extrabold text-[#27C93F] bg-emerald-500/10 border border-emerald-500/10 px-2.5 py-1 rounded-xl">
                                {scoreVal.toFixed(0)}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            {typeVal === "RICE" && (
                              <div className="space-y-1">
                                <div className="flex justify-between text-[9px] text-[#8686a3] font-semibold uppercase tracking-wider font-mono">
                                  <span>Reach / Охват:</span>
                                  <span className="font-bold text-white">{reachVal}</span>
                                </div>
                                <input
                                  type="range" min="1" max="10" value={reachVal}
                                  onChange={(e) => handleScoreAdjust(t.id, "reach", parseInt(e.target.value))}
                                  className="w-full accent-emerald-500 h-1 rounded bg-white/5 cursor-pointer"
                                />
                              </div>
                            )}

                            <div className="space-y-1">
                              <div className="flex justify-between text-[9px] text-[#8686a3] font-semibold uppercase tracking-wider font-mono">
                                <span>Impact / Влияние:</span>
                                <span className="font-bold text-white">{impactVal}</span>
                              </div>
                              <input
                                type="range" min="1" max="10" value={impactVal}
                                onChange={(e) => handleScoreAdjust(t.id, "impact", parseInt(e.target.value))}
                                className="w-full accent-emerald-500 h-1 rounded bg-white/5 cursor-pointer"
                              />
                            </div>

                            <div className="space-y-1">
                              <div className="flex justify-between text-[9px] text-[#8686a3] font-semibold uppercase tracking-wider font-mono">
                                <span>Confidence / Доверие:</span>
                                <span className="font-bold text-white">{confidenceVal}</span>
                              </div>
                              <input
                                type="range" min="1" max="10" value={confidenceVal}
                                onChange={(e) => handleScoreAdjust(t.id, "confidence", parseInt(e.target.value))}
                                className="w-full accent-emerald-500 h-1 rounded bg-white/5 cursor-pointer"
                              />
                            </div>

                            {typeVal === "ICE" ? (
                              <div className="space-y-1">
                                <div className="flex justify-between text-[9px] text-[#8686a3] font-semibold uppercase tracking-wider font-mono">
                                  <span>Ease / Легкость:</span>
                                  <span className="font-bold text-white">{easeVal}</span>
                                </div>
                                <input
                                  type="range" min="1" max="10" value={easeVal}
                                  onChange={(e) => handleScoreAdjust(t.id, "ease", parseInt(e.target.value))}
                                  className="w-full accent-emerald-500 h-1 rounded bg-white/5 cursor-pointer"
                                />
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <div className="flex justify-between text-[9px] text-[#8686a3] font-semibold uppercase tracking-wider font-mono text-red-400">
                                  <span>Effort / Сложность:</span>
                                  <span className="font-bold">{effortVal}</span>
                                </div>
                                <input
                                  type="range" min="1" max="10" value={effortVal}
                                  onChange={(e) => handleScoreAdjust(t.id, "effort", parseInt(e.target.value))}
                                  className="w-full accent-red-500 h-1 rounded bg-white/5 cursor-pointer"
                                />
                              </div>
                            )}
                          </div>

                          {comment && (
                            <p className="text-[10px] text-neutral-500 leading-relaxed font-mono italic max-w-lg mt-2 truncate bg-black/20 p-2 rounded-xl border border-white/5">
                              🤖 {comment}
                            </p>
                          )}
                        </div>

                        <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between gap-2.5">
                          <button
                            onClick={() => triggerInlineAiPrioritization(t)}
                            disabled={loadingPrioritizeId === t.id}
                            className="text-[10px] text-amber-400 flex items-center gap-1 bg-amber-500/10 border border-amber-500/15 px-2.5 py-1 rounded-xl cursor-pointer hover:bg-amber-500/20 disabled:opacity-50"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            {loadingPrioritizeId === t.id ? "Оцениваем..." : "AI Оценить"}
                          </button>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleDateChange(t.id, new Date().toISOString().split("T")[0])}
                              className="px-3 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-400 border border-emerald-500/15 rounded-xl font-bold font-mono text-[9px] uppercase tracking-wider"
                            >
                              Сегодня
                            </button>
                            <button
                              onClick={() => handleEditTask(t)}
                              className="p-1 px-2.5 bg-white/5 border border-white/10 text-neutral-300 hover:text-white rounded-xl text-[10px]"
                            >
                              Правка
                            </button>
                            <button
                              onClick={() => handleDeleteTask(t.id)}
                              className="p-1.5 bg-white/5 hover:bg-red-500/10 text-neutral-500 hover:text-red-400 border border-white/8 rounded-xl"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="max-w-2xl mx-auto space-y-6 pt-2">
              <div className="border-b border-white/5 pb-3">
                <h2 className="text-base font-bold text-white tracking-tight">Настройки окружения Smart Schedule</h2>
                <p className="text-[11px] text-neutral-500 mt-1">Определяйте искусственный интеллект для стратегий (DeepSeek, OpenRouter) и длительность таймеров</p>
              </div>

              <div className="bg-[#111113]/90 border border-white/5 rounded-3xl p-6 space-y-5 shadow-xl">
                <h3 className="text-xs text-neutral-300 font-mono tracking-wider uppercase font-extrabold flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" /> Интеллектуальные модули (OpenRouter / DeepSeek)
                </h3>

                <div className="flex items-center justify-between border-b border-white/5 pb-3.5">
                  <div>
                    <p className="text-xs font-semibold text-neutral-200">Собственный провайдер (API ключ)</p>
                    <p className="text-[10px] text-neutral-500 mt-0.5">Разрешает подключать API ключи к кастомным URL</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.useCustomAi}
                      onChange={(e) => setSettings({ ...settings, useCustomAi: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-white/10 rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:rounded-full after:transition-all after:w-3.5 after:h-3.5 peer-checked:after:bg-black" />
                  </label>
                </div>

                {!settings.useCustomAi ? (
                  <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-4 text-[11px] text-neutral-400 leading-relaxed font-sans shadow-inner">
                    ⚡ <strong className="text-neutral-200">Режим без настройки:</strong> Система автоматически использует бесплатный предустановленный провайдер <code className="px-1.5 py-0.2 bg-black/40 rounded text-[10px] font-mono text-emerald-400">Gemini-2.0-Flash</code>. Задайте <code className="px-1 py-0.2 bg-black/30 rounded font-mono text-[10px]">GEMINI_API_KEY</code> в файле <code className="px-1 py-0.2 bg-black/30 rounded font-mono text-[10px]">.env</code> для активации.
                  </div>
                ) : (
                  <div className="space-y-4 pt-1">
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-mono flex items-center gap-1.5 uppercase font-bold tracking-wider">
                        <Database className="w-3.5 h-3.5" /> Base URL вашего провайдера
                      </label>
                      <input
                        type="text"
                        value={settings.providerUrl}
                        onChange={(e) => setSettings({ ...settings, providerUrl: e.target.value })}
                        placeholder="https://openrouter.ai/api/v1"
                        className="w-full px-3 py-2.5 bg-black/35 border border-white/8 rounded-xl text-xs text-neutral-200 font-mono focus:outline-none"
                        style={{ userSelect: "text" }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-mono flex items-center gap-1.5 uppercase font-bold tracking-wider">
                        <KeyRound className="w-3.5 h-3.5" /> API-ключ провайдера
                      </label>
                      <input
                        type="password"
                        value={settings.customApiKey}
                        onChange={(e) => setSettings({ ...settings, customApiKey: e.target.value })}
                        placeholder="sk-or-v1-..."
                        className="w-full px-3 py-2.5 bg-black/35 border border-white/8 rounded-xl text-xs text-neutral-200 font-mono focus:outline-none"
                        style={{ userSelect: "text" }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-mono uppercase font-bold tracking-wider">Кодовое наименование модели</label>
                      <input
                        type="text"
                        value={settings.customModel}
                        onChange={(e) => setSettings({ ...settings, customModel: e.target.value })}
                        placeholder="deepseek/deepseek-v4-flash"
                        className="w-full px-3 py-2.5 bg-black/35 border border-white/8 rounded-xl text-xs text-neutral-200 font-mono focus:outline-none"
                        style={{ userSelect: "text" }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-[#111113]/90 border border-white/5 rounded-3xl p-6 space-y-5 shadow-xl">
                <h3 className="text-xs text-neutral-300 font-mono tracking-wider uppercase font-extrabold flex items-center gap-2">
                  <Timer className="w-4 h-4 text-emerald-400" /> Длительность сессий Фокуса (минуты)
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider">Рабочая сессия</label>
                    <input
                      type="number" min="1" value={settings.pomodoroWork}
                      onChange={(e) => setSettings({ ...settings, pomodoroWork: Math.max(1, parseInt(e.target.value) || 25) })}
                      className="w-full px-3 py-2 bg-black/35 border border-white/8 text-neutral-200 rounded-xl text-xs text-center font-mono focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider">Короткий перерыв</label>
                    <input
                      type="number" min="1" value={settings.pomodoroShortBreak}
                      onChange={(e) => setSettings({ ...settings, pomodoroShortBreak: Math.max(1, parseInt(e.target.value) || 5) })}
                      className="w-full px-3 py-2 bg-black/35 border border-white/8 text-neutral-200 rounded-xl text-xs text-center font-mono focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider">Длинный перерыв</label>
                    <input
                      type="number" min="1" value={settings.pomodoroLongBreak}
                      onChange={(e) => setSettings({ ...settings, pomodoroLongBreak: Math.max(1, parseInt(e.target.value) || 15) })}
                      className="w-full px-3 py-2 bg-black/35 border border-white/8 text-neutral-200 rounded-xl text-xs text-center font-mono focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-[#111113]/90 border border-white/5 rounded-3xl p-6 space-y-4 shadow-xl text-[11px] text-neutral-400">
                <h3 className="text-xs text-neutral-300 font-mono tracking-wider uppercase font-extrabold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-neutral-500" /> О приложении
                </h3>
                <div className="bg-black/35 border border-white/5 rounded-2xl p-4 space-y-3 font-sans">
                  <p>
                    <span className="text-neutral-200 font-semibold">Smart Schedule</span> — локальный инструмент личной продуктивности.
                    Данные сохраняются в <code className="px-1 py-0.5 bg-black/30 rounded border border-white/5 text-[10px] font-mono">localStorage</code> браузера и защищены от внешнего трекинга.
                  </p>
                  <p>Используйте функцию экспорта для создания резервных копий.</p>
                  <div className="flex gap-2 pt-2 border-t border-white/5 mt-2 text-[10px] text-neutral-400">
                    <span className="flex items-center gap-1 font-mono">
                      <ShieldAlert className="w-3.5 h-3.5 text-neutral-500" /> 100% Конфиденциально · Electron Desktop App
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <BottomSuccessBar tasks={tasks} />
      </div>

      <TaskModal
        isOpen={editingTask !== null}
        onClose={() => setEditingTask(null)}
        task={editingTask}
        onSave={handleSaveTask}
        settings={settings}
      />
    </div>
  );
}
