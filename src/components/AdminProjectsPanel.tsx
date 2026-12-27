import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderGit2,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { PROJECT_CATEGORIES } from '../lib/constants';
import {
  createProject,
  deleteProject,
  reorderProjects,
  updateProject,
} from '../lib/firestoreService';
import { compressImageDataUrl } from '../lib/imageUtils';
import { MAX_PROJECT_IMAGE_URL_LEN, parseCsvList, sanitizeProjectImageUrl } from '../lib/validation';
import { MediaFrame } from './MediaFrame';
import type { ProjectItem, ProjectStatus } from '../types';

interface AdminProjectsPanelProps {
  projects: ProjectItem[];
  adminUid: string;
  adminName: string;
  canManage: boolean;
  onChanged: () => Promise<void> | void;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

type StatusFilter = 'all' | 'featured' | ProjectStatus;

interface ProjectDraft {
  title: string;
  category: string;
  leaderName: string;
  shortDescription: string;
  problemStatement: string;
  proposedSolution: string;
  technologies: string;
  teamMembers: string;
  githubUrl: string;
  demoUrl: string;
  imageUrl: string;
  status: ProjectStatus;
  featured: boolean;
  displayOrder: number;
}

const STATUS_BADGE: Record<ProjectStatus, { label: string; cls: string }> = {
  approved: {
    label: 'Published',
    cls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
  },
  draft: {
    label: 'Draft',
    cls: 'border-slate-600/60 bg-slate-700/40 text-slate-300',
  },
  pending: {
    label: 'Pending Review',
    cls: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  },
  rejected: {
    label: 'Rejected',
    cls: 'border-rose-500/35 bg-rose-500/15 text-rose-300',
  },
};

function makeEmptyDraft(nextOrder: number, defaultName: string): ProjectDraft {
  return {
    title: '',
    category: PROJECT_CATEGORIES[0],
    leaderName: defaultName,
    shortDescription: '',
    problemStatement: '',
    proposedSolution: '',
    technologies: '',
    teamMembers: '',
    githubUrl: '',
    demoUrl: '',
    imageUrl: '',
    status: 'draft',
    featured: false,
    displayOrder: nextOrder,
  };
}

function projectToDraft(p: ProjectItem, fallbackOrder: number): ProjectDraft {
  return {
    title: p.title,
    category: p.category,
    leaderName: p.leaderName,
    shortDescription: p.shortDescription,
    problemStatement: p.problemStatement || '',
    proposedSolution: p.proposedSolution || '',
    technologies: (p.technologies || []).join(', '),
    teamMembers: (p.teamMembers || []).join(', '),
    githubUrl: p.githubUrl || '',
    demoUrl: p.demoUrl || '',
    imageUrl: p.imageUrl || '',
    status: p.status,
    featured: Boolean(p.featured),
    displayOrder: typeof p.displayOrder === 'number' ? p.displayOrder : fallbackOrder,
  };
}

export function AdminProjectsPanel({
  projects,
  adminUid,
  adminName,
  canManage,
  onChanged,
  onToast,
}: AdminProjectsPanelProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProjectItem | null>(null);
  const [draft, setDraft] = useState<ProjectDraft>(() => makeEmptyDraft(0, adminName));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const featured = projects.filter((p) => p.featured).length;
    const approved = projects.filter((p) => p.status === 'approved').length;
    const draftCount = projects.filter((p) => p.status === 'draft').length;
    const pending = projects.filter((p) => p.status === 'pending').length;
    return { total: projects.length, featured, approved, draft: draftCount, pending };
  }, [projects]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (filter === 'featured' && !p.featured) return false;
      if (filter !== 'all' && filter !== 'featured' && p.status !== filter) return false;
      if (
        q &&
        !`${p.title} ${p.category} ${p.leaderName} ${p.shortDescription} ${(p.technologies || []).join(' ')}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [projects, filter, search]);

  if (!canManage) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-10 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <ShieldAlert className="w-5 h-5" />
        </div>
        <h2 className="text-base font-semibold text-white">Restricted Access</h2>
        <p className="mt-1 text-xs text-slate-400">
          You need administrator or project-review permission to manage Featured Projects.
        </p>
      </div>
    );
  }

  const openCreate = () => {
    setEditing(null);
    setFormError('');
    setDraft(makeEmptyDraft(projects.length, adminName || ''));
    setModalOpen(true);
  };

  const openEdit = (p: ProjectItem, idx: number) => {
    setEditing(p);
    setFormError('');
    setDraft(projectToDraft(p, idx));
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
        maxHeight: 600,
        maxChars: MAX_PROJECT_IMAGE_URL_LEN - 500,
      });
      setDraft((prev) => ({ ...prev, imageUrl: compressed }));
      onToast('Image prepared for upload.', 'success');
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
      setFormError('Project title must be at least 2 characters.');
      return;
    }
    if (draft.shortDescription.trim().length < 10) {
      setFormError('Short summary must be at least 10 characters.');
      return;
    }
    if (!draft.leaderName.trim()) {
      setFormError('Student name is required.');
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
      leaderName: draft.leaderName.trim(),
      shortDescription: draft.shortDescription.trim(),
      problemStatement: draft.problemStatement.trim(),
      proposedSolution: draft.proposedSolution.trim(),
      technologies: parseCsvList(draft.technologies, 12),
      teamMembers: parseCsvList(draft.teamMembers, 12),
      githubUrl: draft.githubUrl.trim(),
      demoUrl: draft.demoUrl.trim(),
      thumbnailKey: '',
      imageUrl: safeImageUrl,
      status: draft.status,
      featured: draft.featured,
      displayOrder: Math.min(10000, Math.max(0, Math.floor(Number(draft.displayOrder) || 0))),
    };

    setSaving(true);
    try {
      if (editing) {
        await updateProject(editing.id, payload);
        onToast(`Updated "${payload.title}".`, 'success');
      } else {
        await createProject(payload, adminUid, true);
        onToast(`Created "${payload.title}".`, 'success');
      }
      setModalOpen(false);
      setEditing(null);
      await onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickUpdate = async (id: string, data: Partial<ProjectItem>, message: string) => {
    setBusyId(id);
    try {
      await updateProject(id, data);
      onToast(message, 'success');
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (project: ProjectItem) => {
    setBusyId(project.id);
    try {
      await deleteProject(project.id);
      setConfirmDeleteId(null);
      onToast(`Deleted "${project.title}".`, 'info');
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (projectId: string, direction: -1 | 1) => {
    const idx = projects.findIndex((p) => p.id === projectId);
    const targetIdx = idx + direction;
    if (idx < 0 || targetIdx < 0 || targetIdx >= projects.length) return;
    const nextOrder = projects.map((p) => p.id);
    const [moved] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, moved);

    setReordering(true);
    try {
      await reorderProjects(nextOrder);
      onToast('Project display order updated.', 'success');
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Unable to reorder projects.', 'error');
    } finally {
      setReordering(false);
    }
  };

  const inputCls =
    'w-full rounded-lg border border-slate-700 bg-[#080B16] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none';

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-white flex items-center gap-2">
              <FolderGit2 className="w-5 h-5 text-[#FF9933]" />
              Featured Projects Manager
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Full admin control over public student projects. Only <strong className="text-emerald-300">Published</strong> projects with <strong className="text-amber-300">Featured</strong> enabled appear in the homepage showcase.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-4 py-2.5 text-xs font-bold shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Project
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: counts.total, color: 'text-white' },
            { label: 'Featured', value: counts.featured, color: 'text-amber-300' },
            { label: 'Published', value: counts.approved, color: 'text-emerald-300' },
            { label: 'Drafts', value: counts.draft, color: 'text-slate-300' },
            { label: 'Pending', value: counts.pending, color: 'text-sky-300' },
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
            placeholder="Search by title, student, category, or summary..."
            className="w-full rounded-xl border border-slate-800 bg-[#0C1224] pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'featured', label: 'Featured' },
              { id: 'approved', label: 'Published' },
              { id: 'draft', label: 'Draft' },
              { id: 'pending', label: 'Pending' },
              { id: 'rejected', label: 'Rejected' },
            ] as { id: StatusFilter; label: string }[]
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

      {/* List */}
      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-[#080B16] text-slate-500">
              <FolderGit2 className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-white">No projects found</p>
            <p className="mt-1 text-xs text-slate-400 mb-5">
              {projects.length === 0
                ? 'Click "Add Project" to create the first admin-curated student project.'
                : 'Try changing your search query or status filter.'}
            </p>
            {projects.length === 0 && (
              <button
                type="button"
                onClick={openCreate}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-4 py-2 text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Project
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filtered.map((p) => {
              const globalIdx = projects.findIndex((item) => item.id === p.id);
              const badge = STATUS_BADGE[p.status] || STATUS_BADGE.draft;
              const isBusy = busyId === p.id || reordering;
              const isConfirmingDelete = confirmDeleteId === p.id;

              return (
                <div
                  key={p.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 hover:bg-slate-800/20 transition-colors"
                >
                  {/* Order Controls + Thumbnail */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy || globalIdx <= 0}
                        onClick={() => handleMove(p.id, -1)}
                        className="rounded border border-slate-700 bg-[#080B16] p-1 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move up"
                        aria-label={`Move ${p.title} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono text-slate-500">#{globalIdx + 1}</span>
                      <button
                        type="button"
                        disabled={isBusy || globalIdx >= projects.length - 1}
                        onClick={() => handleMove(p.id, 1)}
                        className="rounded border border-slate-700 bg-[#080B16] p-1 text-slate-400 hover:text-white disabled:opacity-30"
                        title="Move down"
                        aria-label={`Move ${p.title} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="w-24 sm:w-28 rounded-xl overflow-hidden border border-slate-800 shrink-0">
                      <MediaFrame
                        imageUrl={p.imageUrl}
                        alt={p.title}
                        aspectClass="aspect-[4/3]"
                        placeholderLabel={p.category}
                      />
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-white truncate">{p.title}</h3>
                      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {p.featured && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                          <Star className="w-2.5 h-2.5 fill-current" />
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      <span className="text-[#FF9933] font-medium">{p.category}</span>
                      <span className="mx-1.5 text-slate-600">·</span>
                      <span>Student: {p.leaderName}</span>
                    </p>
                    <p className="text-xs text-slate-300/90 line-clamp-2 max-w-2xl">
                      {p.shortDescription}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {p.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleQuickUpdate(p.id, { status: 'approved' }, `Published "${p.title}".`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25 disabled:opacity-50"
                          title="Approve & Publish"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleQuickUpdate(p.id, { status: 'rejected', featured: false }, `Rejected "${p.title}".`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 border border-rose-500/30 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
                          title="Reject"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickUpdate(
                          p.id,
                          { status: p.status === 'approved' ? 'draft' : 'approved' },
                          p.status === 'approved' ? `"${p.title}" moved to Draft.` : `"${p.title}" published.`
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                        p.status === 'approved'
                          ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                          : 'border-slate-700 bg-[#080B16] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300'
                      }`}
                      title={p.status === 'approved' ? 'Unpublish to Draft' : 'Publish'}
                    >
                      {p.status === 'approved' ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      {p.status === 'approved' ? 'Published' : 'Publish'}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleQuickUpdate(
                          p.id,
                          { featured: !p.featured },
                          p.featured ? `Removed "${p.title}" from Featured.` : `Marked "${p.title}" as Featured!`
                        )
                      }
                      className={`rounded-lg border p-1.5 transition-colors disabled:opacity-50 ${
                        p.featured
                          ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                          : 'border-slate-700 bg-[#080B16] text-slate-400 hover:text-amber-300'
                      }`}
                      title={p.featured ? 'Remove from Featured' : 'Feature on Homepage'}
                      aria-label={p.featured ? `Remove ${p.title} from Featured` : `Feature ${p.title}`}
                    >
                      <Star className={`w-3.5 h-3.5 ${p.featured ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEdit(p, globalIdx >= 0 ? globalIdx : 0)}
                      className="rounded-lg border border-slate-700 bg-[#080B16] p-1.5 text-slate-300 hover:border-[#FF9933]/60 hover:text-white disabled:opacity-50"
                      title="Edit Project"
                      aria-label={`Edit ${p.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    {isConfirmingDelete ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleDelete(p)}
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
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="rounded-lg border border-slate-700 bg-[#080B16] p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-400 disabled:opacity-50"
                        title="Delete Project"
                        aria-label={`Delete ${p.title}`}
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
                  {editing ? 'Edit Featured Project' : 'Create Project'}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Manage verified project details, cover image, publish state, and homepage visibility.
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
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Project Title *</label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder="Enter verified project title"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Category / Tag *</label>
                  <select
                    value={draft.category}
                    onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                    className={inputCls}
                  >
                    {PROJECT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Student Name *</label>
                  <input
                    type="text"
                    required
                    maxLength={100}
                    value={draft.leaderName}
                    onChange={(e) => setDraft({ ...draft, leaderName: e.target.value })}
                    placeholder="Verified student / lead name"
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Short Summary *</label>
                  <textarea
                    required
                    rows={2}
                    maxLength={360}
                    value={draft.shortDescription}
                    onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })}
                    placeholder="Concise 1–2 sentence summary shown on cards (max 360 chars)"
                    className={inputCls}
                  />
                </div>

                {/* Image upload or HTTPS URL */}
                <div className="sm:col-span-2 space-y-2">
                  <label className="block text-xs font-medium text-slate-300">
                    Project Image (Upload PNG/JPG/WebP or enter verified HTTPS URL)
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
                  <div className="mt-2 w-48 rounded-xl overflow-hidden border border-slate-800">
                    <MediaFrame
                      imageUrl={draft.imageUrl}
                      alt={draft.title || 'Project Preview'}
                      placeholderLabel={draft.category}
                      aspectClass="aspect-[4/3]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Publish Status</label>
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value as ProjectStatus })}
                    className={inputCls}
                  >
                    <option value="approved">Published (Visible to students)</option>
                    <option value="draft">Draft (Hidden from public)</option>
                    <option value="pending">Pending Review</option>
                    <option value="rejected">Rejected</option>
                  </select>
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

                <div className="sm:col-span-2">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer select-none rounded-xl border border-slate-800 bg-[#080B16] px-4 py-3 w-full">
                    <input
                      type="checkbox"
                      checked={draft.featured}
                      onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                      className="h-4 w-4 accent-[#FF9933]"
                    />
                    <span className="text-xs font-medium text-white">
                      Feature on Homepage (&ldquo;Built by students across campus&rdquo;)
                    </span>
                  </label>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Problem Statement</label>
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={draft.problemStatement}
                    onChange={(e) => setDraft({ ...draft, problemStatement: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Proposed Solution</label>
                  <textarea
                    rows={2}
                    maxLength={2500}
                    value={draft.proposedSolution}
                    onChange={(e) => setDraft({ ...draft, proposedSolution: e.target.value })}
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Team Members (comma separated)</label>
                  <input
                    type="text"
                    value={draft.teamMembers}
                    onChange={(e) => setDraft({ ...draft, teamMembers: e.target.value })}
                    placeholder="Verified member names"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Technologies (comma separated)</label>
                  <input
                    type="text"
                    value={draft.technologies}
                    onChange={(e) => setDraft({ ...draft, technologies: e.target.value })}
                    placeholder="React, TypeScript, ESP32"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">GitHub URL</label>
                  <input
                    type="text"
                    maxLength={300}
                    value={draft.githubUrl}
                    onChange={(e) => setDraft({ ...draft, githubUrl: e.target.value })}
                    placeholder="https://github.com/..."
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Live Demo URL</label>
                  <input
                    type="text"
                    maxLength={300}
                    value={draft.demoUrl}
                    onChange={(e) => setDraft({ ...draft, demoUrl: e.target.value })}
                    placeholder="https://..."
                    className={inputCls}
                  />
                </div>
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
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
