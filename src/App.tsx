/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, isDemo } from './lib/firebase';
import { getGoalSetting, DEFAULT_GOALS, getDailyLog, saveDailyLog } from './lib/dataStore';
import { GoalSetting, TabOption } from './types';
import Dashboard from './components/Dashboard';
import CalendarView from './components/CalendarView';
import Goals from './components/Goals';
import Statistics from './components/Statistics';
import { 
  LogOut, 
  Calendar, 
  TrendingUp, 
  Target, 
  User as UserIcon,
  Sparkles,
  Lock,
  Heart,
  LayoutDashboard,
  Bell,
  Volume2,
  GlassWater,
  Dumbbell,
  BookOpen,
  CheckCircle,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [activeTab, setActiveTab] = useState<TabOption>(TabOption.DASHBOARD);
  
  // High-frequency shared state triggers
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [goals, setGoals] = useState<GoalSetting>(() => {
    return { ...DEFAULT_GOALS, userId: 'guest-explorer' };
  });
  const [lastUpdatedTime, setLastUpdatedTime] = useState<number>(Date.now());

  // Intelligent Reminder & Alarm States
  const [firedReminders, setFiredReminders] = useState<Record<string, boolean>>({});
  const [activeAlert, setActiveAlert] = useState<{
    type: 'water' | 'workout' | 'learning' | 'goals';
    title: string;
    message: string;
    isTest?: boolean;
  } | null>(null);

  const triggeredTodayRef = useRef<Record<string, boolean>>({});

  // Reset trigger cache if date changes
  useEffect(() => {
    triggeredTodayRef.current = {};
    setFiredReminders({});
  }, [selectedDateStr]);

  // Web Audio synthetic sound wave ringer
  const playChimeSound = () => {
    try {
      const gWin = window as any;
      const AudioContextClass = gWin.AudioContext || gWin.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      
      // Chime sequence: C5 -> E5 -> G5 -> C6
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.12);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.24);
      osc.frequency.setValueAtTime(1046.50, ctx.currentTime + 0.36);
      
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } catch (e) {
      console.info("Audio ringer chime delayed until user triggers document handshakes.");
    }
  };

  // Immediate push dispatch logic
  const triggerNotification = (type: 'water' | 'workout' | 'learning' | 'goals', isTest = false) => {
    playChimeSound();

    let title = '';
    let message = '';

    switch (type) {
      case 'water':
        title = '💧 Daily Hydration Time!';
        message = 'Stay fully alert! Keep your hydration index optimal. Quick-log a glass now.';
        break;
      case 'workout':
        title = '💪 Training Reminder Alert!';
        message = `Time to crush those daily training routines! Open training details and track efforts.`;
        break;
      case 'learning':
        title = '📚 Topic Focus Session!';
        message = `Your academic focus: "${goals.learning?.primaryTopic || 'Target focus'}". Let's start a session!`;
        break;
      case 'goals':
        title = '🎯 Check-in: Daily Milestones';
        message = 'Daily goals checkpoints are ready. Keep your streak alive and check targets!';
        break;
    }

    // Standard HTML5 system push notifications (if granted permission)
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, {
          body: message,
          tag: `daily-reminder-${type}`,
          requireInteraction: true
        });
      } catch (err) {
        console.warn("Stand-alone widget blocked native notification layers in sandbox context: ", err);
      }
    }

    setActiveAlert({ type, title, message, isTest });
  };

  // Listen to test event signals from separate Goals panels
  useEffect(() => {
    const handleEventSignal = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail && customEvent.detail.type) {
        triggerNotification(customEvent.detail.type, true);
      }
    };
    window.addEventListener('trigger-daily-notification', handleEventSignal);
    return () => {
      window.removeEventListener('trigger-daily-notification', handleEventSignal);
    };
  }, [goals]);

  // Custom schedule background runner loop (scans every 10 seconds)
  useEffect(() => {
    const scanInterval = setInterval(() => {
      const reminders = goals?.reminders;
      if (!reminders) return;

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const todayDateStr = now.toISOString().split('T')[0];

      // Array of checks
      const checks: Array<{ type: 'water' | 'workout' | 'learning' | 'goals'; enabled: boolean; time: string }> = [
        { type: 'water', enabled: !!reminders.waterEnabled, time: reminders.waterTime },
        { type: 'workout', enabled: !!reminders.workoutEnabled, time: reminders.workoutTime },
        { type: 'learning', enabled: !!reminders.learningEnabled, time: reminders.learningTime },
        { type: 'goals', enabled: !!reminders.goalsEnabled, time: reminders.goalsTime }
      ];

      checks.forEach(({ type, enabled, time }) => {
        if (!enabled || !time) return;

        // Strip seconds or whitespace and format HH:MM correctly
        const cleanTime = time.trim();
        if (cleanTime === currentHHMM) {
          const skipKey = `${type}-${todayDateStr}-${currentHHMM}`;
          if (!triggeredTodayRef.current[skipKey]) {
            triggeredTodayRef.current[skipKey] = true;
            triggerNotification(type, false);
          }
        }
      });
    }, 10000);

    return () => clearInterval(scanInterval);
  }, [goals]);

  // Dynamic quick add water action helper
  const quickLogWater = async (amount: number) => {
    const today = new Date().toISOString().split('T')[0];
    try {
      const logData = await getDailyLog(currentUserId, today, useFirebase);
      const updatedLog = {
        ...logData,
        waterIntake: (logData.waterIntake || 0) + amount
      };
      await saveDailyLog(currentUserId, updatedLog, useFirebase);
      syncLogUpdated();
    } catch (err) {
      console.error("Hydration quick-log failure: ", err);
    }
  };

  // Listen to Firebase Authentication State Changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        setGuestMode(false);
      } else {
        setCurrentUser(null);
      }
      setAuthChecking(false);
    });
    return () => unsubscribe();
  }, []);

  // Fetch Goals when User logs in or toggles guestMode
  useEffect(() => {
    const uid = currentUser?.uid || 'guest-explorer';
    const useCloud = !!currentUser;
    
    async function loadGoals() {
      try {
        const uGoals = await getGoalSetting(uid, useCloud);
        setGoals(uGoals);
      } catch (err) {
        console.error("Goals sync error: ", err);
      }
    }
    loadGoals();
  }, [currentUser, guestMode]);

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.warn("OAuth signin failed or terms are still missing. Entering Offline sandbox fallback mode automatically.");
      setGuestMode(true);
    }
  };

  const handleSignout = async () => {
    try {
      if (currentUser) {
        await signOut(auth);
      }
      setGuestMode(false);
      setCurrentUser(null);
      setActiveTab(TabOption.DASHBOARD);
    } catch (err) {
      console.error(err);
    }
  };

  const syncLogUpdated = () => {
    setLastUpdatedTime(Date.now());
  };

  const currentUserId = currentUser?.uid || 'guest-explorer';
  const useFirebase = !!currentUser;

  if (authChecking) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6">
        <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin"></div>
        <p className="text-xs font-mono text-zinc-400 mt-4 tracking-wider uppercase font-semibold">
          Synchronizing daily session files...
        </p>
      </div>
    );
  }

  // Not logged in and not in guest fallback state
  if (!currentUser && !guestMode) {
    return (
      <div className="min-h-screen bg-zinc-50 flex flex-col items-center justify-center p-6 relative overflow-hidden font-sans">
        
        {/* Visual Background Accent Blurs */}
        <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-emerald-100 rounded-full blur-3xl opacity-40 animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-100 rounded-full blur-3xl opacity-30" />

        <div className="w-full max-w-md bg-white border border-zinc-100 rounded-3xl p-8 shadow-sm relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <span className="text-3xl font-black text-zinc-900 tracking-tight font-sans">Daily</span>
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full mx-auto" />
            <h1 className="text-lg font-medium text-zinc-800">Your Personal Routine Tracker</h1>
            <p className="text-xs text-zinc-400 max-w-xs mx-auto">
              Securely log water metrics, training durations, calendar schedules, and visualize targets over weeks and months.
            </p>
          </div>

          <div className="space-y-3 pt-4">
            <button
              id="google-login-btn"
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center space-x-3 bg-zinc-900 hover:bg-zinc-800 text-white p-3 rounded-2xl font-semibold shadow-md transition"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Authenticating with Google</span>
            </button>

            <button
              id="guest-mode-btn"
              onClick={() => setGuestMode(true)}
              className="w-full flex items-center justify-center space-x-2 bg-zinc-50 border border-zinc-100 hover:bg-zinc-100/80 text-zinc-600 p-3 rounded-2xl font-semibold transition"
            >
              <span>Explore as Guest / Local Sandbox</span>
            </button>
          </div>

          <div className="pt-4 border-t border-zinc-50 flex items-center justify-center space-x-1.5 text-xs text-zinc-400">
            <Lock className="w-3.5 h-3.5" />
            <span>Secure 256-bit Firebase Auth encryption</span>
          </div>
        </div>
      </div>
    );
  }

  // Logged In or Guest mode has started
  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans">
      
      {/* GLOBAL NAVBAR COMPONENT */}
      <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-zinc-100 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          
          {/* Logo brand */}
          <div className="flex items-center space-x-2">
            <span className="text-xl font-black text-zinc-900 tracking-tight flex items-center gap-1">
              Daily
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block" />
            </span>
            <span className="text-[10px] bg-zinc-100 font-mono text-zinc-500 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
              {guestMode ? 'Sandbox-Active' : 'Cloud Sync'}
            </span>
          </div>

          {/* Core horizontal active tabs navigation bar */}
          <nav className="hidden md:flex items-center space-x-1">
            <button
              id="nav-tab-dashboard"
              onClick={() => setActiveTab(TabOption.DASHBOARD)}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wide transition ${
                activeTab === TabOption.DASHBOARD 
                  ? 'bg-zinc-900 text-white shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              id="nav-tab-calendar"
              onClick={() => setActiveTab(TabOption.CALENDAR)}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wide transition ${
                activeTab === TabOption.CALENDAR 
                  ? 'bg-zinc-900 text-white shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Calendar</span>
            </button>

            <button
              id="nav-tab-goals"
              onClick={() => setActiveTab(TabOption.GOALS)}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wide transition ${
                activeTab === TabOption.GOALS 
                  ? 'bg-zinc-900 text-white shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Target className="w-4 h-4" />
              <span>Goals</span>
            </button>

            <button
              id="nav-tab-stats"
              onClick={() => setActiveTab(TabOption.STATISTICS)}
              className={`flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wide transition ${
                activeTab === TabOption.STATISTICS 
                  ? 'bg-zinc-900 text-white shadow-sm' 
                  : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Statistics</span>
            </button>
          </nav>

          {/* User profile details and logout */}
          <div className="flex items-center space-x-3 shrink-0">
            {guestMode ? (
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 bg-zinc-200 rounded-full flex items-center justify-center text-zinc-600">
                  <UserIcon className="w-4.5 h-4.5" />
                </div>
                <div className="hidden sm:block text-left text-xs">
                  <span className="block font-bold text-zinc-800">Guest Visitor</span>
                  <span className="block text-[10px] text-zinc-400 italic">local details stored</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                {currentUser?.photoURL ? (
                  <img 
                    src={currentUser.photoURL} 
                    alt="user avatar" 
                    className="w-7 h-7 rounded-full border border-zinc-100"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-7 h-7 bg-emerald-100 text-emerald-800 font-bold rounded-full flex items-center justify-center text-xs">
                    {currentUser?.email?.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="hidden sm:block text-left text-xs">
                  <span className="block font-bold text-zinc-800 truncate max-w-[120px]">{currentUser?.displayName || 'User profile'}</span>
                  <span className="block text-[10px] text-zinc-400 italic">Authenticated</span>
                </div>
              </div>
            )}

            <button
              id="signout-btn"
              onClick={handleSignout}
              className="p-2 bg-zinc-50 hover:bg-zinc-100 rounded-xl text-zinc-500 hover:text-zinc-800 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

        </div>
      </header>

      {/* MOBILE COMPACT TABS */}
      <div className="md:hidden flex bg-white border-b border-zinc-100 justify-around py-1 sticky top-[53px] z-20">
        <button
          onClick={() => setActiveTab(TabOption.DASHBOARD)}
          className={`flex flex-col items-center py-1.5 px-3 rounded-lg text-[10px] font-bold ${
            activeTab === TabOption.DASHBOARD ? 'text-zinc-900 bg-zinc-50' : 'text-zinc-400'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 mb-0.5" />
          <span>Dash</span>
        </button>

        <button
          onClick={() => setActiveTab(TabOption.CALENDAR)}
          className={`flex flex-col items-center py-1.5 px-3 rounded-lg text-[10px] font-bold ${
            activeTab === TabOption.CALENDAR ? 'text-zinc-900 bg-zinc-50' : 'text-zinc-400'
          }`}
        >
          <Calendar className="w-4 h-4 mb-0.5" />
          <span>Calendar</span>
        </button>

        <button
          onClick={() => setActiveTab(TabOption.GOALS)}
          className={`flex flex-col items-center py-1.5 px-3 rounded-lg text-[10px] font-bold ${
            activeTab === TabOption.GOALS ? 'text-zinc-900 bg-zinc-50' : 'text-zinc-400'
          }`}
        >
          <Target className="w-4 h-4 mb-0.5" />
          <span>Goals</span>
        </button>

        <button
          onClick={() => setActiveTab(TabOption.STATISTICS)}
          className={`flex flex-col items-center py-1.5 px-3 rounded-lg text-[10px] font-bold ${
            activeTab === TabOption.STATISTICS ? 'text-zinc-900 bg-zinc-50' : 'text-zinc-400'
          }`}
        >
          <TrendingUp className="w-4 h-4 mb-0.5" />
          <span>Stats</span>
        </button>
      </div>

      {/* CORE DISPLAY WINDOW STAGE */}
      <main className="flex-grow max-w-6xl w-full mx-auto p-4 sm:p-6">
        
        {/* Notice of local status for clarity */}
        {isDemo && !currentUser && (
          <div className="bg-amber-100/50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 mb-6">
            <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-zinc-700 leading-relaxed">
              <strong>Offline Trial Active:</strong> Firebase is initializing. Google sign-in attempts will proceed directly using memory-persisted mock logs. When the Cloud environment finishes building, your activities will seamlessly sync online!
            </div>
          </div>
        )}

        {activeTab === TabOption.DASHBOARD && (
          <Dashboard 
            userId={currentUserId}
            useFirebase={useFirebase}
            selectedDateStr={selectedDateStr}
            setSelectedDateStr={setSelectedDateStr}
            userGoals={goals}
            onLogUpdated={syncLogUpdated}
          />
        )}

        {activeTab === TabOption.CALENDAR && (
          <CalendarView 
            userId={currentUserId}
            useFirebase={useFirebase}
            selectedDateStr={selectedDateStr}
            setSelectedDateStr={setSelectedDateStr}
          />
        )}

        {activeTab === TabOption.GOALS && (
          <Goals 
            userId={currentUserId}
            useFirebase={useFirebase}
            goals={goals}
            setGoals={setGoals}
          />
        )}

        {activeTab === TabOption.STATISTICS && (
          <Statistics 
            userId={currentUserId}
            useFirebase={useFirebase}
            userGoals={goals}
            lastUpdatedTime={lastUpdatedTime}
          />
        )}

      </main>

      {/* GLOBAL FOOTER */}
      <footer className="bg-white border-t border-zinc-100 py-6 text-center text-[10px] font-mono text-zinc-400 select-none">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>&copy; 2026 Daily. All records strictly sandboxed and private.</span>
          <span className="flex items-center justify-center gap-1">
            Built with <Heart className="w-3" svg-target="heart" /> under high-fidelity rules.
          </span>
        </div>
      </footer>

      {/* FLOATING ACTIONABLE INTELLIGENT ALARM NOTICE */}
      <AnimatePresence>
        {activeAlert && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-white border border-zinc-200/80 rounded-2xl p-4 shadow-xl flex items-start gap-3.5"
            id="floating-alarm-overlay"
          >
            <div className={`p-2.5 rounded-xl shrink-0 ${
              activeAlert.type === 'water' ? 'bg-blue-50 text-blue-600' :
              activeAlert.type === 'workout' ? 'bg-emerald-50 text-emerald-600' :
              activeAlert.type === 'learning' ? 'bg-violet-50 text-violet-600' : 'bg-red-50 text-red-600'
            }`}>
              {activeAlert.type === 'water' && <GlassWater className="w-5 h-5" />}
              {activeAlert.type === 'workout' && <Dumbbell className="w-5 h-5" />}
              {activeAlert.type === 'learning' && <BookOpen className="w-5 h-5" />}
              {activeAlert.type === 'goals' && <Target className="w-5 h-5" />}
            </div>

            <div className="flex-1 space-y-1">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-xs font-bold text-zinc-900 tracking-tight flex items-center gap-1.5">
                    {activeAlert.title}
                    {activeAlert.isTest && (
                      <span className="bg-amber-100 text-amber-800 text-[8px] font-bold px-1 rounded uppercase tracking-wider">Test Signal</span>
                    )}
                  </h3>
                  <p className="text-[11px] text-zinc-500 leading-relaxed mt-0.5">{activeAlert.message}</p>
                </div>
                <button
                  onClick={() => setActiveAlert(null)}
                  className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-50 transition"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Context Action Options */}
              <div className="pt-2 flex items-center gap-2">
                {activeAlert.type === 'water' && (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        await quickLogWater(250);
                        setActiveAlert(null);
                        playChimeSound();
                      }}
                      className="text-[10px] bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                    >
                      Log 250ml Glass
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await quickLogWater(500);
                        setActiveAlert(null);
                        playChimeSound();
                      }}
                      className="text-[10px] bg-zinc-900 hover:bg-zinc-800 text-white font-bold px-3 py-1.5 rounded-lg transition"
                    >
                      Log 500ml Bottle
                    </button>
                  </>
                )}

                {activeAlert.type === 'workout' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab(TabOption.DASHBOARD);
                      setActiveAlert(null);
                      setTimeout(() => {
                        const toggle = document.getElementById('workout-active-toggle');
                        if (toggle) {
                          toggle.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          toggle.click();
                        }
                      }, 150);
                    }}
                    className="text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                  >
                    Open Daily Gym Card
                  </button>
                )}

                {activeAlert.type === 'learning' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab(TabOption.DASHBOARD);
                      setActiveAlert(null);
                      setTimeout(() => {
                        const toggle = document.getElementById('learning-active-toggle');
                        if (toggle) {
                          toggle.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          toggle.click();
                        }
                      }, 150);
                    }}
                    className="text-[10px] bg-violet-600 hover:bg-violet-700 text-white font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                  >
                    Start Topic Focus Session
                  </button>
                )}

                {activeAlert.type === 'goals' && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab(TabOption.GOALS);
                      setActiveAlert(null);
                    }}
                    className="text-[10px] bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1.5 rounded-lg transition shadow-sm"
                  >
                    Evaluate Routine Milestones
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveAlert(null)}
                  className="text-[10px] text-zinc-500 hover:text-zinc-800 font-medium px-2 py-1.5 rounded-lg hover:bg-zinc-50 transition"
                >
                  Postpone
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
