import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Award,
  BadgeCheck,
  Bell,
  Bookmark,
  Calendar,
  Check,
  Download,
  ExternalLink,
  FolderGit2,
  Lightbulb,
  MailWarning,
  Pencil,
  Plus,
  Settings,
  Trash2,
  Trophy,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import {
  fetchMyConnections,
  fetchNotifications,
  fetchPublicMembers,
  fetchSavedProjectIds,
  fetchUserProjects,
  fetchUserRegistrations,
  markNotificationRead,
  respondConnectionRequest,
} from '../lib/firestoreService';
import {
  checkEnrollmentAvailable,
  claimEnrollmentNumber,
  deleteIdea,
  fetchBranches,
  fetchIdeaCollaborations,
  fetchUserCertificates,
  fetchUserIdeas,
  fetchUserXPTransactions,
  respondIdeaCollaboration,
} from '../lib/navarasService';
import {
  ACADEMIC_YEARS,
  DEFAULT_BRANCHES,
  GRADUATION_YEARS,
  IDEA_STATUS_META,
  SEMESTERS,
} from '../lib/constants';
import { downloadCertificatePdf } from '../lib/certificatePdf';
import { compressImageDataUrl } from '../lib/imageUtils';
import { formatTimestamp, parseCsvList } from '../lib/validation';
import { TricolorDivider } from '../components/TricolorDivider';
import { RoleBadge } from '../components/RoleBadge';
import { useAppearance } from '../contexts/AppearanceContext';
import { ProfileConsentPanel } from '../components/platform/ProfileConsentPanel';
import { MyProjectsPanel } from '../components/platform/MyProjectsPanel';
import { AchievementsPanel } from '../components/platform/AchievementsPanel';
import type {
  BranchItem,
  CertificateItem,
  ConnectionRequest,
  IdeaCollaborationRequest,
  IdeaItem,
  NotificationItem,
  PageRoute,
  ProjectItem,
  RegistrationItem,
  XPTransaction,
} from '../types';

interface StudentDashboardProps {
  allProjects: ProjectItem[];
  onNavigate: (route: PageRoute) => void;
  onSubmitProject: () => void;
  onEditProject: (project: ProjectItem) => void;
  onSelectProject: (project: ProjectItem) => void;
  onEditIdea: (idea: IdeaItem) => void;
  onOpenVerify: (certId: string) => void;
}

type DashboardTab =
  | 'overview'
  | 'platform-profile'
  | 'platform-projects'
  | 'achievements'
  | 'ideas'
  | 'certificates'
  | 'events'
  | 'projects'
  | 'saved'
  | 'community'
  | 'notifications'
  | 'settings';

