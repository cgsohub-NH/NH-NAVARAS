import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  DEFAULT_APPEARANCE,
  DEFAULT_ROLE_DEFINITIONS,
  type AppearanceConfigDTO,
  type NavarasPermission,
  type NavarasRoleKey,
  type RoleDefinitionDTO,
} from '../db/permissions';
import {
  DEFAULT_DASHBOARD_FEATURE_FLAGS,
  fetchAppearanceConfig,
  fetchDashboardFeatureFlags,
  fetchPublicRoleBadgeMap,
  fetchRoleDefinitions,
  syncCurrentUserToPostgres,
  type DashboardFeatureFlagsDTO,
  type MyRbacInfo,
} from '../lib/apiClient';
import { useAuth } from './AuthContext';

interface AppearanceContextValue {
  appearance: AppearanceConfigDTO;
  featureFlags: DashboardFeatureFlagsDTO;
  featureFlagsLoaded: boolean;
  roleDefs: RoleDefinitionDTO[];
  roleMap: Record<string, NavarasRoleKey>;
  myRbac: MyRbacInfo | null;
  rbacLoading: boolean;
  canAccessConsole: boolean;
  hasPermission: (perm: NavarasPermission) => boolean;
  getRoleForUid: (uid?: string | null) => NavarasRoleKey;
  applyAppearanceToDom: (cfg: AppearanceConfigDTO) => void;
  refreshAppearance: () => Promise<void>;
  refreshFeatureFlags: () => Promise<void>;
  refreshRoles: () => Promise<void>;
  refreshMyRbac: () => Promise<void>;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function applyFontsAndTokens(cfg: AppearanceConfigDTO) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--navaras-primary', cfg.primaryColor);
  root.style.setProperty('--navaras-secondary', cfg.secondaryColor);
  root.style.setProperty('--navaras-accent', cfg.accentColor);
  root.style.setProperty('--navaras-bg', cfg.backgroundColor);
  root.style.setProperty('--navaras-font-heading', `"${cfg.headingFont}", "Manrope", system-ui, sans-serif`);
  root.style.setProperty('--navaras-font-body', `"${cfg.bodyFont}", "Inter", system-ui, sans-serif`);
  root.setAttribute('data-visual-variant', cfg.visualVariant || 'aurora-mesh-glass');

  const nextFavicon = cfg.faviconUrl && cfg.faviconUrl.trim() ? cfg.faviconUrl.trim() : '/favicon.png';
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = nextFavicon.endsWith('.svg') || nextFavicon.startsWith('data:image/svg')
    ? 'image/svg+xml'
    : 'image/png';
  link.href = nextFavicon;
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const { user, profile, isAdmin } = useAuth();
  const [appearance, setAppearance] = useState<AppearanceConfigDTO>(DEFAULT_APPEARANCE);
  const [featureFlags, setFeatureFlags] = useState<DashboardFeatureFlagsDTO>(
    DEFAULT_DASHBOARD_FEATURE_FLAGS
  );
  const [featureFlagsLoaded, setFeatureFlagsLoaded] = useState(false);
  const [roleDefs, setRoleDefs] = useState<RoleDefinitionDTO[]>(DEFAULT_ROLE_DEFINITIONS);
  const [roleMap, setRoleMap] = useState<Record<string, NavarasRoleKey>>({});
  const [myRbac, setMyRbac] = useState<MyRbacInfo | null>(null);
  const [rbacLoading, setRbacLoading] = useState(false);

  const refreshAppearance = useCallback(async () => {
    try {
      const cfg = await fetchAppearanceConfig();
      setAppearance(cfg);
      applyFontsAndTokens(cfg);
    } catch {
      applyFontsAndTokens(DEFAULT_APPEARANCE);
    }
  }, []);

  const refreshFeatureFlags = useCallback(async () => {
    try {
      const next = await fetchDashboardFeatureFlags();
      setFeatureFlags(next);
    } catch {
      setFeatureFlags(DEFAULT_DASHBOARD_FEATURE_FLAGS);
    } finally {
      setFeatureFlagsLoaded(true);
    }
  }, []);

  const refreshRoles = useCallback(async () => {
    try {
      const [defs, map] = await Promise.all([
        fetchRoleDefinitions(),
        fetchPublicRoleBadgeMap(),
      ]);
      setRoleDefs(defs);
      setRoleMap(map);
    } catch {
      // Keep default definitions gracefully if backend is booting
    }
  }, []);

  const refreshMyRbac = useCallback(async () => {
    if (!user) {
      setMyRbac(null);
      return;
    }
    setRbacLoading(true);
    try {
      const info = await syncCurrentUserToPostgres({
        displayName: profile?.displayName || user.displayName || undefined,
        memberId: profile?.memberId,
        branch: profile?.branch || profile?.department,
        yearOfStudy: profile?.yearOfStudy,
        photoDataUrl: profile?.photoDataUrl,
        xpTotal: typeof profile?.xpTotal === 'number' ? profile.xpTotal : undefined,
      });
      setMyRbac(info);
      setRoleMap((prev) => ({ ...prev, [user.uid]: info.roleKey }));
    } catch {
      setMyRbac(null);
    } finally {
      setRbacLoading(false);
    }
  }, [user, profile]);

  useEffect(() => {
    refreshAppearance();
    refreshFeatureFlags();
    refreshRoles();
  }, [refreshAppearance, refreshFeatureFlags, refreshRoles]);

  useEffect(() => {
    refreshMyRbac();
  }, [refreshMyRbac]);

  const hasPermission = useCallback(
    (perm: NavarasPermission) => {
      if (myRbac) {
        if (myRbac.accountStatus !== 'active') return false;
        if (myRbac.roleKey === 'super_admin') return true;
        if (myRbac.permissions.includes('full_access')) return true;
        return myRbac.permissions.includes(perm);
      }
      return isAdmin;
    },
    [myRbac, isAdmin]
  );

  const canAccessConsole = Boolean(
    isAdmin ||
      (myRbac &&
        myRbac.accountStatus === 'active' &&
        !['general_student', 'student_innovator', 'hiring_partner'].includes(myRbac.roleKey))
  );

  const getRoleForUid = useCallback(
    (uid?: string | null): NavarasRoleKey => {
      if (!uid) return 'general_student';
      return roleMap[uid] || 'general_student';
    },
    [roleMap]
  );

  return (
    <AppearanceContext.Provider
      value={{
        appearance,
        featureFlags,
        featureFlagsLoaded,
        roleDefs,
        roleMap,
        myRbac,
        rbacLoading,
        canAccessConsole,
        hasPermission,
        getRoleForUid,
        applyAppearanceToDom: applyFontsAndTokens,
        refreshAppearance,
        refreshFeatureFlags,
        refreshRoles,
        refreshMyRbac,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
}

export function useAppearance() {
  const ctx = useContext(AppearanceContext);
  if (!ctx) throw new Error('useAppearance must be used inside AppearanceProvider');
  return ctx;
}
