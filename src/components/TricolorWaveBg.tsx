interface TricolorWaveBgProps {
  visible?: boolean;
  intensity?: 'subtle' | 'balanced' | 'vivid';
  className?: string;
  showParticles?: boolean;
}

/**
 * Subtle, low-opacity saffron (#FF9933) / silver (#E2E8F0) / emerald (#138808)
 * ambient mesh & orbital glow used exclusively in the Hero.
 * Automatically honors prefers-reduced-motion.
 */
export function TricolorWaveBg({
  visible = true,
  intensity = 'subtle',
  className = '',
  showParticles = false,
}: TricolorWaveBgProps) {
  if (!visible) return null;

  const opacityClass =
    intensity === 'subtle'
      ? 'opacity-[0.07] dark:opacity-[0.10]'
      : intensity === 'vivid'
      ? 'opacity-[0.15] dark:opacity-[0.20]'
      : 'opacity-[0.10] dark:opacity-[0.14]';

  const centerOpacityClass =
    intensity === 'subtle'
      ? 'opacity-[0.04] dark:opacity-[0.06]'
      : intensity === 'vivid'
      ? 'opacity-[0.09] dark:opacity-[0.12]'
      : 'opacity-[0.06] dark:opacity-[0.09]';

  const particles = [
    { top: '18%', left: '12%', color: '#FF9933', delay: '0s', size: 3 },
    { top: '34%', left: '84%', color: '#138808', delay: '1.2s', size: 4 },
    { top: '62%', left: '18%', color: '#E2E8F0', delay: '2.4s', size: 3 },
    { top: '76%', left: '72%', color: '#138808', delay: '0.8s', size: 3 },
    { top: '26%', left: '54%', color: '#FF9933', delay: '3.1s', size: 3 },
    { top: '82%', left: '40%', color: '#CBD5E1', delay: '1.9s', size: 3 },
  ];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Low-opacity ambient saffron orbital glow */}
      <div
        className={`tricolor-wave-layer absolute -top-28 -left-20 h-[440px] w-[62%] rounded-full blur-[130px] ${opacityClass}`}
        style={{ background: 'radial-gradient(ellipse, #FF9933 0%, transparent 72%)' }}
      />
      {/* Low-opacity soft white/silver central bridge glow */}
      <div
        className={`tricolor-wave-layer absolute top-1/4 left-1/4 h-[320px] w-[52%] rounded-full blur-[140px] ${centerOpacityClass}`}
        style={{
          background: 'radial-gradient(ellipse, #E2E8F0 0%, transparent 70%)',
          animationDelay: '-6s',
        }}
      />
      {/* Low-opacity ambient emerald orbital glow */}
      <div
        className={`tricolor-wave-layer absolute -bottom-28 -right-20 h-[440px] w-[62%] rounded-full blur-[130px] ${opacityClass}`}
        style={{
          background: 'radial-gradient(ellipse, #138808 0%, transparent 72%)',
          animationDelay: '-11s',
        }}
      />

      {showParticles &&
        particles.map((p, i) => (
          <span
            key={i}
            className="tricolor-particle absolute rounded-full opacity-50"
            style={{
              top: p.top,
              left: p.left,
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              animationDelay: p.delay,
            }}
          />
        ))}
    </div>
  );
}
