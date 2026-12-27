import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Linkedin,
  Lock,
  Megaphone,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useAppearance } from '../contexts/AppearanceContext';
import { useToast } from '../contexts/ToastContext';
import { RoleBadge } from '../components/RoleBadge';
import { safeUrl } from '../lib/constants';
import {
  addDiscussionReply,
  createDiscussion,
  createHiringRoleRequest,
  deleteHiringRoleRequest,
  fetchAnnouncements,
  fetchApprovedHiringRoles,
  fetchCommunityGroups,
  fetchDiscussionReplies,
  fetchDiscussions,
  fetchHiringRoleRequestsForUser,
  fetchPublicMembers,
  sendConnectionRequest,
  updateHiringRoleRequestByOwner,
} from '../lib/firestoreService';
import { formatTimestamp } from '../lib/validation';
import type {
  Announcement,
  CommunityGroup,
  DiscussionPost,
  DiscussionReply,
  HiringRoleRequest,
  HiringRoleStatus,
  HiringRoleType,
  OpportunityMode,
  PageRoute,
  UserProfile,
} from '../types';

interface CommunityPageProps {
  onRequireAuth: () => void;
  onNavigate?: (route: PageRoute, query?: string) => void;
}

const ROLE_TYPE_LABELS: Record<HiringRoleType, string> = {
  internship: 'Internship',
  live_project: 'Live Paid Project',
  paid_task: 'Paid Task',
  fellowship: 'Fellowship',
  full_time: 'Full-Time Role',
};

const PAYOUT_LABELS: Record<HiringRoleRequest['payoutStatus'], string> = {
  unverified: 'Review Pending',
  approved_budget: 'Approved Budget',
  milestone_based: 'Milestone-Based',
  completed: 'Completed',
};

const STATUS_BADGE: Record<HiringRoleStatus, string> = {
  pending: 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  approved: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
  rejected: 'border-rose-500/35 bg-rose-500/15 text-rose-300',
};

const darkInput =
  'w-full rounded-lg border border-slate-700 bg-[#080B16] px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none';

