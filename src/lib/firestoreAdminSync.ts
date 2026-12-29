import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { formatMemberIdMask } from './constants';
import type { DashboardFeatureFlagsDTO } from './apiClient';

export type FirestoreMemberStatus = 'pending' | 'issued' | 'approved' | 'revoked' | 'deleted';

export interface FirestoreMemberIdSettings {
  prefix: string;
  year: number;
  suffixLength: number;
  autoIssueOnSignup: boolean;
  lockManualOverrides: boolean;
  mask: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface FirestoreMemberRow {
  uid: string;
  displayName: string;
  email: string;
  branch: string;
  yearOfStudy: string;
  role: 'student' | 'admin';
  memberId: string;
  status: FirestoreMemberStatus;
  memberIdStatus: FirestoreMemberStatus;
  memberIdLocked: boolean;
  xp: number;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FirestoreAuditLogEntry {
  id: string;
  action: string;
  targetUserId: string;
  performedBy: string;
  performedByEmail?: string;
  previousMemberId?: string;
  newMemberId?: string;
  reason?: string;
  timestamp?: unknown;
}

export const DEFAULT_FIRESTORE_MEMBER_ID_SETTINGS: FirestoreMemberIdSettings = {
  prefix: 'NHR',
  year: 2026,
  suffixLength: 7,
  autoIssueOnSignup: true,
  lockManualOverrides: false,
  mask: 'NHR-2026-*******',
};

const SAFE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function sanitizePrefix(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
  return cleaned.length >= 2 ? cleaned : 'NHR';
}

function clampYear(raw: number): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n)) return 2026;
  return Math.min(2035, Math.max(2024, n));
}

function clampSuffixLen(raw: number): number {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n)) return 7;
  return Math.min(12, Math.max(5, n));
}

function randomSuffix(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += SAFE_ALPHABET[bytes[i]! % SAFE_ALPHABET.length];
  }
  return out;
}

function normalizeStatus(raw: unknown, hasMemberId: boolean): FirestoreMemberStatus {
  const val = String(raw || '').toLowerCase();
  if (val === 'pending' || val === 'issued' || val === 'approved' || val === 'revoked' || val === 'deleted') {
    return val;
  }
  return hasMemberId ? 'issued' : 'pending';
}

async function isMemberIdTaken(candidate: string, ignoreUid?: string): Promise<boolean> {
  const q = query(collection(db, 'users'), where('memberId', '==', candidate), limit(5));
  const snap = await getDocs(q);
  return snap.docs.some((d) => d.id !== ignoreUid);
}

export async function generateUniqueFirestoreMemberId(
  cfg: FirestoreMemberIdSettings
): Promise<string> {
  const prefix = sanitizePrefix(cfg.prefix);
  const year = clampYear(cfg.year);
  const len = clampSuffixLen(cfg.suffixLength);

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const candidate = `${prefix}-${year}-${randomSuffix(len)}`;
    const taken = await isMemberIdTaken(candidate);
    if (!taken) return candidate;
  }
  throw new Error('Could not generate a unique Member ID after multiple attempts.');
}

