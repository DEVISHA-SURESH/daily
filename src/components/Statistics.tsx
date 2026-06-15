import React, { useState, useEffect } from 'react';
import { DailyLog, GoalSetting } from '../types';
import { getAllHistoricalLogs } from '../lib/dataStore';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  ReferenceLine, 
  Legend 
} from 'recharts';
import { 
  TrendingUp, 
  GlassWater, 
  Dumbbell, 
  Award, 
  Calendar,
  Zap,
  Activity,
  BarChart3,
  Flame,
  Clock
} from 'lucide-react';

interface StatisticsProps {
  userId: string;
  useFirebase: boolean;
  userGoals: GoalSetting;
  lastUpdatedTime: number; // Trigger reload when logs are updated
}

type RangeOption = 'week' | 'month';

export default function Statistics({ userId, useFirebase, userGoals, lastUpdatedTime }: StatisticsProps) {
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [range, setRange] = useState<RangeOption>('week');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLogs() {
      setLoading(true);
      try {
        const history = await getAllHistoricalLogs(userId, useFirebase);
        setLogs(history || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    loadLogs();
  }, [userId, useFirebase, lastUpdatedTime]);

  // Compute filtered logs based on chosen range
  const getFilteredData = () => {
    const sorted = [...logs].sort((a,b) => a.dateStr.localeCompare(b.dateStr));
    const sliceCount = range === 'week' ? 7 : 30;
    return sorted.slice(-sliceCount);
  };

  const chartData = getFilteredData().map(log => {
    let dayLabel = log.dateStr;
    try {
      const d = new Date(log.dateStr + 'T00:00:00');
      dayLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {}

    return {
      date: dayLabel,
      water: log.waterIntake || 0,
      targetWater: userGoals.body.waterTarget || 2500,
      workoutMinutes: log.workout ? (log.workout.duration || 0) : 0,
      workoutName: log.workout ? log.workout.activity : '',
      learningMinutes: log.learning ? (log.learning.duration || 0) : 0,
    };
  });

  // KPI Computations for the active filtered period
  const totals = React.useMemo(() => {
    const list = getFilteredData();
    const count = list.length;
    if (count === 0) return { avgWater: 0, totalWorkouts: 0, avgWorkoutSec: 0, complianceRate: 0, totalLearningHours: 0 };

    let totalWater = 0;
    let workoutCount = 0;
    let totalWorkoutMin = 0;
    let completedWaterGoalsCount = 0;
    let totalLearningMin = 0;

    const waterTargetVal = userGoals.body.waterTarget || 2500;

    list.forEach(log => {
      totalWater += log.waterIntake || 0;
      if (log.waterIntake >= waterTargetVal) {
        completedWaterGoalsCount++;
      }
      if (log.workout && log.workout.duration > 0) {
        workoutCount++;
        totalWorkoutMin += log.workout.duration;
      }
      if (log.learning && log.learning.duration > 0) {
        totalLearningMin += log.learning.duration;
      }
    });

    return {
      avgWater: Math.round(totalWater / count),
      totalWorkouts: workoutCount,
      avgWorkoutMin: workoutCount > 0 ? Math.round(totalWorkoutMin / workoutCount) : 0,
      compliancePercent: Math.round((completedWaterGoalsCount / count) * 100),
      totalLearningHours: Number((totalLearningMin / 60).toFixed(1)),
    };
  }, [logs, range, userGoals]);

  const waterTarget = userGoals.body.waterTarget || 2500;

  return (
    <div className="space-y-6" id="statistics-tab">
      
      {/* Selection filter bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white rounded-2xl p-5 border border-zinc-100 shadow-sm gap-4">
        <div className="flex items-center space-x-3">
          <div className="bg-blue-50 text-blue-600 p-3 rounded-xl">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-zinc-900 tracking-tight">Performance Statistics</h2>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">Explore hydration rates, exercise durations, and study sessions.</p>
          </div>
        </div>

        {/* Interval controller */}
        <div className="flex bg-zinc-100 p-1 rounded-xl items-center self-start sm:self-auto">
          <button
            id="stats-week-btn"
            onClick={() => setRange('week')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition ${
              range === 'week' 
                ? 'bg-white text-zinc-900 shadow-sm' 
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Past 7 Days
          </button>
          <button
            id="stats-month-btn"
            onClick={() => setRange('month')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide transition ${
              range === 'month' 
                ? 'bg-white text-zinc-900 shadow-sm' 
                : 'text-zinc-500 hover:text-zinc-800'
            }`}
          >
            Past 30 Days
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-zinc-100">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin"></div>
          <span className="text-xs font-mono text-zinc-400 mt-3">Synthesizing statistical charts...</span>
        </div>
      ) : chartData.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-zinc-100 p-8">
          <p className="text-sm text-zinc-500">Not enough data to calculate metrics yet. Log standard entries inside the Dashboard first!</p>
        </div>
      ) : (
        <div className="space-y-6">
          
          {/* CORE KPI CARDS GRID */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            
            {/* KPI 1 */}
            <div className="bg-white rounded-xl border border-zinc-100 p-4 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase font-bold">Avg Hydration</span>
                <GlassWater className="w-4 h-4 text-blue-500" />
              </div>
              <div className="mt-4">
                <span className="block text-2xl font-black text-blue-600 font-mono">{totals.avgWater} ml</span>
                <span className="text-[10px] text-zinc-400 font-medium">per tracking day</span>
              </div>
            </div>

            {/* KPI 2 */}
            <div className="bg-white rounded-xl border border-zinc-100 p-4 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase font-bold">Total Workouts</span>
                <Dumbbell className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="mt-4">
                <span className="block text-2xl font-black text-emerald-600 font-mono">{totals.totalWorkouts} sessions</span>
                <span className="text-[10px] text-zinc-400 font-medium">completed successfully</span>
              </div>
            </div>

            {/* KPI 3 */}
            <div className="bg-white rounded-xl border border-zinc-100 p-4 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase font-bold">Workout Avg</span>
                <Clock className="w-4 h-4 text-red-500" />
              </div>
              <div className="mt-4">
                <span className="block text-2xl font-black text-red-500 font-mono">{totals.avgWorkoutMin} mins</span>
                <span className="text-[10px] text-zinc-400 font-medium">per training log</span>
              </div>
            </div>

            {/* KPI 4 */}
            <div className="bg-white rounded-xl border border-zinc-100 p-4 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono text-zinc-400 tracking-wider uppercase font-bold">Study Time</span>
                <Activity className="w-4 h-4 text-violet-500" />
              </div>
              <div className="mt-4">
                <span className="block text-2xl font-black text-violet-600 font-mono">{totals.totalLearningHours} hrs</span>
                <span className="text-[10px] text-zinc-400 font-medium">learning aggregated</span>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* CHART 1: WATER INTAKE */}
            <div className="bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center space-x-2">
                  <GlassWater className="w-4 h-4 text-blue-500" />
                  <h3 className="font-semibold text-zinc-800 text-sm">Water Infusion Progress</h3>
                </div>
                <div className="text-[10px] font-mono bg-blue-50 border border-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full font-bold">
                  {totals.compliancePercent}% target compliance
                </div>
              </div>

              <div className="h-64 sm:h-72 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                    <XAxis dataKey="date" stroke="#a1a1aa" fontSize={10} tickLine={false} />
                    <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} unit="ml" domain={[0, 'dataMax + 500']} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #f4f4f5', borderRadius: '12px' }} 
                      labelStyle={{ fontWeight: 'bold', color: '#18181b' }}
                      formatter={(value) => [`${value} ml`, 'Water Consumed']}
                    />
                    <ReferenceLine y={waterTarget} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Target', position: 'top', fill: '#ef4444', fontSize: 9 }} />
                    <Area type="monotone" dataKey="water" stroke="#2563eb" strokeWidth={2} fillOpacity={1} fill="url(#colorWater)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* CHART 2: WORKOUT CONSISTENCY */}
            <div className="bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-2">
                <div className="flex items-center space-x-2">
                  <Dumbbell className="w-4 h-4 text-emerald-500" />
                  <h3 className="font-semibold text-zinc-800 text-sm">Workout Consistency & Study Track</h3>
                </div>
                <div className="text-[10px] font-mono bg-emerald-50 border border-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full font-bold">
                  {totals.totalWorkouts} sessions logged
                </div>
              </div>

              <div className="h-64 sm:h-72 w-full text-xs">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f4f4f5" />
                    <XAxis dataKey="date" stroke="#a1a1aa" fontSize={10} tickLine={false} />
                    <YAxis stroke="#a1a1aa" fontSize={10} tickLine={false} unit="m" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #f4f4f5', borderRadius: '12px' }} 
                      labelStyle={{ fontWeight: 'bold', color: '#18181b' }}
                    />
                    <Legend iconSize={8} wrapperStyle={{ fontSize: 10, paddingColor: '#111' }} />
                    <Bar dataKey="workoutMinutes" name="Workout Duration (Min)" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="learningMinutes" name="Study Duration (Min)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* ADDITIONAL REASSURANCE CARD */}
          <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-zinc-500">
            <span className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 text-amber-500 animate-pulse fill-amber-400" />
              <span>Consistency is the ultimate driver of personal routine conversion. View these trends to review progression metrics.</span>
            </span>
          </div>

        </div>
      )}

    </div>
  );
}
