import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { RefreshCw, Trash2, Plus, Calendar, Settings2, Sparkles } from "lucide-react";
import { RecurringRule, Task } from "../types";

interface RecurringSectionProps {
  rules: RecurringRule[];
  tasks: Task[];
  onAddRule: (rule: Omit<RecurringRule, "id" | "createdAt">) => void;
  onDeleteRule: (id: string) => void;
  onGenerateInstances: (ruleId: string) => void;
  onGenerateAllInstances: () => void;
}

const WEEKDAYS_RU = [
  { val: 1, label: "Пн" },
  { val: 2, label: "Вт" },
  { val: 3, label: "Ср" },
  { val: 4, label: "Чт" },
  { val: 5, label: "Пт" },
  { val: 6, label: "Сб" },
  { val: 0, label: "Вс" },
];

export default function RecurringSection({
  rules,
  tasks,
  onAddRule,
  onDeleteRule,
  onGenerateInstances,
  onGenerateAllInstances,
}: RecurringSectionProps) {
  const [isOpenCreator, setIsOpenCreator] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Рутина");
  const [frequency, setFrequency] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [daysOfWeek, setDaysOfWeek] = useState<number[]>([1, 3, 5]); // Mon, Wed, Fri
  const [dayOfMonth, setDayOfMonth] = useState<number>(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;
    onAddRule({
      title,
      description,
      category,
      frequency,
      daysOfWeek: frequency === "weekly" ? daysOfWeek : [],
      dayOfMonth: frequency === "monthly" ? dayOfMonth : 1,
    });
    setTitle("");
    setDescription("");
    setIsOpenCreator(false);
  };

  const toggleWeekday = (val: number) => {
    setDaysOfWeek((prev) =>
      prev.includes(val) ? prev.filter((v) => v !== val) : [...prev, val]
    );
  };

  return (
    <div className="utility-panel p-6 shadow-2xl space-y-5">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 border-b border-white/8 pb-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-white">Регулярные дела</h2>
          <p className="text-[11px] text-neutral-500 mt-0.5">Шаблоны циклических дел, генерируемые автоматически на 6 недель</p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={() => setIsOpenCreator(!isOpenCreator)}
            className="px-3.5 py-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-neutral-200 hover:text-white rounded-xl text-xs font-semibold cursor-pointer transition-all"
          >
            {isOpenCreator ? "Отменить" : "Создать правило"}
          </button>
          {rules.length > 0 && (
            <button
              onClick={onGenerateAllInstances}
              className="px-3.5 py-1.5 bg-emerald-500/10 border border-emerald-500/15 hover:bg-emerald-500/20 text-emerald-400 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Сгенерировать цикл
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isOpenCreator && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            className="bg-black/25 border border-white/5 rounded-2xl p-4 space-y-4 overflow-hidden"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Название дела</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Например: Сбор подкаста, Тренировка"
                    className="w-full px-3 py-2 bg-black/40 border border-white/8 rounded-xl text-xs text-neutral-200 focus:outline-none focus:border-white/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Описание (необязательно)</label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Быстрый контекст..."
                    className="w-full px-3 py-2 bg-black/40 border border-white/8 rounded-xl text-xs text-neutral-200 focus:outline-none focus:border-white/20"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Категория</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Рутина, Спорт, Работа"
                    className="w-full px-3 py-2 bg-black/40 border border-white/8 rounded-xl text-xs text-neutral-200 focus:outline-none focus:border-white/20"
                  />
                </div>
              </div>

              <div className="space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Интервал повторений</label>
                    <select
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value as any)}
                      className="w-full px-3 py-2 bg-black/40 border border-white/8 text-neutral-300 rounded-xl text-xs focus:outline-none"
                    >
                      <option value="daily">Каждый день (Daily)</option>
                      <option value="weekly">Каждую неделю по дням (Weekly)</option>
                      <option value="monthly">Каждый месяц числом (Monthly)</option>
                    </select>
                  </div>

                  {frequency === "weekly" && (
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Повторять по дням</label>
                      <div className="flex gap-1.5">
                        {WEEKDAYS_RU.map((day) => {
                          const active = daysOfWeek.includes(day.val);
                          return (
                            <button
                              type="button"
                              key={day.val}
                              onClick={() => toggleWeekday(day.val)}
                              className={`w-9 py-1 text-xs rounded-lg border font-mono transition-colors cursor-pointer ${
                                active
                                  ? "bg-white text-black font-extrabold border-white"
                                  : "bg-black/30 text-neutral-400 border-white/5 hover:border-white/10"
                              }`}
                            >
                              {day.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {frequency === "monthly" && (
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-bold uppercase tracking-wider font-mono">Какое число месяца (1-31)</label>
                      <input
                        type="number"
                        min="1"
                        max="31"
                        value={dayOfMonth}
                        onChange={(e) => setDayOfMonth(Math.max(1, Math.min(31, parseInt(e.target.value) || 1)))}
                        className="w-24 px-3 py-2 bg-black/40 border border-white/8 rounded-xl text-xs text-neutral-200 font-mono text-center focus:outline-none"
                      />
                    </div>
                  )}
                </div>

                <div className="pt-4 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-xl cursor-pointer transition-all"
                  >
                    Зарегистрировать дело
                  </button>
                </div>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Rules list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rules.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 text-center py-8 border border-dashed border-white/5 rounded-2xl flex flex-col justify-center items-center">
            <Calendar className="w-8 h-8 text-neutral-600 mb-2" />
            <p className="text-xs text-neutral-500 font-medium">Список регулярных дел пуст</p>
            <p className="text-[10px] text-neutral-600 mt-1 max-w-sm leading-relaxed">Добавьте тренировки, созвоны, привычки и генерируйте их в один клик</p>
          </div>
        ) : (
          rules.map((rule) => {
            let infoLabel = "";
            if (rule.frequency === "daily") infoLabel = "Каждый день";
            else if (rule.frequency === "monthly") infoLabel = `${rule.dayOfMonth} числа каждого месяца`;
            else {
              infoLabel = `Каждую неделю: ${rule.daysOfWeek
                .map((val) => WEEKDAYS_RU.find((d) => d.val === val)?.label)
                .join(", ")}`;
            }

            return (
              <div
                key={rule.id}
                className="bg-black/20 border border-white/5 rounded-2xl p-4 flex flex-col justify-between hover:border-white/15 transition-all"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-[9px] px-1.5 py-0.5 bg-black/40 border border-white/5 text-neutral-400 rounded-lg font-mono">
                      {rule.category || "Общее"}
                    </span>
                    <button
                      onClick={() => onDeleteRule(rule.id)}
                      className="text-neutral-600 hover:text-red-400 p-1.5 rounded-lg transition-colors cursor-pointer"
                      title="Удалить правило"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <h3 className="text-xs font-semibold text-neutral-200 mt-2.5">{rule.title}</h3>
                  {rule.description && <p className="text-[10px] text-neutral-500 mt-1 max-w-sm truncate leading-relaxed font-sans">{rule.description}</p>}
                </div>

                <div className="mt-4 pt-2.5 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[9px] font-mono text-neutral-400 bg-black/30 border border-white/5 px-2.5 py-0.5 rounded-lg select-none">
                    🔄 {infoLabel}
                  </span>
                  <button
                    onClick={() => onGenerateInstances(rule.id)}
                    className="text-[9px] font-mono font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer transition-colors"
                    title="Создать только это дело"
                  >
                    Сгенерировать
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
