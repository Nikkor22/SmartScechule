export type TaskStatus = "план" | "в_работе" | "на_стопе" | "готово";

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskPrioritization {
  type: "ICE" | "RICE";
  reach: number;
  impact: number;
  confidence: number;
  ease: number;
  effort: number;
  score: number;
  justification: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  category: string;
  date: string;
  deadline: string;
  time: string;
  status: TaskStatus;
  strategy: string;
  plan: string;
  kpi: string;
  justification: string;
  subtasks: SubTask[];
  prioritization: TaskPrioritization;
  createdAt: string;
}

export interface RecurringRule {
  id: string;
  title: string;
  description: string;
  category: string;
  frequency: "daily" | "weekly" | "monthly";
  daysOfWeek: number[];
  dayOfMonth: number;
  createdAt: string;
}

export interface UserSettings {
  useCustomAi: boolean;
  providerUrl: string;
  customApiKey: string;
  customModel: string;
  pomodoroWork: number;
  pomodoroShortBreak: number;
  pomodoroLongBreak: number;
}
