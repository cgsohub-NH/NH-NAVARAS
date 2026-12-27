import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  createHiringRoleRequest,
  deleteCommunityGroup,
  deleteDiscussion,
  deleteHiringRoleRequest,
  fetchCommunityGroups,
  fetchHiringRoleRequestsForAdmin,
  moderateHiringRoleRequestAdmin,
  saveCommunityGroup,
} from '../lib/firestoreService';
import { logAuditEvent } from '../lib/navarasService';
import type {
  CommunityGroup,
  DiscussionPost,
  HiringPayoutStatus,
  HiringRoleRequest,
  HiringRoleStatus,
  HiringRoleType,
  OpportunityMode,
} from '../types';

interface AdminCommunityHiringPanelProps {
  discussions: DiscussionPost[];
  adminUid: string;
  adminName: string;
  adminEmail?: string;
  canManage: boolean;
  onChanged: () => Promise<void> | void;
  onToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const ROLE_TYPE_LABELS: Record<HiringRoleType, string> = {
  internship: 'Internship',
  live_project: 'Live Paid Project',
  paid_task: 'Paid Task',
  fellowship: 'Fellowship',
  full_time: 'Full-Time Role',
};

const PAYOUT_STATUS_LABELS: Record<HiringPayoutStatus, string> = {
  unverified: 'Unverified',
  approved_budget: 'Approved Budget',
  milestone_based: 'Milestone-Based',
  completed: 'Completed',
};

const STATUS_BADGE: Record<HiringRoleStatus, string> = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
};

const darkInput =
  'w-full rounded-lg border border-slate-700/80 bg-[#080B16] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none';

