import { randomInt } from 'node:crypto';
import { desc, eq, or } from 'drizzle-orm';
import { db } from './index';
import { memberIdEvents, memberIdSettings, platformUsers } from './schema';
import { writeAuditLog } from './service';

const SUFFIX_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export type MemberIdStatus = 'pending' | 'issued' | 'approved' | 'revoked';

export interface MemberIdSettingsDTO {
  prefix: string;
  year: number;
  suffixLength: number;
  autoIssueOnSignup: boolean;
  lockManualOverrides: boolean;
  mask: string;
  updatedAt?: string;
}

export interface MemberIdRegistryRow {
  uid: string;
  displayName: string;
  email: string;
  branch: string;
  yearOfStudy: string;
  roleKey: string;
  verified: boolean;
  memberId: string;
  memberIdStatus: MemberIdStatus;
  memberIdLocked: boolean;
  createdAt: string;
}

export interface MemberIdEventDTO {
  id: number;
  targetUid: string;
  previousMemberId: string;
  newMemberId: string;
  action: string;
  reason: string;
  actorUid: string;
  actorEmail: string;
  createdAt: string;
}

export const DEFAULT_MEMBER_ID_SETTINGS: Omit<MemberIdSettingsDTO, 'mask' | 'updatedAt'> = {
  prefix: 'NHR',
  year: 2026,
  suffixLength: 7,
  autoIssueOnSignup: true,
  lockManualOverrides: false,
};

export function buildMemberIdMask(prefix: string, year: number, suffixLength: number): string {
  const safePrefix = (prefix || 'NHR').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6) || 'NHR';
  const safeYear = Number.isInteger(year) && year >= 2024 && year <= 2035 ? year : 2026;
  const safeLen = Number.isInteger(suffixLength) && suffixLength >= 5 && suffixLength <= 12 ? suffixLength : 7;
  return `${safePrefix}-${safeYear}-${'*'.repeat(safeLen)}`;
}

export function sanitizeMemberIdPrefix(raw: unknown): string {
  const cleaned = typeof raw === 'string' ? raw.trim().toUpperCase().replace(/[^A-Z]/g, '') : '';
  if (cleaned.length < 2 || cleaned.length > 6) {
    throw new Error('Prefix must be 2 to 6 uppercase letters (e.g., NHR).');
  }
  return cleaned;
}

export function validateCustomMemberId(raw: string, settings: MemberIdSettingsDTO): string {
  const normalized = raw.trim().toUpperCase();
  const pattern = new RegExp(`^[A-Z]{2,6}-\\d{4}-[A-Z0-9]{${settings.suffixLength}}$`);
  if (!pattern.test(normalized)) {
    throw new Error(
      `Invalid Member ID format. Expected pattern like ${settings.mask.replace(/\*/g, 'A')} (${settings.suffixLength}-character suffix).`
    );
  }
  return normalized;
}

function generateRandomSuffix(length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += SUFFIX_CHARSET[randomInt(0, SUFFIX_CHARSET.length)];
  }
  return out;
}