async function writeAuditLog(entry: {
  action: string;
  targetUserId: string;
  performedBy: string;
  performedByEmail?: string;
  previousMemberId?: string;
  newMemberId?: string;
  reason?: string;
}): Promise<void> {
  try {
    await addDoc(collection(db, 'auditLogs'), {
      action: entry.action.slice(0, 80),
      targetUserId: entry.targetUserId.slice(0, 128),
      performedBy: entry.performedBy.slice(0, 128),
      performedByEmail: (entry.performedByEmail || '').slice(0, 200),
      previousMemberId: (entry.previousMemberId || '').slice(0, 32),
      newMemberId: (entry.newMemberId || '').slice(0, 32),
      reason: (entry.reason || '').slice(0, 300),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Audit log write warning:', error);
  }
}

export function subscribeAdminMembers(
  onData: (members: FirestoreMemberRow[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'users'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const rows: FirestoreMemberRow[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const memberId = typeof data.memberId === 'string' ? data.memberId : '';
        const status = normalizeStatus(data.status ?? data.memberIdStatus, memberId.length > 0);
        const memberIdStatus = normalizeStatus(data.memberIdStatus ?? data.status, memberId.length > 0);
        return {
          uid: d.id,
          displayName: typeof data.displayName === 'string' ? data.displayName : 'Member',
          email: typeof data.email === 'string' ? data.email : '',
          branch: typeof data.branch === 'string' ? data.branch : (typeof data.department === 'string' ? data.department : ''),
          yearOfStudy: typeof data.yearOfStudy === 'string' ? data.yearOfStudy : '',
          role: data.role === 'admin' ? 'admin' : 'student',
          memberId,
          status,
          memberIdStatus,
          memberIdLocked: Boolean(data.memberIdLocked),
          xp: typeof data.xp === 'number' ? data.xp : (typeof data.xpTotal === 'number' ? data.xpTotal : 0),
          isPublic: data.isPublic !== false,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      rows.sort((a, b) => a.displayName.localeCompare(b.displayName));
      onData(rows);
    },
    (err) => onError(err)
  );
}

export function subscribeMemberIdSettings(
  onData: (cfg: FirestoreMemberIdSettings) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'settings', 'member_id'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_FIRESTORE_MEMBER_ID_SETTINGS);
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      const prefix = sanitizePrefix(typeof d.prefix === 'string' ? d.prefix : 'NHR');
      const year = clampYear(typeof d.year === 'number' ? d.year : 2026);
      const suffixLength = clampSuffixLen(typeof d.suffixLength === 'number' ? d.suffixLength : 7);
      onData({
        prefix,
        year,
        suffixLength,
        autoIssueOnSignup: d.autoIssueOnSignup !== false,
        lockManualOverrides: Boolean(d.lockManualOverrides),
        mask: formatMemberIdMask(prefix, year, suffixLength),
        updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : undefined,
        updatedAt: d.updatedAt,
      });
    },
    (err) => onError(err)
  );
}

export function subscribeAuditLogs(
  onData: (logs: FirestoreAuditLogEntry[]) => void,
  onError: (err: unknown) => void
): Unsubscribe {
  const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            action: typeof data.action === 'string' ? data.action : 'update',
            targetUserId: typeof data.targetUserId === 'string' ? data.targetUserId : '',
            performedBy: typeof data.performedBy === 'string' ? data.performedBy : '',
            performedByEmail: typeof data.performedByEmail === 'string' ? data.performedByEmail : '',
            previousMemberId: typeof data.previousMemberId === 'string' ? data.previousMemberId : '',
            newMemberId: typeof data.newMemberId === 'string' ? data.newMemberId : '',
            reason: typeof data.reason === 'string' ? data.reason : '',
            timestamp: data.timestamp,
          };
        })
      );
    },
    (err) => onError(err)
  );
}

