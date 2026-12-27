import { useEffect, useState } from 'react';
import { FolderGit2 } from 'lucide-react';
import { resolveMediaAsset } from '../lib/constants';

interface MediaFrameProps {
  /** Direct verified HTTPS URL or uploaded compressed data:image/* URI */
  imageUrl?: string;
  /** Optional internal bundled asset key (for non-project editorial frames) */
  assetKey?: string;
  alt: string;
  className?: string;
  aspectClass?: string;
  overlayClassName?: string;
  priority?: boolean;
  /** Optional category label displayed in the neutral placeholder slot */
  placeholderLabel?: string;
}

function isSafeImageSrc(value?: string): string | undefined {
  const trimmed = (value || '').trim();
  if (!trimmed) return undefined;
  if (/^https:\/\/\S+$/i.test(trimmed)) return trimmed;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return trimmed;
  return undefined;
}

export function MediaFrame({
  imageUrl,
  assetKey,
  alt,
  className = '',
  aspectClass = 'aspect-[4/3]',
  overlayClassName = '',
  priority = false,
  placeholderLabel,
}: MediaFrameProps) {
  const [failed, setFailed] = useState(false);
  const directSrc = isSafeImageSrc(imageUrl);
  const src = directSrc || resolveMediaAsset(assetKey);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <div className={`relative overflow-hidden bg-[#0F172A] ${aspectClass} ${className}`}>
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="h-full w-full bg-gradient-to-br from-[#0F172A] via-[#131D33] to-[#0B1020] flex flex-col items-center justify-center p-6 text-center border-b border-slate-800/80">
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900/90 text-slate-400">
            <FolderGit2 className="w-5 h-5" />
          </div>
          {placeholderLabel && (
            <span className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
              {placeholderLabel}
            </span>
          )}
          <span className="text-xs font-medium text-slate-300 line-clamp-2 max-w-[210px]">
            {alt}
          </span>
        </div>
      )}
      {overlayClassName && <div className={overlayClassName} />}
    </div>
  );
}
