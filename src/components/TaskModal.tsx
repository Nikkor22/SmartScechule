import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Sparkles, Sliders, Calendar, PlayCircle, Loader2, Award, Briefcase, Plus, Trash2, CheckSquare } from "lucide-react";
import { Task, TaskStatus, SubTask, TaskPrioritization, UserSettings } from "../types";

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  task: Task | null;
  onSave: (updatedTask: Task) => void;
  settings: UserSettings;
}

export default function TaskModal({
  isOpen,
  onClose,
  task,
  onSave,
  settings,
}: TaskModalProps) {
  // Local state for all fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Иное");
  const [date, setDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [time, setTime] = useState("");
  const [status, setStatus] = useState<TaskStatus>("план");

  // Strategic state
  const [strategy, setStrategy] = useState("");
  const [plan, setPlan] = useState("");
  const [kpi, setKpi] = useState("");
  const [justification, setJustification] = useState("");
  const [subtasks, setSubtasks] = useState<SubTask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState("");

  // Prioritization state
  const [pType, setPType] = useState<"ICE" | "RICE">("RICE");
  const [pReach, setPReach] = useState(5);
  const [pImpact, setPImpact] = useState(5);
  const [pConfidence, setPConfidence] = useState(5);
  const [pEase, setPEase] = useState(5);
  const [pEffort, setPEffort] = useState(5);
  const [pJustification, setPJustification] = useState("");

  // Loading animations state
  const [isPrioritizingAI, setIsPrioritizingAI] = useState(false);
  const [isStrategizingAI, setIsStrategizingAI] = useState(false);

  // Synchronise state when task updates
  useEffect(() => {
    if (task) {
      setTitle(task.title || "");
      setDescription(task.description || "");
      setCategory(task.category || "Общее");
      setDate(task.date || "");
      setDeadline(task.deadline || "");
      setTime(task.time || "");
      setStatus(task.status || "план");

      setStrategy(task.strategy || "");
      setPlan(task.plan || "");
      setKpi(task.kpi || "");
      setJustification(task.justification || "");
      setSubtasks(task.subtasks || []);

      if (task.prioritization) {
        setPType(task.prioritization.type || "RICE");
        setPReach(task.prioritization.reach || 5);
        setPImpact(task.prioritization.impact || 5);
        setPConfidence(task.prioritization.confidence || 5);
        setPEase(task.prioritization.ease || 5);
        setPEffort(task.prioritization.effort || 5);
        setPJustification(task.prioritization.justification || "");
      } else {
        setPType("RICE");
        setPReach(5);
        setPImpact(5);
        setPConfidence(5);
        setPEase(5);
        setPEffort(5);
        setPJustification("");
      }
    }
  }, [task, isOpen]);

  if (!isOpen || !task) return null;

  // Calculate scores
  const score = pType === "ICE"
    ? pImpact * pConfidence * pEase
    : (pReach * pImpact * pConfidence) / Math.max(1, pEffort);

  const calculateScoreCustom = (typeVal: "ICE" | "RICE", reachVal: number, impactVal: number, confidenceVal: number, easeVal: number, effortVal: number) => {
    return typeVal === "ICE"
      ? impactVal * confidenceVal * easeVal
      : (reachVal * impactVal * confidenceVal) / Math.max(1, effortVal);
  };

  const handleLocalSave = () => {
    const calculatedScore = calculateScoreCustom(pType, pReach, pImpact, pConfidence, pEase, pEffort);
    const updated: Task = {
      ...task,
      title,
      description,
      category,
      date,
      deadline,
      time,
      status,
      strategy,
      plan,
      kpi,
      justification,
      subtasks,
      prioritization: {
        type: pType,
        reach: pReach,
        impact: pImpact,
        confidence: pConfidence,
        ease: pEase,
        effort: pEffort,
        score: calculatedScore,
        justification: pJustification,
      },
    };
    onSave(updated);
  };

  // Add subtask
  const handleAddSubtask = () => {
    if (!newSubtaskTitle.trim()) return;
    const newSub: SubTask = {
      id: String(Date.now()),
      title: newSubtaskTitle.trim(),
      completed: false,
    };
    setSubtasks([...subtasks, newSub]);
    setNewSubtaskTitle("");
  };

  // Toggle subtask
  const toggleSubtask = (id: string) => {
    setSubtasks(subtasks.map((s) => (s.id === id ? { ...s, completed: !s.completed } : s)));
  };

  // Delete subtask
  const deleteSubtask = (id: string) => {
    setSubtasks(subtasks.filter((s) => s.id !== id));
  };

  // AI Calling: Prioritization filling
  const triggerAiPrioritization = async () => {
    setIsPrioritizingAI(true);
    try {
      const response = await fetch("/api/ai/prioritize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          metricType: pType,
          customApiKey: settings.useCustomAi ? settings.customApiKey : undefined,
          providerUrl: settings.useCustomAi ? settings.providerUrl : undefined,
          customModel: settings.useCustomAi ? settings.customModel : undefined,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.impact !== undefined) {
          setPReach(data.reach ?? pReach);
          setPImpact(data.impact ?? pImpact);
          setPConfidence(data.confidence ?? pConfidence);
          setPEase(data.ease ?? pEase);
          setPEffort(data.effort ?? pEffort);
          setPJustification(data.justification ?? "AI заполнение выполнено.");
        }
      } else {
        console.error("Prioritize AI error response:", await response.text());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsPrioritizingAI(false);
    }
  };

  // AI Calling: Strategic filling
  const triggerAiStrategicExpansion = async () => {
    setIsStrategizingAI(true);
    try {
      const response = await fetch("/api/ai/strategic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          customApiKey: settings.useCustomAi ? settings.customApiKey : undefined,
          providerUrl: settings.useCustomAi ? settings.providerUrl : undefined,
          customModel: settings.useCustomAi ? settings.customModel : undefined,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        setStrategy(data.strategy ?? "");
        setPlan(data.plan ?? "");
        setKpi(data.kpi ?? "");
        setJustification(data.justification ?? "");

        if (data.subtasks && Array.isArray(data.subtasks)) {
          const generatedSubs: SubTask[] = data.subtasks.map((stName: string, index: number) => ({
            id: String(Date.now() + index),
            title: stName,
            completed: false,
          }));
          setSubtasks(generatedSubs);
        }
      } else {
        console.error("Strategic AI error response:", await response.text());
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsStrategizingAI(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/70 z-40 backdrop-blur-xs transition-opacity" onClick={handleLocalSave} />

      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 26, stiffness: 220 }}
        className="fixed top-0 right-0 bottom-0 w-full max-w-3xl bg-[#111111]/95 backdrop-blur-md border-l border-white/8 z-50 shadow-2xl overflow-y-auto font-sans text-neutral-200"
      >
        {/* Top Sticky bar details */}
        <div className="sticky top-0 bg-[#111111]/95 backdrop-blur border-b border-white/8 px-6 py-4 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse inline-block" />
            <h2 className="text-sm font-semibold tracking-tight text-white uppercase tracking-wider font-mono text-[11px] opacity-75">Панель редактирования дела</h2>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                handleLocalSave();
                onClose();
              }}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-bold rounded-xl shadow cursor-pointer transition-all"
            >
              Сохранить и закрыть
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/5 text-neutral-400 hover:text-white rounded-xl transition-all cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Form area */}
        <div className="p-6 space-y-6">
          {/* Main info widgets */}
          <div className="bg-black/30 border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Название задачи</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Что нужно сделать?"
                className="w-full text-sm font-semibold text-white bg-black/40 border border-white/8 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/20"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Краткое описание / Контекст</label>
              <textarea
                value={description}
                rows={2}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Добавьте детали, ссылки, заметки..."
                className="w-full text-xs text-neutral-300 bg-black/40 border border-white/8 rounded-xl px-3 py-2.5 focus:outline-none focus:border-white/20 resize-none font-sans"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Категория</label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs text-neutral-200 bg-black/40 border border-white/8 rounded-xl px-2.5 py-2 focus:outline-none focus:border-white/15"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Статус</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as TaskStatus)}
                  className="w-full text-xs text-neutral-200 bg-black/40 border border-white/8 rounded-xl px-2.5 py-2 focus:outline-none cursor-pointer focus:border-white/15"
                >
                  <option value="план">План</option>
                  <option value="в_работе">В работе</option>
                  <option value="на_стопе">На стопе</option>
                  <option value="готово">Готово</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Дата календаря</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-xs text-neutral-200 bg-black/40 border border-white/8 rounded-xl px-2.5 py-2 focus:outline-none font-mono focus:border-white/15"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Время / Дедлайн</label>
                <div className="flex gap-1.5">
                  <input
                    type="time"
                    value={time}
                    placeholder="Время"
                    onChange={(e) => setTime(e.target.value)}
                    className="w-1/2 text-xs text-neutral-200 bg-black/40 border border-white/8 rounded-xl px-2 py-2 focus:outline-none font-mono focus:border-white/15"
                  />
                  <input
                    type="date"
                    value={deadline}
                    placeholder="Дедлайн"
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-1/2 text-xs text-neutral-200 bg-black/40 border border-white/8 rounded-xl px-2 py-2 focus:outline-none font-mono focus:border-white/15"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* PRIORITIZATION SECTION WIDGET */}
          <div className="bg-black/30 border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-white/5 pb-2.5 font-semibold">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs text-neutral-300 font-mono tracking-wider uppercase opacity-75">Приоритизация ICE / RICE</h3>
              </div>
              <div className="flex items-center gap-2.5">
                {/* Method selector toggle */}
                <div className="flex bg-black p-0.5 rounded-lg text-[10px] border border-white/5">
                  <button
                    type="button"
                    onClick={() => setPType("ICE")}
                    className={`px-3 py-1 rounded-md transition-all font-bold cursor-pointer ${
                      pType === "ICE" ? "bg-white/10 text-white" : "text-neutral-500 hover:text-neutral-400"
                    }`}
                  >
                    ICE
                  </button>
                  <button
                    type="button"
                    onClick={() => setPType("RICE")}
                    className={`px-3 py-1 rounded-md transition-all font-bold cursor-pointer ${
                      pType === "RICE" ? "bg-white/10 text-white" : "text-neutral-500 hover:text-neutral-400"
                    }`}
                  >
                    RICE
                  </button>
                </div>
                {/* AI prioritization fill button */}
                <button
                  type="button"
                  onClick={triggerAiPrioritization}
                  disabled={isPrioritizingAI}
                  className="px-3 py-1 bg-yellow-500/10 hover:bg-yellow-500/15 border border-yellow-500/20 text-yellow-400 text-[10px] font-mono font-bold uppercase rounded-lg shadow-sm flex items-center gap-1 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isPrioritizingAI ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  AI Оценить
                </button>
              </div>
            </div>

            {/* Sliders layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                {pType === "RICE" && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-medium text-neutral-400">
                      <span>Reach / Охват</span>
                      <span className="font-mono text-amber-400 font-bold">{pReach} / 10</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={pReach}
                      onChange={(e) => setPReach(parseInt(e.target.value))}
                      className="w-full accent-amber-500 bg-white/5 h-1 rounded-full cursor-pointer"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-medium text-neutral-400">
                    <span>Impact / Влияние</span>
                    <span className="font-mono text-amber-400 font-bold">{pImpact} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={pImpact}
                    onChange={(e) => setPImpact(parseInt(e.target.value))}
                    className="w-full accent-amber-500 bg-white/5 h-1 rounded-full cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[11px] font-medium text-neutral-400">
                    <span>Confidence / Уверенность</span>
                    <span className="font-mono text-amber-400 font-bold">{pConfidence} / 10</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={pConfidence}
                    onChange={(e) => setPConfidence(parseInt(e.target.value))}
                    className="w-full accent-amber-500 bg-white/5 h-1 rounded-full cursor-pointer"
                  />
                </div>

                {pType === "ICE" ? (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-medium text-neutral-400">
                      <span>Ease / Легкость</span>
                      <span className="font-mono text-amber-400 font-bold">{pEase} / 10</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={pEase}
                      onChange={(e) => setPEase(parseInt(e.target.value))}
                      className="w-full accent-amber-500 bg-white/5 h-1 rounded-full cursor-pointer"
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-medium text-neutral-400">
                      <span>Effort / Сложность</span>
                      <span className="font-mono text-red-400 font-bold">{pEffort} / 10</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={pEffort}
                      onChange={(e) => setPEffort(parseInt(e.target.value))}
                      className="w-full accent-red-500 bg-white/5 h-1 rounded-full cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Score Display and comments */}
              <div className="bg-black/25 border border-white/5 rounded-2xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-500 border-b border-white/5 pb-2 font-mono uppercase tracking-wider">
                    <span>{pType} Итоговый рейтинг</span>
                    <span className="text-[9px] text-neutral-600">
                      {pType === "ICE" ? "Impact × Conf × Ease" : "Reach × Imp × Conf / Effort"}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 mt-3.5">
                    <span className="text-3xl font-extrabold font-mono text-white bg-black/40 border border-white/8 h-14 min-w-[70px] rounded-xl flex justify-center items-center">
                      {score.toFixed(0)}
                    </span>
                    <div className="text-[10px] text-neutral-550 leading-relaxed font-sans">
                      <strong>Как интерпретировать:</strong>
                      <p className="mt-0.5">Чем выше балл приоритизации, тем важнее и выгоднее запланировать данную задачу в первую очередь.</p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/5">
                  <p className="text-[10px] text-neutral-500 font-bold font-mono uppercase tracking-wider">Краткое обоснование приоритизации:</p>
                  <p className="text-[10px] text-neutral-350 italic leading-relaxed mt-1 font-sans">
                    {pJustification || "Нет комментариев. Нажмите «AI Оценить» для автоматического расчета."}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* AI STRATEGIC PLANNING WIDGET */}
          <div className="bg-black/30 border border-white/5 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-white/5 pb-2.5 font-semibold">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs text-neutral-300 font-mono tracking-wider uppercase opacity-75">Стратегическое планирование (ИИ)</h3>
              </div>
              <button
                type="button"
                onClick={triggerAiStrategicExpansion}
                disabled={isStrategizingAI}
                className="px-3.5 py-1.5 bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/20 text-emerald-400 text-xs font-mono font-bold uppercase rounded-xl flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 shadow-sm"
              >
                {isStrategizingAI ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                AI Расписать стратегию
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Стратегия ведения дела</label>
                  <textarea
                    value={strategy}
                    rows={3}
                    onChange={(e) => setStrategy(e.target.value)}
                    placeholder="Каков стратегический подход?"
                    className="w-full text-xs text-neutral-300 bg-black/40 border border-white/8 rounded-xl px-3 py-2 focus:outline-none focus:border-white/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Пошаговый план</label>
                  <textarea
                    value={plan}
                    rows={4}
                    onChange={(e) => setPlan(e.target.value)}
                    placeholder="Шаг 1... Шаг 2..."
                    className="w-full text-xs text-neutral-300 bg-black/40 border border-white/8 rounded-xl px-3 py-2 focus:outline-none focus:border-white/20 font-sans"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Ключевые показатели (KPI)</label>
                  <textarea
                    value={kpi}
                    rows={3}
                    onChange={(e) => setKpi(e.target.value)}
                    placeholder="Как измерить результат успеха?"
                    className="w-full text-xs text-neutral-300 bg-black/40 border border-white/8 rounded-xl px-3 py-2 focus:outline-none focus:border-white/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Обоснование ценности</label>
                  <textarea
                    value={justification}
                    rows={4}
                    onChange={(e) => setJustification(e.target.value)}
                    placeholder="Ценность этого дела для бизнеса / жизни..."
                    className="w-full text-xs text-neutral-300 bg-black/40 border border-white/8 rounded-xl px-3 py-2 focus:outline-none focus:border-white/20 font-sans"
                  />
                </div>
              </div>
            </div>

            {/* Subtasks check list inside detail card */}
            <div className="pt-4 border-t border-white/5 space-y-3.5">
              <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono block">Конкретные подзадачи</label>
              
              <div className="flex gap-2.5">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Добавить новую подзадачу..."
                  onKeyDown={(e) => e.key === "Enter" && handleAddSubtask()}
                  className="w-full text-xs bg-black/40 border border-white/8 rounded-xl px-3 py-2 focus:outline-none focus:border-white/15"
                />
                <button
                  type="button"
                  onClick={handleAddSubtask}
                  className="px-4 bg-white/5 border border-white/10 hover:bg-white/10 hover:text-white text-xs text-neutral-300 font-bold rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Добавить
                </button>
              </div>

              <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                {subtasks.length === 0 ? (
                  <p className="text-[10px] text-neutral-600 font-mono italic text-center py-2.5 bg-black/10 rounded-xl border border-white/5 border-dashed">
                    Подзадачи отсутствуют. Нажмите «AI Расписать стратегию» для автоматической генерации шагов!
                  </p>
                ) : (
                  subtasks.map((st) => (
                    <div
                      key={st.id}
                      className="flex items-center justify-between p-2.5 bg-black/30 border border-white/5 rounded-xl hover:border-white/12 transition-all"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={st.completed}
                          onChange={() => toggleSubtask(st.id)}
                          className="w-3.5 h-3.5 rounded accent-emerald-500 cursor-pointer"
                        />
                        <span
                          className={`text-xs font-medium ${
                            st.completed ? "line-through text-neutral-605" : "text-neutral-200"
                          }`}
                        >
                          {st.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteSubtask(st.id)}
                        className="text-neutral-600 hover:text-red-400 p-1 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
