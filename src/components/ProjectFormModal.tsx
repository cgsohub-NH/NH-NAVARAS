import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import { PROJECT_CATEGORIES } from '../lib/constants';
import { compressImageDataUrl } from '../lib/imageUtils';
import { MAX_PROJECT_IMAGE_URL_LEN, parseCsvList, sanitizeProjectImageUrl } from '../lib/validation';
import type { ProjectItem } from '../types';

interface ProjectFormModalProps {
  initial?: ProjectItem | null;
  defaultLeaderName: string;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    shortDescription: string;
    problemStatement: string;
    proposedSolution: string;
    technologies: string[];
    category: string;
    teamMembers: string[];
    leaderName: string;
    githubUrl: string;
    demoUrl: string;
    thumbnailKey: string;
    imageUrl: string;
  }) => Promise<void>;
}

export function ProjectFormModal({ initial, defaultLeaderName, onClose, onSave }: ProjectFormModalProps) {
  const [title, setTitle] = useState(initial?.title || '');
  const [shortDescription, setShortDescription] = useState(initial?.shortDescription || '');
  const [problemStatement, setProblemStatement] = useState(initial?.problemStatement || '');
  const [proposedSolution, setProposedSolution] = useState(initial?.proposedSolution || '');
  const [category, setCategory] = useState(initial?.category || PROJECT_CATEGORIES[0]);
  const [technologies, setTechnologies] = useState((initial?.technologies || []).join(', '));
  const [teamMembers, setTeamMembers] = useState((initial?.teamMembers || []).join(', '));
  const [leaderName, setLeaderName] = useState(initial?.leaderName || defaultLeaderName);
  const [githubUrl, setGithubUrl] = useState(initial?.githubUrl || '');
  const [demoUrl, setDemoUrl] = useState(initial?.demoUrl || '');
  const [imageUrl, setImageUrl] = useState(initial?.imageUrl || '');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleImageFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploadingImage(true);
    try {
      const compressed = await compressImageDataUrl(file, {
        maxWidth: 800,
        maxHeight: 600,
        maxChars: MAX_PROJECT_IMAGE_URL_LEN - 500,
      });
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process uploaded image.');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2) {
      setError('Project title must be at least 2 characters.');
      return;
    }
    if (shortDescription.trim().length < 10) {
      setError('Please enter a short summary of at least 10 characters.');
      return;
    }
    if (!leaderName.trim()) {
      setError('Student / project leader name is required.');
      return;
    }

    let safeImg = '';
    try {
      safeImg = sanitizeProjectImageUrl(imageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid project image.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        problemStatement: problemStatement.trim(),
        proposedSolution: proposedSolution.trim(),
        technologies: parseCsvList(technologies, 12),
        category,
        teamMembers: parseCsvList(teamMembers, 12),
        leaderName: leaderName.trim(),
        githubUrl: githubUrl.trim(),
        demoUrl: demoUrl.trim(),
        thumbnailKey: '',
        imageUrl: safeImg,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save project. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 navaras-glass overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="my-8 max-w-2xl w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-[#0B1020] dark:text-white">
              {initial ? 'Edit Project' : 'Submit Innovation Project'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {initial ? 'Updates will be saved immediately.' : 'New student submissions enter admin review before public listing.'}
            </p>
          </div>
          <button onClick={onClose} className="btn-icon h-9 w-9" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="rounded-lg border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 px-4 py-2.5 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Project Title *</label>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Campus Energy Telemetry Dashboard"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              >
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Student / Project Leader *</label>
              <input
                type="text"
                required
                maxLength={100}
                value={leaderName}
                onChange={(e) => setLeaderName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Cover Image (Optional — upload or paste verified HTTPS URL)
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="url"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder={imageUrl.startsWith('data:') ? 'Uploaded image attached (click Remove to replace)' : 'https://... (leave blank for clean placeholder)'}
                  disabled={imageUrl.startsWith('data:')}
                  className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1020] px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#FF9933] transition-colors shrink-0">
                  <ImagePlus className="w-4 h-4 text-[#FF9933]" />
                  <span>{uploadingImage ? 'Processing...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageFile}
                    disabled={uploadingImage}
                    className="sr-only"
                  />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-300 dark:border-rose-500/40 px-3 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
              {imageUrl && (
                <div className="mt-2 h-32 w-48 overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-[#0B1020]">
                  <img
                    src={imageUrl}
                    alt="Project cover preview"
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Short Summary *</label>
              <textarea
                required
                rows={2}
                maxLength={360}
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Summarize what you built and who it helps (max 360 characters)."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Problem Statement</label>
              <textarea
                rows={3}
                maxLength={2000}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What challenge does this project address?"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Proposed Solution</label>
              <textarea
                rows={3}
                maxLength={2500}
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
                placeholder="Explain your architecture, hardware, or product approach."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Team Members (comma separated)</label>
              <input
                type="text"
                value={teamMembers}
                onChange={(e) => setTeamMembers(e.target.value)}
                placeholder="Team member names"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Technologies Used (comma separated)</label>
              <input
                type="text"
                value={technologies}
                onChange={(e) => setTechnologies(e.target.value)}
                placeholder="React, TypeScript, Python, ESP32"
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">GitHub Link</label>
              <input
                type="text"
                maxLength={300}
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">Live Demo Link</label>
              <input
                type="text"
                maxLength={300}
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#0B1020] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary px-5 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingImage}
              className="btn-primary px-6 py-2 text-sm"
            >
              {submitting ? 'Saving...' : initial ? 'Save Changes' : 'Submit Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
