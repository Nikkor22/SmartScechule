import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CheckSquare, Plus, ArrowRight, CornerDownRight, Trash2, Edit } from "lucide-react";
import { Task, TaskStatus } from "../types";

interface CalendarSectionProps {
  tasks: Task[];
  onAddTask: (date: string) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onDateChange: (id: string, newDate: string) => void;
  selectedDate: string; // YYYY-MM-DD
  setSelectedDate: (date: string) => void;
}

export default function CalendarSection({
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onStatusChange,
  onDateChange,
  selectedDate,
  setSelectedDate,
}: CalendarSectionProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Parse YYYY-MM-DD to Date
  const parseISODate = (str: string) => {
    const parts = str.split("-");
    if (parts.length < 3) return new Date();
    return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  };

  const getTodayISOString = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  const todayStr = getTodayISOString();

  // Generate Week Days (Monday - Sunday) centered around selected month / today
  const getWeekDates = () => {
    const today = new Date();
    const dayOfWeek = today.getDay(); // 0 is Sunday, 1 is Mon...
    const mondayDiff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(today.setDate(today.getDate() + mondayDiff));
    
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const isoString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return {
        iso: isoString,
        dateObj: d,
        label: d.toLocaleDateString("ru-RU", { weekday: "short" }),
        num: d.getDate(),
      };
    });
  };

  const weekDays = getWeekDates();

  // Monthly Calculations
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startDayIndex = firstDayOfMonth.getDay() === 0 ? 6 : firstDayOfMonth.getDay() - 1; // Align to Monday (0=Mon, 6=Sun)
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const prevMonthDays = new Date(year, month, 0).getDate();

  const gridDays = [];
  // Add previous month filler days
  for (let i = startDayIndex - 1; i >= 0; i--) {
    const prevDay = prevMonthDays - i;
    const prevMonthDate = new Date(year, month - 1, prevDay);
    const isoString = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, "0")}-${String(prevMonthDate.getDate()).padStart(2, "0")}`;
    gridDays.push({ num: prevDay, iso: isoString, currentMonth: false });
  }

  // Add current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const isoString = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    gridDays.push({ num: d, iso: isoString, currentMonth: true });
  }

  // Next month filler days
  const remainingSize = 42 - gridDays.length;
  for (let d = 1; d <= remainingSize; d++) {
    const nextMonthDate = new Date(year, month + 1, d);
    const isoString = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, "0")}-${String(nextMonthDate.getDate()).padStart(2, "0")}`;
    gridDays.push({ num: d, iso: isoString, currentMonth: false });
  }

  const navigateMonth = (direction: number) => {
    setCurrentMonth(new Date(year, month + direction, 1));
  };

  // Selected Date Info
  const formattedSelectedDate = parseISODate(selectedDate).toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const selectedTasks = tasks.filter((t) => t.date === selectedDate);

  // Drag-and-drop weekday setup
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT COLUMN: Horizontal Week Stripe Slider Widget */}
      <div className="lg:col-span-5 utility-panel p-5 shadow-2xl flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex justify-between items-center border-b border-white/8 pb-2.5">
            <h3 className="text-[11px] text-neutral-400 font-mono tracking-wider flex items-center gap-1.5 uppercase font-semibold opacity-75">
              <CalendarIcon className="w-3.5 h-3.5" /> Недельная лента
            </h3>
            <span className="text-[9px] text-[#8686a3] font-mono select-none">Перетаскивайте сюда</span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 pt-1">
            {weekDays.map((wd) => {
              const count = tasks.filter((t) => t.date === wd.iso).length;
              const isSelected = selectedDate === wd.iso;
              const isToday = todayStr === wd.iso;

              return (
                <div
                  key={wd.iso}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedTaskId) {
                      onDateChange(draggedTaskId, wd.iso);
                      setDraggedTaskId(null);
                    }
                  }}
                  onClick={() => setSelectedDate(wd.iso)}
                  className={`flex flex-col items-center p-2 rounded-xl border select-none cursor-pointer transition-all duration-300 ${
                    isSelected
                      ? "bg-white/10 text-white border-white/30 font-bold scale-[1.03]"
                      : isToday
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                      : "bg-black/20 text-neutral-300 border-white/5 hover:bg-white/5"
                  }`}
                >
                  <span className="text-[9px] text-neutral-500 font-mono capitalize">{wd.label}</span>
                  <span className="text-sm font-semibold mt-1 tracking-tight font-sans">{wd.num}</span>
                  {count > 0 && (
                    <span
                      className={`w-3.5 h-3.5 text-[8px] font-mono mt-1 rounded-full flex justify-center items-center ${
                        isSelected ? "bg-white text-black font-extrabold" : "bg-white/15 text-white font-medium"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* List of Scheduled Tasks for the selected Day */}
          <div className="space-y-2 pt-3">
            <div className="flex justify-between items-center bg-black/30 border border-white/5 rounded-xl px-3 py-2 text-xs">
              <span className="text-neutral-450 font-semibold truncate max-w-[280px]">{formattedSelectedDate}</span>
              <button
                onClick={() => onAddTask(selectedDate)}
                className="text-emerald-500 hover:text-emerald-400 text-[10px] flex items-center gap-1 font-mono uppercase tracking-wider font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Добавить
              </button>
            </div>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {selectedTasks.length === 0 ? (
                <div className="h-24 border border-dashed border-white/5 rounded-2xl flex items-center justify-center text-[10px] text-neutral-500 font-mono text-center">
                  Нет дел на этот день. Запланируйте что-нибудь!
                </div>
              ) : (
                <AnimatePresence>
                  {selectedTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      draggable
                      onDragStart={() => setDraggedTaskId(task.id)}
                      className="group p-2.5 bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 hover:border-white/15 flex justify-between items-center transition-all shadow-sm select-none cursor-grab active:cursor-grabbing"
                    >
                      <div className="flex items-center gap-2 max-w-[70%]">
                        <input
                          type="checkbox"
                          checked={task.status === "готово"}
                          onChange={(e) => onStatusChange(task.id, e.target.checked ? "готово" : "план")}
                          className="w-3.5 h-3.5 rounded border-white/10 accent-emerald-500 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <p
                            className={`text-[11px] font-semibold truncate ${
                              task.status === "готово" ? "line-through text-neutral-600" : "text-neutral-200"
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.time && <span className="text-[8px] text-neutral-500 font-mono">⏱️ {task.time}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-10 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => onEditTask(task)}
                          className="p-1 hover:bg-white/5 text-neutral-400 hover:text-white rounded transition-colors cursor-pointer"
                        >
                          <Edit className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => onDeleteTask(task.id)}
                          className="p-1 hover:bg-white/5 text-neutral-500 hover:text-red-400 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Grid Monthly Calendar Bento Panel */}
      <div className="lg:col-span-7 utility-panel p-5 shadow-2xl flex flex-col justify-between">
        <div className="space-y-4">
          {/* Header Month Grid panel */}
          <div className="flex justify-between items-center border-b border-white/8 pb-2.5">
            <h3 className="text-[11px] text-neutral-400 font-mono tracking-wider flex items-center gap-1.5 uppercase font-semibold opacity-75">
              <CalendarIcon className="w-3.5 h-3.5" /> Сеткой: {currentMonth.toLocaleString("ru-RU", { month: "long", year: "numeric" })}
            </h3>
            <div className="flex gap-1.5">
              <button
                onClick={() => navigateMonth(-1)}
                className="p-1 bg-white/5 border border-white/10 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setCurrentMonth(new Date())}
                className="px-2 py-0.5 text-[10px] font-mono bg-white/5 border border-white/10 hover:border-white/20 text-neutral-200 rounded-lg transition-colors cursor-pointer"
              >
                Сегодня
              </button>
              <button
                onClick={() => navigateMonth(1)}
                className="p-1 bg-white/5 border border-white/10 text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Grid Headers Monday-Sunday */}
          <div className="grid grid-cols-7 text-center text-[10px] font-mono font-bold text-neutral-500 tracking-wider">
            {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((dayName) => (
              <span key={dayName} className="py-1">
                {dayName}
              </span>
            ))}
          </div>

          {/* Month Cells */}
          <div className="grid grid-cols-7 gap-1.5">
            {gridDays.map((cell, index) => {
              const count = tasks.filter((t) => t.date === cell.iso).length;
              const isSelected = selectedDate === cell.iso;
              const isToday = todayStr === cell.iso;

              return (
                <div
                  key={`${cell.iso}-${index}`}
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`relative aspect-square sm:h-auto border rounded-xl flex flex-col justify-between p-1.5 text-xs select-none cursor-pointer transition-all duration-300 ${
                    cell.currentMonth ? "" : "opacity-25"
                  } ${
                    isSelected
                      ? "bg-white/15 border-white/30 text-white font-semibold scale-[1.02]"
                      : isToday
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                      : "bg-black/20 border-white/5 hover:bg-white/5 text-neutral-300"
                  }`}
                >
                  <span className="font-mono text-[9px] text-[#8e8e97]">{cell.num}</span>

                  <div className="flex justify-end items-end h-full">
                    {count > 0 && (
                      <span
                        className={`w-4 h-4 text-[9px] font-mono rounded-full flex justify-center items-center transition-all ${
                          isSelected ? "bg-white text-black font-extrabold" : "bg-white/10 text-white border border-white/5 font-semibold"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
