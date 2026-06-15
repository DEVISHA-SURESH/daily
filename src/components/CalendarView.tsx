import React, { useState, useEffect } from 'react';
import { CalendarEvent } from '../types';
import { getCalendarEvents, addCalendarEvent, deleteCalendarEvent } from '../lib/dataStore';
import { 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Clock, 
  Plus, 
  Trash2, 
  Sparkles,
  MapPin, 
  FileText,
  AlertCircle
} from 'lucide-react';

interface CalendarViewProps {
  userId: string;
  useFirebase: boolean;
  selectedDateStr: string; // YYYY-MM-DD
  setSelectedDateStr: (date: string) => void;
}

export default function CalendarView({
  userId,
  useFirebase,
  selectedDateStr,
  setSelectedDateStr
}: CalendarViewProps) {
  // Current calendar viewing month
  const [currentYear, setCurrentYear] = useState<number>(() => {
    const parts = selectedDateStr.split('-');
    const yearVal = parts[0] ? Number(parts[0]) : NaN;
    return isNaN(yearVal) ? new Date().getFullYear() : yearVal;
  });
  const [currentMonth, setCurrentMonth] = useState<number>(() => {
    const parts = selectedDateStr.split('-');
    const monthVal = parts[1] ? Number(parts[1]) - 1 : NaN;
    return isNaN(monthVal) ? new Date().getMonth() : monthVal;
  });

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);

  // New event form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('10:00');
  const [newDesc, setNewDesc] = useState('');
  const [formError, setFormError] = useState('');

  // Fetch events
  const loadEvents = async () => {
    setLoading(true);
    try {
      const liveEvents = await getCalendarEvents(userId, useFirebase);
      setEvents(liveEvents || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [userId, useFirebase]);

  // Handle month stepping
  const changeMonth = (offset: number) => {
    let nextMonth = currentMonth + offset;
    let nextYear = currentYear;
    if (nextMonth < 0) {
      nextMonth = 11;
      nextYear -= 1;
    } else if (nextMonth > 11) {
      nextMonth = 0;
      nextYear += 1;
    }
    setCurrentMonth(nextMonth);
    setCurrentYear(nextYear);
  };

  // Safe monthly parameters calculation
  const getDaysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonthIndex = (year: number, month: number) => new Date(year, month, 1).getDay(); // 0 is Sun

  const daysInMonthCount = getDaysInMonth(currentYear, currentMonth);
  const firstDayIndex = getFirstDayOfMonthIndex(currentYear, currentMonth);

  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Selected date events filter
  const selectedDayEvents = events
    .filter(event => event.dateStr === selectedDateStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Determine if a calendar cell matches the selected date
  const isSelectedDateCell = (day: number) => {
    try {
      const cellDateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return cellDateStr === selectedDateStr;
    } catch {
      return false;
    }
  };

  // Determine if a calendar date cell contains calendar items
  const cellHasEvents = (day: number) => {
    const cellDateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.some(e => e.dateStr === cellDateStr);
  };

  const handleCellClick = (day: number) => {
    const freshDateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDateStr(freshDateStr);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError('Event theme title cannot be empty.');
      return;
    }
    setFormError('');

    const freshEvent: CalendarEvent = {
      id: 'event_' + Date.now().toString(36),
      userId,
      title: newTitle.trim(),
      dateStr: selectedDateStr,
      startTime: newStartTime || '12:00',
      endTime: newEndTime || '13:00',
      description: newDesc.trim()
    };

    try {
      await addCalendarEvent(userId, freshEvent, useFirebase);
      setEvents(prev => [...prev, freshEvent]);
      setNewTitle('');
      setNewDesc('');
      setShowAddForm(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteEvent = async (id: string) => {
    try {
      await deleteCalendarEvent(userId, id, useFirebase);
      setEvents(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  // Calendar dates matrix array builder
  const daysGrid: Array<number | null> = [];
  for (let i = 0; i < firstDayIndex; i++) {
    daysGrid.push(null); // empty padding
  }
  for (let day = 1; day <= daysInMonthCount; day++) {
    daysGrid.push(day);
  }

  const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" id="calendar-tab">
      
      {/* LEFT: Complete grid calendar (7 cols) */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-4">
        
        {/* Step navigation and Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-50">
          <div className="flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-emerald-500" />
            <h3 className="font-semibold text-zinc-900 text-lg">
              {monthNames[currentMonth]} {currentYear}
            </h3>
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => changeMonth(-1)}
              className="p-1 px-2.5 bg-zinc-50 border border-zinc-100 hover:bg-zinc-100 text-zinc-600 rounded-lg transition"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                const now = new Date();
                setCurrentMonth(now.getMonth());
                setCurrentYear(now.getFullYear());
                setSelectedDateStr(now.toISOString().split('T')[0]);
              }}
              className="px-2.5 py-1 text-[11px] font-medium bg-zinc-50 hover:bg-zinc-100 rounded-lg text-zinc-500"
            >
              Today
            </button>
            <button
              onClick={() => changeMonth(1)}
              className="p-1 px-2.5 bg-zinc-50 border border-zinc-100 hover:bg-zinc-100 text-zinc-600 rounded-lg transition"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Days of Week Name Header */}
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-zinc-400 py-1 font-sans">
          {weekdays.map(d => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* Days grid matrix */}
        <div className="grid grid-cols-7 gap-1 bg-zinc-50/50 p-1.5 rounded-xl border border-zinc-50">
          {daysGrid.map((day, idx) => {
            if (day === null) {
              return <div key={`empty-${idx}`} className="h-11 sm:h-14" />;
            }

            const activeCell = isSelectedDateCell(day);
            const starred = cellHasEvents(day);

            return (
              <button
                key={`day-${day}`}
                onClick={() => handleCellClick(day)}
                className={`h-11 sm:h-14 rounded-xl flex flex-col items-center justify-between p-1 text-xs relative font-medium group transition ${
                  activeCell 
                    ? 'bg-emerald-600 text-white font-extrabold shadow-sm' 
                    : 'bg-white hover:bg-emerald-50 text-zinc-700 hover:text-emerald-950 border border-zinc-100'
                }`}
              >
                <span className={activeCell ? 'text-white' : 'text-zinc-700'}>{day}</span>
                
                {/* Visual tiny indicator representation for days having entries */}
                <div className="flex justify-center space-x-0.5 mt-auto pb-0.5 h-1.5">
                  {starred && (
                    <span className={`w-1.5 h-1.5 rounded-full ${activeCell ? 'bg-white' : 'bg-emerald-500 animate-pulse'}`} />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="text-[10px] text-zinc-400 font-mono text-center pt-2">
          💡 Click any calendar cell to set the focus date and explore daily schedules.
        </div>
      </div>

      {/* RIGHT: Selected date timeline event schedule list (5 cols) */}
      <div className="lg:col-span-5 flex flex-col justify-between bg-white rounded-2xl border border-zinc-100 p-6 shadow-sm space-y-4">
        <div>
          <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
            <div>
              <h4 className="font-semibold text-zinc-800 text-sm">Schedule: {selectedDateStr}</h4>
              <p className="text-[11px] text-zinc-400 font-mono">Date logs mapping</p>
            </div>
            
            <button
              id="show-add-event-btn"
              onClick={() => setShowAddForm(!showAddForm)}
              className="flex items-center space-x-1 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 px-3 py-1.5 rounded-lg text-xs font-semibold select-none transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showAddForm ? 'Cancel' : 'New Event'}</span>
            </button>
          </div>

          {/* ADD EVENT MODULE AT CELL */}
          {showAddForm && (
            <form onSubmit={handleCreateEvent} className="bg-zinc-50 p-4 border border-zinc-100 rounded-xl mt-3 space-y-3">
              <span className="text-xs font-semibold text-zinc-700 block">Add Timed Activity</span>
              
              {formError && (
                <div className="flex items-center gap-1.5 text-[11px] text-red-600 bg-red-50 p-2 rounded-lg border border-red-100">
                  <AlertCircle className="w-3.5 h-3.5 text-red-500 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-[10px] uppercase tracking-wide text-zinc-400 font-bold mb-0.5">Activity Topic</label>
                <input
                  type="text"
                  placeholder="e.g. Morning Cardio/Reading Session"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs p-2.5 border border-zinc-200 bg-white rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] uppercase tracking-wide text-zinc-400 font-bold mb-0.5">Start Time</label>
                  <input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    className="w-full text-xs p-2 border border-zinc-200 bg-white rounded-lg font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wide text-zinc-400 font-bold mb-0.5">End Time</label>
                  <input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    className="w-full text-xs p-2 border border-zinc-200 bg-white rounded-lg font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wide text-zinc-400 font-bold mb-0.5">Notes/Descriptions/Location</label>
                <textarea
                  placeholder="Additional context rules/details"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  rows={2}
                  className="w-full text-xs p-2 border border-zinc-200 bg-white rounded-lg focus:outline-none"
                />
              </div>

              <button
                type="submit"
                id="submit-event-btn"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-2 rounded-lg"
              >
                Save Event to Calendar
              </button>
            </form>
          )}

          {/* EVENTS LIST TIMELINE ROW */}
          <div className="mt-4 space-y-3 overflow-y-auto max-h-[300px] pr-1.5 scrollbar-thin">
            {loading ? (
              <div className="py-8 text-center text-xs text-zinc-400 font-mono">Synchronizing timeline data...</div>
            ) : selectedDayEvents.length === 0 ? (
              <div className="py-12 text-center text-zinc-400 space-y-2 border border-dashed border-zinc-100 rounded-xl">
                <p className="text-xs">No active events scheduled on this day.</p>
                <button 
                  onClick={() => setShowAddForm(true)}
                  className="text-[10px] text-emerald-600 hover:underline font-bold"
                >
                  Create one now
                </button>
              </div>
            ) : (
              selectedDayEvents.map(event => (
                <div 
                  key={event.id}
                  className="p-3 border border-zinc-100 bg-zinc-50/50 rounded-xl flex items-start justify-between gap-3 group hover:border-zinc-200 transition"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5 text-[10px] font-mono text-zinc-400">
                      <Clock className="w-3.5 h-3.5 text-zinc-400" />
                      <span>{event.startTime} - {event.endTime}</span>
                    </div>
                    <h5 className="text-xs font-semibold text-zinc-800 leading-tight">{event.title}</h5>
                    {event.description && (
                      <p className="text-[10px] text-zinc-400 font-sans mt-0.5 ml-0.5">{event.description}</p>
                    )}
                  </div>

                  <button
                    onClick={() => handleDeleteEvent(event.id)}
                    className="p-1 text-zinc-300 hover:text-rose-600 transition self-center shrink-0"
                    title="Remove Event"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-amber-50/40 p-3 rounded-xl border border-amber-100/60 flex items-start space-x-2">
          <Sparkles className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-[10px] text-zinc-600 leading-relaxed font-sans">
            Your calendar details will be safely preserved under a separate sandbox category in the NoSQL schema key indexing block.
          </p>
        </div>

      </div>
    </div>
  );
}
