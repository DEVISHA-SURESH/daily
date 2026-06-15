import { doc, getDoc, setDoc, updateDoc, collection, getDocs, query, where, deleteDoc } from 'firebase/firestore';
import { db, isDemo, handleFirestoreError, OperationType } from './firebase';
import { DailyLog, GoalSetting, CalendarEvent } from '../types';

// Default mock targets so the app is instantly ready
export const DEFAULT_GOALS: GoalSetting = {
  userId: 'local-user',
  body: {
    waterTarget: 2500, // 2.5 Liters
    workoutFrequency: 4, // 4 times a week
    targetWeight: 75,
  },
  learning: {
    weeklyHoursTarget: 10,
    primaryTopic: 'TypeScript & React Architecture'
  },
  reminders: {
    waterTime: '10:00',
    waterEnabled: true,
    workoutTime: '18:00',
    workoutEnabled: true,
    learningTime: '20:00',
    learningEnabled: true,
    goalsTime: '09:00',
    goalsEnabled: true
  }
};

// Generates 30 days of historical data for beautiful charts
export function generateDummyLogs(userId: string): Record<string, DailyLog> {
  const logs: Record<string, DailyLog> = {};
  const now = new Date();
  
  const activities = ["Running", "Yoga", "Strength Training", "Cycling", "Core Workout", "Swimming"];
  const intensities: Array<'low' | 'medium' | 'high'> = ["low", "medium", "high"];
  const topics = ["TypeScript Generics", "React Concurrent Mode", "Tailwind CSS Customization", "Data Structures", "Algorithms", "UI Design Principles"];

  for (let i = 29; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = d.toISOString().split('T')[0];
    
    // Water: random fluctuation between 1200 and 3100 ml
    const waterIntake = Math.floor(Math.random() * (3100 - 1200 + 1)) + 1200;
    
    // Workout details: 50% chance of workout
    const hasWorkout = Math.random() > 0.45;
    const workout = hasWorkout ? {
      duration: Math.floor(Math.random() * (75 - 20 + 1)) + 20, // 20 to 75 mins
      activity: activities[Math.floor(Math.random() * activities.length)],
      intensity: intensities[Math.floor(Math.random() * intensities.length)],
      notes: "Completed routine checklist with steady effort."
    } : undefined;

    // Learning details: 60% chance of study
    const hasLearning = Math.random() > 0.4;
    const learning = hasLearning ? {
      topic: topics[Math.floor(Math.random() * topics.length)],
      duration: Math.floor(Math.random() * (120 - 30 + 1)) + 30, // 30 to 120 mins
      notes: "Took notes on core concepts and built a sandbox trial."
    } : undefined;

    logs[dateStr] = {
      userId,
      dateStr,
      waterIntake,
      workout,
      learning
    };
  }
  return logs;
}

// Generates default events
export function generateDummyEvents(userId: string): CalendarEvent[] {
  const now = new Date();
  const formatOffset = (days: number) => {
    const d = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    return d.toISOString().split('T')[0];
  };

  return [
    {
      id: 'e1',
      userId,
      title: 'Morning Yoga Stretch & Breathing',
      dateStr: formatOffset(0),
      startTime: '07:30',
      endTime: '08:00',
      description: 'Start the day structured with high energy.'
    },
    {
      id: 'e2',
      userId,
      title: 'Vite & Recharts Coding Sprint',
      dateStr: formatOffset(0),
      startTime: '14:00',
      endTime: '15:30',
      description: 'Focus heavy on dashboard visualizations.'
    },
    {
      id: 'e3',
      userId,
      title: 'High Intensity Interval Running',
      dateStr: formatOffset(1),
      startTime: '17:00',
      endTime: '17:45',
      description: 'Sprint workout target.'
    },
    {
      id: 'e4',
      userId,
      title: 'System Architecture Deep Dive',
      dateStr: formatOffset(-1),
      startTime: '10:00',
      endTime: '11:30',
      description: 'Finished database documentation schemas.'
    }
  ];
}

/* LOCAL STORAGE FALLBACK ENGINE */
const STORAGE_PREFIX = 'daily_app_';

function getLocalLogs(userId: string): Record<string, DailyLog> {
  const raw = localStorage.getItem(`${STORAGE_PREFIX}logs_${userId}`);
  if (!raw) {
    const fresh = generateDummyLogs(userId);
    localStorage.setItem(`${STORAGE_PREFIX}logs_${userId}`, JSON.stringify(fresh));
    return fresh;
  }
  return JSON.parse(raw);
}

function saveLocalLogs(userId: string, logs: Record<string, DailyLog>) {
  localStorage.setItem(`${STORAGE_PREFIX}logs_${userId}`, JSON.stringify(logs));
}

function getLocalGoals(userId: string): GoalSetting {
  const raw = localStorage.getItem(`${STORAGE_PREFIX}goals_${userId}`);
  if (!raw) {
    const fresh = { ...DEFAULT_GOALS, userId };
    localStorage.setItem(`${STORAGE_PREFIX}goals_${userId}`, JSON.stringify(fresh));
    return fresh;
  }
  return JSON.parse(raw);
}

function saveLocalGoals(userId: string, goals: GoalSetting) {
  localStorage.setItem(`${STORAGE_PREFIX}goals_${userId}`, JSON.stringify(goals));
}

