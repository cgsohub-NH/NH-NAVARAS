import { auth } from './firebase';
import type {
  AppearanceConfigDTO,
  NavarasPermission,
  NavarasRoleKey,
  RoleDefinitionDTO,
} from '../db/permissions';

export interface PlatformUserDTO {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  memberId: string | null;
  branch: string | null;
  yearOfStudy: string | null;
  photoDataUrl: string | null;
  roleKey: NavarasRoleKey;
  accountStatus: 'active' | 'suspended';
  verified: boolean;
  xpTotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface MyRbacInfo {
  uid: string;
  roleKey: NavarasRoleKey;
  roleLabel: string;
  accountStatus: 'active' | 'suspended';
  verified: boolean;
  permissions: NavarasPermission[];
  hierarchyLevel: number;
}

export interface BackendAuditLogDTO {
  id: number;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  previousValue: string | null;
  nextValue: string | null;
  createdAt: string;
}

export interface AnalyticsSummaryDTO {
  totalUsers: number;
  verifiedCount: number;
  activeTeamCount: number;
  roleDistribution: { roleKey: string; label: string; count: number }[];
  branchDistribution: { branch: string; count: number }[];
  registrationTrend: { month: string; count: number }[];
  snapshots: Record<string, unknown>[];
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to perform this action.');
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchAppearanceConfig(): Promise<AppearanceConfigDTO> {
  const res = await fetch('/api/appearance');
  const data = await readJson<{ appearance: AppearanceConfigDTO }>(res);
  return data.appearance;
}

export async function updateAppearanceConfig(patch: Partial<AppearanceConfigDTO>): Promise<AppearanceConfigDTO> {
  const res = await authFetch('/api/appearance', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
  const data = await readJson<{ appearance: AppearanceConfigDTO }>(res);
  return data.appearance;
}

export async function fetchRoleDefinitions(): Promise<RoleDefinitionDTO[]> {
  const res = await fetch('/api/roles');
  const data = await readJson<{ roles: RoleDefinitionDTO[] }>(res);
  return data.roles;
}

export async function updateRolePermissions(
  roleKey: NavarasRoleKey,
  permissions: NavarasPermission[]
): Promise<RoleDefinitionDTO[]> {
  const res = await authFetch(`/api/roles/${encodeURIComponent(roleKey)}/permissions`, {
    method: 'PUT',
    body: JSON.stringify({ permissions }),
  });
  const data = await readJson<{ roles: RoleDefinitionDTO[] }>(res);
  return data.roles;
}

export async function fetchPublicRoleBadgeMap(): Promise<Record<string, NavarasRoleKey>> {
  const res = await fetch('/api/users/roles');
  const data = await readJson<{ roleMap: Record<string, NavarasRoleKey> }>(res);
  return data.roleMap;
}

export async function syncCurrentUserToPostgres(meta: {
  displayName?: string;
  memberId?: string;
  branch?: string;
  yearOfStudy?: string;
  photoDataUrl?: string;
  xpTotal?: number;
}): Promise<MyRbacInfo> {
  const res = await authFetch('/api/auth/sync', {
    method: 'POST',
    body: JSON.stringify(meta),
  });
  const data = await readJson<{ user: MyRbacInfo }>(res);
  return data.user;
}

export async function fetchAdminPlatformUsers(): Promise<PlatformUserDTO[]> {
  const res = await authFetch('/api/admin/users');
  const data = await readJson<{ users: PlatformUserDTO[] }>(res);
  return data.users;
}

export async function syncBatchUsersToPostgres(
  users: {
    uid: string;
    email?: string;
    displayName?: string;
    memberId?: string;
    branch?: string;
    yearOfStudy?: string;
    photoDataUrl?: string;
    verified?: boolean;
    xpTotal?: number;
  }[]
): Promise<PlatformUserDTO[]> {
  const res = await authFetch('/api/admin/users/sync-batch', {
    method: 'POST',
    body: JSON.stringify({ users }),
  });
  const data = await readJson<{ users: PlatformUserDTO[] }>(res);
  return data.users;
}

export async function assignUserRoleApi(uid: string, roleKey: NavarasRoleKey): Promise<PlatformUserDTO> {
  const res = await authFetch(`/api/admin/users/${encodeURIComponent(uid)}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ roleKey }),
  });
  const data = await readJson<{ user: PlatformUserDTO }>(res);
  return data.user;
}

export async function updateUserStatusApi(
  uid: string,
  accountStatus: 'active' | 'suspended'
): Promise<PlatformUserDTO> {
  const res = await authFetch(`/api/admin/users/${encodeURIComponent(uid)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ accountStatus }),
  });
  const data = await readJson<{ user: PlatformUserDTO }>(res);
  return data.user;
}

export async function verifyUserApi(uid: string, verified: boolean): Promise<PlatformUserDTO> {
  const res = await authFetch(`/api/admin/users/${encodeURIComponent(uid)}/verify`, {
    method: 'PATCH',
    body: JSON.stringify({ verified }),
  });
  const data = await readJson<{ user: PlatformUserDTO }>(res);
  return data.user;
}

export async function fetchBackendAuditLogs(): Promise<BackendAuditLogDTO[]> {
  const res = await authFetch('/api/admin/audit-logs');
  const data = await readJson<{ logs: BackendAuditLogDTO[] }>(res);
  return data.logs;
}

export async function fetchAnalyticsSummary(): Promise<AnalyticsSummaryDTO> {
  const res = await authFetch('/api/admin/analytics/summary');
  return readJson<AnalyticsSummaryDTO>(res);
}

export async function captureAnalyticsSnapshot(counts: {
  totalStudents: number;
  verifiedStudents: number;
  activeTeamMembers: number;
  totalProjects: number;
  totalIdeas: number;
  totalEvents: number;
  totalCertificates: number;
  totalCommunityMembers: number;
}) {
  const res = await authFetch('/api/admin/analytics/snapshot', {
    method: 'POST',
    body: JSON.stringify(counts),
  });
  return readJson(res);
}
