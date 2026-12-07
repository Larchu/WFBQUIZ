import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  EyeOff,
  Maximize2,
  Minimize2,
  Monitor,
  PictureInPicture2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { UIStrings } from '../shared/i18n';

export type PreviewDisplayMode = 'docked' | 'floating' | 'hidden';

interface BeamerPreviewMonitorProps {
  mode: Exclude<PreviewDisplayMode, 'hidden'>;
  onModeChange: (next: PreviewDisplayMode) => void;
  phase: string;
  t: UIStrings;
  audioActive?: boolean;
  audioLabel?: string;
  onToggleAudio?: () => void;
}

const STAGE_W = 1280;
const STAGE_H = 720;

/**
 * Synchronized 16:9 miniature mirror of the live /beamer stage for the DJ desk.
 * Uses ResizeObserver + CSS transform scale on a true 1280×720 internal viewport so the
 * 3D Cabo Fisterra scene, QR cards, YouTube reveal, Millionaire ladder, buzzer spotlight,
 * and floating reactions match the physical bar projector pixel-for-pixel without audio echo.
 */
export function BeamerPreviewMonitor({
  mode,
  onModeChange,
  phase,
  t,
  audioActive = false,
  audioLabel,
  onToggleAudio,
}: BeamerPreviewMonitorProps) {
  const frameBoxRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(mode === 'floating' ? 440 / STAGE_W : 310 / STAGE_W);
  const [largeFloat, setLargeFloat] = useState(false);

  useEffect(() => {
    const el = frameBoxRef.current;
    if (!el) return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(w / STAGE_W);
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode, largeFloat]);

  const isFloating = mode === 'floating';

  return (
    <div
      data-testid="dj-beamer-preview"
      className={
        isFloating
          ? `fixed bottom-4 right-4 z-40 rounded-2xl border border-[#2EC4B6]/60 bg-[#07111F] shadow-2xl overflow-hidden transition-[width] duration-200 ${
              largeFloat ? 'w-[min(92vw,580px)]' : 'w-[min(90vw,400px)]'
            }`
          : 'rounded-2xl border border-warm bg-[#0F1E33] p-2.5 space-y-2'
      }
    >
      {/* Compact Monitor Header */}
      <div
        className={`flex items-center justify-between gap-2 ${
          isFloating ? 'border-b border-warm bg-[#0F1E33] px-3 py-1.5' : 'px-0.5'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Monitor className="h-3.5 w-3.5 text-[#2EC4B6] shrink-0" aria-hidden="true" />
          <span className="font-display text-xs font-bold text-[#F7F3EB] truncate">
            {t.beamerPreview}
          </span>
          {!onToggleAudio && (
            <span
              title={t.previewMuted}
              className="inline-flex items-center gap-0.5 font-mono text-[10px] text-[#9FB1C8] shrink-0"
            >
              <VolumeX className="h-3 w-3 text-[#9FB1C8]" aria-hidden="true" />
              <span className="hidden xl:inline">{phase}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onToggleAudio && (
            <button
              type="button"
              onClick={onToggleAudio}
              title={audioLabel ?? (audioActive ? t.audioOn : t.previewMuted)}
              aria-label={audioLabel ?? (audioActive ? t.audioOn : t.previewMuted)}
              aria-pressed={audioActive}
              className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${
                audioActive
                  ? 'border-[#22C55E]/70 bg-[#22C55E]/20 text-[#22C55E]'
                  : 'border-warm bg-[#162A45] text-[#9FB1C8] hover:border-[#F5A524] hover:text-[#F7F3EB]'
              }`}
            >
              {audioActive ? (
                <Volume2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3 w-3" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">{audioActive ? 'Ton' : 'Aus'}</span>
            </button>
          )}
          {isFloating && (
            <button
              type="button"
              onClick={() => setLargeFloat((v) => !v)}
              title={largeFloat ? 'Normal' : 'XL'}
              aria-label={largeFloat ? 'Shrink preview' : 'Enlarge preview'}
              className="rounded border border-warm bg-[#162A45] p-1 text-[#9FB1C8] hover:border-[#F5A524] hover:text-[#F7F3EB]"
            >
              {largeFloat ? (
                <Minimize2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => onModeChange(isFloating ? 'docked' : 'floating')}
            title={isFloating ? t.previewDock : t.previewFloat}
            aria-label={isFloating ? t.previewDock : t.previewFloat}
            className="rounded border border-warm bg-[#162A45] p-1 text-[#9FB1C8] hover:border-[#2EC4B6] hover:text-[#F7F3EB]"
          >
            <PictureInPicture2 className="h-3 w-3" aria-hidden="true" />
          </button>
          <a
            href="/beamer"
            target="_blank"
            rel="noopener noreferrer"
            title={t.navBeamer}
            aria-label={t.navBeamer}
            className="rounded border border-warm bg-[#162A45] p-1 text-[#9FB1C8] hover:border-[#F5A524] hover:text-[#F7F3EB]"
          >
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => onModeChange('hidden')}
            title={t.previewHide}
            aria-label={t.previewHide}
            className="rounded border border-warm bg-[#162A45] p-1 text-[#9FB1C8] hover:border-[#E85D3F] hover:text-[#F7F3EB]"
          >
            <EyeOff className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Pixel-accurate scaled 16:9 live projector viewport */}
      <div
        ref={frameBoxRef}
        className={`relative aspect-video w-full overflow-hidden bg-[#07111F] ${
          isFloating ? '' : 'rounded-xl border border-warm-strong'
        }`}
      >
        <iframe
          src="/beamer?preview=1"
          title={t.beamerPreview}
          width={STAGE_W}
          height={STAGE_H}
          tabIndex={-1}
          allow="autoplay; encrypted-media"
          className="pointer-events-none absolute top-0 left-0 block border-0 select-none"
          style={{
            width: `${STAGE_W}px`,
            height: `${STAGE_H}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        />
      </div>
    </div>
  );
}
