import React from "react";
import { CheckCircle, AlertCircle, BarChart3, Award, Sparkles } from "lucide-react";
import { Task } from "../types";

interface BottomSuccessBarProps {
  tasks: Task[];
}

export default function BottomSuccessBar({ tasks }: BottomSuccessBarProps) {
  // Filter tasks scheduled for Today
  const todayStr = new Date().toISOString().split("T")[0];
  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const totalToday = todayTasks.length;
  const doneToday = todayTasks.filter((t) => t.status === "готово").length;
  const stopToday = todayTasks.filter((t) => t.status === "на_стопе").length;
  const activeToday = todayTasks.filter((t) => t.status === "в_работе").length;
  const progressPercent = totalToday > 0 ? Math.round((doneToday / totalToday) * 100) : 0;

  // Render nothing if there are no tasks for today
  if (totalToday === 0) {
    return (
      <div className="fixed bottom-0 left-0 right-0 h-10 bg-[#0c0c0e]/95 backdrop-blur-md border-t border-white/5 px-6 flex items-center justify-between z-30 font-mono text-[10px] text-neutral-500">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-neutral-600" />
          <span>Планировщик готов к заполнению. Создайте несколько дел на сегодня в календаре.</span>
        </div>
        <div className="text-neutral-600">Smart Schedule Footer</div>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 h-11 bg-[#09090c]/98 backdrop-blur-md border-t border-white/5 px-6 flex items-center justify-between z-30 shadow-lg select-none">
      
      {/* Left part: Progress statistics */}
      <div className="flex items-center gap-3.5 flex-shrink-0">
        <div className="flex items-center gap-1.5">
          <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[10px] font-bold font-mono tracking-wider uppercase text-neutral-350">Дневной успех за сегодня:</span>
        </div>
        
        {/* Statistics count indicators */}
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="flex items-center gap-1 text-emerald-400 font-medium bg-emerald-500/5 px-2 py-0.5 rounded-lg border border-emerald-500/10">
            <CheckCircle className="w-3 h-3 text-emerald-500" /> Выполнено: {doneToday}
          </span>
          <span className="flex items-center gap-1 text-amber-500 font-medium bg-amber-500/5 px-2 py-0.5 rounded-lg border border-amber-500/10">
            <AlertCircle className="w-3 h-3 text-amber-500" /> На паузе: {stopToday}
          </span>
          {activeToday > 0 && (
            <span className="text-blue-400 font-semibold animate-pulse">
              ⚡ {activeToday} в работе
            </span>
          )}
          <span className="text-neutral-500">Всего: {totalToday} дел</span>
        </div>
      </div>

      {/* Middle Part: Beautiful wide progress bar with real-time percentages */}
      <div className="flex-1 max-w-xl mx-8 flex items-center gap-3.5">
        <div className="relative flex-1 h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700 ease-out shadow-[0_0_8px_rgba(16,185,129,0.3)]"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <span className="font-mono text-[11px] font-extrabold text-[#27C93F] bg-emerald-500/10 px-2.5 py-0.5 rounded-lg">
          {progressPercent}%
        </span>
      </div>

      {/* Right Part: Dynamic positive commentary on Russian */}
      <div className="hidden md:flex items-center gap-2 text-[10px] text-neutral-450 font-mono flex-shrink-0">
        {progressPercent === 100 ? (
          <span className="text-emerald-400 flex items-center gap-1 animate-bounce font-bold">
            <Sparkles className="w-3.5 h-3.5 text-yellow-400" /> Идеальный день! Выполнено 100%!
          </span>
        ) : progressPercent >= 75 ? (
          <span className="text-teal-300 font-medium">Отличный темп, вы почти у цели!</span>
        ) : progressPercent >= 50 ? (
          <span className="text-amber-400">Половина дел позади, так держать!</span>
        ) : progressPercent > 0 ? (
          <span className="text-neutral-400">Начало положено, двигаемся шаг за шагом</span>
        ) : (
          <span className="text-neutral-600">Вы готовы начать фокус сессию?</span>
        )}
      </div>

    </div>
  );
}
