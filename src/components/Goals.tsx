import React, { useState, useEffect } from 'react';
import { GoalSetting } from '../types';
import { saveGoalSetting } from '../lib/dataStore';
import { 
  Dumbbell, 
  Target, 
  GlassWater, 
  Scale, 
  BookOpen, 
  Clock, 
  Compass, 
  Save, 
  Check, 
  Sparkles,
  Award,
  Bell,
  BellOff,
  Volume2,
  Shield,
  Laptop
} from 'lucide-react';

interface GoalsProps {
  userId: string;
  useFirebase: boolean;
  goals: GoalSetting;
  setGoals: (goals: GoalSetting) => void;
}

export default function Goals({ userId, useFirebase, goals, setGoals }: GoalsProps) {
  // Local editable targets state
  const [waterTarget, setWaterTarget] = useState(goals.body.waterTarget);
  const [workoutFrequency, setWorkoutFrequency] = useState(goals.body.workoutFrequency);
  const [targetWeight, setTargetWeight] = useState(goals.body.targetWeight || 70);
  
  const [weeklyHoursTarget, setWeeklyHoursTarget] = useState(goals.learning.weeklyHoursTarget);
  const [primaryTopic, setPrimaryTopic] = useState(goals.learning.primaryTopic);

  // Reminders states
  const [waterTime, setWaterTime] = useState(goals.reminders?.waterTime || '10:00');
  const [waterEnabled, setWaterEnabled] = useState(goals.reminders?.waterEnabled ?? true);

  const [workoutTime, setWorkoutTime] = useState(goals.reminders?.workoutTime || '18:00');
  const [workoutEnabled, setWorkoutEnabled] = useState(goals.reminders?.workoutEnabled ?? true);

  const [learningTime, setLearningTime] = useState(goals.reminders?.learningTime || '20:00');
  const [learningEnabled, setLearningEnabled] = useState(goals.reminders?.learningEnabled ?? true);

  const [goalsTime, setGoalsTime] = useState(goals.reminders?.goalsTime || '09:00');
  const [goalsEnabled, setGoalsEnabled] = useState(goals.reminders?.goalsEnabled ?? true);

  const [permissionStatus, setPermissionStatus] = useState<string>(() => {
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported';
  });

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Sync state if goals prop changes from outside
  useEffect(() => {
    setWaterTarget(goals.body.waterTarget);
    setWorkoutFrequency(goals.body.workoutFrequency);
    setTargetWeight(goals.body.targetWeight || 70);
    setWeeklyHoursTarget(goals.learning.weeklyHoursTarget);
    setPrimaryTopic(goals.learning.primaryTopic);

    // Sync reminders values
    setWaterTime(goals.reminders?.waterTime || '10:00');
    setWaterEnabled(goals.reminders?.waterEnabled ?? true);
    setWorkoutTime(goals.reminders?.workoutTime || '18:00');
    setWorkoutEnabled(goals.reminders?.workoutEnabled ?? true);
    setLearningTime(goals.reminders?.learningTime || '20:00');
    setLearningEnabled(goals.reminders?.learningEnabled ?? true);
    setGoalsTime(goals.reminders?.goalsTime || '09:00');
    setGoalsEnabled(goals.reminders?.goalsEnabled ?? true);
  }, [goals]);

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionStatus('unsupported');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setPermissionStatus(result);
    } catch (err) {
      console.warn("Notification request permission failed: ", err);
    }
  };

  const triggerTestNotification = (type: 'water' | 'workout' | 'learning' | 'goals') => {
    const event = new CustomEvent('trigger-daily-notification', {
      detail: { type, isTest: true }
    });
    window.dispatchEvent(event);
  };

  const handleSaveGoals = async () => {
    setSaving(true);
    setSaved(false);

    const updatedGoals: GoalSetting = {
      userId,
      body: {
        waterTarget: Number(waterTarget) || 2000,
        workoutFrequency: Number(workoutFrequency) || 3,
        targetWeight: Number(targetWeight) || undefined
      },
      learning: {
        weeklyHoursTarget: Number(weeklyHoursTarget) || 5,
        primaryTopic: primaryTopic || 'Self-Improvement'
      },
      reminders: {
        waterTime,
        waterEnabled,
        workoutTime,
        workoutEnabled,
        learningTime,
        learningEnabled,
        goalsTime,
        goalsEnabled
      }
    };

    try {
      await saveGoalSetting(userId, updatedGoals, useFirebase);
      setGoals(updatedGoals);
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6" id="goals-tab">
      
      {/* Visual greeting and save controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white rounded-2xl p-5 border border-zinc-100 shadow-sm gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-amber-50 text-amber-600 p-3 rounded-xl">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Focus & Objectives</h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">Customize daily targets, tracks weight and study focuses.</p>
          </div>
        </div>

        <div>
          <button
            id="save-goals-btn"
            onClick={handleSaveGoals}
            disabled={saving}
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl font-semibold shadow-md transition disabled:opacity-50"
          >
            {saving ? (
              <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin"></span>
            ) : saved ? (
              <Check className="w-4 h-4" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{saving ? 'Saving...' : saved ? 'Targets Updated!' : 'Update Targets'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* SECTION 1: BODY GOALS */}
        <div className="bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-6">
          <div className="flex items-center space-x-2 pb-4 border-b border-zinc-100">
            <div className="bg-emerald-50 text-emerald-600 p-2 rounded-lg">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-800">Body & Kinematics Targets</h3>
              <p className="text-xs text-zinc-400">Keep active, stay hydrated, and track weight goals.</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Water Target */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-semibold text-zinc-600">
                <span className="flex items-center gap-1">
                  <GlassWater className="w-4 h-4 text-blue-500" />
                  Daily Water Target (ML)
                </span>
                <span className="font-mono text-zinc-800 font-bold">{(waterTarget / 1000).toFixed(1)}L</span>
              </div>
              <input
                id="goals-water-input"
                type="number"
                step="250"
                min="500"
                max="8000"
                value={waterTarget}
                onChange={(e) => setWaterTarget(Math.max(0, Number(e.target.value)))}
                className="w-full text-sm p-2.5 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
            </div>

            {/* Workout Frequency */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-semibold text-zinc-600">
                <span className="flex items-center gap-1">
                  <Target className="w-4 h-4 text-red-500" />
                  Weekly Workout Target
                </span>
                <span className="font-mono text-zinc-800 font-bold">{workoutFrequency} times / wk</span>
              </div>
              <select
                id="goals-workout-freq"
                value={workoutFrequency}
                onChange={(e) => setWorkoutFrequency(Number(e.target.value))}
                className="w-full text-sm p-3 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                  <option key={num} value={num}>
                    {num} {num === 1 ? 'workout' : 'workouts'} per week
                  </option>
                ))}
              </select>
            </div>

            {/* Target Weight */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-semibold text-zinc-600">
                <span className="flex items-center gap-1">
                  <Scale className="w-4 h-4 text-amber-500" />
                  Optimal Weight Target (kg / lbs)
                </span>
                <span className="font-mono text-zinc-800 font-bold">{targetWeight || '--'} units</span>
              </div>
              <input
                id="goals-weight-input"
                type="number"
                step="0.5"
                min="20"
                value={targetWeight}
                onChange={(e) => setTargetWeight(Math.max(0, Number(e.target.value)))}
                className="w-full text-sm p-2.5 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
              />
            </div>
          </div>
        </div>

        {/* SECTION 2: STUDY & LEARNING GOALS */}
        <div className="bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-6">
          <div className="flex items-center space-x-2 pb-4 border-b border-zinc-100">
            <div className="bg-violet-50 text-violet-600 p-2 rounded-lg">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-800">Learning & Academics Focus</h3>
              <p className="text-xs text-zinc-400">Target educational milestones and hours.</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Primary Study Topic */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-semibold text-zinc-600">
                <span className="flex items-center gap-1">
                  <Compass className="w-4 h-4 text-violet-500" />
                  Primary Theme of Interest
                </span>
              </div>
              <input
                id="goals-topic-input"
                type="text"
                placeholder="e.g. Japanese, Rust Coding, UI/UX Craft"
                value={primaryTopic}
                onChange={(e) => setPrimaryTopic(e.target.value)}
                className="w-full text-sm p-2.5 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-violet-500"
              />
            </div>

            {/* Study Target Hours */}
            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs font-semibold text-zinc-600">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4 text-emerald-500" />
                  Study Commitment Target (Weekly Hours)
                </span>
                <span className="font-mono text-zinc-800 font-bold">{weeklyHoursTarget} hrs / wk</span>
              </div>
              <input
                id="goals-hours-input"
                type="number"
                min="1"
                max="100"
                value={weeklyHoursTarget}
                onChange={(e) => setWeeklyHoursTarget(Math.max(1, Number(e.target.value)))}
                className="w-full text-sm p-2.5 border border-zinc-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
              />
            </div>

            {/* Inspiration quote block */}
            <div className="bg-violet-50/50 p-4 rounded-xl border border-violet-100 flex items-start space-x-3">
              <Sparkles className="w-5 h-5 text-violet-500 shrink-0 mt-0.5" />
              <div className="text-[11px] text-violet-900 leading-relaxed font-sans">
                <strong>Mindset Tip:</strong> Consistent 20-minute daily sprints outperform occasional 4-hour cram sessions by a massive 7x margin for long-term skill retention. Keep tracking.
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* SECTION 3: INTELLECTUAL DAILY ROUTINE REMINDERS */}
      <div className="bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-zinc-100 gap-4">
          <div className="flex items-center space-x-2">
            <div className="bg-blue-50 text-blue-600 p-2 rounded-lg">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-zinc-800">Push Notifications & Alarm Schedules</h3>
              <p className="text-xs text-zinc-400">Receive system alerts and floating in-app logs at customized intervals.</p>
            </div>
          </div>

          <div className="flex items-center">
            {permissionStatus === 'unsupported' ? (
              <span className="text-xs bg-zinc-100 text-zinc-500 font-bold px-3 py-1.5 rounded-xl uppercase tracking-wider flex items-center gap-1.5 border border-zinc-200">
                <Laptop className="w-3.5 h-3.5" />
                Browser Blocked
              </span>
            ) : permissionStatus === 'granted' ? (
              <span className="text-xs bg-emerald-50 text-emerald-700 font-bold px-3 py-1.5 rounded-xl uppercase tracking-wider flex items-center gap-1.5 border border-emerald-100">
                <Shield className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500" />
                Push Alerts Ready
              </span>
            ) : (
              <button
                type="button"
                onClick={requestNotificationPermission}
                className="text-xs bg-zinc-900 hover:bg-zinc-800 text-white font-bold px-4 py-2 rounded-xl transition shadow-sm flex items-center gap-1.5"
              >
                <Bell className="w-3.5 h-3.5" />
                Request System Audio Access
              </button>
            )}
          </div>
        </div>

        {/* Informative fallback details */}
        {permissionStatus !== 'granted' && (
          <div className="bg-amber-50/50 border border-amber-200/60 rounded-xl p-3 flex items-start gap-2.5">
            <Volume2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-[11px] text-zinc-600 leading-relaxed font-sans">
              <strong>Iframe Context Handshaking:</strong> Because typical browsers restrict full service-worker popups inside sandbox contexts, Daily includes a modern **In-App sliding alert overlay** and standard audio bells! This guarantees your schedule triggers with absolute fidelity.
            </div>
          </div>
        )}

        {/* 4 Custom Schedules */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          
          {/* Water intake Alert Card */}
          <div className="border border-zinc-100 rounded-xl p-4 flex flex-col justify-between hover:border-zinc-200 transition space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2.5">
                <div className={`p-2 rounded-lg ${waterEnabled ? 'bg-blue-50 text-blue-600' : 'bg-zinc-100 text-zinc-400'}`}>
                  <GlassWater className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-800">Hydration Warning</h4>
                  <p className="text-[10px] text-zinc-400 font-mono">Water tracker reminder alarm</p>
                </div>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={waterEnabled}
                  onChange={(e) => setWaterEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-3 after:width-3 after:w-3 after:transition-all peer-checked:bg-blue-500"></div>
              </label>
            </div>

            <div className={`flex items-center justify-between gap-2 pt-2 border-t border-zinc-50 transition ${waterEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <input 
                  type="time" 
                  value={waterTime}
                  onChange={(e) => setWaterTime(e.target.value)}
                  className="bg-zinc-100/80 border border-zinc-200 rounded-lg px-2 py-1 text-xs font-mono font-bold text-zinc-700 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => triggerTestNotification('water')}
                className="text-[10px] border border-zinc-200 hover:bg-zinc-50 text-zinc-500 hover:text-zinc-800 font-bold px-2.5 py-1 rounded-lg transition"
              >
                Test Signal
              </button>
            </div>
          </div>

          {/* Workout Alert Card */}
          <div className="border border-zinc-100 rounded-xl p-4 flex flex-col justify-between hover:border-zinc-200 transition space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2.5">
                <div className={`p-2 rounded-lg ${workoutEnabled ? 'bg-emerald-50 text-emerald-600' : 'bg-zinc-100 text-zinc-400'}`}>
                  <Dumbbell className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-800">Training Routine Alarm</h4>
                  <p className="text-[10px] text-zinc-400 font-mono">Workout motivation alert</p>
                </div>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={workoutEnabled}
                  onChange={(e) => setWorkoutEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-3 after:width-3 after:w-3 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>

            <div className={`flex items-center justify-between gap-2 pt-2 border-t border-zinc-50 transition ${workoutEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <input 
                  type="time" 
                  value={workoutTime}
                  onChange={(e) => setWorkoutTime(e.target.value)}
                  className="bg-zinc-100/80 border border-zinc-200 rounded-lg px-2 py-1 text-xs font-mono font-bold text-zinc-700 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => triggerTestNotification('workout')}
                className="text-[10px] border border-zinc-200 hover:bg-zinc-50 text-zinc-500 hover:text-zinc-800 font-bold px-2.5 py-1 rounded-lg transition"
              >
                Test Signal
              </button>
            </div>
          </div>

          {/* Learning Session Alert Card */}
          <div className="border border-zinc-100 rounded-xl p-4 flex flex-col justify-between hover:border-zinc-200 transition space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2.5">
                <div className={`p-2 rounded-lg ${learningEnabled ? 'bg-violet-50 text-violet-600' : 'bg-zinc-100 text-zinc-400'}`}>
                  <BookOpen className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-800">Study Focus Reminder</h4>
                  <p className="text-[10px] text-zinc-400 font-mono">Academic target check-in</p>
                </div>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={learningEnabled}
                  onChange={(e) => setLearningEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-3 after:width-3 after:w-3 after:transition-all peer-checked:bg-violet-500"></div>
              </label>
            </div>

            <div className={`flex items-center justify-between gap-2 pt-2 border-t border-zinc-50 transition ${learningEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <input 
                  type="time" 
                  value={learningTime}
                  onChange={(e) => setLearningTime(e.target.value)}
                  className="bg-zinc-100/80 border border-zinc-200 rounded-lg px-2 py-1 text-xs font-mono font-bold text-zinc-700 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => triggerTestNotification('learning')}
                className="text-[10px] border border-zinc-200 hover:bg-zinc-50 text-zinc-500 hover:text-zinc-800 font-bold px-2.5 py-1 rounded-lg transition"
              >
                Test Signal
              </button>
            </div>
          </div>

          {/* Daily Goals Checkup Alert Card */}
          <div className="border border-zinc-100 rounded-xl p-4 flex flex-col justify-between hover:border-zinc-200 transition space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-2.5">
                <div className={`p-2 rounded-lg ${goalsEnabled ? 'bg-red-50 text-red-600' : 'bg-zinc-100 text-zinc-400'}`}>
                  <Target className="w-4.5 h-4.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-800">Goals & Objectives Sync</h4>
                  <p className="text-[10px] text-zinc-400 font-mono">Daily target planning trigger</p>
                </div>
              </div>
              
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={goalsEnabled}
                  onChange={(e) => setGoalsEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-7 h-4 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-3 after:width-3 after:w-3 after:transition-all peer-checked:bg-red-500"></div>
              </label>
            </div>

            <div className={`flex items-center justify-between gap-2 pt-2 border-t border-zinc-50 transition ${goalsEnabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>
              <div className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-zinc-400" />
                <input 
                  type="time" 
                  value={goalsTime}
                  onChange={(e) => setGoalsTime(e.target.value)}
                  className="bg-zinc-100/80 border border-zinc-200 rounded-lg px-2 py-1 text-xs font-mono font-bold text-zinc-700 outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => triggerTestNotification('goals')}
                className="text-[10px] border border-zinc-200 hover:bg-zinc-50 text-zinc-500 hover:text-zinc-800 font-bold px-2.5 py-1 rounded-lg transition"
              >
                Test Signal
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
