import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Play, Pause, RotateCcw, SkipForward, Timer, Bell, Flame, Hourglass, CheckSquare } from "lucide-react";
import { playPomodoroSound } from "../utils/audio";
import { Task } from "../types";

interface PomodoroWidgetProps {
  tasks: Task[];
  workMin: number;
  shortBreakMin: number;
  longMin: number;
}

export default function PomodoroWidget({
  tasks,
  workMin = 25,
  shortBreakMin = 5,
  longMin = 15,
}: PomodoroWidgetProps) {
  const [mode, setMode] = useState<"work" | "shortBreak" | "longBreak">("work");
  const [timeLeft, setTimeLeft] = useState(workMin * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string>("");
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [notificationPermission, setNotificationPermission] = useState<string>("default");

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronise settings when they change
  useEffect(() => {
    resetTimer(mode);
  }, [workMin, shortBreakMin, longMin]);

  // Request browser notifications permission
  useEffect(() => {
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  const requestNotificationPermission = async () => {
    if ("Notification" in window) {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
    }
  };

  const getModeDuration = (m: "work" | "shortBreak" | "longBreak") => {
    if (m === "work") return workMin * 60;
    if (m === "shortBreak") return shortBreakMin * 60;
    return longMin * 60;
  };

  // Timer Core Loop
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerExpiration();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, mode]);

  const handleTimerExpiration = () => {
    setIsRunning(false);
    playPomodoroSound("completion");

    // Send Browser Notification
    if (notificationPermission === "granted") {
      const title = mode === "work" ? "Фокус завершен!" : "Перерыв подошел к концу!";
      const body = mode === "work" ? "Отличная работа. Пора передохнуть!" : "Давайте продолжим выполнять дела!";
      new Notification(title, { body, icon: "/favicon.ico" });
    }

    if (mode === "work") {
      setSessionsCompleted((prev) => prev + 1);
      // Automatically switch to shortBreak unless we did 4 sessions -> longBreak
      const nextMode = (sessionsCompleted + 1) % 4 === 0 ? "longBreak" : "shortBreak";
      setMode(nextMode);
      setTimeLeft(getModeDuration(nextMode));
    } else {
      setMode("work");
      setTimeLeft(getModeDuration("work"));
    }
  };

  const toggleTimer = () => {
    playPomodoroSound("click");
    setIsRunning(!isRunning);
  };

  const resetTimer = (newMode = mode) => {
    setIsRunning(false);
    setMode(newMode);
    setTimeLeft(getModeDuration(newMode));
    playPomodoroSound("click");
  };

  const formatTime = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // List of active unscheduled/scheduled tasks to select from
  const activeTasksForFocus = tasks.filter((t) => t.status !== "готово");
  const activeTaskObj = tasks.find((t) => t.id === selectedTaskId);

  return (
    <div className="utility-panel p-6 shadow-2xl space-y-5">
      
      {/* HEADER SECTION Inside standard Pomodoro card */}
      <div className="flex justify-between items-center border-b border-white/8 pb-3">
        <div className="flex items-center gap-2">
          <Timer className="w-4 h-4 text-emerald-400" />
          <h2 className="text-xs font-semibold uppercase tracking-wider font-mono text-neutral-300">Сфокусироваться на деле</h2>
        </div>
        {notificationPermission !== "granted" && (
          <button
            onClick={requestNotificationPermission}
            className="text-[9px] font-bold tracking-wider font-mono text-neutral-400 hover:text-white bg-white/5 border border-white/8 px-2.5 py-1 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
          >
            <Bell className="w-3 h-3 text-amber-500" /> Оповещения
          </button>
        )}
      </div>

      {/* TWO WORKSPACE COLUMNS Layout - fully matching reference image */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        
        {/* LEFT COLUMN: Time selectors, circular timer face, start/reset/skip controls */}
        <div className="flex flex-col items-center justify-between h-full space-y-5">
          
          {/* Custom Switch Mode Tabs */}
          <div className="flex bg-black/45 border border-white/5 p-1 rounded-xl w-full select-none">
            <button
              onClick={() => resetTimer("work")}
              className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-extrabold font-mono uppercase tracking-wider transition-all text-center cursor-pointer ${
                mode === "work" ? "bg-white text-black" : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              Фокус
            </button>
            <button
              onClick={() => resetTimer("shortBreak")}
              className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-extrabold font-mono uppercase tracking-wider transition-all text-center cursor-pointer ${
                mode === "shortBreak" ? "bg-white text-black" : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              Короткий
            </button>
            <button
              onClick={() => resetTimer("longBreak")}
              className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-extrabold font-mono uppercase tracking-wider transition-all text-center cursor-pointer ${
                mode === "longBreak" ? "bg-white text-black" : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              Длинный
            </button>
          </div>

          {/* Glowing Analog/Retro Clock Face */}
          <div className="relative h-36 w-36 border border-white/8 bg-black/40 rounded-full flex flex-col justify-center items-center shadow-inner group">
            <div className="absolute inset-0 bg-emerald-500/2 rounded-full blur-sm group-hover:bg-emerald-500/5 transition-all duration-300" />
            <motion.span
              animate={isRunning ? { scale: [1, 1.02, 1] } : {}}
              transition={{ repeat: Infinity, duration: 2 }}
              className="font-mono text-4xl font-extrabold text-white tracking-widest leading-none"
            >
              {formatTime(timeLeft)}
            </motion.span>
            <span className="text-[8px] text-neutral-550 font-mono tracking-widest uppercase font-bold mt-2 select-none">
              {mode === "work" ? "РАБОТА" : "ОТДЫХ"}
            </span>
          </div>

          {/* Exact clean layout button row */}
          <div className="flex items-center gap-2 w-full">
            <button
              onClick={toggleTimer}
              className={`flex-1 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all uppercase tracking-wider font-mono text-center border ${
                isRunning
                  ? "bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/15"
                  : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/15"
              }`}
            >
              {isRunning ? "Пауза" : "Старт"}
            </button>
            <button
              onClick={() => resetTimer(mode)}
              title="Сброс таймера"
              className="p-2 border border-white/8 bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white rounded-xl transition-all cursor-pointer flex justify-center items-center h-8.5 w-9"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleTimerExpiration}
              title="Пропустить период"
              className="p-2 border border-white/8 bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white rounded-xl transition-all cursor-pointer flex justify-center items-center h-8.5 w-9"
            >
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Task Selector dropdown, guidance details card & fire session metrics */}
        <div className="flex flex-col justify-between h-full space-y-4 pt-1">
          
          <div className="space-y-3.5">
            {/* Choose focus dropdown panel */}
            <div className="space-y-1.5">
              <label className="text-[9px] text-neutral-500 font-bold uppercase tracking-widest font-mono">Выберите фокусное дело</label>
              <select
                value={selectedTaskId}
                onChange={(e) => setSelectedTaskId(e.target.value)}
                className="w-full text-xs bg-black/35 border border-white/8 text-neutral-300 rounded-xl px-3 py-2.5 cursor-pointer focus:outline-none focus:border-white/20"
              >
                <option value="">-- Без конкретного дела --</option>
                {activeTasksForFocus.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.category || "Общее"})
                  </option>
                ))}
              </select>
            </div>

            {/* Micro Guidance info card showing how things match */}
            {activeTaskObj ? (
              <div className="p-3 bg-emerald-500/5 border border-emerald-500/12 rounded-2xl flex items-start gap-2.5">
                <Flame className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5 animate-pulse" />
                <div className="min-w-0">
                  <span className="text-[8px] text-emerald-400 font-extrabold font-mono tracking-wider uppercase bg-emerald-500/10 px-1.5 py-0.2 rounded">Дисциплина активна</span>
                  <p className="text-[11px] text-neutral-200 mt-1.5 font-semibold truncate leading-tight">{activeTaskObj.title}</p>
                  {activeTaskObj.description && (
                    <p className="text-[9px] text-neutral-500 mt-0.5 truncate leading-tight font-sans">{activeTaskObj.description}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-3.5 bg-black/15 border border-white/5 rounded-2xl flex items-start gap-3 text-[10px] text-neutral-500 leading-relaxed font-sans shadow-inner">
                <Hourglass className="w-4 h-4 text-neutral-600 flex-shrink-0 mt-0.5" />
                <p>
                  Вы можете привязать таймер к конкретной задаче. При завершении замера это поможет оставаться дисциплинированным!
                </p>
              </div>
            )}
          </div>

          {/* Gamified Completed session stats bottom bar exactly resembling the mock */}
          <div className="flex justify-between items-center bg-black/20 border border-white/5 px-4 py-2.5 rounded-2xl text-xs">
            <span className="text-neutral-500 font-sans font-medium">Завершенных сессий фокуса:</span>
            <div className="flex items-center gap-1.5 font-mono text-neutral-200 bg-black/45 border border-white/5 px-2.5 py-1 rounded-xl">
              <span className="font-bold text-xs">{sessionsCompleted}</span>
              <span className="text-[11px]">🔥</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
