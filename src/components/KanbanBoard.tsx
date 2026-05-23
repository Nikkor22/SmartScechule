import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, Check, Pause, Clock, AlertOctagon, HelpCircle, Star, Plus, FolderSync, Trash2, Edit3, ArrowRightLeft } from "lucide-react";
import { Task, TaskStatus } from "../types";

interface KanbanBoardProps {
  tasks: Task[];
  onAddTask: (status: TaskStatus) => void;
  onEditTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onStatusChange: (id: string, newStatus: TaskStatus) => void;
}

const COLUMNS: { id: TaskStatus; title: string; color: string; bg: string; border: string }[] = [
  { id: "план", title: "План", color: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" },
  { id: "в_работе", title: "В работе", color: "text-amber-400", bg: "bg-amber-400/10", border: "border-amber-400/20" },
  { id: "на_стопе", title: "На стопе", color: "text-red-400", bg: "bg-red-400/10", border: "border-red-400/20" },
  { id: "готово", title: "Готово", color: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" },
];

export default function KanbanBoard({
  tasks,
  onAddTask,
  onEditTask,
  onDeleteTask,
  onStatusChange,
}: KanbanBoardProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  // Filter tasks that are scheduled for Today
  const todayStr = new Date().toISOString().split("T")[0];
  const todayTasks = tasks.filter((t) => t.date === todayStr);

  const handleDragStart = (id: string) => {
    setDraggedTaskId(id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (newStatus: TaskStatus) => {
    if (draggedTaskId) {
      onStatusChange(draggedTaskId, newStatus);
      setDraggedTaskId(null);
    }
  };

  return (
    <div className="utility-panel p-6 shadow-2xl space-y-5">
      <div className="flex items-center justify-between border-b border-white/8 pb-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-white">Сегодняшний фокус</h2>
          <p className="text-[11px] text-neutral-500 mt-0.5">Перемещайте задачи между этапами перетаскиванием или кнопками</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono text-neutral-400 bg-white/5 px-2.5 py-0.5 rounded-lg border border-white/5 animate-pulse">
            Задач: {todayTasks.length}
          </span>
        </div>
      </div>

      {/* Grid columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colTasks = todayTasks.filter((t) => t.status === col.id);

          return (
            <div
              key={col.id}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(col.id)}
              className="bg-black/25 border border-white/5 rounded-2xl flex flex-col min-h-[290px] p-3 transition-all focus-within:border-white/10"
            >
              {/* Header column */}
              <div className="flex justify-between items-center mb-3.5 px-1.5">
                <div className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${col.id === "готово" ? "bg-emerald-500" : col.id === "на_стопе" ? "bg-red-500" : col.id === "в_работе" ? "bg-amber-500" : "bg-blue-500"}`} />
                  <span className="text-xs font-semibold text-neutral-300">{col.title}</span>
                  <span className="text-[9px] font-mono font-bold text-neutral-400 bg-white/5 border border-white/5 px-1.5 rounded-md py-0.2">
                    {colTasks.length}
                  </span>
                </div>
                <button
                  onClick={() => onAddTask(col.id)}
                  className="p-1 hover:bg-white/5 text-neutral-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                  title={`Добавить дело в "${col.title}"`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Tasks List */}
              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[400px]">
                <AnimatePresence mode="popLayout">
                  {colTasks.length === 0 ? (
                    <div className="h-24 border border-dashed border-white/5 rounded-2xl flex items-center justify-center text-[10px] text-neutral-600 font-mono text-center px-4">
                      Перетащите дело сюда
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const priorityScore = task.prioritization ? task.prioritization.score : 0;
                      return (
                        <motion.div
                          key={task.id}
                          layoutId={`card-${task.id}`}
                          draggable
                          onDragStart={() => handleDragStart(task.id)}
                          className="group relative p-3 bg-white/5 border border-white/5 hover:border-white/15 hover:bg-[#1a1a1a] shadow-lg rounded-2xl select-none cursor-grab active:cursor-grabbing transition-all duration-300 flex flex-col justify-between"
                        >
                          <div>
                            {/* Card Content Header */}
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[9px] px-1.5 py-0.5 bg-black/40 text-neutral-400 rounded-lg font-medium border border-white/5 truncate max-w-[100px]">
                                {task.category || "Общее"}
                              </span>
                              {priorityScore > 0 && (
                                <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-400/10 px-1.5 py-0.2 rounded-md border border-amber-400/15">
                                  {task.prioritization.type}: {priorityScore.toFixed(0)}
                                </span>
                              )}
                            </div>

                            <h4 className="text-xs font-semibold text-neutral-200 group-hover:text-emerald-400 transition-colors mt-2.5 line-clamp-2 leading-snug">
                              {task.title}
                            </h4>

                            {task.description && (
                              <p className="text-[10px] text-neutral-500 mt-1.5 line-clamp-1 leading-relaxed font-sans">
                                {task.description}
                              </p>
                            )}

                            {/* Subtask progress count if any */}
                            {task.subtasks && task.subtasks.length > 0 && (
                              <div className="mt-2.5 text-[8px] font-mono text-neutral-400 flex justify-between items-center bg-black/30 border border-white/5 rounded-lg px-2 py-0.5">
                                <span>Подзадачи:</span>
                                <span className="font-bold">
                                  {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Trigger state changes rapid buttons & Info */}
                          <div className="mt-3 pt-2.5 border-t border-white/5 flex justify-between items-center gap-1 opacity-85 group-hover:opacity-100 transition-opacity">
                            <div className="text-[9px] text-[#858599] font-mono flex items-center gap-1">
                              {task.time ? (
                                <span className="text-neutral-400 bg-black/35 px-1.5 py-0.2 rounded font-semibold text-[8px]">⏱️ {task.time}</span>
                              ) : (
                                <span className="text-[8px] opacity-40">Без времени</span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              {/* Left & Right toggle buttons as widgets */}
                              {col.id !== "план" && (
                                <button
                                  type="button"
                                  onClick={() => onStatusChange(task.id, COLUMNS[COLUMNS.findIndex((x) => x.id === col.id) - 1].id)}
                                  className="p-1 hover:bg-white/5 rounded-md text-neutral-500 hover:text-white transition-colors cursor-pointer text-xs"
                                  title="Назад"
                                >
                                  ←
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onEditTask(task)}
                                className="p-1.5 hover:bg-white/5 text-neutral-500 hover:text-white rounded-lg transition-colors cursor-pointer"
                                title="Редактировать во весь экран"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTask(task.id)}
                                className="p-1.5 hover:bg-white/5 text-neutral-600 hover:text-red-400 rounded-lg transition-colors cursor-pointer"
                                title="Удалить дело"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              {col.id !== "готово" && (
                                <button
                                  type="button"
                                  onClick={() => onStatusChange(task.id, COLUMNS[COLUMNS.findIndex((x) => x.id === col.id) + 1].id)}
                                  className="p-1 hover:bg-white/5 rounded-md text-neutral-500 hover:text-white transition-colors cursor-pointer text-xs"
                                  title="Вперед"
                                >
                                  →
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
