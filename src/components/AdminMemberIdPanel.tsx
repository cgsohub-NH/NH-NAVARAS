import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  History,
  IdCard,
  Lock,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Trash2,
  Unlock,
  XCircle,
} from 'lucide-react';
import {
  DEFAULT_FIRESTORE_MEMBER_ID_SETTINGS,
  approveMemberIdInFirestore,
  issueMemberIdInFirestore,
  permanentlyDeleteMemberInFirestore,
  reassignMemberIdInFirestore,
  restoreMemberInFirestore,
  revokeMemberIdInFirestore,
  saveMemberIdSettingsToFirestore,
  softDeleteMemberInFirestore,
  subscribeAdminMembers,
  subscribeAuditLogs,
  subscribeMemberIdSettings,
  toggleMemberIdLockInFirestore,
  type FirestoreAuditLogEntry,
  type FirestoreMemberIdSettings,
  type FirestoreMemberRow,
  type FirestoreMemberStatus,
} from '../lib/firestoreAdminSync';
import { formatMemberIdMask } from '../lib/constants';
import { formatTimestamp } from '../lib/validation';

interface AdminMemberIdPanelProps {
  adminUid: string;
  adminEmail: string;
  canConfigure: boolean;
  canManageLifecycle: boolean;
  canReassign: boolean;
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const STATUS_BADGE: Record<FirestoreMemberStatus, string> = {
  approved: 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300',
  issued: 'border-cyan-500/35 bg-cyan-500/12 text-cyan-300',
  pending: 'border-amber-500/35 bg-amber-500/12 text-amber-300',
  revoked: 'border-rose-500/35 bg-rose-500/12 text-rose-300',
  deleted: 'border-slate-600/50 bg-slate-800/70 text-slate-400',
};

export function AdminMemberIdPanel({
  adminUid,
  adminEmail,
  canConfigure,
  canManageLifecycle,
  canReassign,
  onToast,
}: AdminMemberIdPanelProps) {
  const [loading, setLoading] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FirestoreMemberStatus>('all');

  const [config, setConfig] = useState<FirestoreMemberIdSettings>(DEFAULT_FIRESTORE_MEMBER_ID_SETTINGS);
  const [savedMask, setSavedMask] = useState(DEFAULT_FIRESTORE_MEMBER_ID_SETTINGS.mask);
  const [members, setMembers] = useState<FirestoreMemberRow[]>([]);
  const [events, setEvents] = useState<FirestoreAuditLogEntry[]>([]);

  // Inline manual reassign drawer & permanent delete confirm state (no window.prompt / window.confirm)
  const [reassignUid, setReassignUid] = useState<string | null>(null);
  const [customId, setCustomId] = useState('');
  const [reason, setReason] = useState('');
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    let membersReady = false;
    let configReady = false;

    const markLoaded = () => {
      if (membersReady && configReady) setLoading(false);
    };

    const unsubMembers = subscribeAdminMembers(
      (rows) => {
        setMembers(rows);
        membersReady = true;
        markLoaded();
      },
      () => {
        onToast('Could not subscribe to Firestore members. Check Admin permissions.', 'error');
        setLoading(false);
      }
    );

    const unsubSettings = subscribeMemberIdSettings(
      (cfg) => {
        setConfig(cfg);
        setSavedMask(cfg.mask);
        configReady = true;
        markLoaded();
      },
      () => {
        configReady = true;
        markLoaded();
      }
    );

    const unsubLogs = subscribeAuditLogs(
      (logs) => setEvents(logs),
      () => undefined
    );

    return () => {
      unsubMembers();
      unsubSettings();
      unsubLogs();
    };
  }, [onToast]);

  const liveMask = formatMemberIdMask(config.prefix, config.year, config.suffixLength);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.memberId || '').toLowerCase().includes(q) ||
        (m.branch || '').toLowerCase().includes(q)
      );
    });
  }, [members, search, statusFilter]);

  const handleSaveConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!canConfigure) return;
    setSavingConfig(true);
    try {
      const next = await saveMemberIdSettingsToFirestore(
        {
          prefix: config.prefix,
          year: config.year,
          suffixLength: config.suffixLength,
          autoIssueOnSignup: config.autoIssueOnSignup,
          lockManualOverrides: config.lockManualOverrides,
        },
        savedMask,
        adminUid,
        adminEmail
      );
      setConfig(next);
      setSavedMask(next.mask);
      onToast(`Saved Member ID rules (${next.mask}) to Firestore.`, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save ID rules.', 'error');
    } finally {
      setSavingConfig(false);
    }
  };

  const runAction = async (uid: string, fn: () => Promise<unknown>, okMsg: string) => {
    setBusyUid(uid);
    try {
      await fn();
      onToast(okMsg, 'success');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Member ID action failed.', 'error');
    } finally {
      setBusyUid(null);
    }
  };

  const handleSubmitReassign = async (e: FormEvent) => {
    e.preventDefault();
    const target = members.find((m) => m.uid === reassignUid);
    if (!target) return;
    await runAction(
      target.uid,
      () => reassignMemberIdInFirestore(target, customId, reason, config, adminUid, adminEmail),
      `Reassigned Member ID for ${target.displayName}.`
    );
    setReassignUid(null);
    setCustomId('');
    setReason('');
  };

  const inputCls =
    'w-full rounded-lg border border-white/15 bg-[#080B16] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#FF9933] focus:outline-none disabled:opacity-60';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight flex items-center gap-2">
            <IdCard className="w-5 h-5 text-[#FF9933]" />
            Unique Member ID System
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time Firestore sync across members, ID rules, and audit logs. Private PII (enrollment, phone, DOB) remains strictly isolated.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live Sync
          </span>
          <span className="rounded-lg border border-white/12 bg-[#0C1224] px-3 py-1.5 text-xs font-mono text-white">
            {liveMask}
          </span>
        </div>
      </div>

      {/* Format Rules & Lock Controls */}
      <form onSubmit={handleSaveConfig} className="nv-surface-card border p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            ID Format Rules &amp; Governance
          </h3>
          <span className="text-[11px] font-mono text-emerald-400">
            Preview: {liveMask}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Prefix (2–6 letters)</label>
            <input
              type="text"
              disabled={!canConfigure}
              maxLength={6}
              value={config.prefix}
              onChange={(e) => setConfig((c) => ({ ...c, prefix: e.target.value.toUpperCase() }))}
              placeholder="NHR"
              className={`${inputCls} font-mono uppercase`}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Cohort Year</label>
            <input
              type="number"
              disabled={!canConfigure}
              min={2024}
              max={2035}
              value={config.year}
              onChange={(e) => setConfig((c) => ({ ...c, year: Number(e.target.value) || 2026 }))}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Unique Suffix Length</label>
            <input
              type="number"
              disabled={!canConfigure}
              min={5}
              max={12}
              value={config.suffixLength}
              onChange={(e) => setConfig((c) => ({ ...c, suffixLength: Number(e.target.value) || 7 }))}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <label className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#080B16] px-3.5 py-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canConfigure}
              checked={config.autoIssueOnSignup}
              onChange={(e) => setConfig((c) => ({ ...c, autoIssueOnSignup: e.target.checked }))}
              className="h-4 w-4 accent-[#138808]"
            />
            <span>Auto-issue ID on verified signup</span>
          </label>

          <label className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-[#080B16] px-3.5 py-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canConfigure}
              checked={config.lockManualOverrides}
              onChange={(e) => setConfig((c) => ({ ...c, lockManualOverrides: e.target.checked }))}
              className="h-4 w-4 accent-[#FF9933]"
            />
            <span>Lock manual ID overrides globally</span>
          </label>

          {canConfigure && (
            <button
              type="submit"
              disabled={savingConfig}
              className="ml-auto inline-flex items-center gap-2 rounded-lg bg-[#FF9933] hover:bg-[#FFB347] text-[#080B16] px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {savingConfig ? 'Saving...' : 'Save ID Rules'}
            </button>
          )}
        </div>
      </form>

      <div className="nv-tricolor-divider" aria-hidden="true" />

      {/* Inline Manual Reassign Panel */}
      {reassignUid && (
        <form
          onSubmit={handleSubmitReassign}
          className="nv-surface-card border border-[#FF9933]/50 p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">Manual Member ID Reassignment</h3>
            <button
              type="button"
              onClick={() => {
                setReassignUid(null);
                setCustomId('');
                setReason('');
              }}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={customId}
              onChange={(e) => setCustomId(e.target.value.toUpperCase())}
              placeholder={`e.g. ${config.prefix}-${config.year}-A2B3C4D`}
              className={`${inputCls} font-mono uppercase`}
            />
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Audit reason (optional)"
              className={inputCls}
            />
          </div>
          <button
            type="submit"
            disabled={busyUid === reassignUid}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#138808] hover:bg-[#16a30a] text-white px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Validate &amp; Reassign ID
          </button>
        </form>
      )}

      {/* Registry Table */}
      <div className="nv-surface-card border overflow-hidden">
        <div className="p-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, branch, or NHR ID..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'pending', 'issued', 'approved', 'revoked', 'deleted'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize border transition-colors ${
                  statusFilter === st
                    ? 'border-[#FF9933] bg-[#FF9933]/15 text-[#FF9933]'
                    : 'border-white/10 bg-[#080B16] text-slate-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#080B16]/80 text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Branch / XP</th>
                <th className="px-4 py-3">Unique Member ID</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Lifecycle Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    Connecting to Firestore real-time registry...
                  </td>
                </tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                    No members match the current filter.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => {
                  const busy = busyUid === m.uid;
                  const isDeleted = m.status === 'deleted';
                  const confirmingPermDelete = confirmDeleteUid === m.uid;
                  return (
                    <tr key={m.uid} className={`hover:bg-white/[0.02] transition-colors ${isDeleted ? 'opacity-70' : ''}`}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{m.displayName}</p>
                        <p className="text-[11px] text-slate-400 truncate max-w-[200px]">
                          {m.email || m.uid}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <p>{m.branch || '—'}</p>
                        <p className="text-[11px] font-mono text-emerald-400">{m.xp} XP · {m.role}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-white">
                        <span className="inline-flex items-center gap-1.5">
                          {m.memberId || <span className="text-slate-500">Unassigned</span>}
                          {m.memberIdLocked && (
                            <Lock className="w-3 h-3 text-amber-400" aria-label="Locked" />
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                            STATUS_BADGE[m.status] || STATUS_BADGE.pending
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {canManageLifecycle && !isDeleted && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void runAction(
                                    m.uid,
                                    () => issueMemberIdInFirestore(m, config, adminUid, adminEmail),
                                    `Issued new ID for ${m.displayName}.`
                                  )
                                }
                                className="rounded-md border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 px-2.5 py-1 text-[11px] font-medium text-cyan-300 disabled:opacity-50"
                              >
                                {m.memberId ? 'Re-issue' : 'Issue'}
                              </button>
                              <button
                                type="button"
                                disabled={busy || m.status === 'approved'}
                                onClick={() =>
                                  void runAction(
                                    m.uid,
                                    () => approveMemberIdInFirestore(m, config, adminUid, adminEmail),
                                    `Approved ID for ${m.displayName}.`
                                  )
                                }
                                className="rounded-md border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 text-[11px] font-medium text-emerald-300 disabled:opacity-40"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busy || m.status === 'revoked'}
                                onClick={() =>
                                  void runAction(
                                    m.uid,
                                    () => revokeMemberIdInFirestore(m, adminUid, adminEmail),
                                    `Revoked ID for ${m.displayName}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1 text-[11px] font-medium text-rose-300 disabled:opacity-40"
                              >
                                <XCircle className="w-3 h-3" /> Revoke
                              </button>
                            </>
                          )}
                          {canReassign && !isDeleted && (
                            <>
                              <button
                                type="button"
                                disabled={busy || config.lockManualOverrides || m.memberIdLocked}
                                onClick={() => {
                                  setReassignUid(m.uid);
                                  setCustomId(m.memberId || `${config.prefix}-${config.year}-`);
                                  setReason('');
                                }}
                                title={
                                  config.lockManualOverrides
                                    ? 'Manual overrides are globally locked'
                                    : m.memberIdLocked
                                    ? 'Unlock this member ID to reassign'
                                    : 'Manually reassign Member ID'
                                }
                                className="rounded-md border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-300 disabled:opacity-40"
                              >
                                Reassign
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void runAction(
                                    m.uid,
                                    () => toggleMemberIdLockInFirestore(m, !m.memberIdLocked, adminUid, adminEmail),
                                    `${m.memberIdLocked ? 'Unlocked' : 'Locked'} ID override for ${m.displayName}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 px-2 py-1 text-[11px] text-slate-200 disabled:opacity-40"
                                title={m.memberIdLocked ? 'Unlock manual override' : 'Lock manual override'}
                              >
                                {m.memberIdLocked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              </button>
                            </>
                          )}

                          {canReassign && !isDeleted && m.uid !== adminUid && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                void runAction(
                                  m.uid,
                                  () => softDeleteMemberInFirestore(m, adminUid, adminEmail),
                                  `Soft-deleted ${m.displayName}.`
                                )
                              }
                              title="Soft delete member (reversible)"
                              className="inline-flex items-center gap-1 rounded-md border border-slate-600/60 bg-slate-800/60 hover:bg-rose-500/15 hover:border-rose-500/40 px-2 py-1 text-[11px] text-slate-300 hover:text-rose-300 disabled:opacity-40"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}

                          {canReassign && isDeleted && !confirmingPermDelete && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() =>
                                  void runAction(
                                    m.uid,
                                    () => restoreMemberInFirestore(m, adminUid, adminEmail),
                                    `Restored ${m.displayName}.`
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 hover:bg-emerald-500/20 px-2.5 py-1 text-[11px] font-medium text-emerald-300 disabled:opacity-40"
                              >
                                <RotateCcw className="w-3 h-3" /> Restore
                              </button>
                              <button
                                type="button"
                                disabled={busy || m.uid === adminUid}
                                onClick={() => setConfirmDeleteUid(m.uid)}
                                className="inline-flex items-center gap-1 rounded-md border border-rose-500/45 bg-rose-500/15 hover:bg-rose-500/25 px-2.5 py-1 text-[11px] font-medium text-rose-300 disabled:opacity-40"
                              >
                                <Trash2 className="w-3 h-3" /> Delete Forever
                              </button>
                            </>
                          )}

                          {canReassign && confirmingPermDelete && (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                  await runAction(
                                    m.uid,
                                    () => permanentlyDeleteMemberInFirestore(m, adminUid, adminEmail),
                                    `Permanently deleted ${m.displayName}.`
                                  );
                                  setConfirmDeleteUid(null);
                                }}
                                className="rounded-md bg-rose-600 hover:bg-rose-500 px-2.5 py-1 text-[11px] font-semibold text-white"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUid(null)}
                                className="rounded-md border border-white/15 px-2 py-1 text-[11px] text-slate-300 hover:text-white"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Trail */}
      <div className="nv-surface-card border overflow-hidden">
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <History className="w-3.5 h-3.5 text-[#FF9933]" />
            Firestore Audit Log
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <ShieldAlert className="w-3.5 h-3.5 text-emerald-400" />
            Non-PII real-time ledger
          </span>
        </div>
        <div className="max-h-72 overflow-y-auto divide-y divide-white/8 text-xs">
          {events.length === 0 ? (
            <p className="px-4 py-6 text-center text-slate-400">No audit events recorded yet.</p>
          ) : (
            events.map((ev) => (
              <div key={ev.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-slate-200">
                    <span className="font-semibold uppercase text-[10px] tracking-wider text-[#FF9933] mr-2">
                      {ev.action.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono text-slate-400">{ev.previousMemberId || '—'}</span>
                    <span className="mx-1.5 text-slate-500">→</span>
                    <span className="font-mono text-white">{ev.newMemberId || '—'}</span>
                  </p>
                  {ev.reason && <p className="text-[11px] text-slate-400 truncate">{ev.reason}</p>}
                </div>
                <div className="text-right text-[11px] text-slate-500 shrink-0">
                  <p>{ev.performedByEmail || ev.performedBy}</p>
                  <p className="font-mono">{formatTimestamp(ev.timestamp)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
