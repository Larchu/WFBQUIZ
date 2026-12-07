import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../client/usePWA';
import type { UIStrings } from '../shared/i18n';

interface PWAInstallButtonProps {
  t: UIStrings;
  variant?: 'primary' | 'subtle';
}

export function PWAInstallButton({ t, variant = 'primary' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'primary'
      ? 'inline-flex items-center gap-2 rounded-lg bg-[#F5A524] px-4 py-2 text-sm font-semibold text-[#07111F] hover:bg-[#FFB63D] transition-colors whitespace-nowrap shrink-0 min-h-[40px]'
      : 'inline-flex items-center gap-2 rounded-lg border border-warm bg-[#162A45] px-3.5 py-2 text-xs font-medium text-[#F7F3EB] hover:border-warm-strong transition-colors whitespace-nowrap shrink-0 min-h-[44px]';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        {isIOS ? <Share className="h-4 w-4" aria-hidden="true" /> : <Download className="h-4 w-4" aria-hidden="true" />}
        <span>{isIOS ? t.installIOS : t.installApp}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-warm bg-[#0F1E33] p-6 text-[#F7F3EB]">
            <div className="flex items-start justify-between gap-4">
              <h3 id="pwa-guide-title" className="font-display text-lg font-semibold">
                {isIOS ? t.installIOSTitle : t.installFallbackTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={t.close}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9FB1C8] hover:bg-[#162A45] hover:text-[#F7F3EB]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {isIOS ? (
              <div className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#9FB1C8]">
                <p>{t.installIOSStep1}</p>
                <p>{t.installIOSStep2}</p>
              </div>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-[#9FB1C8]">
                {t.installFallbackBody}
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full rounded-lg bg-[#F5A524] py-2.5 text-sm font-semibold text-[#07111F] hover:bg-[#FFB63D] transition-colors min-h-[44px]"
            >
              {t.close}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator({ t }: { t: UIStrings }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#F5A524]/40 bg-[#0F1E33] px-3.5 py-2 text-xs font-medium text-[#F5A524]"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{t.offlineBanner}</span>
    </div>
  );
}