function getLocalEvents(userId: string): CalendarEvent[] {
  const raw = localStorage.getItem(`${STORAGE_PREFIX}events_${userId}`);
  if (!raw) {
    const fresh = generateDummyEvents(userId);
    localStorage.setItem(`${STORAGE_PREFIX}events_${userId}`, JSON.stringify(fresh));
    return fresh;
  }
  return JSON.parse(raw);
}

function saveLocalEvents(userId: string, events: CalendarEvent[]) {
  localStorage.setItem(`${STORAGE_PREFIX}events_${userId}`, JSON.stringify(events));
}

/* SECURE CLOUD FIRISTORE ENGINE */
export async function getDailyLog(userId: string, dateStr: string, useFirebase: boolean): Promise<DailyLog> {
  if (!useFirebase || isDemo) {
    const locals = getLocalLogs(userId);
    if (!locals[dateStr]) {
      locals[dateStr] = { userId, dateStr, waterIntake: 0 };
    }
    return locals[dateStr];
  }

  const path = `users/${userId}/logs/${dateStr}`;
  try {
    const docRef = doc(db, 'users', userId, 'logs', dateStr);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as DailyLog;
    } else {
      return { userId, dateStr, waterIntake: 0 };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveDailyLog(userId: string, log: DailyLog, useFirebase: boolean): Promise<void> {
  if (!useFirebase || isDemo) {
    const locals = getLocalLogs(userId);
    locals[log.dateStr] = log;
    saveLocalLogs(userId, locals);
    return;
  }

  const path = `users/${userId}/logs/${log.dateStr}`;
  try {
    const docRef = doc(db, 'users', userId, 'logs', log.dateStr);
    await setDoc(docRef, {
      ...log,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getGoalSetting(userId: string, useFirebase: boolean): Promise<GoalSetting> {
  if (!useFirebase || isDemo) {
    return getLocalGoals(userId);
  }

  const path = `users/${userId}/goals/current`;
  try {
    const docRef = doc(db, 'users', userId, 'goals', 'current');
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data() as GoalSetting;
    } else {
      const fresh = { ...DEFAULT_GOALS, userId };
      await setDoc(docRef, fresh);
      return fresh;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveGoalSetting(userId: string, goals: GoalSetting, useFirebase: boolean): Promise<void> {
  if (!useFirebase || isDemo) {
    saveLocalGoals(userId, goals);
    return;
  }

  const path = `users/${userId}/goals/current`;
  try {
    const docRef = doc(db, 'users', userId, 'goals', 'current');
    await setDoc(docRef, {
      ...goals,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getCalendarEvents(userId: string, useFirebase: boolean): Promise<CalendarEvent[]> {
  if (!useFirebase || isDemo) {
    return getLocalEvents(userId);
  }

  const path = `users/${userId}/events`;
  try {
    const collRef = collection(db, 'users', userId, 'events');
    const snap = await getDocs(collRef);
    const events: CalendarEvent[] = [];
    snap.forEach((doc) => {
      events.push(doc.data() as CalendarEvent);
    });
    return events;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function addCalendarEvent(userId: string, event: CalendarEvent, useFirebase: boolean): Promise<void> {
  if (!useFirebase || isDemo) {
    const locals = getLocalEvents(userId);
    locals.push(event);
    saveLocalEvents(userId, locals);
    return;
  }

  const path = `users/${userId}/events/${event.id}`;
  try {
    const docRef = doc(db, 'users', userId, 'events', event.id);
    await setDoc(docRef, {
      ...event,
      createdAt: new Date().toISOString()
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCalendarEvent(userId: string, eventId: string, useFirebase: boolean): Promise<void> {
  if (!useFirebase || isDemo) {
    const locals = getLocalEvents(userId);
    const updated = locals.filter(e => e.id !== eventId);
    saveLocalEvents(userId, updated);
    return;
  }

  const path = `users/${userId}/events/${eventId}`;
  try {
    const docRef = doc(db, 'users', userId, 'events', eventId);
    await deleteDoc(docRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Fetches multiple date intervals for high speed Recharts views
export async function getAllHistoricalLogs(userId: string, useFirebase: boolean): Promise<DailyLog[]> {
  if (!useFirebase || isDemo) {
    const locals = getLocalLogs(userId);
    return Object.values(locals).sort((a,b) => a.dateStr.localeCompare(b.dateStr));
  }

  const path = `users/${userId}/logs`;
  try {
    const collRef = collection(db, 'users', userId, 'logs');
    const snap = await getDocs(collRef);
    const logs: DailyLog[] = [];
    snap.forEach(docSnap => {
      logs.push(docSnap.data() as DailyLog);
    });
    
    if (logs.length === 0) {
      // If Firestore is empty, seed it with dummy logs for gorgeous statistics initial state
      const seedData = generateDummyLogs(userId);
      const list = Object.values(seedData);
      for (const log of list) {
        const docRef = doc(db, 'users', userId, 'logs', log.dateStr);
        await setDoc(docRef, log);
      }
      return list.sort((a,b) => a.dateStr.localeCompare(b.dateStr));
    }

    return logs.sort((a,b) => a.dateStr.localeCompare(b.dateStr));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}
