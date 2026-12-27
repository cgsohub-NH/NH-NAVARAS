import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  FileEdit,
  LayoutTemplate,
  Lock,
  Plus,
  Save,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  deleteCmsSectionPermanently,
  fetchAllCmsSectionsForAdmin,
  sanitizeSectionKey,
  setCmsSectionVisibility,
  upsertCmsSection,
} from '../lib/firestoreService';
import type { CmsSectionConfig } from '../types';

interface AdminCmsSectionsPanelProps {
  adminUid: string;
  canManage: boolean;
  onChanged: () => Promise<void> | void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const PRESET_SECTIONS: Omit<CmsSectionConfig, 'updatedAt' | 'updatedBy'>[] = [
  {
    sectionKey: 'hero_welcome',
    isVisible: true,
    isRemoved: false,
    eyebrowText: 'Campus Innovation Platform',
    headingText: 'WELCOME BACK TO NAVARAS!',
    descriptionText:
      'NAVARAS is a campus innovation platform where students can share ideas, showcase projects, participate in activities, connect with fellow innovators, and build skills for a brighter future.',
    primaryCtaLabel: 'LOGIN NAVARAS',
    secondaryCtaLabel: 'REGISTER NAVARAS',
    requireStudentLogin: false,
  },
  {
    sectionKey: 'community_gate',
    isVisible: true,
    isRemoved: false,
    eyebrowText: 'Community',
    headingText: 'Great Ideas Grow Better Together.',
    descriptionText:
      'Join a collaborative network of students and hiring partners working for NAVARAS. Access student hiring, live paid work, and earning opportunities managed through Admin-approved placements — alongside a merit-based Leaderboard and verifiable certification under the NAVARAS campaign ("CGSO-HUB") built for lasting career value.',
    primaryCtaLabel: 'Join Community',
    secondaryCtaLabel: 'Explore Directory',
    requireStudentLogin: true,
  },
  {
    sectionKey: 'upcoming_events',
    isVisible: true,
    isRemoved: false,
    eyebrowText: 'Upcoming Events',
    headingText: 'Hackathons, labs, and speaker nights',
    descriptionText:
      'Campus event schedules, workshops, hackathons, speaker details, and seat registrations for signed-in students.',
    primaryCtaLabel: 'Browse Calendar',
    secondaryCtaLabel: 'View & Register',
    requireStudentLogin: true,
  },
  {
    sectionKey: 'featured_projects',
    isVisible: true,
    isRemoved: false,
    eyebrowText: 'Featured Projects',
    headingText: 'Built by students across campus',
    descriptionText:
      'Verified student projects approved by campus administrators.',
    primaryCtaLabel: 'View All Projects',
    secondaryCtaLabel: 'View Project',
    requireStudentLogin: false,
  },
];

const EMPTY_FORM: Omit<CmsSectionConfig, 'updatedAt' | 'updatedBy'> = {
  sectionKey: '',
  isVisible: true,
  isRemoved: false,
  eyebrowText: '',
  headingText: '',
  descriptionText: '',
  primaryCtaLabel: '',
  secondaryCtaLabel: '',
  requireStudentLogin: true,
};

export function AdminCmsSectionsPanel({
  adminUid,
  canManage,
  onChanged,
  onToast,
}: AdminCmsSectionsPanelProps) {
  const [sections, setSections] = useState<CmsSectionConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<CmsSectionConfig, 'updatedAt' | 'updatedBy'>>(EMPTY_FORM);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAllCmsSectionsForAdmin();
      setSections(list);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to load CMS sections.', 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast]);

  useEffect(() => {
    load();
  }, [load]);

  const inputCls =
    'w-full rounded-lg border border-slate-700 bg-[#080B16] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none disabled:opacity-60';

  const startEdit = (item: CmsSectionConfig) => {
    setEditingKey(item.sectionKey);
    setConfirmDeleteKey(null);
    setForm({
      sectionKey: item.sectionKey,
      isVisible: item.isVisible,
      isRemoved: item.isRemoved,
      eyebrowText: item.eyebrowText,
      headingText: item.headingText,
      descriptionText: item.descriptionText,
      primaryCtaLabel: item.primaryCtaLabel,
      secondaryCtaLabel: item.secondaryCtaLabel,
      requireStudentLogin: item.requireStudentLogin,
    });
  };

  const resetForm = () => {
    setEditingKey(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    const key = sanitizeSectionKey(form.sectionKey);
    if (key.length < 2) {
      onToast('Enter a valid section key (at least 2 characters).', 'error');
      return;
    }
    setSaving(true);
    try {
      await upsertCmsSection({ ...form, sectionKey: key }, adminUid);
      onToast(
        editingKey ? `Saved changes to "${key}".` : `Created CMS section "${key}".`,
        'success'
      );
      resetForm();
      await load();
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save CMS section.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisible = async (item: CmsSectionConfig) => {
    if (!canManage) return;
    try {
      await setCmsSectionVisibility(item.sectionKey, !item.isVisible, adminUid);
      onToast(
        !item.isVisible
          ? `"${item.sectionKey}" is now visible.`
          : `"${item.sectionKey}" is now hidden (content preserved).`,
        'info'
      );
      await load();
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to update visibility.', 'error');
    }
  };

  const handleConfirmDelete = async (sectionKey: string) => {
    if (!canManage) return;
    try {
      await deleteCmsSectionPermanently(sectionKey);
      setConfirmDeleteKey(null);
      if (editingKey === sectionKey) resetForm();
      onToast(`Permanently removed "${sectionKey}".`, 'success');
      await load();
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to remove section.', 'error');
    }
  };

  const seedPreset = async (preset: Omit<CmsSectionConfig, 'updatedAt' | 'updatedBy'>) => {
    if (!canManage) return;
    try {
      await upsertCmsSection(preset, adminUid);
      onToast(`Initialized "${preset.sectionKey}".`, 'success');
      await load();
      await onChanged();
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to initialize preset.', 'error');
    }
  };

  const existingKeys = new Set(sections.map((s) => s.sectionKey));
  const missingPresets = PRESET_SECTIONS.filter((p) => !existingKeys.has(p.sectionKey));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight flex items-center gap-2">
            <LayoutTemplate className="w-5 h-5 text-[#FF9933]" />
            CMS Sections &amp; Visibility Gates
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            Edit section headers, paragraphs, and CTA labels in real time, toggle Hide/Show without losing content, enforce student-login gating, or permanently remove blocks.
          </p>
        </div>
        {!canManage && (
          <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300">
            Admin access required to edit CMS sections
          </span>
        )}
      </div>

      {/* Quick-add Presets */}
      {canManage && missingPresets.length > 0 && (
        <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-4 flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-semibold text-slate-400 mr-1">Quick initialize:</span>
          {missingPresets.map((preset) => (
            <button
              key={preset.sectionKey}
              type="button"
              onClick={() => seedPreset(preset)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080B16] hover:border-[#FF9933]/70 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#FF9933]" />
              {preset.sectionKey}
            </button>
          ))}
        </div>
      )}

      {/* Editor Form */}
      {canManage && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">
              {editingKey ? `Editing Section: ${editingKey}` : 'Create / Override CMS Section'}
            </h3>
            {editingKey && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Section Key</label>
              <input
                required
                disabled={Boolean(editingKey)}
                value={form.sectionKey}
                onChange={(e) => setForm({ ...form, sectionKey: e.target.value })}
                placeholder="community_gate"
                className={`${inputCls} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Eyebrow Text</label>
              <input
                maxLength={120}
                value={form.eyebrowText}
                onChange={(e) => setForm({ ...form, eyebrowText: e.target.value })}
                placeholder="Community"
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Heading Text</label>
              <input
                maxLength={200}
                value={form.headingText}
                onChange={(e) => setForm({ ...form, headingText: e.target.value })}
                placeholder="Great Ideas Grow Better Together."
                className={inputCls}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-slate-400 mb-1">Description Paragraph</label>
              <textarea
                rows={3}
                maxLength={1200}
                value={form.descriptionText}
                onChange={(e) => setForm({ ...form, descriptionText: e.target.value })}
                placeholder="Enter section description..."
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Primary CTA Label</label>
              <input
                maxLength={80}
                value={form.primaryCtaLabel}
                onChange={(e) => setForm({ ...form, primaryCtaLabel: e.target.value })}
                placeholder="Join Community"
                className={inputCls}
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Secondary CTA Label</label>
              <input
                maxLength={80}
                value={form.secondaryCtaLabel}
                onChange={(e) => setForm({ ...form, secondaryCtaLabel: e.target.value })}
                placeholder="Explore Directory"
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.isVisible}
                onChange={(e) => setForm({ ...form, isVisible: e.target.checked, isRemoved: false })}
                className="h-4 w-4 accent-emerald-500"
              />
              Visible (Published)
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={form.requireStudentLogin}
                onChange={(e) => setForm({ ...form, requireStudentLogin: e.target.checked })}
                className="h-4 w-4 accent-[#FF9933]"
              />
              Require Student Login (Hide completely when logged out)
            </label>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-5 py-2.5 text-xs font-bold disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : editingKey ? 'Save Section Changes' : 'Save CMS Section'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Sections List */}
      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Managed Sections ({sections.length})</h3>
        </div>
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-400">Loading CMS sections...</div>
        ) : sections.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No custom CMS section records saved yet. Use the quick initialize buttons above or create one in the form.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {sections.map((item) => (
              <div key={item.sectionKey} className="p-5 sm:p-6 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-white bg-slate-800 px-2 py-0.5 rounded">
                        {item.sectionKey}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-semibold ${
                          item.isRemoved
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : item.isVisible
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {item.isRemoved ? 'Removed' : item.isVisible ? 'Visible' : 'Hidden'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium bg-slate-800/90 text-slate-300 border border-slate-700">
                        {item.requireStudentLogin ? (
                          <>
                            <Lock className="w-3 h-3 text-[#FF9933]" /> Login Gated
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3 text-cyan-300" /> Public
                          </>
                        )}
                      </span>
                    </div>
                    {item.eyebrowText && (
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#FF9933]">
                        {item.eyebrowText}
                      </p>
                    )}
                    <p className="text-base font-bold text-white">{item.headingText || '(No heading)'}</p>
                    {item.descriptionText && (
                      <p className="text-xs text-slate-300 leading-relaxed max-w-2xl line-clamp-2">
                        {item.descriptionText}
                      </p>
                    )}
                    {(item.primaryCtaLabel || item.secondaryCtaLabel) && (
                      <p className="text-[11px] text-slate-400">
                        CTAs: {[item.primaryCtaLabel, item.secondaryCtaLabel].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>

                  {canManage && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080B16] hover:border-[#FF9933]/70 px-3 py-1.5 text-xs font-semibold text-slate-200"
                      >
                        <FileEdit className="w-3.5 h-3.5 text-[#FF9933]" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleVisible(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#080B16] hover:border-emerald-500/70 px-3 py-1.5 text-xs font-semibold text-slate-200"
                      >
                        {item.isVisible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5 text-emerald-400" />
                            Show
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(item.sectionKey)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {confirmDeleteKey === item.sectionKey && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-rose-200">
                      Permanently delete <span className="font-mono font-bold">{item.sectionKey}</span> from the database? This cannot be undone.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(item.sectionKey)}
                        className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white px-3 py-1.5 text-xs font-bold"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(null)}
                        className="rounded-lg border border-slate-700 bg-[#080B16] text-slate-300 px-3 py-1.5 text-xs font-semibold"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
