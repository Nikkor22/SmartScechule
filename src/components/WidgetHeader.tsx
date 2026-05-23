import React, { useState, useEffect } from "react";
import { Search, Download, Upload, Settings, BarChart2, CheckCircle2, AlertCircle, Clock } from "lucide-react";

interface WidgetHeaderProps {
  tasks: any[];
  onOpenSettings: () => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

export default function WidgetHeader({
  tasks,
  onOpenSettings,
  onExport,
  onImport,
  searchQuery,
  setSearchQuery,
}: WidgetHeaderProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Format time and date elegantly in Russian
  const timeString = time.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  const dateString = time.toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });

  // Today's date YYYY-MM-DD
  const todayStr = time.toISOString().split("T")[0];
  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const totalToday = todayTasks.length;
  const doneToday = todayTasks.filter((t) => t.status === "готово").length;
  const stopToday = todayTasks.filter((t) => t.status === "на_стопе").length;
  const progressPercent = totalToday > 0 ? Math.round((doneToday / totalToday) * 100) : 0;

  return (
    <div className="bg-[#121215]/95 border border-white/5 rounded-3xl p-6 shadow-2xl space-y-5 transition-all duration-300">
      
      {/* ROW 1: Brand details and Current Clock block side by side */}
      <div className="flex items-center gap-4">
        
        {/* Black Time Block exactly like image 2 */}
        <div className="bg-black/85 border border-white/5 p-4 rounded-2xl flex flex-col justify-center items-center h-20 w-28 shadow-inner relative overflow-hidden flex-shrink-0">
          <Clock className="w-3.5 h-3.5 text-neutral-500 mb-1" />
          <span className="font-mono text-base text-white tracking-widest font-extrabold">
            {timeString}
          </span>
        </div>

        {/* Brand Information and Traffic lights */}
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 mb-1 bg-black/35 py-1 px-2.5 rounded-xl w-fit border border-white/5">
            <div className="w-2 h-2 rounded-full bg-[#FF5F56]" />
            <div className="w-2 h-2 rounded-full bg-[#FFBD2E]" />
            <div className="w-2 h-2 rounded-full bg-[#27C93F]" />
          </div>
          <h1 className="text-base font-sans font-extrabold tracking-tight text-white flex items-center gap-2">
            Smart Schedule 
            <span className="text-[9px] px-2 py-0.5 bg-white/5 border border-white/5 text-neutral-400 rounded-md font-mono uppercase tracking-wider font-extrabold">
              MVP
            </span>
          </h1>
          <p className="text-[11px] text-neutral-500 capitalize mt-1.5 flex items-center gap-1.5 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse"></span>
            {dateString}
          </p>
        </div>
      </div>

      {/* ROW 2: Success Progress panel spanning under the header details */}
      <div className="bg-[#0b0b0d] border border-white/5 rounded-2xl p-4 shadow-inner space-y-3">
        <div className="flex items-center justify-between text-[11px] text-neutral-400">
          <span className="flex items-center gap-1.5 uppercase font-mono tracking-wider font-bold opacity-60">
            <BarChart2 className="w-3.5 h-3.5 text-neutral-500" /> дневной успех
          </span>
          <span className="font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/15">
            {doneToday}/{totalToday} ({progressPercent}%)
          </span>
        </div>
        
        {/* Sleek Progress Bar */}
        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-700"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Detail statistics checkboxes/capsules */}
        <div className="flex flex-wrap items-center justify-start gap-4 text-[10px] text-neutral-500 font-mono mt-1 pt-1 border-t border-white/2">
          <span className="flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Готово: {doneToday}
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> На стопе: {stopToday}
          </span>
          <span className="text-neutral-550">Всего на сегодня: {totalToday}</span>
        </div>
      </div>

      {/* ROW 3: Global search action panel */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        
        {/* Search Input bar */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-2.5 w-3.5 h-3.5 text-neutral-600" />
          <input
            type="text"
            placeholder="Поиск дел..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-4 py-2 w-full bg-[#0b0b0d] border border-white/8 rounded-xl text-xs text-neutral-200 focus:outline-none focus:border-white/20 transition-all placeholder-neutral-600 font-sans"
          />
        </div>

        {/* Action icons bar */}
        <div className="flex gap-2 justify-end">
          <button
            onClick={onExport}
            title="Экспорт резервной копии"
            className="p-2 bg-white/5 border border-white/10 text-neutral-400 hover:text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer flex items-center justify-center w-9 h-9"
          >
            <Download className="w-4 h-4" />
          </button>
          <label
            title="Импорт резервной копии"
            className="p-2 bg-white/5 border border-white/10 text-neutral-400 hover:text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer flex items-center justify-center w-9 h-9"
          >
            <Upload className="w-4 h-4" />
            <input type="file" accept=".json" onChange={onImport} className="hidden" />
          </label>
          <button
            onClick={onOpenSettings}
            title="Панель настроек"
            className="p-2 bg-white/5 border border-white/10 text-neutral-400 hover:text-white hover:bg-white/10 rounded-xl transition-all cursor-pointer flex items-center justify-center w-9 h-9"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>

      </div>

    </div>
  );
}
