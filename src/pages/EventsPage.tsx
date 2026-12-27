import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Search,
} from 'lucide-react';
import { MediaFrame } from '../components/MediaFrame';
import { EVENT_CATEGORIES } from '../lib/constants';
import type { EventItem, EventStatus, PageRoute } from '../types';

interface EventsPageProps {
  events: EventItem[];
  registeredEventIds: string[];
  isAuthenticated: boolean;
  loading?: boolean;
  onSelectEvent: (event: EventItem) => void;
  onNavigate: (route: PageRoute, query?: string) => void;
}

export function EventsPage({
  events,
  registeredEventIds,
  isAuthenticated,
  loading = false,
  onSelectEvent,
  onNavigate,
}: EventsPageProps) {
  const [statusTab, setStatusTab] = useState<'all' | EventStatus>('upcoming');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [search, setSearch] = useState('');

  const publishedEvents = useMemo(
    () => (isAuthenticated ? events.filter((e) => e.published === true) : []),
    [events, isAuthenticated]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedEvents.filter((e) => {
      if (statusTab !== 'all' && e.status !== statusTab) return false;
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
      if (
        q &&
        !`${e.title} ${e.description} ${e.venue} ${e.category} ${e.organizer || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [publishedEvents, statusTab, categoryFilter, search]);

  useEffect(() => {
    if (!isAuthenticated) {
      onNavigate('/auth', 'mode=login');
    }
  }, [isAuthenticated, onNavigate]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#080B16] text-slate-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 rounded-2xl border border-slate-800 bg-[#0C1224] p-6 sm:p-8 shadow-xl">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-emerald-400 mb-2">
              Events &amp; Calendar
            </p>
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-3">
              Learn by building together
            </h1>
            <p className="text-base text-slate-300 leading-relaxed">
              Browse admin-published hackathons, technical workshops, innovation challenges, seminars, and speaker nights.
            </p>
          </div>
        </div>

        {(
          <>
            {/* Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(['upcoming', 'ongoing', 'past', 'all'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setStatusTab(tab)}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold capitalize whitespace-nowrap transition-colors ${
                      statusTab === tab
                        ? 'bg-emerald-500 text-[#080B16]'
                        : 'border border-slate-700 bg-[#0C1224] text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search events..."
                    className="w-full sm:w-64 rounded-lg border border-slate-700 bg-[#0C1224] pl-9 pr-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter events by category"
                  className="rounded-lg border border-slate-700 bg-[#0C1224] px-3.5 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  {EVENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Events Grid */}
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" aria-label="Loading events">
                {[0, 1, 2, 3, 4, 5].map((skeleton) => (
                  <div
                    key={skeleton}
                    className="rounded-2xl border border-slate-800 bg-[#0C1224] overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-slate-800/70" />
                    <div className="p-6 space-y-3">
                      <div className="h-3 w-24 rounded bg-slate-800" />
                      <div className="h-5 w-3/4 rounded bg-slate-800" />
                      <div className="h-3 w-2/3 rounded bg-slate-800/80" />
                      <div className="h-3 w-full rounded bg-slate-800/80" />
                      <div className="h-9 w-full rounded-lg bg-slate-800" />
                    </div>
                  </div>
                ))}
              </div>
            ) : publishedEvents.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-12 text-center">
                <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-[#111827] text-slate-400">
                  <Calendar className="w-5 h-5" />
                </div>
                <p className="text-base font-semibold text-white mb-1">
                  No events published yet
                </p>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  Check back soon — campus workshops, hackathons, and speaker nights published by administrators will appear here.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-12 text-center">
                <Calendar className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                <p className="text-base font-semibold text-white mb-1">
                  No matching events found
                </p>
                <p className="text-sm text-slate-400">
                  Try switching the status tab or clearing your search filter.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((event) => {
                  const registered = registeredEventIds.includes(event.id);
                  const pct = Math.min(
                    100,
                    Math.round((event.registeredCount / Math.max(1, event.capacity)) * 100)
                  );

                  return (
                    <article
                      key={event.id}
                      className="group rounded-2xl border border-slate-800 bg-[#0C1224] overflow-hidden flex flex-col hover:border-emerald-500/60 transition-colors shadow-xl"
                    >
                      <MediaFrame
                        imageUrl={event.imageUrl}
                        alt={event.title}
                        placeholderLabel={event.category}
                        aspectClass="aspect-[16/10]"
                      />
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-2">
                          <span className="font-semibold text-emerald-400 truncate">
                            {event.category}
                          </span>
                          {registered ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-medium shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Registered
                            </span>
                          ) : (
                            <span className="capitalize shrink-0">{event.status}</span>
                          )}
                        </div>

                        <h2 className="text-lg font-bold text-white mb-2 group-hover:text-emerald-400 transition-colors">
                          {event.title}
                        </h2>
                        <div className="space-y-1.5 text-xs text-slate-300 mb-3">
                          <p className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#FF9933] shrink-0" />
                            <span>{event.date}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                            <span>{event.time}</span>
                          </p>
                          <p className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate">{event.venue}</span>
                          </p>
                          {event.organizer && (
                            <p className="text-slate-400 truncate">
                              Speaker / Host: {event.organizer}
                            </p>
                          )}
                        </div>

                        <p className="text-sm text-slate-300 line-clamp-2 flex-1 mb-4">
                          {event.description}
                        </p>

                        <div className="mb-4">
                          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1.5 font-mono tabular-nums">
                            <span>Seats Filled</span>
                            <span>
                              {event.registeredCount}/{event.capacity}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#FF9933] to-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>

                        <button
                          onClick={() => onSelectEvent(event)}
                          className={`w-full rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                            event.status === 'past' || registered
                              ? 'border border-slate-700 bg-[#111827] text-slate-200 hover:border-slate-500'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          {registered
                            ? 'Manage Registration'
                            : event.status === 'past'
                              ? 'View Recap'
                              : 'View Details & Register'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
