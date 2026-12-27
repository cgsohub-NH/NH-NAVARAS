import type { ReactNode } from 'react';
import type { CmsSectionConfig } from '../types';

interface CmsSectionGateProps {
  /** Optional Admin CMS section config loaded strictly for authenticated users. */
  section?: CmsSectionConfig | null;
  /** Whether the current visitor is signed in with a student/admin account. */
  isAuthenticated: boolean;
  /** When true, block rendering completely until the visitor authenticates. */
  requireLogin?: boolean;
  /** Render callback receiving the active section config (or undefined if using default copy). */
  children: (section?: CmsSectionConfig) => ReactNode;
}

/**
 * Strict auth + CMS visibility guard:
 * - Unauthenticated visitors receive null (zero DOM, zero internal copy, zero CTAs).
 * - Hidden (`isVisible === false`) or removed (`isRemoved === true`) sections receive null.
 * - Exposes zero CMS metadata or admin controls in the rendered DOM.
 */
export function CmsSectionGate({
  section,
  isAuthenticated,
  requireLogin = true,
  children,
}: CmsSectionGateProps) {
  const mustLogin = section ? section.requireStudentLogin : requireLogin;

  if (mustLogin && !isAuthenticated) {
    return null;
  }

  if (section && (section.isRemoved || !section.isVisible)) {
    return null;
  }

  return <>{children(section ?? undefined)}</>;
}
