import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  List,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Square,
  Stethoscope,
  User,
} from 'lucide-react';
import { SEED_LAB_EVENTS } from '../../data/calendarEvents';
import { EMAIL_LAB_EVENTS } from '../../data/emailCalendarEvents';
import type { ClinicalLabEvent, LabEventStatus } from '../../types/inventory';
import { LabEventModal } from '../ui/LabEventModal';

interface EventCalendarTabProps {
  isAdmin: boolean;
  onNotify?: (message: string, tone?: 'success' | 'error' | 'info') => void;
}

const EVENTS_STORAGE_KEY = 'coresync_demo_v2_lab_events_v2';
const EVENT_CHECKS_STORAGE_KEY = 'coresync_demo_v2_event_checks_v1';

const ALL_SEED_EVENTS: ClinicalLabEvent[] = [...SEED_LAB_EVENTS, ...EMAIL_LAB_EVENTS].sort(
  (a, b) => b.date.localeCompare(a.date)
);

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const STATUS_BADGE: Record<LabEventStatus, string> = {
  scheduled: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  in_preparation: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  completed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

const STATUS_LABEL: Record<LabEventStatus, string> = {
  scheduled: 'Scheduled',
  in_preparation: 'In Prep',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

function loadEvents(): ClinicalLabEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ClinicalLabEvent[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback to seed events
  }
  return ALL_SEED_EVENTS;
}

function loadCheckedItems(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(EVENT_CHECKS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export const EventCalendarTab: React.FC<EventCalendarTabProps> = ({ isAdmin, onNotify }) => {
  const [events, setEvents] = useState<ClinicalLabEvent[]>(loadEvents);
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(loadCheckedItems);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LabEventStatus>('all');
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedEventId, setSelectedEventId] = useState<string>(
    () => loadEvents()[0]?.id ?? ''
  );
  const [editModal, setEditModal] = useState<{ open: boolean; event: ClinicalLabEvent | null }>({
    open: false,
    event: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(events));
    } catch {
      // Ignore storage error
    }
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(EVENT_CHECKS_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage error
    }
  }, [checkedMap]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events
      .filter((ev) => {
        if (statusFilter !== 'all' && ev.status !== statusFilter) return false;
        if (!q) return true;
        return (
          ev.account.toLowerCase().includes(q) ||
          ev.salesRep.toLowerCase().includes(q) ||
          ev.surgeonTargets.toLowerCase().includes(q) ||
          ev.location.toLowerCase().includes(q) ||
          ev.date.includes(q) ||
          ev.equipment.some((item) => item.label.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [events, search, statusFilter]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? filteredEvents[0] ?? null,
    [events, selectedEventId, filteredEvents]
  );

  // Calendar grid computation
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const eventsByDate = useMemo(() => {
    const map: Record<string, ClinicalLabEvent[]> = {};
    filteredEvents.forEach((ev) => {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    });
    return map;
  }, [filteredEvents]);

  const calendarCells = useMemo(() => {
    const cells: Array<{ day: number | null; isoDate: string | null }> = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push({ day: null, isoDate: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ day: d, isoDate: `${year}-${mStr}-${dStr}` });
    }
    return cells;
  }, [year, month, firstDayOfWeek, daysInMonth]);

  const groupedEquipment = useMemo(() => {
    if (!selectedEvent) return [];
    const groups: Record<string, typeof selectedEvent.equipment> = {};
    selectedEvent.equipment.forEach((item) => {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    });
    return Object.entries(groups);
  }, [selectedEvent]);

  const toggleCheck = (itemId: string) => {
    setCheckedMap((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const resetEventChecks = (ev: ClinicalLabEvent) => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      ev.equipment.forEach((item) => {
        delete next[item.id];
      });
      return next;
    });
  };

  const handleSaveEvent = (ev: ClinicalLabEvent) => {
    setEvents((prev) => {
      const exists = prev.some((item) => item.id === ev.id);
      return exists ? prev.map((item) => (item.id === ev.id ? ev : item)) : [ev, ...prev];
    });
    setSelectedEventId(ev.id);
    setEditModal({ open: false, event: null });
    onNotify?.(`Saved event "${ev.account}"`, 'success');
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((item) => item.id !== id));
    setEditModal({ open: false, event: null });
    onNotify?.('Event removed from calendar', 'info');
  };

  const jumpToEvent = (ev: ClinicalLabEvent) => {
    setSelectedEventId(ev.id);
    const [y, m] = ev.date.split('-').map(Number);
    if (y && m) {
      setCurrentMonth(new Date(y, m - 1, 1));
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Event Calendar &amp; Lab Checklists
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Upcoming and past clinical workshops, packing checklists, and lab request sheets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'calendar'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" />
              Month
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewMode === 'list'
                  ? 'bg-sky-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              Agenda ({filteredEvents.length})
            </button>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => setEditModal({ open: true, event: null })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow hover:bg-sky-500"
            >
              <Plus className="h-4 w-4" />
              Add Event
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search hospital, sales rep, surgeon, or equipment..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900/90 py-2 pr-3 pl-9 text-xs text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'scheduled', 'in_preparation', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === st
                  ? 'bg-sky-600 text-white'
                  : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {st === 'all' ? 'All Events' : STATUS_LABEL[st]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Calendar/Agenda + Selected Event Checklist */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left: Calendar or Agenda List */}
        <div className="space-y-4 xl:col-span-7">
          {viewMode === 'calendar' ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-white">
                  {MONTH_NAMES[month]} {year}
                </h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}
                    className="rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                    }}
                    className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-slate-700 hover:text-white"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}
                    className="rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
                    aria-label="Next month"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                {WEEKDAYS.map((wd) => (
                  <div key={wd} className="py-1">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="mt-1 grid grid-cols-7 gap-1">
                {calendarCells.map((cell, idx) => {
                  const dayEvents = cell.isoDate ? eventsByDate[cell.isoDate] ?? [] : [];
                  const isToday = cell.isoDate === todayIso;
                  return (
                    <div
                      key={idx}
                      className={`min-h-[82px] rounded-xl border p-1.5 transition ${
                        cell.day
                          ? isToday
                            ? 'border-sky-500/50 bg-sky-500/5'
                            : 'border-slate-800/80 bg-slate-950/60'
                          : 'border-transparent bg-transparent'
                      }`}
                    >
                      {cell.day && (
                        <>
                          <div
                            className={`text-[11px] font-semibold ${
                              isToday ? 'text-sky-400' : 'text-slate-400'
                            }`}
                          >
                            {cell.day}
                          </div>
                          <div className="mt-1 space-y-1">
                            {dayEvents.map((ev) => (
                              <button
                                key={ev.id}
                                type="button"
                                onClick={() => setSelectedEventId(ev.id)}
                                className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-semibold transition ${
                                  selectedEvent?.id === ev.id
                                    ? 'bg-sky-600 text-white shadow'
                                    : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                                }`}
                                title={`${ev.account} (${ev.salesRep})`}
                              >
                                {ev.account}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Quick Month Jump Bar */}
              <div className="mt-4 border-t border-slate-800 pt-3">
                <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  All Recorded Lab Dates ({filteredEvents.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {filteredEvents.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => jumpToEvent(ev)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                        selectedEvent?.id === ev.id
                          ? 'border-sky-500 bg-sky-500/20 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <span className="font-mono text-sky-400">{ev.date}</span> Â· {ev.account}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredEvents.length === 0 ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-xs text-slate-400">
                  No events match your current search or filter.
                </div>
              ) : (
                filteredEvents.map((ev) => {
                  const isSelected = selectedEvent?.id === ev.id;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className={`flex w-full flex-col gap-2 rounded-2xl border p-4 text-left transition ${
                        isSelected
                          ? 'border-sky-500/60 bg-slate-800/80 shadow-lg'
                          : 'border-slate-800 bg-slate-900/80 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-slate-950 px-2.5 py-1 font-mono text-xs font-bold text-sky-300">
                            {ev.date}
                          </span>
                          <span className="text-sm font-bold text-white">{ev.account}</span>
                        </div>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                            STATUS_BADGE[ev.status]
                          }`}
                        >
                          {STATUS_LABEL[ev.status]}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-slate-500" />
                          {ev.salesRep}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-500" />
                          {ev.time}
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          {ev.equipment.length} checklist items
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Right: Selected Event Details & Interactive Packing Checklist */}
        <div className="xl:col-span-5">
          {selectedEvent ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 shadow-lg">
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-300">
                      {selectedEvent.date}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${
                        STATUS_BADGE[selectedEvent.status]
                      }`}
                    >
                      {STATUS_LABEL[selectedEvent.status]}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-white">{selectedEvent.account}</h2>
                  <div className="mt-1.5 space-y-1 text-xs text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>{selectedEvent.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>{selectedEvent.time}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>
                        Rep: <strong className="text-slate-200">{selectedEvent.salesRep}</strong> Â·
                        Support: <strong className="text-slate-200">{selectedEvent.clinicalSupport}</strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Stethoscope className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                      <span>Targets: {selectedEvent.surgeonTargets}</span>
                    </div>
                  </div>
                </div>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setEditModal({ open: true, event: selectedEvent })}
                    className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:bg-slate-700 hover:text-white"
                    title="Edit event"
                    aria-label="Edit event"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Action Links */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {selectedEvent.googleSheetsUrl && (
                  <a
                    href={selectedEvent.googleSheetsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                  >
                    Open Request Sheet <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {selectedEvent.downloadUrl && (
                  <a
                    href={selectedEvent.downloadUrl}
                    download={selectedEvent.sourceFile}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25"
                  >
                    Download .xlsx <Download className="h-3.5 w-3.5" />
                  </a>
                )}
                {selectedEvent.equipment.length > 0 && (
                  <button
                    type="button"
                    onClick={() => resetEventChecks(selectedEvent)}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-slate-400 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset Checks
                  </button>
                )}
              </div>

              {selectedEvent.notes && (
                <div className="mt-3 rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
                  <span className="font-semibold text-slate-400">Notes: </span>
                  {selectedEvent.notes}
                </div>
              )}

              {/* Equipment Checklist */}
              <div className="mt-4">
                {(() => {
                  const total = selectedEvent.equipment.length;
                  const done = selectedEvent.equipment.filter((i) => checkedMap[i.id]).length;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                  return (
                    <>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          Lab Packing Checklist ({total} items)
                        </span>
                        <span className="font-semibold text-emerald-300">
                          {done} / {total} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-950">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </>
                  );
                })()}

                <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                  {groupedEquipment.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No equipment items recorded on this lab checklist yet.
                    </p>
                  ) : (
                    groupedEquipment.map(([category, items]) => (
                      <div
                        key={category}
                        className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3"
                      >
                        <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-sky-400">
                          {category}
                        </h3>
                        <div className="space-y-1">
                          {items.map((item) => {
                            const checked = Boolean(checkedMap[item.id]);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => toggleCheck(item.id)}
                                className={`flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                                  checked
                                    ? 'bg-emerald-500/10 text-slate-400 line-through'
                                    : 'text-slate-200 hover:bg-slate-800/70'
                                }`}
                              >
                                {checked ? (
                                  <CheckSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                                ) : (
                                  <Square className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                                )}
                                <span className="min-w-[2.5rem] shrink-0 font-mono font-bold text-sky-300 no-underline">
                                  {item.qty}
                                </span>
                                <span className="flex-1">{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 text-center text-xs text-slate-400">
              Select an event on the calendar or agenda to inspect its packing checklist.
            </div>
          )}
        </div>
      </div>

      {editModal.open && (
        <LabEventModal
          event={editModal.event}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          onClose={() => setEditModal({ open: false, event: null })}
        />
      )}
    </div>
  );
};