export async function saveMemberIdSettingsToFirestore(
  cfg: Omit<FirestoreMemberIdSettings, 'mask' | 'updatedAt' | 'updatedBy'>,
  previousMask: string,
  actorUid: string,
  actorEmail: string
): Promise<FirestoreMemberIdSettings> {
  const prefix = sanitizePrefix(cfg.prefix);
  const year = clampYear(cfg.year);
  const suffixLength = clampSuffixLen(cfg.suffixLength);
  const mask = formatMemberIdMask(prefix, year, suffixLength);
  const path = 'settings/member_id';

  try {
    await setDoc(doc(db, 'settings', 'member_id'), {
      key: 'member_id',
      prefix,
      year,
      suffixLength,
      autoIssueOnSignup: Boolean(cfg.autoIssueOnSignup),
      lockManualOverrides: Boolean(cfg.lockManualOverrides),
      mask,
      updatedBy: actorUid.slice(0, 128),
      updatedAt: serverTimestamp(),
    });

    await writeAuditLog({
      action: 'UPDATE_MEMBER_ID_RULES',
      targetUserId: 'settings_member_id',
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: previousMask,
      newMemberId: mask,
      reason: `autoIssue=${Boolean(cfg.autoIssueOnSignup)}, lockOverrides=${Boolean(cfg.lockManualOverrides)}`,
    });

    return {
      prefix,
      year,
      suffixLength,
      autoIssueOnSignup: Boolean(cfg.autoIssueOnSignup),
      lockManualOverrides: Boolean(cfg.lockManualOverrides),
      mask,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function issueMemberIdInFirestore(
  member: FirestoreMemberRow,
  cfg: FirestoreMemberIdSettings,
  actorUid: string,
  actorEmail: string
): Promise<string> {
  const path = `users/${member.uid}`;
  try {
    const newId = await generateUniqueFirestoreMemberId(cfg);
    await updateDoc(doc(db, 'users', member.uid), {
      memberId: newId,
      memberIdStatus: 'issued',
      status: 'issued',
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: member.memberId ? 'REISSUE_MEMBER_ID' : 'ISSUE_MEMBER_ID',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: member.memberId,
      newMemberId: newId,
      reason: `Issued via Admin Member ID Console`,
    });
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function approveMemberIdInFirestore(
  member: FirestoreMemberRow,
  cfg: FirestoreMemberIdSettings,
  actorUid: string,
  actorEmail: string
): Promise<string> {
  const path = `users/${member.uid}`;
  try {
    const nextId = member.memberId || (await generateUniqueFirestoreMemberId(cfg));
    await updateDoc(doc(db, 'users', member.uid), {
      memberId: nextId,
      memberIdStatus: 'approved',
      status: 'approved',
      verified: true,
      verifiedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'APPROVE_MEMBER_ID',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: member.memberId,
      newMemberId: nextId,
      reason: 'Approved Member ID',
    });
    return nextId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function revokeMemberIdInFirestore(
  member: FirestoreMemberRow,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const path = `users/${member.uid}`;
  try {
    await updateDoc(doc(db, 'users', member.uid), {
      memberIdStatus: 'revoked',
      status: 'revoked',
      verified: false,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'REVOKE_MEMBER_ID',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: member.memberId,
      newMemberId: member.memberId,
      reason: 'Revoked by Admin',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function reassignMemberIdInFirestore(
  member: FirestoreMemberRow,
  customIdRaw: string,
  reason: string,
  cfg: FirestoreMemberIdSettings,
  actorUid: string,
  actorEmail: string
): Promise<string> {
  if (cfg.lockManualOverrides) {
    throw new Error('Manual ID overrides are locked globally.');
  }
  if (member.memberIdLocked) {
    throw new Error('This member ID override is locked. Unlock it first.');
  }
  const candidate = customIdRaw.trim().toUpperCase();
  const pattern = new RegExp(`^[A-Z]{2,6}-\\d{4}-[A-Z0-9]{${clampSuffixLen(cfg.suffixLength)}}$`);
  if (!pattern.test(candidate)) {
    throw new Error(`Invalid format. Expected ${cfg.mask.replace(/\*/g, 'A')}.`);
  }
  const taken = await isMemberIdTaken(candidate, member.uid);
  if (taken) {
    throw new Error(`Member ID ${candidate} is already assigned to another member.`);
  }

  const path = `users/${member.uid}`;
  try {
    await updateDoc(doc(db, 'users', member.uid), {
      memberId: candidate,
      memberIdStatus: 'issued',
      status: 'issued',
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'REASSIGN_MEMBER_ID',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: member.memberId,
      newMemberId: candidate,
      reason: reason.trim() || 'Manual Admin reassignment',
    });
    return candidate;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMemberIdLockInFirestore(
  member: FirestoreMemberRow,
  locked: boolean,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const path = `users/${member.uid}`;
  try {
    await updateDoc(doc(db, 'users', member.uid), {
      memberIdLocked: locked,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: locked ? 'LOCK_MEMBER_ID' : 'UNLOCK_MEMBER_ID',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: member.memberId,
      newMemberId: member.memberId,
      reason: locked ? 'Locked manual override' : 'Unlocked manual override',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function softDeleteMemberInFirestore(
  member: FirestoreMemberRow,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const path = `users/${member.uid}`;
  try {
    await updateDoc(doc(db, 'users', member.uid), {
      status: 'deleted',
      memberIdStatus: 'deleted',
      isPublic: false,
      verified: false,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'SOFT_DELETE_MEMBER',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: member.memberId,
      newMemberId: '',
      reason: `Soft-deleted member (${member.displayName})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restoreMemberInFirestore(
  member: FirestoreMemberRow,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const path = `users/${member.uid}`;
  try {
    const restoredStatus: FirestoreMemberStatus = member.memberId ? 'issued' : 'pending';
    await updateDoc(doc(db, 'users', member.uid), {
      status: restoredStatus,
      memberIdStatus: restoredStatus,
      isPublic: true,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'RESTORE_MEMBER',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: '',
      newMemberId: member.memberId,
      reason: `Restored member (${member.displayName})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function permanentlyDeleteMemberInFirestore(
  member: FirestoreMemberRow,
  actorUid: string,
  actorEmail: string
): Promise<void> {
  const path = `users/${member.uid}`;
  try {
    await deleteDoc(doc(db, 'users', member.uid));
    await writeAuditLog({
      action: 'PERMANENT_DELETE_MEMBER',
      targetUserId: member.uid,
      performedBy: actorUid,
      performedByEmail: actorEmail,
      previousMemberId: member.memberId,
      newMemberId: '',
      reason: `Permanently deleted profile (${member.displayName})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncFeatureFlagsToFirestoreSettings(
  flags: DashboardFeatureFlagsDTO,
  actorUid: string
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'feature_flags'), {
      key: 'feature_flags',
      showLevelXpCard: Boolean(flags.showLevelXpCard),
      showEarningsWalletCard: Boolean(flags.showEarningsWalletCard),
      showRecommendedOpportunities: Boolean(flags.showRecommendedOpportunities),
      updatedBy: actorUid.slice(0, 128),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Feature flag Firestore mirror skipped:', error);
  }
}
