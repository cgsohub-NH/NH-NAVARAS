import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Clock,
  Eye,
  EyeOff,
  ImagePlus,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { EVENT_CATEGORIES } from '../lib/constants';
import {
  createEvent,
  deleteEvent,
  reorderEvents,
  updateEvent,
} from '../lib/firestoreService';
import { compressImageDataUrl } from '../lib/imageUtils';
import { MAX_PROJECT_IMAGE_URL_LEN, sanitizeProjectImageUrl } from '../lib/validation';
import { MediaFrame } from './MediaFrame';
import type { EventCategory, EventItem, EventStatus } from '../types';

interface AdminEventsPanelProps {
  events: EventItem[];
  adminUid: string;
  canManage: boolean;
  onChanged: () => Promise<void> | void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type EventFilter = 'all' | 'featured' | 'published' | 'draft' | EventStatus;

interface EventDraft {
  title: string;
  category: EventCategory;
  status: EventStatus;
  date: string;
  time: string;
  venue: string;
  organizer: string;
  capacity: number;
  description: string;
  imageUrl: string;
  published: boolean;
  featured: boolean;
  displayOrder: number;
}

function makeEmptyDraft(nextOrder: number): EventDraft {
  return {
    title: '',
    category: EVENT_CATEGORIES[0],
    status: 'upcoming',
    date: '',
    time: '',
    venue: '',
    organizer: '',
    capacity: 60,
    description: '',
    imageUrl: '',
    published: false,
    featured: false,
    displayOrder: nextOrder,
  };
}

function eventToDraft(ev: EventItem, fallbackOrder: number): EventDraft {
  return {
    title: ev.title,
    category: ev.category,
    status: ev.status,
    date: ev.date,
    time: ev.time,
    venue: ev.venue,
    organizer: ev.organizer || '',
    capacity: ev.capacity,
    description: ev.description,
    imageUrl: ev.imageUrl || '',
    published: Boolean(ev.published),
    featured: Boolean(ev.featured),
    displayOrder: typeof ev.displayOrder === 'number' ? ev.displayOrder : fallbackOrder,
  };
}

export function AdminEventsPanel({
  events,
  adminUid,
  canManage,
  onChanged,
  onToast,
}: AdminEventsPanelProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<EventFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [draft, setDraft] = useState<EventDraft>(() => makeEmptyDraft(0));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const published = events.filter((e) => Boolean(e.published)).length;
    const draftCount = events.length - published;
    const featured = events.filter((e) => Boolean(e.featured)).length;
    const upcoming = events.filter((e) => e.status === 'upcoming').length;
    return { total: events.length, published, draft: draftCount, featured, upcoming };
  }, [events]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((e) => {
      if (filter === 'featured' && !e.featured) return false;
      if (filter === 'published' && !e.published) return false;
      if (filter === 'draft' && e.published) return false;
      if (['upcoming', 'ongoing', 'past'].includes(filter) && e.status !== filter) return false;
      if (
        q &&
        !`${e.title} ${e.category} ${e.organizer || ''} ${e.venue} ${e.description}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [events, filter, search]);

  if (!canManage) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-10 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <h2 className="text-base font-semibold text-white">Restricted Access</h2>
        <p className="mt-1 text-xs text-slate-400">
          You need administrator or event-management permission to manage Upcoming Events.
        </p>
      </div>
    );
  }

  const openCreate = () => {
    setEditing(null);
    setFormError('');
    setDraft(makeEmptyDraft(events.length));
    setModalOpen(true);
  };

  const openEdit = (ev: EventItem, idx: number) => {
    setEditing(ev);
    setFormError('');
    setDraft(eventToDraft(ev, idx));
    setModalOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setUploadingImage(true);
    try {
      const compressed = await compressImageDataUrl(file, {
        maxWidth: 800,
        maxHeight: 500,
        maxChars: MAX_PROJECT_IMAGE_URL_LEN - 500,
      });
      setDraft((prev) => ({ ...prev, imageUrl: compressed }));
      onToast('Event image prepared.', 'success');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to process image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (draft.title.trim().length < 2) {
      setFormError('Event title must be at least 2 characters.');
      return;
    }
    if (draft.description.trim().length < 10) {
      setFormError('Event summary must be at least 10 characters.');
      return;
    }
    if (!draft.date.trim() || !draft.time.trim() || !draft.venue.trim()) {
      setFormError('Date, time, and venue are required.');
      return;
    }

    let safeImageUrl = '';
    try {
      safeImageUrl = sanitizeProjectImageUrl(draft.imageUrl);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Invalid image URL.');
      return;
    }

    const payload = {
      title: draft.title.trim(),
      category: draft.category,
      status: draft.status,
      date: draft.date.trim(),
      time: draft.time.trim(),
      venue: draft.venue.trim(),
      organizer: draft.organizer.trim() || 'NAVARAS Campus Team',
      capacity: Math.min(10000, Math.max(1, Math.floor(Number(draft.capacity) || 1))),
      description: draft.description.trim(),
      bannerKey: '',
      imageUrl: safeImageUrl,
      published: draft.published,
      featured: draft.featured,
      displayOrder: Math.min(10000, Math.max(0, Math.floor(Number(draft.displayOrder) || 0))),
    };

    setSaving(true);
    try {
      if (editing) {
        await updateEvent(editing.id, payload);
        onToast(`Updated "${payload.title}".`, 'success');
      } else {
        await createEvent(payload, adminUid);
        onToast(`Created "${payload.title}".`, 'success');
      }
      setModalOpen(false);
      setEditing(null);
      await onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (id: string, data: Partial<EventItem>, message: string) => {
    setBusyId(id);
    try {
      await updateEvent(id, data);
      onToast(message, 'success');
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (ev: EventItem) => {
    setBusyId(ev.id);
    try {
      await deleteEvent(ev.id);
      setConfirmDeleteId(null);
      onToast(`Deleted "${ev.title}".`, 'info');
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (eventId: string, direction: -1 | 1) => {
    const idx = events.findIndex((item) => item.id === eventId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= events.length) return;
    const nextOrder = events.map((item) => item.id);
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);

    setReordering(true);
    try {
      await reorderEvents(nextOrder);
      onToast('Event order updated.', 'success');
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to reorder events.', 'error');
    } finally {
      setReordering(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-slate-700 bg-[#080B16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none';

  return (
    <div className="space-y-6">
      {/* Header & Metrics */}
      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-emerald-400" />
              Upcoming Events Manager
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Events are visible <strong className="text-white">only to signed-in students</strong>. Mark items <strong className="text-emerald-300">Published</strong> and <strong className="text-amber-300">Featured</strong> to show them on the homepage.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-4 py-2.5 text-xs font-bold shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Event
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: counts.total, color: 'text-white' },
            { label: 'Published', value: counts.published, color: 'text-emerald-300' },
            { label: 'Drafts', value: counts.draft, color: 'text-slate-300' },
            { label: 'Featured', value: counts.featured, color: 'text-amber-300' },
            { label: 'Upcoming', value: counts.upcoming, color: 'text-sky-300' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-slate-800 bg-[#080B16] px-4 py-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-500">{stat.label}</p>
              <p className={`text-xl font-bold font-mono tabular-nums mt-0.5 ${stat.color}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, speaker, category, or venue..."
            className="w-full rounded-xl border border-slate-800 bg-[#0C1224] pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'published', label: 'Published' },
              { id: 'draft', label: 'Draft' },
              { id: 'featured', label: 'Featured' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'ongoing', label: 'Ongoing' },
              { id: 'past', label: 'Past' },
            ] as { id: EventFilter; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors border ${
                filter === f.id
                  ? 'border-[#FF9933]/60 bg-[#FF9933]/15 text-[#FF9933]'
                  : 'border-slate-800 bg-[#0C1224] text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Events List */}
      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-[#080B16] text-slate-500">
              <Calendar className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-white">No events found</p>
            <p className="mt-1 text-xs text-slate-400 mb-5">
              {events.length === 0
                ? 'Click "Add Event" to create your first admin-managed campus event.'
                : 'Try changing your search query or status filter.'}
            </p>
            {events.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-4 py-2 text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Event
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filtered.map((ev) => {
              const globalIdx = events.findIndex((item) => item.id === ev.id);
              const isBusy = busyId === ev.id || reordering;
              const isConfirmingDelete = confirmDeleteId === ev.id;

              return (
                <div
                  key={ev.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 hover:bg-slate-800/20 transition-colors"
                >
                  {/* Reorder + Thumbnail */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy || globalIdx <= 0}
                        onClick={() => handleMove(ev.id, -1)}
                        className="rounded border border-slate-700 bg-[#080B16] p-1 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move up"
                        aria-label={`Move ${ev.title} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono text-slate-500">#{globalIdx + 1}</span>
                      <button
                        type="button"
                        disabled={isBusy || globalIdx >= events.length - 1}
                        onClick={() => handleMove(ev.id, 1)}
                        className="rounded border border-slate-700 bg-[#080B16] p-1 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move down"
                        aria-label={`Move ${ev.title} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="w-24 sm:w-28 rounded-xl overflow-hidden border border-slate-800 shrink-0">
                      <MediaFrame
                        imageUrl={ev.imageUrl}
                        alt={ev.title}
                        aspectClass="aspect-[16/10]"
                        placeholderLabel={ev.category}
                      />
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-white truncate">{ev.title}</h3>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                          ev.published
                            ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                            : 'border-slate-600/60 bg-slate-700/40 text-slate-300'
                        }`}
                      >
                        {ev.published ? 'Published' : 'Draft'}
                      </span>
                      <span className="inline-flex items-center rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold capitalize text-sky-300">
                        {ev.status}
                      </span>
                      {ev.featured && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <Star className="w-2.5 h-2.5 fill-current" />
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span className="text-emerald-400 font-medium">{ev.category}</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {ev.registeredCount}/{ev.capacity} seats
                      </span>
                      {ev.organizer && <span>Speaker/Host: {ev.organizer}</span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#FF9933]" /> {ev.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3 text-sky-400" /> {ev.time}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-400" /> {ev.venue}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickUpdate(
                          ev.id,
                          { published: !ev.published },
                          ev.published ? `"${ev.title}" moved to Draft.` : `"${ev.title}" published.`
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        ev.published
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                          : 'border-slate-700 bg-[#080B16] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300'
                      }`}
                      title={ev.published ? 'Unpublish to Draft' : 'Publish to Signed-in Students'}
                    >
                      {ev.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {ev.published ? 'Published' : 'Publish'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickUpdate(
                          ev.id,
                          { featured: !ev.featured },
                          ev.featured ? `Removed "${ev.title}" from Featured.` : `Marked "${ev.title}" as Featured!`
                        )
                      }
                      className={`rounded-lg border p-1.5 transition-colors disabled:opacity-50 ${
                        ev.featured
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                          : 'border-slate-700 bg-[#080B16] text-slate-400 hover:text-amber-300'
                      }`}
                      title={ev.featured ? 'Remove from Featured' : 'Feature on Homepage'}
                      aria-label={ev.featured ? `Remove ${ev.title} from Featured` : `Feature ${ev.title}`}
                    >
                      <Star className={`w-3.5 h-3.5 ${ev.featured ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEdit(ev, globalIdx >= 0 ? globalIdx : 0)}
                      className="rounded-lg border border-slate-700 bg-[#080B16] p-1.5 text-slate-300 hover:border-[#FF9933]/60 hover:text-white disabled:opacity-50"
                      title="Edit Event"
                      aria-label={`Edit ${ev.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(ev)}
                          className="rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-700 px-2 py-1.5 text-[11px] text-slate-300 hover:text-white"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(ev.id)}
                        className="rounded-lg border border-slate-700 bg-[#080B16] p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-400 disabled:opacity-50"
                        title="Delete Event"
                        aria-label={`Delete ${ev.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="my-8 max-w-2xl w-full rounded-2xl border border-slate-700 bg-[#0C1224] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div>
                <h3 className="text-base font-semibold text-white">
                  {editing ? 'Edit Event' : 'Create Event'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Configure schedule, seat capacity, speaker/organizer, cover image, and student visibility.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:text-white"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Event Title *</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="e.g., Campus Hardware Lab Session"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Category / Tag *</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value as EventCategory })}
                    className={inputCls}
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Schedule Status *</label>
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as EventStatus })}
                    className={inputCls}
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="ongoing">Ongoing</option>
                    <option value="past">Past</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Date *</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={draft.date}
                    onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                    placeholder="e.g., Mar 14, 2027"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Time *</label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={draft.time}
                    onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                    placeholder="e.g., 10:00 AM – 1:00 PM"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Venue *</label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={draft.venue}
                    onChange={(e) => setDraft({ ...draft, venue: e.target.value })}
                    placeholder="e.g., Seminar Hall 1"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Speaker / Organizer</label>
                  <input
                    type="text"
                    maxLength={120}
                    value={draft.organizer}
                    onChange={(e) => setDraft({ ...draft, organizer: e.target.value })}
                    placeholder="Verified host or speaker name"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Seat Capacity *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={10000}
                    value={draft.capacity}
                    onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Display Order</label>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    value={draft.displayOrder}
                    onChange={(e) => setDraft({ ...draft, displayOrder: Number(e.target.value) })}
                    className={inputCls}
                  />
                </div>

                {/* Image Upload or HTTPS URL */}
                <div className="sm:col-span-2 space-y-2">
                  <label className="block text-xs font-medium text-slate-300">
                    Event Banner Image (Upload PNG/JPG/WebP or verified HTTPS URL)
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="url"
                      value={draft.imageUrl.startsWith('data:') ? '' : draft.imageUrl}
                      onChange={(e) => setDraft({ ...draft, imageUrl: e.target.value })}
                      placeholder={
                        draft.imageUrl.startsWith('data:')
                          ? 'Uploaded image ready (click Clear to replace)'
                          : 'https://... (leave empty for neutral placeholder slot)'
                      }
                      disabled={draft.imageUrl.startsWith('data:')}
                      className={`${inputCls} flex-1 disabled:opacity-60`}
                    />
                    <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#080B16] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-[#FF9933] shrink-0">
                      <ImagePlus className="w-4 h-4 text-[#FF9933]" />
                      <span>{uploadingImage ? 'Processing...' : 'Upload'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleImageUpload}
                        disabled={uploadingImage}
                        className="sr-only"
                      />
                    </label>
                    {draft.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, imageUrl: '' })}
                        className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/40 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/10"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="mt-2 w-52 rounded-xl overflow-hidden border border-slate-800">
                    <MediaFrame
                      imageUrl={draft.imageUrl}
                      alt={draft.title || 'Event Preview'}
                      placeholderLabel={draft.category}
                      aspectClass="aspect-[16/10]"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Short Summary / Description *</label>
                  <textarea
                    required
                    rows={3}
                    minLength={10}
                    maxLength={2500}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    placeholder="Clear summary of what students will learn or build"
                    className={inputCls}
                  />
                </div>

                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-slate-800 bg-[#080B16] px-4 py-3">
                  <input
                    type="checkbox"
                    checked={draft.published}
                    onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span className="text-xs font-medium text-white">
                    Published (Visible to signed-in students)
                  </span>
                </label>

                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-slate-800 bg-[#080B16] px-4 py-3">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                    className="h-4 w-4 accent-[#FF9933]"
                  />
                  <span className="text-xs font-medium text-white">
                    Feature on Homepage
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="rounded-lg bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-5 py-2 text-xs font-bold disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