export function AdminCommunityHiringPanel({
  discussions,
  adminUid,
  adminName,
  canManage,
  onChanged,
  onToast,
}: AdminCommunityHiringPanelProps) {
  const [subTab, setSubTab] = useState<'hiring' | 'groups' | 'discussions'>('hiring');
  const [loading, setLoading] = useState(true);

  // Hiring Role Requests & Directory
  const [roles, setRoles] = useState<HiringRoleRequest[]>([]);
  const [roleSearch, setRoleSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | HiringRoleStatus>('all');
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleFormOpen, setRoleFormOpen] = useState(false);
  const [confirmDeleteRoleId, setConfirmDeleteRoleId] = useState<string | null>(null);

  const [organization, setOrganization] = useState('');
  const [title, setTitle] = useState('');
  const [roleType, setRoleType] = useState<HiringRoleType>('internship');
  const [workMode, setWorkMode] = useState<OpportunityMode>('Remote');
  const [roleDesc, setRoleDesc] = useState('');
  const [roleSkills, setRoleSkills] = useState('');
  const [compensationLabel, setCompensationLabel] = useState('');
  const [applyUrl, setApplyUrl] = useState('');
  const [roleStatus, setRoleStatus] = useState<HiringRoleStatus>('approved');
  const [payoutStatus, setPayoutStatus] = useState<HiringPayoutStatus>('approved_budget');
  const [roleFeatured, setRoleFeatured] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [savingRole, setSavingRole] = useState(false);

  // Community Interest Groups
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupFormOpen, setGroupFormOpen] = useState(false);
  const [confirmDeleteGroupId, setConfirmDeleteGroupId] = useState<string | null>(null);

  const [grpName, setGrpName] = useState('');
  const [grpFocus, setGrpFocus] = useState('');
  const [grpCadence, setGrpCadence] = useState('Weekly · 5:00 PM');
  const [grpMemberCount, setGrpMemberCount] = useState(0);
  const [grpOrder, setGrpOrder] = useState(0);
  const [grpActive, setGrpActive] = useState(true);
  const [savingGroup, setSavingGroup] = useState(false);

  // Discussion delete confirm
  const [confirmDeleteDiscId, setConfirmDeleteDiscId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!canManage) return;
    setLoading(true);
    try {
      const [r, g] = await Promise.all([
        fetchHiringRoleRequestsForAdmin().catch(() => []),
        fetchCommunityGroups(true).catch(() => []),
      ]);
      setRoles(r);
      setGroups(g);
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredRoles = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return roles.filter((r) => {
      if (roleFilter !== 'all' && r.status !== roleFilter) return false;
      if (!q) return true;
      return `${r.organization} ${r.title} ${r.submittedByName} ${(r.skills || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [roles, roleSearch, roleFilter]);

  const resetRoleForm = () => {
    setEditingRoleId(null);
    setOrganization('');
    setTitle('');
    setRoleType('internship');
    setWorkMode('Remote');
    setRoleDesc('');
    setRoleSkills('');
    setCompensationLabel('');
    setApplyUrl('');
    setRoleStatus('approved');
    setPayoutStatus('approved_budget');
    setRoleFeatured(false);
    setAdminNote('');
    setRoleFormOpen(false);
  };

  const openEditRole = (r: HiringRoleRequest) => {
    setEditingRoleId(r.id);
    setOrganization(r.organization);
    setTitle(r.title);
    setRoleType(r.roleType);
    setWorkMode(r.workMode);
    setRoleDesc(r.description);
    setRoleSkills((r.skills || []).join(', '));
    setCompensationLabel(r.compensationLabel || '');
    setApplyUrl(r.applyUrl || '');
    setRoleStatus(r.status);
    setPayoutStatus(r.payoutStatus);
    setRoleFeatured(Boolean(r.featured));
    setAdminNote(r.adminNote || '');
    setRoleFormOpen(true);
  };

  const handleSaveRole = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSavingRole(true);
    const parsedSkills = roleSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12);
    try {
      if (editingRoleId) {
        await moderateHiringRoleRequestAdmin(editingRoleId, {
          organization,
          title,
          roleType,
          workMode,
          description: roleDesc,
          skills: parsedSkills,
          compensationLabel,
          applyUrl,
          status: roleStatus,
          payoutStatus,
          featured: roleFeatured,
          adminNote,
        });
        await logAuditEvent({
          action: 'UPDATE_HIRING_ROLE',
          entityType: 'hiring_request',
          entityId: editingRoleId,
          summary: `Updated hiring role "${title}" at ${organization} (${roleStatus})`,
          actorUid: adminUid,
          actorName: adminName,
        });
        onToast('Hiring role updated.', 'success');
      } else {
        const id = await createHiringRoleRequest(
          {
            organization,
            title,
            roleType,
            workMode,
            description: roleDesc,
            skills: parsedSkills,
            compensationLabel,
            applyUrl,
          },
          { uid: adminUid, name: adminName },
          {
            status: roleStatus,
            payoutStatus,
            featured: roleFeatured,
            adminNote,
          }
        );
        await logAuditEvent({
          action: 'CREATE_HIRING_ROLE',
          entityType: 'hiring_request',
          entityId: id,
          summary: `Created hiring role "${title}" at ${organization} (${roleStatus})`,
          actorUid: adminUid,
          actorName: adminName,
        });
        onToast('Hiring role created.', 'success');
      }
      resetRoleForm();
      await loadData();
    } catch {
      onToast('Could not save hiring role. Check required fields and URLs.', 'error');
    } finally {
      setSavingRole(false);
    }
  };

  const quickModerateRole = async (
    role: HiringRoleRequest,
    patch: { status?: HiringRoleStatus; featured?: boolean; payoutStatus?: HiringPayoutStatus }
  ) => {
    if (!canManage) return;
    try {
      await moderateHiringRoleRequestAdmin(role.id, patch);
      await logAuditEvent({
        action: 'MODERATE_HIRING_ROLE',
        entityType: 'hiring_request',
        entityId: role.id,
        summary: `Moderated "${role.title}" (${patch.status || role.status})`,
        actorUid: adminUid,
        actorName: adminName,
      });
      onToast('Role updated.', 'success');
      await loadData();
    } catch {
      onToast('Could not update role.', 'error');
    }
  };

  const handleDeleteRole = async (id: string) => {
    if (!canManage) return;
    try {
      await deleteHiringRoleRequest(id);
      await logAuditEvent({
        action: 'DELETE_HIRING_ROLE',
        entityType: 'hiring_request',
        entityId: id,
        summary: `Deleted hiring role ${id}`,
        actorUid: adminUid,
        actorName: adminName,
      });
      setConfirmDeleteRoleId(null);
      onToast('Hiring role deleted.', 'info');
      await loadData();
    } catch {
      onToast('Could not delete hiring role.', 'error');
    }
  };

  const resetGroupForm = () => {
    setEditingGroupId(null);
    setGrpName('');
    setGrpFocus('');
    setGrpCadence('Weekly · 5:00 PM');
    setGrpMemberCount(0);
    setGrpOrder(groups.length);
    setGrpActive(true);
    setGroupFormOpen(false);
  };

  const openEditGroup = (g: CommunityGroup) => {
    setEditingGroupId(g.id);
    setGrpName(g.name);
    setGrpFocus(g.focus);
    setGrpCadence(g.cadence);
    setGrpMemberCount(g.memberCount || 0);
    setGrpOrder(g.displayOrder || 0);
    setGrpActive(Boolean(g.active));
    setGroupFormOpen(true);
  };

  const handleSaveGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSavingGroup(true);
    try {
      const id = await saveCommunityGroup({
        id: editingGroupId || undefined,
        name: grpName,
        focus: grpFocus,
        cadence: grpCadence,
        memberCount: grpMemberCount,
        displayOrder: grpOrder,
        active: grpActive,
        createdBy: adminUid,
      });
      await logAuditEvent({
        action: editingGroupId ? 'UPDATE_COMMUNITY_GROUP' : 'CREATE_COMMUNITY_GROUP',
        entityType: 'community_group',
        entityId: id,
        summary: `${editingGroupId ? 'Updated' : 'Created'} community group "${grpName}"`,
        actorUid: adminUid,
        actorName: adminName,
      });
      onToast(editingGroupId ? 'Group updated.' : 'Group created.', 'success');
      resetGroupForm();
      await loadData();
    } catch {
      onToast('Could not save group.', 'error');
    } finally {
      setSavingGroup(false);
    }
  };

  const handleDeleteGroup = async (id: string) => {
    if (!canManage) return;
    try {
      await deleteCommunityGroup(id);
      await logAuditEvent({
        action: 'DELETE_COMMUNITY_GROUP',
        entityType: 'community_group',
        entityId: id,
        summary: `Deleted community group ${id}`,
        actorUid: adminUid,
        actorName: adminName,
      });
      setConfirmDeleteGroupId(null);
      onToast('Group deleted.', 'info');
      await loadData();
    } catch {
      onToast('Could not delete group.', 'error');
    }
  };

  if (!canManage) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-[#0C1224] p-8 text-center">
        <ShieldCheck className="w-8 h-8 mx-auto text-rose-400 mb-3" />
        <p className="text-sm font-semibold text-white">Restricted Community Controls</p>
        <p className="text-xs text-slate-400 mt-1">
          You need the <span className="font-mono text-slate-300">manage_community</span> permission to moderate hiring roles, groups, or discussions.
        </p>
      </div>
    );
  }

  const pendingCount = roles.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Community &amp; Hiring Directory Controls</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Moderate hiring partner role requests (pending until approved), manage interest groups, and review community threads.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'hiring', label: `Hiring Roles (${roles.length})${pendingCount ? ` · ${pendingCount} Pending` : ''}`, icon: Briefcase },
            { id: 'groups', label: `Interest Groups (${groups.length})`, icon: Users },
            { id: 'discussions', label: `Discussions (${discussions.length})`, icon: MessageSquare },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id as typeof subTab)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  subTab === item.id
                    ? 'bg-[#FF9933] text-[#080B16]'
                    : 'border border-slate-700 bg-[#0C1224] text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'hiring' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="flex flex-wrap gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={roleSearch}
                  onChange={(e) => setRoleSearch(e.target.value)}
                  placeholder="Search org, role, partner..."
                  className={`${darkInput} pl-8`}
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)}
                className="rounded-lg border border-slate-700 bg-[#080B16] px-3 py-2 text-xs text-white"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Review</option>
                <option value="approved">Approved (Live)</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <button
              onClick={() => {
                resetRoleForm();
                setRoleFormOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-4 py-2 text-xs font-semibold shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Hiring Role
            </button>
          </div>

          {roleFormOpen && (
            <form onSubmit={handleSaveRole} className="rounded-2xl border border-slate-700 bg-[#0C1224] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">
                  {editingRoleId ? 'Edit & Moderate Hiring Role' : 'Create Approved Hiring Role'}
                </h3>
                <button type="button" onClick={resetRoleForm} className="text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input required minLength={2} maxLength={120} placeholder="Organization / Hiring Partner" value={organization} onChange={(e) => setOrganization(e.target.value)} className={darkInput} />
                <input required minLength={2} maxLength={140} placeholder="Role Title" value={title} onChange={(e) => setTitle(e.target.value)} className={darkInput} />
                <select value={roleType} onChange={(e) => setRoleType(e.target.value as HiringRoleType)} className={darkInput}>
                  {Object.entries(ROLE_TYPE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <select value={workMode} onChange={(e) => setWorkMode(e.target.value as OpportunityMode)} className={darkInput}>
                  <option value="Remote">Remote</option>
                  <option value="On-Campus">On-Campus</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
                <input maxLength={80} placeholder="Compensation label (e.g., Paid Stipend)" value={compensationLabel} onChange={(e) => setCompensationLabel(e.target.value)} className={darkInput} />
                <input placeholder="Skills (comma-separated)" value={roleSkills} onChange={(e) => setRoleSkills(e.target.value)} className={darkInput} />
                <input type="url" maxLength={300} placeholder="Application URL (https://...)" value={applyUrl} onChange={(e) => setApplyUrl(e.target.value)} className="sm:col-span-2 rounded-lg border border-slate-700/80 bg-[#080B16] px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none" />
                <select value={roleStatus} onChange={(e) => setRoleStatus(e.target.value as HiringRoleStatus)} className={darkInput}>
                  <option value="pending">Pending Review</option>
                  <option value="approved">Approved (Published)</option>
                  <option value="rejected">Rejected</option>
                </select>
                <select value={payoutStatus} onChange={(e) => setPayoutStatus(e.target.value as HiringPayoutStatus)} className={darkInput}>
                  {Object.entries(PAYOUT_STATUS_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>Payout: {v}</option>
                  ))}
                </select>
                <label className="flex items-center gap-2 text-xs text-slate-300 px-1">
                  <input type="checkbox" checked={roleFeatured} onChange={(e) => setRoleFeatured(e.target.checked)} className="accent-[#FF9933]" />
                  Featured Role
                </label>
              </div>
              <textarea required minLength={10} maxLength={2000} rows={3} placeholder="Role scope, deliverables, and eligibility..." value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} className={darkInput} />
              <input maxLength={400} placeholder="Admin moderation note (optional)" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className={darkInput} />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={resetRoleForm} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300">Cancel</button>
                <button type="submit" disabled={savingRole} className="rounded-lg bg-[#FF9933] px-5 py-2 text-xs font-semibold text-[#080B16] disabled:opacity-50">
                  {savingRole ? 'Saving...' : editingRoleId ? 'Save Changes' : 'Create Role'}
                </button>
              </div>
            </form>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-800 bg-[#0C1224] p-8 text-center text-xs text-slate-400">
              Loading hiring role requests...
            </div>
          ) : filteredRoles.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0C1224] p-10 text-center space-y-2">
              <Briefcase className="w-7 h-7 mx-auto text-slate-500" />
              <p className="text-sm font-semibold text-white">No hiring roles match this view</p>
              <p className="text-xs text-slate-400">
                Approved partner submissions and admin-created roles will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRoles.map((r) => {
                const skills = r.skills || [];
                return (
                  <div key={r.id} className="rounded-2xl border border-slate-800 bg-[#0C1224] p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className={`px-2 py-0.5 rounded border font-semibold capitalize ${STATUS_BADGE[r.status]}`}>
                            {r.status}
                          </span>
                          <span className="text-cyan-300 font-medium">{ROLE_TYPE_LABELS[r.roleType]}</span>
                          <span className="text-slate-500">·</span>
                          <span className="text-slate-400">Payout: {PAYOUT_STATUS_LABELS[r.payoutStatus]}</span>
                          {r.featured && (
                            <span className="inline-flex items-center gap-1 text-[#FF9933] font-semibold">
                              <Star className="w-3 h-3" /> Featured
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-bold text-white">{r.title}</h3>
                        <p className="text-xs text-slate-400">
                          {r.organization} · {r.workMode}
                          {r.compensationLabel ? ` · ${r.compensationLabel}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">Submitted by {r.submittedByName}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {r.status !== 'approved' && (
                          <button
                            onClick={() => quickModerateRole(r, { status: 'approved' })}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 px-2.5 py-1.5 text-[11px] font-semibold"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                          </button>
                        )}
                        {r.status !== 'rejected' && (
                          <button
                            onClick={() => quickModerateRole(r, { status: 'rejected' })}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600/15 border border-rose-500/35 text-rose-300 hover:bg-rose-600/25 px-2.5 py-1.5 text-[11px] font-semibold"
                          >
                            <XCircle className="w-3.5 h-3.5" /> Reject
                          </button>
                        )}
                        <button
                          onClick={() => quickModerateRole(r, { featured: !r.featured })}
                          className={`p-1.5 rounded-lg border ${r.featured ? 'border-[#FF9933]/60 text-[#FF9933] bg-[#FF9933]/10' : 'border-slate-700 text-slate-400 hover:text-white'}`}
                          title="Toggle Featured"
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openEditRole(r)}
                          className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white"
                          title="Edit Role"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteRoleId === r.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDeleteRole(r.id)}
                              className="rounded bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => setConfirmDeleteRoleId(null)}
                              className="rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-300"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteRoleId(r.id)}
                            className="p-1.5 rounded-lg border border-slate-700 text-rose-400 hover:bg-rose-500/10"
                            title="Delete Role"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{r.description}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                      <span>{skills.length > 0 ? skills.join(' · ') : 'No specific skills listed'}</span>
                      {r.applyUrl && (
                        <a href={r.applyUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-cyan-300 hover:underline">
                          Apply Link <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'groups' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">Active groups appear to signed-in students on the Community page.</p>
            <button
              onClick={() => {
                resetGroupForm();
                setGroupFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF9933] hover:bg-[#f08b24] text-[#080B16] px-4 py-2 text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Group
            </button>
          </div>

          {groupFormOpen && (
            <form onSubmit={handleSaveGroup} className="rounded-2xl border border-slate-700 bg-[#0C1224] p-6 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">{editingGroupId ? 'Edit Group' : 'New Community Group'}</h3>
                <button type="button" onClick={resetGroupForm} className="text-slate-400 hover:text-white"><X className="w-4 h-4" /></button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input required minLength={2} maxLength={120} placeholder="Group Name" value={grpName} onChange={(e) => setGrpName(e.target.value)} className={darkInput} />
                <input required minLength={2} maxLength={80} placeholder="Cadence (e.g., Fridays · 5 PM)" value={grpCadence} onChange={(e) => setGrpCadence(e.target.value)} className={darkInput} />
                <input type="number" min={0} max={100000} placeholder="Members Count" value={grpMemberCount} onChange={(e) => setGrpMemberCount(Number(e.target.value))} className={darkInput} />
                <input type="number" min={0} max={10000} placeholder="Display Order" value={grpOrder} onChange={(e) => setGrpOrder(Number(e.target.value))} className={darkInput} />
                <label className="flex items-center gap-2 text-xs text-slate-300 px-1">
                  <input type="checkbox" checked={grpActive} onChange={(e) => setGrpActive(e.target.checked)} className="accent-[#FF9933]" />
                  Active (Visible to students)
                </label>
              </div>
              <textarea required minLength={5} maxLength={400} rows={2} placeholder="Focus areas and activities..." value={grpFocus} onChange={(e) => setGrpFocus(e.target.value)} className={darkInput} />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={resetGroupForm} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300">Cancel</button>
                <button type="submit" disabled={savingGroup} className="rounded-lg bg-[#FF9933] px-5 py-2 text-xs font-semibold text-[#080B16] disabled:opacity-50">
                  {savingGroup ? 'Saving...' : 'Save Group'}
                </button>
              </div>
            </form>
          )}

          {groups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0C1224] p-10 text-center space-y-2">
              <Users className="w-7 h-7 mx-auto text-slate-500" />
              <p className="text-sm font-semibold text-white">No community groups created yet</p>
              <p className="text-xs text-slate-400">Add admin-managed interest groups to populate the student Community page.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {groups.map((g) => (
                <div key={g.id} className="rounded-2xl border border-slate-800 bg-[#0C1224] p-5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className={`inline-block text-[10px] font-semibold uppercase px-2 py-0.5 rounded border mb-1.5 ${g.active ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' : 'border-slate-700 bg-slate-800 text-slate-400'}`}>
                        {g.active ? 'Active' : 'Hidden'}
                      </span>
                      <h3 className="text-sm font-bold text-white">{g.name}</h3>
                      <p className="text-[11px] text-slate-400">
                        {g.cadence} · {g.memberCount} members
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => openEditGroup(g)} className="p-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white"><Pencil className="w-3.5 h-3.5" /></button>
                      {confirmDeleteGroupId === g.id ? (
                        <button onClick={() => handleDeleteGroup(g.id)} className="rounded bg-rose-600 px-2 py-1 text-[10px] font-semibold text-white">Confirm</button>
                      ) : (
                        <button onClick={() => setConfirmDeleteGroupId(g.id)} className="p-1.5 rounded-lg border border-slate-700 text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{g.focus}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'discussions' && (
        <div className="rounded-2xl border border-slate-800 bg-[#0C1224] divide-y divide-slate-800/70">
          <div className="px-6 py-4">
            <h3 className="text-sm font-semibold text-white">Manage Community Discussions ({discussions.length})</h3>
          </div>
          {discussions.length === 0 ? (
            <p className="px-6 py-8 text-xs text-slate-400">No live discussions posted yet.</p>
          ) : (
            discussions.map((d) => (
              <div key={d.id} className="px-6 py-4 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{d.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{d.authorName} · {d.topic} · {d.repliesCount} replies</p>
                </div>
                {confirmDeleteDiscId === d.id ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={async () => {
                        await deleteDiscussion(d.id);
                        setConfirmDeleteDiscId(null);
                        onToast('Discussion removed.', 'info');
                        await onChanged();
                      }}
                      className="rounded bg-rose-600 px-2.5 py-1 text-[10px] font-semibold text-white"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirmDeleteDiscId(null)}
                      className="rounded border border-slate-700 px-2 py-1 text-[10px] text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteDiscId(d.id)}
                    className="text-rose-400 hover:text-rose-300 shrink-0 p-1"
                    aria-label="Delete discussion"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