export async function getMemberIdSettings(): Promise<MemberIdSettingsDTO> {
  const rows = await db
    .select()
    .from(memberIdSettings)
    .where(eq(memberIdSettings.id, 'global'))
    .limit(1);

  if (rows.length === 0) {
    const [inserted] = await db
      .insert(memberIdSettings)
      .values({
        id: 'global',
        ...DEFAULT_MEMBER_ID_SETTINGS,
        updatedByUid: 'system',
      })
      .onConflictDoNothing()
      .returning();

    const base = inserted || DEFAULT_MEMBER_ID_SETTINGS;
    return {
      prefix: base.prefix,
      year: base.year,
      suffixLength: base.suffixLength,
      autoIssueOnSignup: base.autoIssueOnSignup,
      lockManualOverrides: base.lockManualOverrides,
      mask: buildMemberIdMask(base.prefix, base.year, base.suffixLength),
    };
  }

  const row = rows[0];
  return {
    prefix: row.prefix,
    year: row.year,
    suffixLength: row.suffixLength,
    autoIssueOnSignup: row.autoIssueOnSignup,
    lockManualOverrides: row.lockManualOverrides,
    mask: buildMemberIdMask(row.prefix, row.year, row.suffixLength),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function saveMemberIdSettings(
  patch: Partial<{
    prefix: string;
    year: number;
    suffixLength: number;
    autoIssueOnSignup: boolean;
    lockManualOverrides: boolean;
  }>,
  actor: { uid: string; email: string; displayName: string }
): Promise<MemberIdSettingsDTO> {
  const current = await getMemberIdSettings();
  const nextPrefix = patch.prefix !== undefined ? sanitizeMemberIdPrefix(patch.prefix) : current.prefix;
  const nextYear =
    patch.year !== undefined
      ? Math.max(2024, Math.min(2035, Math.trunc(Number(patch.year))))
      : current.year;
  if (!Number.isFinite(nextYear)) {
    throw new Error('Year must be a valid integer between 2024 and 2035.');
  }
  const nextSuffixLength =
    patch.suffixLength !== undefined
      ? Math.max(5, Math.min(12, Math.trunc(Number(patch.suffixLength))))
      : current.suffixLength;
  if (!Number.isFinite(nextSuffixLength)) {
    throw new Error('Suffix length must be between 5 and 12 characters.');
  }
  const nextAutoIssue =
    typeof patch.autoIssueOnSignup === 'boolean'
      ? patch.autoIssueOnSignup
      : current.autoIssueOnSignup;
  const nextLockOverrides =
    typeof patch.lockManualOverrides === 'boolean'
      ? patch.lockManualOverrides
      : current.lockManualOverrides;

  await db
    .insert(memberIdSettings)
    .values({
      id: 'global',
      prefix: nextPrefix,
      year: nextYear,
      suffixLength: nextSuffixLength,
      autoIssueOnSignup: nextAutoIssue,
      lockManualOverrides: nextLockOverrides,
      updatedByUid: actor.uid,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: memberIdSettings.id,
      set: {
        prefix: nextPrefix,
        year: nextYear,
        suffixLength: nextSuffixLength,
        autoIssueOnSignup: nextAutoIssue,
        lockManualOverrides: nextLockOverrides,
        updatedByUid: actor.uid,
        updatedAt: new Date(),
      },
    });

  const nextMask = buildMemberIdMask(nextPrefix, nextYear, nextSuffixLength);

  await db.insert(memberIdEvents).values({
    targetUid: 'global',
    previousMemberId: current.mask,
    newMemberId: nextMask,
    action: 'config_updated',
    reason: `autoIssue=${nextAutoIssue}, lockManualOverrides=${nextLockOverrides}`,
    actorUid: actor.uid,
    actorEmail: actor.email,
  });

  await writeAuditLog({
    action: 'UPDATE_MEMBER_ID_RULES',
    entityType: 'member_id_config',
    entityId: 'global',
    summary: `Updated Member ID format rules to ${nextMask}`,
    actorUid: actor.uid,
    actorEmail: actor.email,
    actorName: actor.displayName,
    previousValue: JSON.stringify({
      mask: current.mask,
      autoIssueOnSignup: current.autoIssueOnSignup,
      lockManualOverrides: current.lockManualOverrides,
    }),
    nextValue: JSON.stringify({
      mask: nextMask,
      autoIssueOnSignup: nextAutoIssue,
      lockManualOverrides: nextLockOverrides,
    }),
  });

  return getMemberIdSettings();
}

async function isMemberIdInUse(candidate: string): Promise<boolean> {
  const activeHit = await db
    .select({ uid: platformUsers.uid })
    .from(platformUsers)
    .where(eq(platformUsers.memberId, candidate))
    .limit(1);
  if (activeHit.length > 0) return true;

  const historyHit = await db
    .select({ id: memberIdEvents.id })
    .from(memberIdEvents)
    .where(
      or(
        eq(memberIdEvents.newMemberId, candidate),
        eq(memberIdEvents.previousMemberId, candidate)
      )
    )
    .limit(1);
  return historyHit.length > 0;
}

export async function generateUniqueMemberId(settingsOverride?: MemberIdSettingsDTO): Promise<string> {
  const settings = settingsOverride || (await getMemberIdSettings());
  for (let attempt = 0; attempt < 25; attempt++) {
    const suffix = generateRandomSuffix(settings.suffixLength);
    const candidate = `${settings.prefix}-${settings.year}-${suffix}`;
    const used = await isMemberIdInUse(candidate);
    if (!used) return candidate;
  }
  throw new Error('Could not allocate a unique Member ID after multiple attempts.');
}

export async function autoAssignMemberIdIfMissing(uid: string): Promise<{
  memberId: string;
  memberIdStatus: MemberIdStatus;
}> {
  const [user] = await db
    .select({
      uid: platformUsers.uid,
      memberId: platformUsers.memberId,
      memberIdStatus: platformUsers.memberIdStatus,
    })
    .from(platformUsers)
    .where(eq(platformUsers.uid, uid))
    .limit(1);

  if (!user) {
    throw new Error('User record not found.');
  }

  if (user.memberId && user.memberId.trim().length > 0) {
    return {
      memberId: user.memberId,
      memberIdStatus: (user.memberIdStatus || 'issued') as MemberIdStatus,
    };
  }

  const settings = await getMemberIdSettings();
  if (!settings.autoIssueOnSignup) {
    return {
      memberId: '',
      memberIdStatus: (user.memberIdStatus || 'pending') as MemberIdStatus,
    };
  }

  const generated = await generateUniqueMemberId(settings);
  await db
    .update(platformUsers)
    .set({
      memberId: generated,
      memberIdStatus: 'issued',
      updatedAt: new Date(),
    })
    .where(eq(platformUsers.uid, uid));

  await db.insert(memberIdEvents).values({
    targetUid: uid,
    previousMemberId: '',
    newMemberId: generated,
    action: 'auto_issued',
    reason: 'Server auto-assigned on verified account sync',
    actorUid: 'system',
    actorEmail: 'system@navaras',
  });

  return { memberId: generated, memberIdStatus: 'issued' };
}

export async function issueMemberIdForUser(params: {
  targetUid: string;
  actor: { uid: string; email: string; displayName: string };
  reason?: string;
}): Promise<MemberIdRegistryRow> {
  const [target] = await db
    .select()
    .from(platformUsers)
    .where(eq(platformUsers.uid, params.targetUid))
    .limit(1);
  if (!target) throw new Error('Target member not found.');

  const settings = await getMemberIdSettings();
  const prevId = target.memberId || '';
  const newId = await generateUniqueMemberId(settings);

  const [updated] = await db
    .update(platformUsers)
    .set({
      memberId: newId,
      memberIdStatus: 'issued',
      updatedAt: new Date(),
    })
    .where(eq(platformUsers.uid, params.targetUid))
    .returning();

  const reason = (params.reason || 'Admin issued unique Member ID').slice(0, 200);
  await db.insert(memberIdEvents).values({
    targetUid: params.targetUid,
    previousMemberId: prevId,
    newMemberId: newId,
    action: 'issued',
    reason,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
  });

  await writeAuditLog({
    action: 'ISSUE_MEMBER_ID',
    entityType: 'member_id',
    entityId: params.targetUid,
    summary: `Issued Member ID ${newId} to ${updated.displayName}`,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
    actorName: params.actor.displayName,
    previousValue: prevId || 'none',
    nextValue: newId,
  });

  return toRegistryRow(updated);
}

export async function approveMemberIdForUser(params: {
  targetUid: string;
  actor: { uid: string; email: string; displayName: string };
  reason?: string;
}): Promise<MemberIdRegistryRow> {
  const [target] = await db
    .select()
    .from(platformUsers)
    .where(eq(platformUsers.uid, params.targetUid))
    .limit(1);
  if (!target) throw new Error('Target member not found.');

  let activeId = target.memberId || '';
  if (!activeId) {
    activeId = await generateUniqueMemberId();
  }

  const [updated] = await db
    .update(platformUsers)
    .set({
      memberId: activeId,
      memberIdStatus: 'approved',
      updatedAt: new Date(),
    })
    .where(eq(platformUsers.uid, params.targetUid))
    .returning();

  const reason = (params.reason || 'Admin approved Member ID').slice(0, 200);
  await db.insert(memberIdEvents).values({
    targetUid: params.targetUid,
    previousMemberId: target.memberId || '',
    newMemberId: activeId,
    action: 'approved',
    reason,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
  });

  await writeAuditLog({
    action: 'APPROVE_MEMBER_ID',
    entityType: 'member_id',
    entityId: params.targetUid,
    summary: `Approved Member ID ${activeId} for ${updated.displayName}`,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
    actorName: params.actor.displayName,
    previousValue: target.memberIdStatus || 'pending',
    nextValue: 'approved',
  });

  return toRegistryRow(updated);
}

export async function revokeMemberIdForUser(params: {
  targetUid: string;
  actor: { uid: string; email: string; displayName: string };
  reason?: string;
}): Promise<MemberIdRegistryRow> {
  const [target] = await db
    .select()
    .from(platformUsers)
    .where(eq(platformUsers.uid, params.targetUid))
    .limit(1);
  if (!target) throw new Error('Target member not found.');

  const prevId = target.memberId || '';
  const [updated] = await db
    .update(platformUsers)
    .set({
      memberIdStatus: 'revoked',
      updatedAt: new Date(),
    })
    .where(eq(platformUsers.uid, params.targetUid))
    .returning();

  const reason = (params.reason || 'Admin revoked Member ID').slice(0, 200);
  await db.insert(memberIdEvents).values({
    targetUid: params.targetUid,
    previousMemberId: prevId,
    newMemberId: prevId,
    action: 'revoked',
    reason,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
  });

  await writeAuditLog({
    action: 'REVOKE_MEMBER_ID',
    entityType: 'member_id',
    entityId: params.targetUid,
    summary: `Revoked Member ID ${prevId || '(none)'} for ${updated.displayName}`,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
    actorName: params.actor.displayName,
    previousValue: `${prevId}:${target.memberIdStatus || 'pending'}`,
    nextValue: `${prevId}:revoked`,
  });

  return toRegistryRow(updated);
}

export async function reassignMemberIdForUser(params: {
  targetUid: string;
  customMemberId: string;
  actor: { uid: string; email: string; displayName: string };
  reason?: string;
}): Promise<MemberIdRegistryRow> {
  const settings = await getMemberIdSettings();
  if (settings.lockManualOverrides) {
    throw new Error('Manual Member ID overrides are currently locked by global policy.');
  }

  const [target] = await db
    .select()
    .from(platformUsers)
    .where(eq(platformUsers.uid, params.targetUid))
    .limit(1);
  if (!target) throw new Error('Target member not found.');
  if (target.memberIdLocked) {
    throw new Error('This student’s Member ID is locked against manual overrides. Unlock it first.');
  }

  const validated = validateCustomMemberId(params.customMemberId, settings);
  const prevId = target.memberId || '';
  if (validated !== prevId && (await isMemberIdInUse(validated))) {
    throw new Error(`Member ID ${validated} is already assigned or reserved in audit history.`);
  }

  const [updated] = await db
    .update(platformUsers)
    .set({
      memberId: validated,
      memberIdStatus: 'issued',
      updatedAt: new Date(),
    })
    .where(eq(platformUsers.uid, params.targetUid))
    .returning();

  const reason = (params.reason || 'Admin manually reassigned Member ID').slice(0, 200);
  await db.insert(memberIdEvents).values({
    targetUid: params.targetUid,
    previousMemberId: prevId,
    newMemberId: validated,
    action: 'reassigned',
    reason,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
  });

  await writeAuditLog({
    action: 'REASSIGN_MEMBER_ID',
    entityType: 'member_id',
    entityId: params.targetUid,
    summary: `Reassigned Member ID for ${updated.displayName}: ${prevId || 'none'} -> ${validated}`,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
    actorName: params.actor.displayName,
    previousValue: prevId || 'none',
    nextValue: validated,
  });

  return toRegistryRow(updated);
}

export async function setMemberIdLockForUser(params: {
  targetUid: string;
  locked: boolean;
  actor: { uid: string; email: string; displayName: string };
}): Promise<MemberIdRegistryRow> {
  const [target] = await db
    .select()
    .from(platformUsers)
    .where(eq(platformUsers.uid, params.targetUid))
    .limit(1);
  if (!target) throw new Error('Target member not found.');

  const [updated] = await db
    .update(platformUsers)
    .set({
      memberIdLocked: Boolean(params.locked),
      updatedAt: new Date(),
    })
    .where(eq(platformUsers.uid, params.targetUid))
    .returning();

  await db.insert(memberIdEvents).values({
    targetUid: params.targetUid,
    previousMemberId: target.memberId || '',
    newMemberId: target.memberId || '',
    action: params.locked ? 'locked' : 'unlocked',
    reason: params.locked ? 'Manual override locked' : 'Manual override unlocked',
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
  });

  await writeAuditLog({
    action: params.locked ? 'LOCK_MEMBER_ID' : 'UNLOCK_MEMBER_ID',
    entityType: 'member_id',
    entityId: params.targetUid,
    summary: `${params.locked ? 'Locked' : 'Unlocked'} Member ID override for ${updated.displayName}`,
    actorUid: params.actor.uid,
    actorEmail: params.actor.email,
    actorName: params.actor.displayName,
    previousValue: String(Boolean(target.memberIdLocked)),
    nextValue: String(Boolean(params.locked)),
  });

  return toRegistryRow(updated);
}

function toRegistryRow(u: typeof platformUsers.$inferSelect): MemberIdRegistryRow {
  // Strictly non-PII projection: omits phone, rollNumber/enrollment, and DOB
  return {
    uid: u.uid,
    displayName: u.displayName,
    email: u.email,
    branch: u.branch || '',
    yearOfStudy: u.yearOfStudy || '',
    roleKey: u.roleKey,
    verified: Boolean(u.verified),
    memberId: u.memberId || '',
    memberIdStatus: (u.memberIdStatus || 'pending') as MemberIdStatus,
    memberIdLocked: Boolean(u.memberIdLocked),
    createdAt: u.createdAt.toISOString(),
  };
}

export async function listMemberIdRegistry(): Promise<MemberIdRegistryRow[]> {
  const rows = await db
    .select()
    .from(platformUsers)
    .orderBy(desc(platformUsers.createdAt))
    .limit(500);
  return rows.map(toRegistryRow);
}

export async function listMemberIdEvents(limit = 60): Promise<MemberIdEventDTO[]> {
  const rows = await db
    .select()
    .from(memberIdEvents)
    .orderBy(desc(memberIdEvents.createdAt))
    .limit(Math.max(1, Math.min(200, limit)));
  return rows.map((r) => ({
    id: r.id,
    targetUid: r.targetUid,
    previousMemberId: r.previousMemberId || '',
    newMemberId: r.newMemberId || '',
    action: r.action,
    reason: r.reason || '',
    actorUid: r.actorUid,
    actorEmail: r.actorEmail || '',
    createdAt: r.createdAt.toISOString(),
  }));
}
