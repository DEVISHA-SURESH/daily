import React, { useState, useEffect } from 'react';
import { DailyLog, GoalSetting } from '../types';
import { saveDailyLog, getDailyLog } from '../lib/dataStore';
import { 
  ChevronLeft, 
  ChevronRight, 
  GlassWater, 
  Dumbbell, 
  BookOpen, 
  Plus, 
  Minus, 
  Save, 
  CalendarClock, 
  Sparkles,
  CheckCircle2, 
  BrainCircuit,
  Settings,
  Scale
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DashboardProps {
  userId: string;
  useFirebase: boolean;
  selectedDateStr: string;
  setSelectedDateStr: (date: string) => void;
  userGoals: GoalSetting;
  onLogUpdated: () => void;
}

export default function Dashboard({
  userId,
  useFirebase,
  selectedDateStr,
  setSelectedDateStr,
  userGoals,
  onLogUpdated
}: DashboardProps) {
  const [log, setLog] = useState<DailyLog>({ userID: userId, dateStr: selectedDateStr, waterIntake: 0 } as any);
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');

  // Workout state fields
  const [workoutActive, setWorkoutActive] = useState(false);
  const [workoutActivity, setWorkoutActivity] = useState('');
  const [workoutDuration, setWorkoutDuration] = useState<number>(30);
  const [workoutIntensity, setWorkoutIntensity] = useState<'low' | 'medium' | 'high'>('medium');
  const [workoutNotes, setWorkoutNotes] = useState('');

  // Learning state fields
  const [learningActive, setLearningActive] = useState(false);
  const [learningTopic, setLearningTopic] = useState('');
  const [learningDuration, setLearningDuration] = useState<number>(45);
  const [learningNotes, setLearningNotes] = useState('');

  useEffect(() => {
    async function loadDayLog() {
      setLoading(true);
      try {
        const dLog = await getDailyLog(userId, selectedDateStr, useFirebase);
        setLog(dLog);
        
        // Initialize workout sub-states matching values
        if (dLog.workout) {
          setWorkoutActive(true);
          setWorkoutActivity(dLog.workout.activity || '');
          setWorkoutDuration(dLog.workout.duration || 30);
          setWorkoutIntensity(dLog.workout.intensity || 'medium');
          setWorkoutNotes(dLog.workout.notes || '');
        } else {
          setWorkoutActive(false);
          setWorkoutActivity('');
          setWorkoutDuration(30);
          setWorkoutIntensity('medium');
          setWorkoutNotes('');
        }

        // Initialize learning sub-states matching values
        if (dLog.learning) {
          setLearningActive(true);
          setLearningTopic(dLog.learning.topic || '');
          setLearningDuration(dLog.learning.duration || 45);
          setLearningNotes(dLog.learning.notes || '');
        } else {
          setLearningActive(false);
          setLearningTopic('');
          setLearningDuration(45);
          setLearningNotes('');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadDayLog();
  }, [userId, selectedDateStr, useFirebase]);

  const changeDate = (daysOffset: number) => {
    const d = new Date(selectedDateStr + 'T00:00:00');
    d.setDate(d.getDate() + daysOffset);
    setSelectedDateStr(d.toISOString().split('T')[0]);
  };

  const handleSave = async (updatedLog?: DailyLog) => {
    setSaveStatus('saving');
    
    // Construct core payload
    const logPayload: DailyLog = updatedLog || {
      userId,
      dateStr: selectedDateStr,
      waterIntake: log.waterIntake,
      workout: workoutActive ? {
        activity: workoutActivity || 'General Exercise',
        duration: Number(workoutDuration) || 0,
        intensity: workoutIntensity,
        notes: workoutNotes
      } : undefined,
      learning: learningActive ? {
        topic: learningTopic || 'General Study',
        duration: Number(learningDuration) || 0,
        notes: learningNotes
      } : undefined
    };

    try {
      await saveDailyLog(userId, logPayload, useFirebase);
      setLog(logPayload);
      setSaveStatus('saved');
      onLogUpdated();
      setTimeout(() => setSaveStatus('idle'), 2500);
    } catch (e) {
      console.error(e);
      setSaveStatus('error');
    }
  };

  // Fast water additions
  const adjustWater = (amount: number) => {
    const current = log.waterIntake || 0;
    const nextAmount = Math.max(0, current + amount);
    const updated = {
      ...log,
      waterIntake: nextAmount
    };
    setLog(updated);
    // Instant auto-save for water logs
    handleSave(updated);
  };

  const formattedDateString = () => {
    try {
      const d = new Date(selectedDateStr + 'T00:00:00');
      return d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch (err) {
      return selectedDateStr;
    }
  };

  const isToday = selectedDateStr === new Date().toISOString().split('T')[0];

  const waterCompletionPercent = Math.min(
    100,
    Math.round(((log.waterIntake || 0) / (userGoals.body.waterTarget || 2500)) * 100)
  );

  return (
    <div className="space-y-6" id="dashboard-tab">
      {/* Date navigation header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white rounded-2xl p-5 border border-zinc-100 shadow-sm gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-emerald-50 text-emerald-600 p-3 rounded-xl">
            <CalendarClock className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">{formattedDateString()}</h2>
            <p className="text-xs text-zinc-400 font-mono flex items-center gap-1 mt-0.5">
              <Sparkles className="w-3 h-3 text-amber-500 fill-amber-400" />
              <span>Selected Track Key: {selectedDateStr}</span>
              {isToday && <span className="ml-2 bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded text-[10px] font-bold">TODAY</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          <button 
            id="prev-day-btn"
            onClick={() => changeDate(-1)}
            className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600 transition"
            title="Previous Day"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            id="today-btn"
            onClick={() => setSelectedDateStr(new Date().toISOString().split('T')[0])}
            className="px-4 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition"
          >
            Jump to Today
          </button>
          <button
            id="next-day-btn"
            onClick={() => changeDate(1)}
            className="p-2 hover:bg-zinc-100 rounded-lg text-zinc-600 transition"
            title="Next Day"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center p-16 space-y-4">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin"></div>
          <span className="text-sm font-mono text-zinc-400">Loading daily metrics...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT PANEL: Water tracker (40%) */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-zinc-100 p-6 flex flex-col justify-between shadow-sm space-y-6">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <GlassWater className="w-5 h-5 text-blue-500" />
                  <h3 className="text-base font-semibold text-zinc-800">Water Hydration</h3>
                </div>
                <div className="text-xs font-mono text-zinc-400">
                  Target: <span className="text-zinc-700 font-bold">{userGoals.body.waterTarget} ml</span>
                </div>
              </div>

              {/* Graphical cup fill visualizer */}
              <div className="mt-8 relative flex flex-col items-center justify-center">
                <div className="w-48 h-48 rounded-full border border-zinc-100 bg-sky-50/20 overflow-hidden relative flex items-center justify-center shadow-inner">
                  {/* Wave effect height based on target */}
                  <motion.div 
                    className="absolute bottom-0 w-full bg-blue-400/30"
                    animate={{ height: `${waterCompletionPercent}%` }}
                    transition={{ type: 'spring', stiffness: 35 }}
                  />
                  <motion.div 
                    className="absolute bottom-0 w-full bg-blue-500/30"
                    animate={{ height: `${Math.max(0, waterCompletionPercent - 8)}%` }}
                    transition={{ type: 'spring', stiffness: 30 }}
                  />
                  
                  <div className="relative text-center z-10">
                    <span className="block text-4xl font-extrabold text-blue-600 font-mono">
                      {log.waterIntake || 0}
                    </span>
                    <span className="text-xs font-semibold text-blue-800 uppercase tracking-widest">
                      Milliliters
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex items-center space-x-2 bg-blue-50 text-blue-800 text-xs px-3 py-1 rounded-full font-medium">
                  <span>{waterCompletionPercent}% of goal completed</span>
                </div>
              </div>
            </div>

            {/* Quick addition shortcuts */}
            <div className="space-y-3 pt-4 border-t border-zinc-50">
              <span className="text-xs font-mono text-zinc-400 block text-center">Add Quick Hydration</span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  id="add-water-250"
                  onClick={() => adjustWater(250)}
                  className="flex flex-col items-center justify-center p-3 rounded-xl bg-blue-50 hover:bg-blue-100/80 text-blue-700 font-semibold transition"
                >
                  <span className="text-xs">+250ml</span>
                  <span className="text-[10px] text-blue-500 opacity-80 font-normal">Glass</span>
                </button>
                <button
                  id="add-water-500"
                  onClick={() => adjustWater(500)}
                  className="flex flex-col items-center justify-center p-3 rounded-xl bg-blue-100 hover:bg-blue-200/60 text-blue-800 font-extrabold transition"
                >
                  <span className="text-xs font-semibold">+500ml</span>
                  <span className="text-[10px] text-blue-600 opacity-80 font-normal">Bottle</span>
                </button>
                <button
                  id="sub-water-250"
                  onClick={() => adjustWater(-250)}
                  className="flex flex-col items-center justify-center p-3 rounded-xl bg-zinc-50 hover:bg-zinc-100 text-zinc-600 font-medium transition"
                  title="Remove 250ml"
                >
                  <Minus className="w-4 h-4 text-zinc-500 mb-0.5" />
                  <span className="text-[10px]">Remove</span>
                </button>
              </div>

              {/* Custom manual hydration input */}
              <div className="flex items-center space-x-2 mt-2">
                <input
                  type="number"
                  placeholder="Custom ML"
                  min="0"
                  className="w-full text-center py-2 text-sm border border-zinc-100 rounded-lg focus:outline-none focus:ring-1 focus:ring-zinc-400"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = Number((e.target as HTMLInputElement).value);
                      if (val > 0) {
                        adjustWater(val);
                        (e.target as HTMLInputElement).value = '';
                      }
                    }
                  }}
                />
                <button 
                  onClick={(e) => {
                    const inp = e.currentTarget.previousElementSibling as HTMLInputElement;
                    const val = Number(inp.value);
                    if (val > 0) {
                      adjustWater(val);
                      inp.value = '';
                    }
                  }}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 text-xs rounded-lg font-semibold shadow-sm transition shrink-0"
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Workout & Learning trackers (60% split) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* WORKOUT LOG CARD */}
            <div className="bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Dumbbell className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-base font-semibold text-zinc-800">Workout Details</h3>
                </div>
                <div className="flex items-center">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      id="workout-active-toggle"
                      checked={workoutActive}
                      onChange={(e) => setWorkoutActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:width-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                    <span className="ml-2 text-xs font-mono text-zinc-500">Logged Today</span>
                  </label>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {workoutActive && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden space-y-3 pt-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 mb-1">What did you do?</label>
                        <input
                          id="workout-activity-input"
                          type="text"
                          placeholder="e.g. Strength, Cardio, Swimming"
                          value={workoutActivity}
                          onChange={(e) => setWorkoutActivity(e.target.value)}
                          className="w-full text-xs p-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 mb-1">Duration (minutes)</label>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => setWorkoutDuration(prev => Math.max(5, prev - 5))}
                            className="p-1 px-2.5 text-xs bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100"
                          >
                            -
                          </button>
                          <input
                            id="workout-duration-input"
                            type="number"
                            min="5"
                            value={workoutDuration}
                            onChange={(e) => setWorkoutDuration(Math.max(1, Number(e.target.value)))}
                            className="w-full text-center text-xs p-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setWorkoutDuration(prev => prev + 5)}
                            className="p-1 px-2.5 text-xs bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-zinc-500 mb-1">Intensity Level</span>
                      <div className="grid grid-cols-3 gap-2">
                        {(['low', 'medium', 'high'] as const).map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setWorkoutIntensity(lvl)}
                            className={`p-1.5 text-xs rounded-lg font-medium border uppercase transition capitalize ${
                              workoutIntensity === lvl 
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-800 font-semibold' 
                                : 'bg-transparent border-zinc-200 text-zinc-500 hover:bg-zinc-50'
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">Workout Notes / Exercises</label>
                      <textarea
                        id="workout-notes-input"
                        placeholder="e.g. Set 1: Bench Press 10 reps @ 60kg, Set 2: Squats..."
                        value={workoutNotes}
                        onChange={(e) => setWorkoutNotes(e.target.value)}
                        rows={2}
                        className="w-full text-xs p-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!workoutActive && (
                <div className="p-4 bg-zinc-50 rounded-xl text-center">
                  <p className="text-xs text-zinc-400">Did you exercise today? Enable log, and record activity to reach a {userGoals.body.workoutFrequency}x/week target.</p>
                </div>
              )}
            </div>

            {/* LEARNING PROGRESS LOG CHECKBOX */}
            <div className="bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <BookOpen className="w-5 h-5 text-violet-500" />
                  <h3 className="text-base font-semibold text-zinc-800">Learning Focus</h3>
                </div>
                <div className="flex items-center">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input 
                      type="checkbox" 
                      id="learning-active-toggle"
                      checked={learningActive}
                      onChange={(e) => setLearningActive(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:width-4 after:w-4 after:transition-all peer-checked:bg-violet-500"></div>
                    <span className="ml-2 text-xs font-mono text-zinc-500">Logged Today</span>
                  </label>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {learningActive && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden space-y-3 pt-2"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 mb-1">Subject / Skills Studied</label>
                        <input
                          id="learning-topic-input"
                          type="text"
                          placeholder={userGoals.learning.primaryTopic || "e.g. UI Design Principles"}
                          value={learningTopic}
                          onChange={(e) => setLearningTopic(e.target.value)}
                          className="w-full text-xs p-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-zinc-500 mb-1">Study Duration (minutes)</label>
                        <div className="flex items-center space-x-1">
                          <button
                            type="button"
                            onClick={() => setLearningDuration(prev => Math.max(10, prev - 10))}
                            className="p-1 px-2.5 text-xs bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100"
                          >
                            -
                          </button>
                          <input
                            id="learning-duration-input"
                            type="number"
                            min="5"
                            value={learningDuration}
                            onChange={(e) => setLearningDuration(Math.max(1, Number(e.target.value)))}
                            className="w-full text-center text-xs p-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500 font-mono"
                          />
                          <button
                            type="button"
                            onClick={() => setLearningDuration(prev => prev + 10)}
                            className="p-1 px-2.5 text-xs bg-zinc-50 border border-zinc-100 rounded-lg hover:bg-zinc-100"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-zinc-500 mb-1">Learning Session Notes</label>
                      <textarea
                        id="learning-notes-input"
                        placeholder="Key learnings, findings, and notes of this session..."
                        value={learningNotes}
                        onChange={(e) => setLearningNotes(e.target.value)}
                        rows={2}
                        className="w-full text-xs p-2 border border-zinc-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-violet-500"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!learningActive && (
                <div className="p-4 bg-zinc-50 rounded-xl text-center">
                  <p className="text-xs text-zinc-400">Log learning and level up! Target primary study focus topic: "{userGoals.learning.primaryTopic}".</p>
                </div>
              )}
            </div>

            {/* SAVE ALL BUTTONS ROW */}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono text-zinc-400">
                {saveStatus === 'saving' && <span className="text-zinc-500 animate-pulse">Synchronizing to cloud...</span>}
                {saveStatus === 'saved' && <span className="text-emerald-600 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Synchronized!</span>}
                {saveStatus === 'error' && <span className="text-rose-600 font-bold">Failed to synchronize daily log.</span>}
              </span>
              
              <button
                id="save-day-log-btn"
                onClick={() => handleSave()}
                className="flex items-center space-x-2 bg-zinc-900 hover:bg-zinc-800 text-white px-5 py-2.5 rounded-xl font-semibold shadow-md transition"
              >
                <Save className="w-4 h-4" />
                <span>Save Log Entries</span>
              </button>
            </div>

          </div>

        </div>
      )}
    </div>
  );
}
