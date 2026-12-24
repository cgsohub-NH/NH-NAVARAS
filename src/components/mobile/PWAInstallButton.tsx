import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from './usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'pill' | 'full' | 'compact';
  className?: string;
}

export function PWAInstallButton({
  variant = 'pill',
  className = '',
}: PWAInstallButtonProps) {
  const { isInstalled, isInstallable, isIOS, promptInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const result = await promptInstall();
      if (result === 'unavailable') {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  const buttonClasses =
    variant === 'full'
      ? `btn-accent w-full py-2.5 text-sm justify-center ${className}`
      : variant === 'compact'
        ? `btn-secondary px-3.5 py-2 text-xs min-h-[40px] ${className}`
        : `btn-secondary px-4 py-2 text-xs ${className}`;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClasses}
        aria-label="Install NAVARAS App"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>

      <AnimatePresence>
        {guideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#040712]/75 backdrop-blur-sm p-4"
            onClick={() => setGuideOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl border border-cyan-400/35 bg-white dark:bg-[#0B1224] p-6 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-labelledby="install-guide-title"
            >
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="btn-icon absolute right-4 top-4"
                aria-label="Close install instructions"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 mb-4 pr-10">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF9933]/20 via-cyan-500/20 to-[#138808]/20 border border-[#FF9933]/35 text-[#FF9933]">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div>
                  <h2
                    id="install-guide-title"
                    className="text-lg font-bold text-[#080B16] dark:text-white"
                  >
                    Install NAVARAS App
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Fast home-screen access on Android, iOS &amp; Desktop
                  </p>
                </div>
              </div>

              {isIOS ? (
                <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-white/[0.03] p-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF9933]/20 text-[#FF9933] font-bold text-xs">
                      1
                    </span>
                    <span className="leading-relaxed">
                      Tap the <Share className="inline w-4 h-4 mx-0.5 text-cyan-500" />{' '}
                      <strong>Share</strong> button in Safari&apos;s toolbar.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-white/[0.03] p-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-500 font-bold text-xs">
                      2
                    </span>
                    <span className="leading-relaxed">
                      Scroll down and tap{' '}
                      <PlusSquare className="inline w-4 h-4 mx-0.5 text-[#FF9933]" />{' '}
                      <strong>Add to Home Screen</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-white/[0.03] p-3">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-500 font-bold text-xs">
                      3
                    </span>
                    <span className="leading-relaxed">
                      Tap <strong>Add</strong> in the top-right corner to launch NAVARAS full-screen.
                    </span>
                  </li>
                </ol>
              ) : (
                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-200">
                  <p className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-white/[0.03] p-3.5 leading-relaxed">
                    Open your browser menu (<strong>⋮</strong> on Android Chrome or the install icon in the desktop address bar) and choose{' '}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    The installed app keeps your same NAVARAS login, daily missions, projects, rank medal, and notifications — with offline shell support.
                  </p>
                </div>
              )}

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="btn-primary px-5 py-2 text-xs"
                >
                  Got It
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
