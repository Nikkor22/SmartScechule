import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Settings, ShieldAlert, Cpu, Timer, Database, KeyRound, ExternalLink, HelpCircle } from "lucide-react";
import { UserSettings } from "../types";

interface SidebarSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (settings: UserSettings) => void;
}

export default function SidebarSettings({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}: SidebarSettingsProps) {
  const handleChange = (key: keyof UserSettings, value: any) => {
    onSaveSettings({
      ...settings,
      [key]: value,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Background Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40"
          />

          {/* Settings Drawer */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 26, stiffness: 220 }}
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-[#111111]/95 backdrop-blur-md border-l border-white/8 z-50 shadow-2xl overflow-y-auto font-sans text-neutral-200"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/8 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Settings className="w-5 h-5 text-neutral-400" />
                <h2 className="text-sm font-semibold tracking-wider font-mono uppercase text-white">Параметры окружения</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/5 text-neutral-400 hover:text-white rounded-xl transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-8">
              {/* Box 1: AI Provider Setting */}
              <div className="space-y-4">
                <h3 className="text-[11px] text-neutral-400 font-mono tracking-wider flex items-center gap-1.5 uppercase font-semibold opacity-75">
                  <Cpu className="w-3.5 h-3.5" /> Интеллектуальный поиск (ИИ)
                </h3>
                <div className="bg-black/35 border border-white/5 rounded-2xl p-4 space-y-4 shadow-inner">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-neutral-200">Собственный провайдер (OpenRouter)</p>
                      <p className="text-[10px] text-neutral-500 mt-1 max-w-[240px] font-sans">
                        Позволяет вызывать сторонние модели (например, DeepSeek V4) напрямую.
                      </p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.useCustomAi}
                        onChange={(e) => handleChange("useCustomAi", e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:bg-emerald-500 after:content-[''] after:absolute after:top-[4px] after:left-[4px] after:bg-white after:rounded-full after:transition-all after:w-3.5 after:h-3.5 peer-checked:after:bg-black"></div>
                    </label>
                  </div>

                  {!settings.useCustomAi ? (
                    <div className="bg-white/5 border border-white/5 rounded-xl p-3 text-[11px] text-neutral-400 leading-relaxed font-sans">
                      🔥 <strong className="text-neutral-300 font-medium">Режим без настройки:</strong> Система автоматически использует бесплатный серверный провайдер <span className="text-neutral-200 font-mono text-[10px] bg-black/30 px-1 py-0.2 rounded font-bold">Gemini-2.5-Flash</span>. Настройка ключа не требуется — всё готово к работе!
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="space-y-3 pt-2"
                    >
                      <div className="space-y-1.5">
                        <label className="text-[11px] text-neutral-500 font-mono flex items-center gap-1">
                          <Database className="w-3 h-3" /> Base URL Провайдера
                        </label>
                        <input
                          type="text"
                          value={settings.providerUrl}
                          onChange={(e) => handleChange("providerUrl", e.target.value)}
                          placeholder="https://openrouter.ai/api/v1"
                          className="w-full px-3 py-2 bg-black/40 border border-white/8 rounded-xl text-xs font-mono text-neutral-200 focus:outline-none focus:border-white/20"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] text-neutral-500 font-mono flex items-center gap-1">
                          <KeyRound className="w-3 h-3" /> API-ключ Провайдера
                        </label>
                        <input
                          type="password"
                          value={settings.customApiKey}
                          onChange={(e) => handleChange("customApiKey", e.target.value)}
                          placeholder="sk-or-v1-..."
                          className="w-full px-3 py-2 bg-black/40 border border-white/8 rounded-xl text-xs font-mono text-neutral-200 focus:outline-none focus:border-white/20"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] text-neutral-500 font-mono flex items-center gap-1">
                          Кодовое имя модели (Model ID)
                        </label>
                        <input
                          type="text"
                          value={settings.customModel}
                          onChange={(e) => handleChange("customModel", e.target.value)}
                          placeholder="deepseek/deepseek-v4-flash"
                          className="w-full px-3 py-2 bg-black/40 border border-white/8 rounded-xl text-xs font-mono text-neutral-200 focus:outline-none focus:border-white/20"
                        />
                      </div>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* Box 2: Pomodoro Sizing */}
              <div className="space-y-4">
                <h3 className="text-[11px] text-neutral-400 font-mono tracking-wider flex items-center gap-1.5 uppercase font-semibold opacity-75">
                  <Timer className="w-3.5 h-3.5" /> Фокус (Помодоро)
                </h3>
                <div className="bg-black/35 border border-white/5 rounded-2xl p-4 space-y-4 shadow-inner">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-bold tracking-tight">Работа</label>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          value={settings.pomodoroWork}
                          onChange={(e) => handleChange("pomodoroWork", Math.max(1, parseInt(e.target.value) || 25))}
                          className="w-full pl-3 pr-7 py-2 bg-black/40 border border-white/8 rounded-xl text-xs text-center font-mono focus:outline-none text-neutral-100"
                        />
                        <span className="absolute right-2 text-[9px] text-neutral-500 font-mono">мин</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-bold tracking-tight">Кор. перерыв</label>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          value={settings.pomodoroShortBreak}
                          onChange={(e) => handleChange("pomodoroShortBreak", Math.max(1, parseInt(e.target.value) || 5))}
                          className="w-full pl-3 pr-7 py-2 bg-black/40 border border-white/8 rounded-xl text-xs text-center font-mono focus:outline-none text-neutral-100"
                        />
                        <span className="absolute right-2 text-[9px] text-neutral-500 font-mono">мин</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] text-neutral-500 font-bold tracking-tight">Дл. перерыв</label>
                      <div className="relative flex items-center">
                        <input
                          type="number"
                          value={settings.pomodoroLongBreak}
                          onChange={(e) => handleChange("pomodoroLongBreak", Math.max(1, parseInt(e.target.value) || 15))}
                          className="w-full pl-3 pr-7 py-2 bg-black/40 border border-white/8 rounded-xl text-xs text-center font-mono focus:outline-none text-neutral-100"
                        />
                        <span className="absolute right-2 text-[9px] text-neutral-500 font-mono">мин</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Box 3: General Help & Info */}
              <div className="space-y-4 text-[11px] leading-relaxed text-neutral-400">
                <h3 className="text-[11px] text-neutral-400 font-mono tracking-wider flex items-center gap-1.5 uppercase font-semibold opacity-75">
                  <HelpCircle className="w-3.5 h-3.5" /> О философии
                </h3>
                <div className="bg-black/35 border border-white/5 rounded-2xl p-4 space-y-3 shadow-inner font-sans">
                  <p>
                    <span className="text-neutral-200 font-semibold">Smart Schedule</span> — это локальный инструмент личной продуктивности на базе браузера.
                  </p>
                  <p>
                    Данные сохраняются в <code className="px-1 py-0.5 bg-black/30 rounded border border-white/5 text-[10px] font-mono">localStorage</code> и защищены от внешнего трекинга. Мы рекомендуем регулярно экспортировать бэкап в зашифрованных файлах, так же как в Obsidian.
                  </p>
                  <div className="flex gap-2 pt-2 border-t border-white/5 mt-2 text-[10px] text-neutral-400 transition-colors">
                    <span className="flex items-center gap-1 font-mono">
                      <ShieldAlert className="w-3.5 h-3.5 text-neutral-500" /> 100% Конфиденциально
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