export function CommunityPage({ onRequireAuth, onNavigate }: CommunityPageProps) {
  const { user, profile } = useAuth();
  const { getRoleForUid } = useAppearance();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'hiring' | 'members' | 'discussions' | 'announcements' | 'groups'>('hiring');
  const [loading, setLoading] = useState(false);

  const [approvedRoles, setApprovedRoles] = useState<HiringRoleRequest[]>([]);
  const [myRoleRequests, setMyRoleRequests] = useState<HiringRoleRequest[]>([]);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [discussions, setDiscussions] = useState<DiscussionPost[]>([]);
  const [groups, setGroups] = useState<CommunityGroup[]>([]);

  const [search, setSearch] = useState('');

  // Discussion modal state
  const [newPostOpen, setNewPostOpen] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postTopic, setPostTopic] = useState('Collaboration');
  const [postBody, setPostBody] = useState('');
  const [posting, setPosting] = useState(false);

  const [activePost, setActivePost] = useState<DiscussionPost | null>(null);
  const [replies, setReplies] = useState<DiscussionReply[]>([]);
  const [replyText, setReplyText] = useState('');

  // Connection modal
  const [connectTarget, setConnectTarget] = useState<UserProfile | null>(null);
  const [connectMsg, setConnectMsg] = useState('');
  const [sendingConn, setSendingConn] = useState(false);

  // Partner Hiring Role Request modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [organization, setOrganization] = useState('');
  const [title, setTitle] = useState('');
  const [roleType, setRoleType] = useState<HiringRoleType>('internship');
  const [workMode, setWorkMode] = useState<OpportunityMode>('Remote');
  const [roleDesc, setRoleDesc] = useState('');
  const [roleSkills, setRoleSkills] = useState('');
  const [compLabel, setCompLabel] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [submittingRole, setSubmittingRole] = useState(false);
  const [confirmDeleteRoleId, setConfirmDeleteRoleId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!user) {
      setApprovedRoles([]);
      setMyRoleRequests([]);
      setMembers([]);
      setAnnouncements([]);
      setDiscussions([]);
      setGroups([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [rolesRes, myReqRes, memRes, annRes, discRes, grpRes] = await Promise.all([
        fetchApprovedHiringRoles().catch(() => []),
        fetchHiringRoleRequestsForUser(user.uid).catch(() => []),
        fetchPublicMembers().catch(() => []),
        fetchAnnouncements().catch(() => ({ items: [], isSample: false })),
        fetchDiscussions().catch(() => ({ items: [], isSample: false })),
        fetchCommunityGroups(false).catch(() => []),
      ]);
      setApprovedRoles(rolesRes);
      setMyRoleRequests(myReqRes);
      setMembers(memRes);
      setAnnouncements(annRes.items);
      setDiscussions(discRes.items);
      setGroups(grpRes);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      `${m.displayName} ${m.department || ''} ${(m.skills || []).join(' ')} ${(m.interests || []).join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [members, search]);

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return approvedRoles;
    return approvedRoles.filter((r) =>
      `${r.organization} ${r.title} ${r.workMode} ${(r.skills || []).join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [approvedRoles, search]);

  const resetRoleForm = () => {
    setEditingRoleId(null);
    setOrganization('');
    setTitle('');
    setRoleType('internship');
    setWorkMode('Remote');
    setRoleDesc('');
    setRoleSkills('');
    setCompLabel('');
    setApplyUrl('');
    setRoleModalOpen(false);
  };

  const openEditMyRole = (r: HiringRoleRequest) => {
    setEditingRoleId(r.id);
    setOrganization(r.organization);
    setTitle(r.title);
    setRoleType(r.roleType);
    setWorkMode(r.workMode);
    setRoleDesc(r.description);
    setRoleSkills((r.skills || []).join(', '));
    setCompLabel(r.compensationLabel || '');
    setApplyUrl(r.applyUrl || '');
    setRoleModalOpen(true);
  };

  const handleSubmitRoleRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!user.emailVerified) {
      showToast('Please verify your email address before submitting a hiring role request.', 'error');
      return;
    }
    setSubmittingRole(true);
    const parsedSkills = roleSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    try {
      if (editingRoleId) {
        await updateHiringRoleRequestByOwner(editingRoleId, {
          organization,
          title,
          roleType,
          workMode,
          description: roleDesc,
          skills: parsedSkills,
          compensationLabel: compLabel,
          applyUrl,
        });
        showToast('Role request updated and resubmitted for Admin review.', 'success');
      } else {
        await createHiringRoleRequest(
          {
            organization,
            title,
            roleType,
            workMode,
            description: roleDesc,
            skills: parsedSkills,
            compensationLabel: compLabel,
            applyUrl,
          },
          {
            uid: user.uid,
            name: profile?.displayName || user.displayName || 'Hiring Partner',
          }
        );
        showToast('Role request submitted! It will remain pending until Admin approval.', 'success');
      }
      resetRoleForm();
      await loadAll();
    } catch {
      showToast('Could not submit role request. Check your fields and try again.', 'error');
    } finally {
      setSubmittingRole(false);
    }
  };

  const handleDeleteMyRole = async (id: string) => {
    try {
      await deleteHiringRoleRequest(id);
      setConfirmDeleteRoleId(null);
      showToast('Role request removed.', 'info');
      await loadAll();
    } catch {
      showToast('Only pending or rejected requests can be removed.', 'error');
    }
  };

  const handleOpenPost = async (post: DiscussionPost) => {
    setActivePost(post);
    const list = await fetchDiscussionReplies(post.id);
    setReplies(list);
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!user.emailVerified) {
      showToast('Please verify your email address before starting discussions.', 'error');
      return;
    }
    setPosting(true);
    try {
      await createDiscussion({
        title: postTitle,
        body: postBody,
        topic: postTopic,
        authorId: user.uid,
        authorName: profile?.displayName || user.displayName || 'Member',
        authorDepartment: profile?.department || 'Student',
      });
      setPostTitle('');
      setPostBody('');
      setNewPostOpen(false);
      await loadAll();
      showToast('Discussion posted to the community.', 'success');
    } catch {
      showToast('Could not create discussion.', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!activePost || !replyText.trim()) return;
    if (!user.emailVerified) {
      showToast('Please verify your email address before replying.', 'error');
      return;
    }
    try {
      await addDiscussionReply(
        activePost.id,
        user.uid,
        profile?.displayName || user.displayName || 'Member',
        replyText.trim()
      );
      setReplyText('');
      setReplies(await fetchDiscussionReplies(activePost.id));
      await loadAll();
      showToast('Reply posted.', 'success');
    } catch {
      showToast('Could not post reply.', 'error');
    }
  };

  const handleSendConnection = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !connectTarget) return;
    if (!user.emailVerified) {
      showToast('Please verify your email address first.', 'error');
      return;
    }
    setSendingConn(true);
    try {
      await sendConnectionRequest(
        user.uid,
        profile?.displayName || user.displayName || 'Member',
        connectTarget.uid,
        connectTarget.displayName,
        connectMsg.trim()
      );
      setConnectTarget(null);
      setConnectMsg('');
      showToast(`Connection request sent to ${connectTarget.displayName}.`, 'success');
    } catch {
      showToast('Could not send connection request.', 'error');
    } finally {
      setSendingConn(false);
    }
  };

  return (
    <div className="relative z-10 min-h-[75vh] bg-[#080B16]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 space-y-10">
        {/* Header Card */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 rounded-3xl border border-slate-800 bg-[#0C1224] p-6 sm:p-10 shadow-xl">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#FF9933] mb-2">
              Community
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-3">
              Students &amp; Hiring Partners Network
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Collaborate with verified NAVARAS innovators, explore Admin-approved hiring roles and live paid work, join active interest groups, and earn merit-based recognition under the CGSO-HUB campaign.
            </p>
          </div>

          {user && tab === 'hiring' && (
            <button
              onClick={() => {
                resetRoleForm();
                setRoleModalOpen(true);
              }}
              className="btn-primary px-5 py-2.5 text-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              Submit Role Request
            </button>
          )}

          {user && tab === 'discussions' && (
            <button
              onClick={() => setNewPostOpen(true)}
              className="btn-primary px-5 py-2.5 text-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              New Discussion
            </button>
          )}
        </div>

        {/* Auth Gate */}
        {!user ? (
          <div className="rounded-3xl border border-slate-800 bg-[#0C1224] p-10 sm:p-14 text-center space-y-5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF9933]/15 text-[#FF9933]">
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Sign in to enter the NAVARAS Community</h2>
              <p className="text-sm text-slate-400 max-w-xl mx-auto leading-relaxed">
                Member directories, Admin-approved hiring partner roles, live paid project placements, interest groups, and discussions are available exclusively to signed-in students and verified partners.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                onClick={() => (onNavigate ? onNavigate('/auth', 'mode=login') : onRequireAuth())}
                className="btn-primary px-6 py-2.5 text-sm"
              >
                Sign In
              </button>
              <button
                onClick={() => (onNavigate ? onNavigate('/auth', 'mode=signup') : onRequireAuth())}
                className="btn-secondary px-6 py-2.5 text-sm"
              >
                Create Account
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'hiring', label: `Hiring Roles (${approvedRoles.length})`, icon: Briefcase },
                  { id: 'members', label: `Members (${members.length})`, icon: Users },
                  { id: 'discussions', label: `Discussions (${discussions.length})`, icon: MessageSquare },
                  { id: 'announcements', label: `Announcements (${announcements.length})`, icon: Megaphone },
                  { id: 'groups', label: `Interest Groups (${groups.length})`, icon: Users },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => setTab(item.id as typeof tab)}
                      data-active={tab === item.id ? 'true' : 'false'}
                      className="btn-chip px-3.5 py-1.5 text-xs whitespace-nowrap"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {(tab === 'members' || tab === 'hiring') && (
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={tab === 'hiring' ? 'Search org, role, skill...' : 'Search name, skill, dept...'}
                    className="w-full rounded-lg border border-slate-700 bg-[#0C1224] pl-9 pr-3.5 py-2 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                  />
                </div>
              )}
            </div>

            {loading ? (
              <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-12 text-center text-sm text-slate-400">
                Loading community directory...
              </div>
            ) : (
              <>
                {tab === 'hiring' && (
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-bold text-white flex items-center gap-2">
                          <ShieldCheck className="w-5 h-5 text-emerald-400" />
                          Admin-Approved Hiring Roles
                        </h2>
                        {onNavigate && (
                          <button
                            onClick={() => onNavigate('/earning')}
                            className="text-xs font-semibold text-emerald-300 hover:underline"
                          >
                            View Earning Hub &rarr;
                          </button>
                        )}
                      </div>

                      {filteredRoles.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0C1224] p-10 text-center space-y-2">
                          <Briefcase className="w-8 h-8 mx-auto text-slate-500" />
                          <p className="text-sm font-semibold text-white">No approved hiring roles published yet</p>
                          <p className="text-xs text-slate-400 max-w-md mx-auto">
                            Verified hiring partners can submit role requests using the button above. Every listing remains pending until reviewed and approved by an Admin.
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {filteredRoles.map((r) => {
                            const skills = r.skills || [];
                            return (
                              <article
                                key={r.id}
                                className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6 flex flex-col justify-between gap-4 hover:border-emerald-500/45 transition-colors"
                              >
                                <div className="space-y-2.5">
                                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                    <span className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                                      <CheckCircle2 className="w-3 h-3" /> Approved
                                    </span>
                                    <span className="text-cyan-300 font-medium">{ROLE_TYPE_LABELS[r.roleType]}</span>
                                    {r.featured && (
                                      <span className="inline-flex items-center gap-1 text-[#FF9933] font-semibold">
                                        <Star className="w-3 h-3" /> Featured
                                      </span>
                                    )}
                                  </div>
                                  <div>
                                    <h3 className="text-lg font-bold text-white">{r.title}</h3>
                                    <p className="text-xs text-slate-400">
                                      {r.organization} · {r.workMode}
                                      {r.compensationLabel ? ` · ${r.compensationLabel}` : ''}
                                    </p>
                                  </div>
                                  <p className="text-sm text-slate-300 leading-relaxed">{r.description}</p>
                                  {skills.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                      {skills.map((sk) => (
                                        <span key={sk} className="rounded border border-slate-700 bg-[#080B16] px-2 py-0.5 text-[11px] text-slate-300">
                                          {sk}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800 text-xs">
                                  <span className="text-slate-400">
                                    Payout: <strong className="text-slate-200">{PAYOUT_LABELS[r.payoutStatus]}</strong>
                                  </span>
                                  {r.applyUrl && (
                                    <a
                                      href={r.applyUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg bg-[#FF9933] px-3.5 py-1.5 text-xs font-semibold text-[#080B16] hover:brightness-110"
                                    >
                                      Apply <ExternalLink className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {myRoleRequests.length > 0 && (
                      <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6 space-y-4">
                        <div>
                          <h3 className="text-base font-bold text-white">My Submitted Role Requests ({myRoleRequests.length})</h3>
                          <p className="text-xs text-slate-400">
                            New and edited requests stay pending until an Admin approves them for student visibility.
                          </p>
                        </div>
                        <div className="divide-y divide-slate-800">
                          {myRoleRequests.map((r) => (
                            <div key={r.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
                              <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className={`px-2 py-0.5 rounded border text-[10px] font-semibold uppercase ${STATUS_BADGE[r.status]}`}>
                                    {r.status}
                                  </span>
                                  <p className="text-sm font-semibold text-white truncate">{r.title}</p>
                                </div>
                                <p className="text-xs text-slate-400">
                                  {r.organization} · {ROLE_TYPE_LABELS[r.roleType]}
                                  {r.adminNote ? ` · Admin note: ${r.adminNote}` : ''}
                                </p>
                              </div>
                              {r.status !== 'approved' && (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => openEditMyRole(r)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white"
                                  >
                                    <Pencil className="w-3.5 h-3.5" /> Edit
                                  </button>
                                  {confirmDeleteRoleId === r.id ? (
                                    <button
                                      onClick={() => handleDeleteMyRole(r.id)}
                                      className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                                    >
                                      Confirm
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => setConfirmDeleteRoleId(r.id)}
                                      className="p-1.5 rounded-lg border border-slate-700 text-rose-400 hover:bg-rose-500/10"
                                      aria-label="Delete request"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {tab === 'members' && (
                  filteredMembers.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0C1224] p-12 text-center space-y-2">
                      <Users className="w-8 h-8 mx-auto text-slate-500" />
                      <p className="text-sm font-semibold text-white">No public member profiles found</p>
                      <p className="text-xs text-slate-400">
                        Enable public visibility on your profile inside Student Dashboard to appear in the community directory.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                      {filteredMembers.map((m) => (
                        <div
                          key={m.uid}
                          className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6 flex flex-col justify-between shadow-lg hover:border-slate-700 transition-colors"
                        >
                          <div>
                            <div className="flex items-center gap-3.5 mb-4">
                              <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-[#7657FF] to-[#00D4FF] flex items-center justify-center text-sm font-bold text-white shrink-0">
                                {m.initials || m.displayName.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <h2 className="text-sm font-semibold text-white truncate">{m.displayName}</h2>
                                <p className="text-xs text-slate-400 truncate">
                                  {m.department || 'Campus Member'}{m.yearOfStudy ? ` · ${m.yearOfStudy}` : ''}
                                </p>
                                <div className="mt-1">
                                  <RoleBadge roleKey={getRoleForUid(m.uid)} compact />
                                </div>
                              </div>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed mb-4 line-clamp-3">
                              {m.bio || 'Collaborating across technology, design, and innovation at NAVARAS.'}
                            </p>
                            {m.skills && m.skills.length > 0 && (
                              <p className="text-[11px] text-slate-400 mb-5 line-clamp-1">
                                {m.skills.slice(0, 4).join(' · ')}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                            <div className="flex items-center gap-2">
                              {safeUrl(m.linkedin) && (
                                <a href={safeUrl(m.linkedin)} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-white" aria-label="LinkedIn">
                                  <Linkedin className="w-4 h-4" />
                                </a>
                              )}
                            </div>
                            {user.uid !== m.uid && (
                              <button
                                onClick={() => setConnectTarget(m)}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:opacity-80"
                              >
                                <UserPlus className="w-3.5 h-3.5" />
                                Connect
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {tab === 'discussions' && (
                  discussions.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0C1224] p-12 text-center space-y-3">
                      <MessageSquare className="w-8 h-8 mx-auto text-slate-500" />
                      <p className="text-sm font-semibold text-white">No discussions started yet</p>
                      <p className="text-xs text-slate-400">Start a thread to collaborate with fellow students or partners.</p>
                      <button onClick={() => setNewPostOpen(true)} className="btn-primary px-5 py-2 text-xs">
                        Start First Discussion
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {discussions.map((post) => (
                        <button
                          key={post.id}
                          onClick={() => handleOpenPost(post)}
                          className="w-full text-left rounded-2xl border border-slate-800 bg-[#0C1224] p-6 hover:border-[#FF9933]/45 transition-colors"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
                            <span className="text-[#FF9933] font-medium">{post.topic}</span>
                            <span aria-hidden="true">·</span>
                            <span>{post.authorName}</span>
                            <RoleBadge roleKey={getRoleForUid(post.authorId)} compact />
                            {post.authorDepartment && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{post.authorDepartment}</span>
                              </>
                            )}
                          </div>
                          <h2 className="text-lg font-semibold text-white mb-2">{post.title}</h2>
                          <p className="text-sm text-slate-300 line-clamp-2 mb-4">{post.body}</p>
                          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 font-mono tabular-nums">
                            <MessageSquare className="w-3.5 h-3.5" />
                            {post.repliesCount} {post.repliesCount === 1 ? 'reply' : 'replies'}
                          </p>
                        </button>
                      ))}
                    </div>
                  )
                )}

                {tab === 'announcements' && (
                  announcements.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0C1224] p-12 text-center space-y-2">
                      <Megaphone className="w-8 h-8 mx-auto text-slate-500" />
                      <p className="text-sm font-semibold text-white">No announcements published yet</p>
                      <p className="text-xs text-slate-400">Official NAVARAS updates from Admins will appear here.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {announcements.map((a) => (
                        <article
                          key={a.id}
                          className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6 sm:p-7"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-2">
                            <span className="text-[#FF9933] font-medium">{a.category}</span>
                            <span aria-hidden="true">·</span>
                            <span>{a.authorName}</span>
                            {a.pinned && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-cyan-300 font-semibold">Pinned</span>
                              </>
                            )}
                            {a.createdAt ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{formatTimestamp(a.createdAt)}</span>
                              </>
                            ) : null}
                          </div>
                          <h2 className="text-lg font-semibold text-white mb-2">{a.title}</h2>
                          <p className="text-sm text-slate-300 leading-relaxed">{a.content}</p>
                        </article>
                      ))}
                    </div>
                  )
                )}

                {tab === 'groups' && (
                  groups.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0C1224] p-12 text-center space-y-2">
                      <Users className="w-8 h-8 mx-auto text-slate-500" />
                      <p className="text-sm font-semibold text-white">No active interest groups yet</p>
                      <p className="text-xs text-slate-400">Admin-managed student and partner groups will appear here once published.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {groups.map((g) => (
                        <div
                          key={g.id}
                          className="rounded-2xl border border-slate-800 bg-[#0C1224] p-6 flex flex-col justify-between gap-3 shadow-lg"
                        >
                          <div>
                            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
                              <span>{g.cadence}</span>
                              <span className="font-mono tabular-nums">{g.memberCount} members</span>
                            </div>
                            <h2 className="text-lg font-semibold text-white mb-2">{g.name}</h2>
                            <p className="text-sm text-slate-300 leading-relaxed">{g.focus}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )
                )}
              </>
            )}
          </>
        )}

        {/* Submit / Edit Hiring Role Request Modal */}
        {roleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={resetRoleForm}>
            <div className="max-w-xl w-full rounded-2xl border border-slate-700 bg-[#0C1224] p-6 shadow-2xl max-h-[88vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {editingRoleId ? 'Edit Role Request' : 'Submit Hiring Partner Role Request'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    All submitted roles stay <strong className="text-amber-300">pending</strong> until approved by an Admin.
                  </p>
                </div>
                <button onClick={resetRoleForm} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmitRoleRequest} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Organization</label>
                    <input required minLength={2} maxLength={120} value={organization} onChange={(e) => setOrganization(e.target.value)} className={darkInput} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Role Title</label>
                    <input required minLength={2} maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} className={darkInput} />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Role Type</label>
                    <select value={roleType} onChange={(e) => setRoleType(e.target.value as HiringRoleType)} className={darkInput}>
                      {Object.entries(ROLE_TYPE_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Work Mode</label>
                    <select value={workMode} onChange={(e) => setWorkMode(e.target.value as OpportunityMode)} className={darkInput}>
                      <option value="Remote">Remote</option>
                      <option value="On-Campus">On-Campus</option>
                      <option value="Hybrid">Hybrid</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-300 mb-1">Compensation Label</label>
                    <input maxLength={80} value={compLabel} onChange={(e) => setCompLabel(e.target.value)} placeholder="e.g., Paid Stipend / Project Fee" className={darkInput} />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Skills (comma-separated)</label>
                  <input value={roleSkills} onChange={(e) => setRoleSkills(e.target.value)} placeholder="React, Python, CAD..." className={darkInput} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Application Link (optional https://)</label>
                  <input type="url" maxLength={300} value={applyUrl} onChange={(e) => setApplyUrl(e.target.value)} placeholder="https://..." className={darkInput} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Role Scope &amp; Eligibility</label>
                  <textarea required minLength={10} maxLength={2000} rows={4} value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} className={darkInput} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={resetRoleForm} className="btn-secondary px-4 py-2 text-xs">Cancel</button>
                  <button type="submit" disabled={submittingRole} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">
                    {submittingRole ? 'Submitting...' : editingRoleId ? 'Resubmit for Approval' : 'Submit for Approval'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* New Discussion Modal */}
        {newPostOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setNewPostOpen(false)}>
            <div className="max-w-lg w-full rounded-2xl border border-slate-700 bg-[#0C1224] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">Start a Discussion</h3>
                <button onClick={() => setNewPostOpen(false)} className="text-slate-400 hover:text-white" aria-label="Close"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleCreatePost} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Title</label>
                  <input required minLength={3} maxLength={160} value={postTitle} onChange={(e) => setPostTitle(e.target.value)} className={darkInput} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Topic</label>
                  <select value={postTopic} onChange={(e) => setPostTopic(e.target.value)} className={darkInput}>
                    <option>Collaboration</option>
                    <option>AI &amp; ML</option>
                    <option>Hardware &amp; Robotics</option>
                    <option>Entrepreneurship</option>
                    <option>Hiring &amp; Careers</option>
                    <option>General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Details</label>
                  <textarea required rows={4} minLength={5} maxLength={2000} value={postBody} onChange={(e) => setPostBody(e.target.value)} className={darkInput} />
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => setNewPostOpen(false)} className="btn-secondary px-4 py-2 text-xs">Cancel</button>
                  <button type="submit" disabled={posting} className="btn-primary px-5 py-2 text-xs">
                    {posting ? 'Posting...' : 'Publish Thread'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Active Discussion Modal */}
        {activePost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setActivePost(null)}>
            <div className="max-w-xl w-full rounded-2xl border border-slate-700 bg-[#0C1224] p-6 sm:p-7 shadow-2xl max-h-[82vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <p className="text-xs text-slate-400 mb-1">{activePost.topic} · {activePost.authorName}</p>
                  <h3 className="text-xl font-bold text-white">{activePost.title}</h3>
                </div>
                <button onClick={() => setActivePost(null)} className="text-slate-400 hover:text-white shrink-0" aria-label="Close"><X className="w-5 h-5" /></button>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed pb-5 border-b border-slate-800">{activePost.body}</p>

              <div className="py-4 space-y-3">
                {replies.length === 0 ? (
                  <p className="text-xs text-slate-500">No replies yet. Be the first to respond.</p>
                ) : (
                  replies.map((r) => (
                    <div key={r.id} className="border-b border-slate-800/70 pb-3 last:border-0">
                      <p className="text-xs font-semibold text-white mb-0.5">{r.authorName}</p>
                      <p className="text-sm text-slate-300">{r.text}</p>
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={handleReply} className="flex gap-2 pt-2">
                <input
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-full border border-slate-700 bg-[#080B16] px-4 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FF9933]"
                />
                <button type="submit" className="btn-accent px-4 py-2 text-xs whitespace-nowrap">
                  <Send className="w-3.5 h-3.5" /> Reply
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Connect Request Modal */}
        {connectTarget && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={() => setConnectTarget(null)}>
            <div className="max-w-md w-full rounded-2xl border border-slate-700 bg-[#0C1224] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-white">Connect with {connectTarget.displayName}</h3>
                <button onClick={() => setConnectTarget(null)} className="text-slate-400 hover:text-white" aria-label="Close"><X className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSendConnection} className="space-y-4">
                <textarea
                  rows={3}
                  maxLength={400}
                  value={connectMsg}
                  onChange={(e) => setConnectMsg(e.target.value)}
                  placeholder="Introduce yourself or mention a project you want to collaborate on..."
                  className={darkInput}
                />
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => setConnectTarget(null)} className="btn-secondary px-4 py-2 text-xs">Cancel</button>
                  <button type="submit" disabled={sendingConn} className="btn-primary px-5 py-2 text-xs">
                    {sendingConn ? 'Sending...' : 'Send Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