export function StudentDashboard({
  allProjects,
  onNavigate,
  onSubmitProject,
  onEditProject,
  onSelectProject,
  onEditIdea,
  onOpenVerify,
}: StudentDashboardProps) {
  const { user, profile, privateInfo, isAdmin, resendVerification, refreshProfile, updateUserProfile } = useAuth();
  const { myRbac, getRoleForUid } = useAppearance();
  const { showToast } = useToast();

  const [tab, setTab] = useState<DashboardTab>('overview');
  const [registrations, setRegistrations] = useState<RegistrationItem[]>([]);
  const [myProjects, setMyProjects] = useState<ProjectItem[]>([]);
  const [myIdeas, setMyIdeas] = useState<IdeaItem[]>([]);
  const [myCertificates, setMyCertificates] = useState<CertificateItem[]>([]);
  const [xpHistory, setXpHistory] = useState<XPTransaction[]>([]);
  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [connections, setConnections] = useState<ConnectionRequest[]>([]);
  const [rankInfo, setRankInfo] = useState<{ rank: number; total: number } | null>(null);
  const [loading, setLoading] = useState(true);

  // Ideas collaboration & delete state
  const [collabsByIdea, setCollabsByIdea] = useState<Record<string, IdeaCollaborationRequest[]>>({});
  const [openCollabIdeaId, setOpenCollabIdeaId] = useState<string | null>(null);
  const [confirmDeleteIdeaId, setConfirmDeleteIdeaId] = useState<string | null>(null);
  const [downloadingCertId, setDownloadingCertId] = useState<string | null>(null);

  // Profile & registration details form state
  const [displayName, setDisplayName] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('');
  const [customBranch, setCustomBranch] = useState('');
  const [department, setDepartment] = useState('');
  const [courseName, setCourseName] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  const [currentSemester, setCurrentSemester] = useState('');
  const [graduationYear, setGraduationYear] = useState('');
  const [bio, setBio] = useState('');
  const [skills, setSkills] = useState('');
  const [interests, setInterests] = useState('');
  const [github, setGithub] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');
  const [enrollmentNumber, setEnrollmentNumber] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [regs, projs, ideas, certs, xpTx, branchList, saved, notifs, conns, members] = await Promise.all([
        fetchUserRegistrations(user.uid).catch(() => []),
        fetchUserProjects(user.uid).catch(() => []),
        fetchUserIdeas(user.uid).catch(() => []),
        fetchUserCertificates(user.uid).catch(() => []),
        fetchUserXPTransactions(user.uid).catch(() => []),
        fetchBranches(false).catch(() => []),
        fetchSavedProjectIds(user.uid).catch(() => []),
        fetchNotifications(user.uid).catch(() => []),
        fetchMyConnections(user.uid).catch(() => []),
        fetchPublicMembers().catch(() => []),
      ]);
      setRegistrations(regs);
      setMyProjects(projs);
      setMyIdeas(ideas);
      setMyCertificates(certs);
      setXpHistory(xpTx);
      setBranches(branchList);
      setSavedIds(saved);
      setNotifications(notifs);
      setConnections(conns);

      if (members.length > 0) {
        const sorted = [...members].sort((a, b) => (b.xpTotal || 0) - (a.xpTotal || 0));
        const idx = sorted.findIndex((m) => m.uid === user.uid);
        if (idx !== -1) {
          setRankInfo({ rank: idx + 1, total: sorted.length });
        } else {
          setRankInfo(null);
        }
      } else {
        setRankInfo(null);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName || '');
      setPhotoDataUrl(profile.photoDataUrl || '');
      setCollege(profile.college || '');
      const branchNames = (branches.length ? branches : DEFAULT_BRANCHES).map((b) => b.name);
      const currentBranch = profile.branch || profile.department || '';
      if (currentBranch && branchNames.includes(currentBranch)) {
        setBranch(currentBranch);
        setCustomBranch('');
      } else if (currentBranch) {
        setBranch('Other Branch');
        setCustomBranch(currentBranch);
      } else {
        setBranch('');
        setCustomBranch('');
      }
      setDepartment(profile.department || '');
      setCourseName(profile.courseName || '');
      setYearOfStudy(profile.yearOfStudy || '');
      setCurrentSemester(profile.currentSemester || '');
      setGraduationYear(profile.graduationYear || '');
      setBio(profile.bio || '');
      setSkills((profile.skills || []).join(', '));
      setInterests((profile.interests || []).join(', '));
      setGithub(profile.github || '');
      setLinkedin(profile.linkedin || '');
      setPortfolio(profile.portfolio || '');
      setIsPublic(Boolean(profile.isPublic));
    }
    if (privateInfo) {
      setPhone(privateInfo.phone || '');
      setDateOfBirth(privateInfo.dateOfBirth || '');
      setGender(privateInfo.gender || '');
      setEnrollmentNumber(privateInfo.enrollmentNumber || '');
      setNotificationsEnabled(Boolean(privateInfo.notificationsEnabled));
    }
  }, [profile, privateInfo, branches]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-[#080B16] dark:text-white mb-2">Sign in required</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Please sign in to access your personal NAVARAS Student Dashboard.
        </p>
        <button
          onClick={() => onNavigate('/auth')}
          className="rounded-lg bg-[#000080] hover:bg-[#000060] text-white px-5 py-2.5 text-sm font-semibold"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  const savedProjects = allProjects.filter((p) => savedIds.includes(p.id));
  const unreadCount = notifications.filter((n) => !n.read).length;
  const branchOptions = branches.length > 0 ? branches : DEFAULT_BRANCHES;

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageDataUrl(file, { maxWidth: 420, maxHeight: 420, maxChars: 19000 });
      setPhotoDataUrl(dataUrl);
      showToast('Profile photo ready. Save settings to apply.', 'info');
    } catch {
      showToast('Could not process that image file.', 'error');
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user.emailVerified) {
      showToast('Please verify your email before saving profile updates.', 'error');
      return;
    }
    const resolvedBranch = branch === 'Other Branch' ? customBranch.trim() || 'Other Branch' : branch.trim();
    const cleanedEnrollment = enrollmentNumber.trim();
    const prevEnrollment = (privateInfo?.enrollmentNumber || '').trim();

    setSaving(true);
    try {
      if (cleanedEnrollment && cleanedEnrollment.toUpperCase() !== prevEnrollment.toUpperCase()) {
        const available = await checkEnrollmentAvailable(cleanedEnrollment, user.uid);
        if (!available) {
          showToast('That enrollment number is already registered to another student.', 'error');
          setSaving(false);
          return;
        }
        await claimEnrollmentNumber(cleanedEnrollment, user.uid);
      }

      await updateUserProfile(
        {
          displayName: displayName.trim(),
          photoDataUrl: photoDataUrl || undefined,
          college: college.trim(),
          branch: resolvedBranch || undefined,
          department: department.trim() || resolvedBranch || undefined,
          courseName: courseName.trim() || undefined,
          yearOfStudy: yearOfStudy.trim() || undefined,
          currentSemester: currentSemester.trim() || undefined,
          graduationYear: graduationYear.trim() || undefined,
          bio,
          skills: parseCsvList(skills, 15),
          interests: parseCsvList(interests, 15),
          github,
          linkedin,
          portfolio,
          isPublic,
        },
        {
          phone: phone.trim(),
          dateOfBirth: dateOfBirth.trim() || undefined,
          gender: gender.trim() || undefined,
          enrollmentNumber: cleanedEnrollment || undefined,
          notificationsEnabled,
        }
      );
      showToast('Registration details & profile settings saved.', 'success');
    } catch {
      showToast('Could not update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleConnectionAction = async (id: string, status: 'accepted' | 'declined') => {
    try {
      await respondConnectionRequest(id, status);
      setConnections((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      showToast(`Connection request ${status}.`, 'success');
    } catch {
      showToast('Could not update request.', 'error');
    }
  };

  const handleToggleCollabs = async (ideaId: string) => {
    if (openCollabIdeaId === ideaId) {
      setOpenCollabIdeaId(null);
      return;
    }
    setOpenCollabIdeaId(ideaId);
    if (!collabsByIdea[ideaId]) {
      try {
        const list = await fetchIdeaCollaborations(ideaId);
        setCollabsByIdea((prev) => ({ ...prev, [ideaId]: list }));
      } catch {
        showToast('Could not load collaboration requests.', 'error');
      }
    }
  };

  const handleCollabDecision = async (ideaId: string, reqId: string, status: 'accepted' | 'declined') => {
    try {
      await respondIdeaCollaboration(ideaId, reqId, status);
      setCollabsByIdea((prev) => ({
        ...prev,
        [ideaId]: (prev[ideaId] || []).map((r) => (r.id === reqId ? { ...r, status } : r)),
      }));
      showToast(`Collaboration request ${status}.`, 'success');
    } catch {
      showToast('Could not update collaboration request.', 'error');
    }
  };

  const handleDeleteIdea = async (ideaId: string) => {
    try {
      await deleteIdea(ideaId);
      setMyIdeas((prev) => prev.filter((i) => i.id !== ideaId));
      setConfirmDeleteIdeaId(null);
      showToast('Idea removed.', 'success');
    } catch {
      showToast('Could not delete idea. Only draft/submitted or rejected ideas can be removed.', 'error');
    }
  };

  const handleDownloadCert = async (cert: CertificateItem) => {
    setDownloadingCertId(cert.certId);
    try {
      await downloadCertificatePdf(cert);
      showToast('Certificate PDF downloaded.', 'success');
    } catch {
      showToast('Could not generate PDF certificate.', 'error');
    } finally {
      setDownloadingCertId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
      {/* Verification Banner */}
      {!user.emailVerified && (
        <div className="rounded-xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <MailWarning className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900 dark:text-amber-200">
              <p className="font-semibold">Verify your email to unlock submissions & registrations</p>
              <p className="text-xs opacity-80">Check {user.email} for the verification link.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={async () => {
                await resendVerification();
                showToast('Verification email resent.', 'info');
              }}
              className="rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200"
            >
              Resend Email
            </button>
            <button
              onClick={async () => {
                await refreshProfile();
                showToast('Account status refreshed.', 'info');
              }}
              className="rounded-lg bg-amber-600 text-white px-3 py-1.5 text-xs font-semibold"
            >
              I’ve Verified
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] overflow-hidden">
        <TricolorDivider />
        <div className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {profile?.photoDataUrl ? (
              <img
                src={profile.photoDataUrl}
                alt={profile.displayName}
                className="h-16 w-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-[#000080] text-white flex items-center justify-center text-xl font-bold shrink-0">
                {profile?.initials || 'NV'}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <p className="text-xs font-semibold text-[#FF9933]">Student Dashboard</p>
                <RoleBadge roleKey={myRbac?.roleKey || getRoleForUid(user.uid)} compact />
                {profile?.verified && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <BadgeCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#080B16] dark:text-white truncate">
                Welcome back, {profile?.displayName || user.displayName || 'Innovator'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>{profile?.branch || profile?.department || 'Campus Member'}</span>
                {profile?.yearOfStudy && <span>· {profile.yearOfStudy}</span>}
                {profile?.memberId && (
                  <span className="font-mono text-xs text-[#000080] dark:text-[#FF9933]">
                    · ID: {profile.memberId}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              onClick={() => onNavigate('/share-idea')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF9933] hover:bg-[#e88725] text-[#080B16] px-4 py-2 text-xs font-bold transition-colors"
            >
              <Lightbulb className="w-4 h-4" /> Share Your Idea
            </button>
            <button
              onClick={() => setTab('certificates')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#138808] hover:bg-[#0f6e06] text-white px-4 py-2 text-xs font-semibold transition-colors"
            >
              <Award className="w-4 h-4" /> View My Certificates
            </button>
            <button
              onClick={onSubmitProject}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7657FF] hover:bg-[#6241F5] text-white px-4 py-2 text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" /> Submit Project
            </button>
            {isAdmin && (
              <button
                onClick={() => onNavigate('/admin')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[#080B16] dark:text-white px-4 py-2 text-xs font-semibold"
              >
                Admin Console
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0F162B] border border-slate-200 dark:border-slate-800 w-fit max-w-full overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'platform-profile', label: 'Profile & Consent' },
            { id: 'platform-projects', label: 'Project Hub' },
            { id: 'achievements', label: 'Badges & Certs' },
            { id: 'ideas', label: `My Ideas (${myIdeas.length})` },
            { id: 'certificates', label: `My Certificates (${myCertificates.length})` },
            { id: 'projects', label: `Projects (${myProjects.length})` },
            { id: 'events', label: `Events (${registrations.length})` },
            { id: 'saved', label: `Saved (${savedProjects.length})` },
            { id: 'community', label: 'Connections' },
            { id: 'notifications', label: `Alerts${unreadCount ? ` (${unreadCount})` : ''}` },
            { id: 'settings', label: 'Registration Details' },
          ] as { id: DashboardTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'bg-white dark:bg-[#000080] text-[#080B16] dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#080B16] dark:hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
        <button
          onClick={() => onNavigate('/teams')}
          className="px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#138808]/12 text-[#138808] dark:text-emerald-300 hover:bg-[#138808]/20 whitespace-nowrap"
        >
          Teams Hub →
        </button>
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Verified XP', value: profile?.xpTotal || 0, icon: Trophy, accent: 'text-[#FF9933]' },
              { label: 'My Ideas', value: myIdeas.length, icon: Lightbulb, accent: 'text-[#7657FF]' },
              { label: 'My Certificates', value: myCertificates.length, icon: Award, accent: 'text-[#138808]' },
              { label: 'Registered Events', value: registrations.length, icon: Calendar, accent: 'text-[#00D4FF]' },
              { label: 'Submitted Projects', value: myProjects.length, icon: FolderGit2, accent: 'text-indigo-500' },
            ].map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-5">
                  <Icon className={`w-4 h-4 ${k.accent} mb-3`} />
                  <p className="font-mono tabular-nums text-2xl font-bold text-[#080B16] dark:text-white">{k.value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{k.label}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2.5">
            {(
              [
                { label: 'Innovation Ideas', route: '/ideas' as PageRoute },
                { label: 'Verify Certificate', route: '/certificates' as PageRoute },
                { label: 'My Tasks', route: '/tasks' as PageRoute },
                { label: 'Skills Tracker', route: '/skills' as PageRoute },
                { label: 'Opportunities', route: '/opportunities' as PageRoute },
                { label: 'Ask Seniors', route: '/questions' as PageRoute },
                { label: 'Leaderboard', route: '/leaderboard' as PageRoute },
              ] as const
            ).map((q) => (
              <button
                key={q.route}
                onClick={() => onNavigate(q.route)}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#101629] hover:border-[#FF9933]/60 px-3.5 py-2 text-xs font-semibold text-[#080B16] dark:text-[#F8FAFC] transition-colors whitespace-nowrap"
              >
                {q.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-[#080B16] dark:text-white">My Leaderboard Position</h2>
                <Trophy className="w-4 h-4 text-[#FF9933]" />
              </div>
              {rankInfo ? (
                <div className="space-y-2">
                  <p className="font-mono tabular-nums text-3xl font-bold text-[#080B16] dark:text-white">
                    #{rankInfo.rank}
                    <span className="text-sm font-normal text-slate-500 dark:text-slate-400"> / {rankInfo.total}</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Top 5 students each period are eligible for official QR-verified NAVARAS certificates.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Keep your profile public and earn verified XP to appear on the campus leaderboard.
                </p>
              )}
              <button
                onClick={() => onNavigate('/leaderboard')}
                className="mt-4 text-xs font-semibold text-[#000080] dark:text-[#FF9933] hover:underline"
              >
                View Full Leaderboard →
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-[#080B16] dark:text-white">Registration Snapshot</h2>
                <button
                  onClick={() => setTab('settings')}
                  className="text-xs font-semibold text-[#7657FF] dark:text-[#00D4FF]"
                >
                  Edit Details
                </button>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2">
                <p>Member ID: <strong className="font-mono text-[#080B16] dark:text-white">{profile?.memberId || 'Assigned on sync'}</strong></p>
                <p>College: <strong className="text-[#080B16] dark:text-white">{profile?.college || 'Not set'}</strong></p>
                <p>Branch: <strong className="text-[#080B16] dark:text-white">{profile?.branch || profile?.department || 'Not set'}</strong></p>
                <p>Course / Sem: <strong className="text-[#080B16] dark:text-white">{profile?.courseName || '—'}{profile?.currentSemester ? ` · ${profile.currentSemester}` : ''}</strong></p>
                <p>Directory visibility: <strong className="text-[#080B16] dark:text-white">{profile?.isPublic ? 'Public' : 'Private'}</strong></p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-[#080B16] dark:text-white">Recent XP Activity</h2>
                <Bookmark className="w-4 h-4 text-[#138808]" />
              </div>
              {xpHistory.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No verified XP ledger entries yet. Participate in events, ideas, and projects to earn XP.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {xpHistory.slice(0, 4).map((tx) => (
                    <li key={tx.id} className="flex items-start justify-between gap-3">
                      <span className="text-slate-600 dark:text-slate-300 line-clamp-1">{tx.reason}</span>
                      <span className={`font-mono font-bold shrink-0 ${tx.amount >= 0 ? 'text-[#138808] dark:text-emerald-400' : 'text-rose-500'}`}>
                        {tx.amount >= 0 ? `+${tx.amount}` : tx.amount} XP
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* My Ideas */}
      {tab === 'ideas' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#080B16] dark:text-white">My Submitted Ideas</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Track moderation status, respond to collaboration pitches, or revise ideas marked for update.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => onNavigate('/ideas')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#080B16] dark:text-white"
              >
                Explore Public Ideas
              </button>
              <button
                onClick={() => onNavigate('/share-idea')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF9933] hover:bg-[#e88725] text-[#080B16] px-3.5 py-2 text-xs font-bold"
              >
                <Lightbulb className="w-3.5 h-3.5" /> Share New Idea
              </button>
            </div>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-8 text-sm text-slate-500">
              Loading your ideas...
            </div>
          ) : myIdeas.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-10 text-center">
              <Lightbulb className="w-8 h-8 text-[#FF9933] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#080B16] dark:text-white mb-1">No ideas submitted yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Have a solution for campus, agriculture, health, sustainability, or tech? Pitch it to NAVARAS.
              </p>
              <button
                onClick={() => onNavigate('/share-idea')}
                className="rounded-lg bg-[#FF9933] text-[#080B16] px-4 py-2 text-xs font-bold"
              >
                Share Your First Idea
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {myIdeas.map((idea) => {
                const meta = IDEA_STATUS_META[idea.status] || IDEA_STATUS_META.submitted;
                const canEdit = idea.status === 'submitted' || idea.status === 'rejected';
                const collabs = collabsByIdea[idea.id] || [];
                const isOpenCollab = openCollabIdeaId === idea.id;

                return (
                  <div
                    key={idea.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`px-2 py-0.5 rounded-md font-semibold ${meta.className}`}>
                            {meta.label}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">{idea.category}</span>
                          {idea.featured && (
                            <span className="text-[#FF9933] font-semibold">· Featured</span>
                          )}
                          {idea.mostInnovative && (
                            <span className="text-[#138808] dark:text-emerald-400 font-semibold">· Most Innovative</span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-[#080B16] dark:text-white">{idea.title}</h3>
                        <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{idea.problemStatement}</p>
                        {idea.adminFeedback && (
                          <div className="mt-2 rounded-lg border border-amber-300/60 dark:border-amber-500/30 bg-amber-50/70 dark:bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                            <span className="font-semibold">Admin Feedback:</span> {idea.adminFeedback}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          onClick={() => handleToggleCollabs(idea.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#080B16] dark:text-white"
                        >
                          <Users className="w-3.5 h-3.5" /> Requests ({idea.collaborationsCount || 0})
                        </button>
                        {canEdit && (
                          <button
                            onClick={() => onEditIdea(idea)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#000080]/30 dark:border-[#FF9933]/40 text-[#000080] dark:text-[#FF9933] px-3 py-1.5 text-xs font-semibold"
                          >
                            <Pencil className="w-3.5 h-3.5" /> {idea.status === 'rejected' ? 'Revise & Resubmit' : 'Edit'}
                          </button>
                        )}
                        {canEdit && (
                          confirmDeleteIdeaId === idea.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => handleDeleteIdea(idea.id)}
                                className="rounded-lg bg-rose-600 text-white px-2.5 py-1.5 text-xs font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                onClick={() => setConfirmDeleteIdeaId(null)}
                                className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteIdeaId(idea.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 px-2.5 py-1.5 text-xs font-semibold"
                              aria-label="Delete idea"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {isOpenCollab && (
                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                        <p className="text-xs font-semibold text-[#080B16] dark:text-white">Collaboration Requests</p>
                        {collabs.length === 0 ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">No collaboration requests yet.</p>
                        ) : (
                          collabs.map((req) => (
                            <div
                              key={req.id}
                              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#080B16] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="text-xs space-y-1">
                                <p className="font-semibold text-[#080B16] dark:text-white">
                                  {req.userName}
                                  {req.userBranch ? ` · ${req.userBranch}` : ''}
                                  {req.userYear ? ` · ${req.userYear}` : ''}
                                </p>
                                <p className="text-slate-600 dark:text-slate-300">{req.message}</p>
                                {req.skillsOffered && (
                                  <p className="text-slate-500 dark:text-slate-400">Skills: {req.skillsOffered}</p>
                                )}
                              </div>
                              {req.status === 'pending' ? (
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    onClick={() => handleCollabDecision(idea.id, req.id, 'accepted')}
                                    className="rounded-lg bg-[#138808] text-white px-3 py-1.5 text-xs font-semibold"
                                  >
                                    Accept
                                  </button>
                                  <button
                                    onClick={() => handleCollabDecision(idea.id, req.id, 'declined')}
                                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300"
                                  >
                                    Decline
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs font-semibold capitalize text-slate-500 dark:text-slate-400 shrink-0">
                                  {req.status}
                                </span>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* My Certificates */}
      {tab === 'certificates' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#080B16] dark:text-white">My Earned Certificates</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Download high-resolution PDF certificates with embedded QR verification links.
              </p>
            </div>
            <button
              onClick={() => onNavigate('/certificates')}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#080B16] dark:text-white"
            >
              Verify Any Certificate ID
            </button>
          </div>

          {myCertificates.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-10 text-center">
              <Award className="w-8 h-8 text-[#138808] mx-auto mb-3" />
              <p className="text-sm font-semibold text-[#080B16] dark:text-white mb-1">No certificates issued yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4 max-w-md mx-auto">
                Top 5 leaderboard achievers across Monthly, Semester, Annual, and Overall periods receive official NAVARAS certificates issued by administrators.
              </p>
              <button
                onClick={() => onNavigate('/leaderboard')}
                className="rounded-lg bg-[#000080] text-white px-4 py-2 text-xs font-semibold"
              >
                Check Leaderboard Rankings
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myCertificates.map((cert) => (
                <div
                  key={cert.certId}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] overflow-hidden"
                >
                  <TricolorDivider />
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#FF9933]">{cert.periodLabel}</p>
                        <h3 className="text-base font-bold text-[#080B16] dark:text-white">{cert.rankTitle}</h3>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">{cert.certId}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase ${
                          cert.status === 'issued'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                        }`}
                      >
                        {cert.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Points: <strong className="font-mono">{cert.points} XP</strong> · Issued {cert.issuedDateLabel}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        onClick={() => handleDownloadCert(cert)}
                        disabled={downloadingCertId === cert.certId}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#000080] hover:bg-[#000060] text-white px-3.5 py-2 text-xs font-semibold disabled:opacity-60"
                      >
                        <Download className="w-3.5 h-3.5" />
                        {downloadingCertId === cert.certId ? 'Generating...' : 'Download PDF'}
                      </button>
                      <button
                        onClick={() => onOpenVerify(cert.certId)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#080B16] dark:text-white"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Verify Link
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Events */}
      {tab === 'events' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] overflow-hidden">
          {loading ? (
            <p className="p-6 text-sm text-slate-500">Loading registrations...</p>
          ) : registrations.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#080B16] dark:text-white mb-1">No registered events yet</p>
              <button onClick={() => onNavigate('/events')} className="mt-3 rounded-lg bg-[#7657FF] text-white px-4 py-2 text-xs font-semibold">
                Explore Events
              </button>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3 font-medium">Event</th>
                  <th className="px-6 py-3 font-medium">Status</th>
                  <th className="px-6 py-3 font-medium">Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {registrations.map((r) => (
                  <tr key={r.id}>
                    <td className="px-6 py-3.5 font-medium text-[#080B16] dark:text-white">{r.eventTitle}</td>
                    <td className="px-6 py-3.5 capitalize text-emerald-600 dark:text-emerald-400">{r.status}</td>
                    <td className="px-6 py-3.5 text-slate-500 dark:text-slate-400">{formatTimestamp(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Projects */}
      {tab === 'projects' && (
        <div className="space-y-4">
          {myProjects.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-10 text-center">
              <p className="text-sm font-semibold text-[#080B16] dark:text-white mb-1">You haven’t submitted a project yet</p>
              <button onClick={onSubmitProject} className="mt-3 rounded-lg bg-[#7657FF] text-white px-4 py-2 text-xs font-semibold">
                Submit Your First Project
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myProjects.map((p) => (
                <div key={p.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                      {p.category} · <span className={`capitalize font-medium ${p.status === 'approved' ? 'text-emerald-600 dark:text-emerald-400' : p.status === 'rejected' ? 'text-rose-600' : 'text-amber-600 dark:text-amber-400'}`}>{p.status}</span>
                    </p>
                    <h3 className="text-base font-semibold text-[#080B16] dark:text-white truncate">{p.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{p.shortDescription}</p>
                  </div>
                  <button
                    onClick={() => onEditProject(p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#080B16] dark:text-white shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved */}
      {tab === 'saved' && (
        <div>
          {savedProjects.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-10 text-center">
              <p className="text-sm font-semibold text-[#080B16] dark:text-white mb-1">No saved projects yet</p>
              <button onClick={() => onNavigate('/projects')} className="mt-3 rounded-lg bg-[#7657FF] text-white px-4 py-2 text-xs font-semibold">
                Explore Showcase
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedProjects.map((p) => (
                <button
                  key={p.id}
                  onClick={() => onSelectProject(p)}
                  className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-5 hover:border-[#7657FF]/50"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{p.category}</p>
                  <h3 className="text-base font-semibold text-[#080B16] dark:text-white mb-1">{p.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{p.shortDescription}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Connections */}
      {tab === 'community' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#080B16] dark:text-white flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[#7657FF]" /> Connection Requests
          </h2>
          {connections.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No connection requests yet. Visit Community to connect with peers.</p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {connections.map((c) => {
                const incomingReq = c.toUid === user.uid;
                return (
                  <div key={c.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#080B16] dark:text-white">
                        {incomingReq ? `${c.fromName} wants to connect` : `Request sent to ${c.toName}`}
                      </p>
                      {c.message && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.message}</p>}
                    </div>
                    {incomingReq && c.status === 'pending' ? (
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleConnectionAction(c.id, 'accepted')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs font-semibold">
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button onClick={() => handleConnectionAction(c.id, 'declined')} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <X className="w-3.5 h-3.5" /> Decline
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs capitalize text-slate-500 dark:text-slate-400">{c.status}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Notifications */}
      {tab === 'notifications' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] divide-y divide-slate-200 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">You’re all caught up.</p>
          ) : (
            notifications.map((n) => (
              <div key={n.id} className="p-5 flex items-start justify-between gap-4">
                <div>
                  <p className={`text-sm font-semibold ${n.read ? 'text-slate-600 dark:text-slate-400' : 'text-[#080B16] dark:text-white'}`}>
                    {n.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{n.message}</p>
                </div>
                {!n.read && (
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    className="text-xs font-semibold text-[#7657FF] dark:text-[#00D4FF] whitespace-nowrap"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* Registration Details & Profile Settings */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveProfile} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F162B] p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#FF9933]" />
              <h2 className="text-base font-semibold text-[#080B16] dark:text-white">My Registration Details & Profile</h2>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Member ID: <strong className="text-[#000080] dark:text-[#FF9933]">{profile?.memberId || 'Pending'}</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {photoDataUrl ? (
              <img src={photoDataUrl} alt="Profile preview" className="h-16 w-16 rounded-2xl object-cover border border-slate-200 dark:border-slate-700" />
            ) : (
              <div className="h-16 w-16 rounded-2xl bg-[#000080] text-white flex items-center justify-center text-lg font-bold">
                {profile?.initials || 'NV'}
              </div>
            )}
            <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#080B16] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800/60">
              <Upload className="w-3.5 h-3.5" /> Update Profile Photo
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
              <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">College / University</label>
              <input value={college} onChange={(e) => setCollege(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Enrollment Number (Private)</label>
              <input value={enrollmentNumber} onChange={(e) => setEnrollmentNumber(e.target.value)} placeholder="e.g. EN2025CSE042" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm font-mono text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Branch</label>
              <select value={branch} onChange={(e) => setBranch(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white">
                <option value="">Select branch</option>
                {branchOptions.map((b) => (
                  <option key={b.id} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>
            {branch === 'Other Branch' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Specify Branch</label>
                <input value={customBranch} onChange={(e) => setCustomBranch(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Course Name</label>
              <input value={courseName} onChange={(e) => setCourseName(e.target.value)} placeholder="B.Tech / M.Tech / B.Sc / BBA" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Academic Year</label>
              <select value={yearOfStudy} onChange={(e) => setYearOfStudy(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white">
                <option value="">Select year</option>
                {ACADEMIC_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Current Semester</label>
              <select value={currentSemester} onChange={(e) => setCurrentSemester(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white">
                <option value="">Select semester</option>
                {SEMESTERS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Graduation Year</label>
              <select value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white">
                <option value="">Select year</option>
                {GRADUATION_YEARS.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Private Mobile Number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Date of Birth (Private, optional)</label>
              <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Gender (Private, optional)</label>
              <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white">
                <option value="">Prefer not to say</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Short Bio</label>
              <textarea rows={3} maxLength={600} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Skills (comma separated)</label>
              <input value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="React, Python, CAD" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Interests (comma separated)</label>
              <input value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="AI, Robotics, Design" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Department Label</label>
              <input value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="Optional display label" className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">GitHub URL</label>
              <input value={github} onChange={(e) => setGithub(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">LinkedIn URL</label>
              <input value={linkedin} onChange={(e) => setLinkedin(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Portfolio URL</label>
              <input value={portfolio} onChange={(e) => setPortfolio(e.target.value)} className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B16] px-3.5 py-2 text-sm text-[#080B16] dark:text-white" />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800 text-sm">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="h-4 w-4 rounded accent-[#000080]" />
              <span className="text-slate-700 dark:text-slate-200">Show my profile in the public NAVARAS Member Directory</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" checked={notificationsEnabled} onChange={(e) => setNotificationsEnabled(e.target.checked)} className="h-4 w-4 rounded accent-[#000080]" />
              <span className="text-slate-700 dark:text-slate-200">Enable event, idea, and certificate notifications</span>
            </label>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#000080] hover:bg-[#000060] text-white px-6 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Registration Details'}
            </button>
          </div>
        </form>
      )}

      {tab === 'platform-profile' && <ProfileConsentPanel />}
      {tab === 'platform-projects' && <MyProjectsPanel />}
      {tab === 'achievements' && <AchievementsPanel onOpenVerify={onOpenVerify} />}
    </div>
  );
}
