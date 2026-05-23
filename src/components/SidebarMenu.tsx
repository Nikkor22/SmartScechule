import React from "react";
import {
  LayoutDashboard,
  CalendarDays,
  RefreshCw,
  Sliders,
  Settings,
  User,
  Award,
  BarChart2,
  Lock,
  Compass,
  Zap,
  CheckCircle,
  HelpCircle,
  Clock
} from "lucide-react";
import { Task } from "../types";

interface SidebarMenuProps {
  activeTab: "dashboard" | "calendar" | "recurring" | "backlog" | "settings";
  setActiveTab: (tab: "dashboard" | "calendar" | "recurring" | "backlog" | "settings") => void;
  tasks: Task[];
  sessionsCompleted?: number;
}

export default function SidebarMenu({
  activeTab,
  setActiveTab,
  tasks,
  sessionsCompleted = 0
}: SidebarMenuProps) {
  // Statistics calculations
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === "готово").length;
  const inProgressTasks = tasks.filter((t) => t.status === "в_работе").length;

  const menuItems = [
    {
      id: "dashboard" as const,
      label: "Главная разделы",
      description: "Канбан и таймер Помодоро",
      icon: LayoutDashboard,
      color: "text-emerald-400"
    },
    {
      id: "calendar" as const,
      label: "Календарь и планировщик",
      description: "Дни наперед и месяц",
      icon: CalendarDays,
      color: "text-blue-400"
    },
    {
      id: "recurring" as const,
      label: "Регулярный расписание",
      description: "6-недельные циклы рутины",
      icon: RefreshCw,
      color: "text-purple-400"
    },
    {
      id: "backlog" as const,
      label: "Приоритеты бэклога",
      description: "ICE / RICE оценка",
      icon: Sliders,
      color: "text-amber-400"
    },
    {
      id: "settings" as const,
      label: "Параметры и API ИИ",
      description: "Ключи DeepSeek и таймер",
      icon: Settings,
      color: "text-neutral-400"
    }
  ];

  return (
    <div className="w-72 bg-[#0c0c0e] border-r border-white/5 flex flex-col justify-between h-screen flex-shrink-0">
      {/* Top Part: Profile and Header Info */}
      <div className="p-5 space-y-5 flex-1 overflow-y-auto">
        
        {/* App Title & Trafffic dot lines */}
        <div className="flex items-center gap-3 border-b border-white/5 pb-4">
          <div className="flex gap-1.5 flex-shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]" />
          </div>
          <div>
            <span className="text-[9px] font-mono tracking-widest text-[#FFBD2E] uppercase font-bold bg-[#FFBD2E]/10 px-2 py-0.5 rounded-lg border border-[#FFBD2E]/20">Smart MVP</span>
          </div>
        </div>

        {/* User Profile Container Card */}
        <div className="bg-gradient-to-br from-neutral-900 via-stone-900 to-black border border-white/5 p-4 rounded-3xl relative overflow-hidden group shadow-lg">
          <div className="absolute right-0 top-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/15 transition-all duration-300 pointer-events-none" />
          
          <div className="flex items-center gap-3">
            {/* Avatar block */}
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center p-[1px] shadow-md flex-shrink-0">
              <div className="w-full h-full rounded-2xl bg-black flex items-center justify-center text-xs font-bold text-emerald-400 font-mono">
                NK
              </div>
            </div>
            
            {/* Username/Email details */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-white leading-none truncate">Николай / Developer</p>
                <Award className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
              </div>
              <p className="text-[10px] text-neutral-500 truncate font-mono mt-1 font-medium select-all">xakar2020@gmail.com</p>
              <div className="mt-1.5 flex items-center">
                <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-400/10 px-1.5 py-0.2 rounded border border-emerald-400/20 uppercase tracking-widest text-[8px]">
                  MVP PRO
                </span>
              </div>
            </div>
          </div>

          {/* Quick inline stats inside profile panel */}
          <div className="grid grid-cols-3 gap-1 border-t border-white/5 mt-4 pt-3 text-center">
            <div>
              <p className="text-[8px] uppercase tracking-wider text-neutral-500 font-bold font-mono">Дел</p>
              <p className="text-xs font-semibold text-white font-mono mt-0.5">{totalTasks}</p>
            </div>
            <div>
              <p className="text-[8px] uppercase tracking-wider text-neutral-500 font-bold font-mono">Готовых</p>
              <p className="text-xs font-semibold text-emerald-400 font-mono mt-0.5">{completedTasks}</p>
            </div>
            <div>
              <p className="text-[8px] uppercase tracking-wider text-neutral-500 font-bold font-mono">Сессий</p>
              <p className="text-xs font-semibold text-amber-400 font-mono mt-0.5">{sessionsCompleted} 🔥</p>
            </div>
          </div>
        </div>

        {/* Navigation Categories and Items */}
        <div className="space-y-1">
          <span className="text-[9px] text-neutral-600 font-mono font-bold uppercase tracking-widest pl-2.5 block mb-2">Навигация</span>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full text-left p-3 rounded-2xl flex items-center gap-3 transition-all cursor-pointer relative ${
                  isActive
                    ? "bg-white/5 text-white border border-white/10 font-medium"
                    : "text-neutral-400 hover:text-white hover:bg-white/2 border border-transparent"
                }`}
              >
                <div className={`p-1.5 rounded-xl bg-black/45 border border-white/5 ${isActive ? item.color : 'text-neutral-500'}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{item.label}</p>
                  <p className="text-[9px] text-neutral-600 truncate mt-0.5">{item.description}</p>
                </div>
                {isActive && (
                  <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Part Indicator */}
      <div className="p-4 border-t border-white/5 bg-black/25 flex flex-col justify-center items-center gap-1">
        <div className="flex items-center gap-1.5 text-[10px] text-neutral-505 font-medium">
          <Zap className="w-3.5 h-3.5 text-amber-500" />
          <span className="font-mono text-neutral-450 text-[10px]">Smart Schedule Core</span>
        </div>
        <p className="text-[9px] text-neutral-600 font-mono text-center mt-1">
          Защищено и конфиденциально
        </p>
      </div>
    </div>
  );
}
