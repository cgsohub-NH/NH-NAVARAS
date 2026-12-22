import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Github, Globe, Linkedin, Trophy, UserX } from 'lucide-react';
import { getAvatarGradient, getInitials, safeUrl } from '../lib/constants';
import { RoleBadge } from '../components/RoleBadge';
import { useAppearance } from '../contexts/AppearanceContext';
import {
  fetchPublicProfileById,
  fetchUserApprovedProjectsByOwner,
} from '../lib/campusModulesService';
import type { ProjectItem, UserProfile } from '../types';

interface PublicProfilePageProps {
  uid: string;
  onBack: () => void;
  onSelectProject: (project: ProjectItem) => void;
}

export function PublicProfilePage({ uid, onBack, onSelectProject }: PublicProfilePageProps) {
  const { getRoleForUid } = useAppearance();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const [p, projs] = await Promise.all([
          fetchPublicProfileById(uid),
          fetchUserApprovedProjectsByOwner(uid),
        ]);
        if (active) {
          setProfile(p);
          setProjects(projs);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [uid]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <div className="h-48 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-[#101629]/60" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <UserX className="w-10 h-10 mx-auto text-slate-400 mb-3" />
        <h1 className="text-2xl font-bold text-[#080B16] dark:text-white mb-2">
          Profile unavailable
        </h1>
        <p className="text-sm text-slate-500 dark:text-[#94A3B8] mb-6">
          This member profile may be private or no longer exists.
        </p>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] text-white px-5 py-2.5 text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
      </div>
    );
  }

  const githubUrl = safeUrl(profile.github);
  const linkedinUrl = safeUrl(profile.linkedin);
  const portfolioUrl = safeUrl(profile.portfolio);
  const xp = (profile.xpTotal || 0) + projects.length * 50;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-[#94A3B8] hover:text-[#080B16] dark:hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Profile Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101629] p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-6">
          <div
            className={`h-20 w-20 rounded-2xl bg-gradient-to-br ${getAvatarGradient(
              profile.avatarColor
            )} flex items-center justify-center text-2xl font-bold text-white shrink-0`}
          >
            {profile.initials || getInitials(profile.displayName)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#080B16] dark:text-[#F8FAFC]">
                {profile.displayName}
              </h1>
              <RoleBadge roleKey={getRoleForUid(profile.uid)} />
            </div>
            <p className="text-sm text-slate-600 dark:text-[#94A3B8] mt-1">
              {[profile.department, profile.yearOfStudy, profile.college]
                .filter(Boolean)
                .join(' · ') || 'NAVARAS Community Member'}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium">
              <span className="inline-flex items-center gap-1.5 text-[#8B5CF6] dark:text-[#06B6D4] font-mono tabular-nums">
                <Trophy className="w-3.5 h-3.5" /> {xp} XP
              </span>
              <span className="text-slate-500 dark:text-[#94A3B8] font-mono tabular-nums">
                {projects.length} projects
              </span>
              <span className="text-slate-500 dark:text-[#94A3B8] font-mono tabular-nums">
                {profile.answersCount || 0} answers
              </span>
              <span className="text-slate-500 dark:text-[#94A3B8] font-mono tabular-nums">
                {profile.completedTasksCount || 0} tasks done
              </span>
            </div>
          </div>
        </div>

        {profile.bio && (
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            {profile.bio}
          </p>
        )}

        {(githubUrl || linkedinUrl || portfolioUrl) && (
          <div className="flex flex-wrap items-center gap-4 pt-2">
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#8B5CF6]"
              >
                <Github className="w-4 h-4" /> GitHub
              </a>
            )}
            {linkedinUrl && (
              <a
                href={linkedinUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#06B6D4]"
              >
                <Linkedin className="w-4 h-4" /> LinkedIn
              </a>
            )}
            {portfolioUrl && (
              <a
                href={portfolioUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-[#EC4899]"
              >
                <Globe className="w-4 h-4" /> Portfolio
              </a>
            )}
          </div>
        )}

        {profile.skills && profile.skills.length > 0 && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h2 className="text-xs font-semibold text-slate-500 dark:text-[#94A3B8] mb-2">Skills</h2>
            <p className="text-sm text-[#080B16] dark:text-slate-200">
              {profile.skills.join(' · ')}
            </p>
          </div>
        )}
      </div>

      {/* Published Projects */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-[#080B16] dark:text-[#F8FAFC]">
          Published Projects ({projects.length})
        </h2>
        {projects.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101629] p-8 text-sm text-slate-500 dark:text-[#94A3B8]">
            No approved showcase projects published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {projects.map((p) => (
              <article
                key={p.id}
                onClick={() => onSelectProject(p)}
                className="cursor-pointer rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101629] p-5 hover:border-[#8B5CF6]/45 transition-colors"
              >
                <p className="text-xs text-[#8B5CF6] dark:text-[#06B6D4] mb-1">{p.category}</p>
                <h3 className="text-base font-semibold text-[#080B16] dark:text-white mb-1.5">
                  {p.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-[#94A3B8] line-clamp-2">
                  {p.shortDescription}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8B5CF6] dark:text-[#06B6D4]">
                  View details <ExternalLink className="w-3 h-3" />
                </span>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
