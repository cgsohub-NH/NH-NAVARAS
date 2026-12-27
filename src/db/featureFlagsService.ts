import type { NextFunction, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db } from './index.ts';
import { dashboardFeatureFlags } from './schema.ts';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getRoleDefinition, upsertPlatformUser } from './service.ts';
import { hasPermission, type AuthRequest } from '../middleware/auth.ts';
import type { NavarasPermission, NavarasRoleKey } from './permissions.ts';

export type DashboardFeatureFlagKey =
  | 'showLevelXpCard'
  | 'showEarningsWalletCard'
  | 'showRecommendedOpportunities';

export interface DashboardFeatureFlagsDTO {
  showLevelXpCard: boolean;
  showEarningsWalletCard: boolean;
  showRecommendedOpportunities: boolean;
}

export const DEFAULT_DASHBOARD_FEATURE_FLAGS: DashboardFeatureFlagsDTO = {
  showLevelXpCard: false,
  showEarningsWalletCard: false,
  showRecommendedOpportunities: false,
};

const GLOBAL_ID = 'global';

export async function getDashboardFeatureFlags(): Promise<DashboardFeatureFlagsDTO> {
  try {
    const [row] = await db
      .select()
      .from(dashboardFeatureFlags)
      .where(eq(dashboardFeatureFlags.id, GLOBAL_ID))
      .limit(1);

    if (!row) {
      await db
        .insert(dashboardFeatureFlags)
        .values({
          id: GLOBAL_ID,
          showLevelXpCard: false,
          showEarningsWalletCard: false,
          showRecommendedOpportunities: false,
        })
        .onConflictDoNothing();
      return { ...DEFAULT_DASHBOARD_FEATURE_FLAGS };
    }

    return {
      showLevelXpCard: Boolean(row.showLevelXpCard),
      showEarningsWalletCard: Boolean(row.showEarningsWalletCard),
      showRecommendedOpportunities: Boolean(row.showRecommendedOpportunities),
    };
  } catch (error) {
    console.error('Failed loading dashboard feature flags (defaulting OFF):', error);
    return { ...DEFAULT_DASHBOARD_FEATURE_FLAGS };
  }
}

export async function updateDashboardFeatureFlags(
  patch: Partial<DashboardFeatureFlagsDTO>,
  actorUid: string
): Promise<DashboardFeatureFlagsDTO> {
  const current = await getDashboardFeatureFlags();
  const next: DashboardFeatureFlagsDTO = {
    showLevelXpCard:
      typeof patch.showLevelXpCard === 'boolean' ? patch.showLevelXpCard : current.showLevelXpCard,
    showEarningsWalletCard:
      typeof patch.showEarningsWalletCard === 'boolean'
        ? patch.showEarningsWalletCard
        : current.showEarningsWalletCard,
    showRecommendedOpportunities:
      typeof patch.showRecommendedOpportunities === 'boolean'
        ? patch.showRecommendedOpportunities
        : current.showRecommendedOpportunities,
  };

  await db
    .insert(dashboardFeatureFlags)
    .values({
      id: GLOBAL_ID,
      ...next,
      updatedByUid: actorUid,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: dashboardFeatureFlags.id,
      set: {
        ...next,
        updatedByUid: actorUid,
        updatedAt: new Date(),
      },
    });

  return next;
}

async function resolveOptionalPlatformUser(req: AuthRequest): Promise<AuthRequest['platformUser'] | null> {
  if (req.platformUser) return req.platformUser;
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const dbUser = await upsertPlatformUser({
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      displayName: typeof decoded.name === 'string' ? decoded.name : undefined,
    });
    const roleDef = await getRoleDefinition(dbUser.roleKey);
    const platformUser = {
      uid: dbUser.uid,
      email: dbUser.email,
      displayName: dbUser.displayName,
      roleKey: dbUser.roleKey as NavarasRoleKey,
      accountStatus: dbUser.accountStatus,
      verified: dbUser.verified,
      collegeId: dbUser.collegeId ?? null,
      hierarchyLevel: roleDef.hierarchyLevel,
      permissions: roleDef.permissions,
    };
    req.user = decoded;
    req.platformUser = platformUser;
    return platformUser;
  } catch {
    return null;
  }
}

/**
 * Enforces a persisted dashboard feature flag server-side.
 * When OFF, unauthenticated visitors and non-admin students receive HTTP 403.
 * Authorized admins (matching any of `adminBypassPerms`, super_admin, or full_access)
 * may still access the endpoint to preview and manage data.
 */
export function requireFeatureOrAdmin(
  flagKey: DashboardFeatureFlagKey,
  adminBypassPerms: NavarasPermission[] = ['manage_settings']
) {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const flags = await getDashboardFeatureFlags();
      if (flags[flagKey]) {
        next();
        return;
      }

      const actor = await resolveOptionalPlatformUser(req);
      const allowedBypass =
        actor &&
        actor.accountStatus === 'active' &&
        (actor.roleKey === 'super_admin' ||
          actor.permissions.includes('full_access') ||
          adminBypassPerms.some((perm) => hasPermission(actor, perm)));

      if (allowedBypass) {
        next();
        return;
      }

      res.status(403).json({
        error: 'This section is currently disabled by an administrator.',
        code: 'FEATURE_DISABLED',
      });
    } catch (error) {
      console.error(`Feature gate check failed (${flagKey}):`, error);
      res.status(403).json({
        error: 'This section is currently unavailable.',
        code: 'FEATURE_DISABLED',
      });
    }
  };
}
