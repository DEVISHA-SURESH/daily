export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}

export interface WorkoutDetail {
  duration: number; // in minutes
  activity: string; // e.g. "Running", "Yoga", "Strength"
  intensity: 'low' | 'medium' | 'high';
  notes: string;
}

export interface LearningDetail {
  topic: string;
  duration: number; // in minutes
  notes: string;
}

export interface DailyLog {
  userId: string;
  dateStr: string; // YYYY-MM-DD
  waterIntake: number; // in Milliliters
  workout?: WorkoutDetail;
  learning?: LearningDetail;
  updatedAt?: any;
}

export interface BodyGoals {
  waterTarget: number; // in Milliliters (e.g. 2500)
  workoutFrequency: number; // workouts per week
  targetWeight?: number; // target weight in kg or lbs
}

export interface LearningGoals {
  weeklyHoursTarget: number; // hours per week
  primaryTopic: string;
}

export interface ReminderSetting {
  waterTime: string; // e.g. "10:00"
  waterEnabled: boolean;
  workoutTime: string; // e.g. "18:00"
  workoutEnabled: boolean;
  learningTime: string; // e.g. "20:00"
  learningEnabled: boolean;
  goalsTime: string; // e.g. "09:00"
  goalsEnabled: boolean;
}

export interface GoalSetting {
  userId: string;
  body: BodyGoals;
  learning: LearningGoals;
  reminders?: ReminderSetting;
  updatedAt?: any;
}

export interface CalendarEvent {
  id: string;
  userId: string;
  title: string;
  dateStr: string; // YYYY-MM-DD
  startTime: string; // "HH:MM"
  endTime: string; // "HH:MM"
  description: string;
  createdAt?: any;
}

export enum TabOption {
  DASHBOARD = 'dashboard',
  CALENDAR = 'calendar',
  GOALS = 'goals',
  STATISTICS = 'statistics'
}
