import { useEffect, useState } from 'react';

export const DEFAULT_BRAND_LOGO = '/navaras-logo.png';
export const DEFAULT_BRAND_FAVICON = '/favicon.png';

interface BrandLogoProps {
  size?: number;
  /** Optional custom logo URL configured via Admin Appearance Settings. */
  logoUrl?: string;
  /** Optional subtitle shown strictly inside Footer/Splash lockups (never inside the top header bar). */
  subtitle?: string;
  /** Force dark-surface wordmark glow when rendered on guaranteed dark backdrops (e.g. Footer). */
  onDark?: boolean;
}

/**
 * Official NAVARAS brand lockup:
 * Multi-color interwoven lotus emblem with upward arrow tip, center diamond core
 * carrying the "NH" monogram stamp, and soft outer glow — framed inside a deep
 * midnight navy tile so it stays crisp on both dark and light backgrounds.
 */
export function BrandLogo({
  size = 34,
  logoUrl,
  subtitle,
  onDark = false,
}: BrandLogoProps) {
  const resolvedSrc = logoUrl && logoUrl.trim() ? logoUrl.trim() : DEFAULT_BRAND_LOGO;
  const [src, setSrc] = useState(resolvedSrc);

  useEffect(() => {
    setSrc(resolvedSrc);
  }, [resolvedSrc]);

  const wordmarkGradient = onDark
    ? 'bg-gradient-to-r from-[#FFB347] via-[#E879F9] to-[#22D3EE] bg-clip-text text-transparent'
    : 'bg-gradient-to-r from-[#F97316] via-[#C026D3] to-[#0891B2] dark:from-[#FFB347] dark:via-[#E879F9] dark:to-[#22D3EE] bg-clip-text text-transparent';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none group">
      <span
        style={{ width: size, height: size }}
        className="relative inline-flex shrink-0 items-center justify-center rounded-xl bg-[#070D25] ring-1 ring-slate-900/20 dark:ring-white/20 shadow-[0_2px_14px_rgba(139,92,246,0.28)] dark:shadow-[0_0_18px_rgba(139,92,246,0.34)] overflow-hidden transition-transform duration-300 ease-out group-hover:scale-105"
      >
        <img
          src={src}
          alt="NAVARAS Logo"
          width={size}
          height={size}
          referrerPolicy="no-referrer"
          onError={() => {
            if (src !== DEFAULT_BRAND_LOGO) setSrc(DEFAULT_BRAND_LOGO);
          }}
          className="h-full w-full object-cover"
        />
      </span>

      {subtitle ? (
        <span className="flex flex-col leading-none text-left">
          <span className={`font-display text-[17px] font-extrabold tracking-[0.12em] ${wordmarkGradient}`}>
            NAVARAS
          </span>
          <span
            className={`mt-0.5 text-[10px] font-semibold tracking-[0.16em] uppercase ${
              onDark ? 'text-[#FF9933]' : 'text-[#EA580C] dark:text-[#FF9933]'
            }`}
          >
            {subtitle}
          </span>
        </span>
      ) : (
        <span className={`font-display text-[18px] font-extrabold tracking-[0.11em] ${wordmarkGradient}`}>
          NAVARAS
        </span>
      )}
    </span>
  );
}
