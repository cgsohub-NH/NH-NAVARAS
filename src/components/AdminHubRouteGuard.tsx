import type { ReactNode } from 'react';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import type { PageRoute } from '../types';

export const ADMIN_HUB_ROUTES: readonly PageRoute[] = [
  '/learn',
  '/career',
  '/ventures',
  '/network',
  '/mentors',
  '/competitions',
  '/plans',
  '/teams',
  '/business',
  '/opportunities',
  '/questions',
  '/skills',
];

export function isAdminHubRoute(route: PageRoute): boolean {
  return ADMIN_HUB_ROUTES.includes(route);
}

interface AdminHubRouteGuardProps {
  isAdmin: boolean;
  isAuthenticated: boolean;
  onNavigate: (route: PageRoute, query?: string) => void;
  children: ReactNode;
}

export function AdminHubRouteGuard({
  isAdmin,
  isAuthenticated,
  onNavigate,
  children,
}: AdminHubRouteGuardProps) {
  if (isAdmin) return <>{children}</>;

  return (
    <section className="mx-auto max-w-2xl px-4 py-20 sm:py-28 text-center">
      <div className="navaras-glass relative overflow-hidden rounded-3xl border border-white/10 bg-[#0C1224]/85 p-8 sm:p-12 shadow-2xl">
        <div
          aria-hidden="true"
          className="nv-accent-bar absolute inset-x-0 top-0"
        />
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FF9933]/35 bg-[#FF9933]/12 text-[#FF9933]">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
          Administrator Access Required
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-300">
          This Hub module is restricted to authorized NAVARAS administrators. Please return to the home page or your dashboard.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/')}
            className="btn-primary inline-flex items-center gap-2 px-6 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            {isAuthenticated ? 'Back to Dashboard' : 'Back to Home'}
          </button>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => onNavigate('/auth', 'mode=login')}
              className="btn-secondary px-6 py-2.5 text-sm"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
