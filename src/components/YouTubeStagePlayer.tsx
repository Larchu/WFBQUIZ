import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { ExternalLink, Music, Volume2 } from 'lucide-react';
import type { UIStrings } from '../shared/i18n';
import type { YouTubePlaybackState, YouTubeSong } from '../shared/types';
import { parseYouTubeId } from '../shared/gameLogic';

interface YTPlayerInstance {
  loadVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  cueVideoById: (opts: { videoId: string; startSeconds?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  isMuted?: () => boolean;
  getPlayerState?: () => number;
  getIframe?: () => HTMLIFrameElement | null;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          host?: string;
          videoId?: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export type YouTubePlayerStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'blocked'
  | 'error';

export interface YouTubeStagePlayerHandle {
  unlockAndPlay: (videoId?: string, startSeconds?: number) => void;
  retryPlay: () => void;
  pause: () => void;
}

let ytApiPromise: Promise<void> | null = null;

export function preloadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        ytApiPromise = null;
        resolve();
      };
      document.head.appendChild(script);
    }
    window.setTimeout(() => {
      if (!window.YT?.Player) {
        ytApiPromise = null;
      }
      resolve();
    }, 8000);
  });
  return ytApiPromise;
}

interface YouTubeStagePlayerProps {
  song: YouTubeSong | null;
  playback: YouTubePlaybackState;
  audioUnlocked: boolean;
  muted: boolean;
  /** When true (e.g. DJ desk local audio monitor), never expands into full-screen reveal overlay. */
  audioOnly?: boolean;
  t: UIStrings;
  onEmbedError: (code: number) => void;
  onTriggerRiff: () => void;
  onStatusChange?: (status: YouTubePlayerStatus) => void;
}

export const YouTubeStagePlayer = forwardRef<
  YouTubeStagePlayerHandle,
  YouTubeStagePlayerProps
>(function YouTubeStagePlayer(
  {
    song,
    playback,
    audioUnlocked,
    muted,
    audioOnly = false,
    t,
    onEmbedError,
    onTriggerRiff,
    onStatusChange,
  },
  ref
) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<YouTubePlayerStatus>('idle');
  const lastLoadKeyRef = useRef<string>('');
  const recentGestureLoadRef = useRef<{ videoId: string; startSec: number; at: number } | null>(
    null
  );
  const ytStateRef = useRef<number>(-1);

  const validYtId = song ? parseYouTubeId(song.youtubeId) : null;
  const [hasSeenVideoId, setHasSeenVideoId] = useState(() => Boolean(validYtId));
  useEffect(() => {
    if (validYtId && !hasSeenVideoId) {
      setHasSeenVideoId(true);
    }
  }, [validYtId, hasSeenVideoId]);

  const validYtIdRef = useRef<string | null>(validYtId);
  validYtIdRef.current = validYtId;
  const playbackRef = useRef(playback);
  playbackRef.current = playback;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const onErrorRef = useRef(onEmbedError);
  onErrorRef.current = onEmbedError;
  const onStatusRef = useRef(onStatusChange);
  onStatusRef.current = onStatusChange;

  const updateStatus = (next: YouTubePlayerStatus) => {
    setStatus(next);
    onStatusRef.current?.(next);
  };

  // Preload YouTube IFrame API immediately so the player is ready on first click
  useEffect(() => {
    void preloadYouTubeIframeAPI();
  }, []);

  // Configure iframe attributes needed for autoplay & YouTube Referer policy (avoids error 153)
  const applyIframePermissions = (player: YTPlayerInstance | null) => {
    try {
      const iframe = player?.getIframe?.();
      if (!iframe) return;
      iframe.setAttribute(
        'allow',
        'autoplay; encrypted-media; accelerometer; gyroscope; picture-in-picture'
      );
      iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
      iframe.setAttribute('title', 'YouTube Stage Audio Player');
    } catch {
      // ignore cross-origin restrictions
    }
  };

  // Create YT.Player once audioUnlocked AND a real videoId has arrived (never passes undefined videoId)
  useEffect(() => {
    if (!audioUnlocked || !hasSeenVideoId) return;
    let cancelled = false;

    const mountPlayer = () => {
      if (cancelled || !hostRef.current || !window.YT?.Player || playerRef.current) return;
      const initialVideoId = validYtIdRef.current;
      if (!initialVideoId) return;
      const initialStart = Math.max(0, Math.floor(playbackRef.current.startAtSeconds));
      const player = new window.YT.Player(hostRef.current, {
        host: 'https://www.youtube.com',
        videoId: initialVideoId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: playbackRef.current.playing ? 1 : 0,
          controls: mutedRef.current ? 0 : 1,
          mute: mutedRef.current ? 1 : 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
          start: initialStart,
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            applyIframePermissions(playerRef.current);
            try {
              playerRef.current?.setVolume(playbackRef.current.volume);
              if (mutedRef.current) {
                playerRef.current?.mute();
              } else {
                playerRef.current?.unMute();
              }
            } catch {
              // ignore
            }
            const curVideoId = validYtIdRef.current;
            if (curVideoId && playbackRef.current.playing) {
              lastLoadKeyRef.current = `${curVideoId}:${playbackRef.current.seekToken}`;
              try {
                if (curVideoId !== initialVideoId) {
                  playerRef.current?.loadVideoById({
                    videoId: curVideoId,
                    startSeconds: Math.max(0, Math.floor(playbackRef.current.startAtSeconds)),
                  });
                } else {
                  playerRef.current?.playVideo();
                }
              } catch {
                // ignore
              }
            } else if (curVideoId) {
              lastLoadKeyRef.current = `${curVideoId}:${playbackRef.current.seekToken}`;
            }
            setReady(true);
          },
          onStateChange: (evt) => {
            if (cancelled) return;
            ytStateRef.current = evt.data;
            // -1 unstarted, 0 ended, 1 playing, 2 paused, 3 buffering, 5 cued
            if (evt.data === 1) {
              updateStatus('playing');
            } else if (evt.data === 3) {
              updateStatus('loading');
            } else if (evt.data === 2 || evt.data === 0) {
              updateStatus(playbackRef.current.playing ? 'paused' : 'idle');
            } else if (evt.data === 5) {
              updateStatus('idle');
            }
          },
          onError: (evt) => {
            if (cancelled) return;
            // Ignore spurious init errors when no song is loaded yet
            if (!validYtIdRef.current) return;
            ytStateRef.current = -1;
            updateStatus('error');
            onErrorRef.current(evt.data);
          },
        },
      });
      playerRef.current = player;
      applyIframePermissions(player);
    };

    void preloadYouTubeIframeAPI().then(mountPlayer);

    return () => {
      cancelled = true;
      lastLoadKeyRef.current = '';
      recentGestureLoadRef.current = null;
      ytStateRef.current = -1;
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
      setReady(false);
      updateStatus('idle');
    };
  }, [audioUnlocked, hasSeenVideoId]);

  // Synchronous user-gesture playback trigger (crucial for Chrome/Safari autoplay policies)
  useImperativeHandle(
    ref,
    () => ({
      unlockAndPlay: (explicitVideoId?: string, explicitStart?: number) => {
        const player = playerRef.current;
        const targetId = explicitVideoId
          ? parseYouTubeId(explicitVideoId)
          : validYtIdRef.current;
        if (!player || !targetId) return;
        const startSec = Math.max(
          0,
          Math.floor(
            typeof explicitStart === 'number'
              ? explicitStart
              : playbackRef.current.startAtSeconds
          )
        );
        try {
          player.setVolume(playbackRef.current.volume);
          if (mutedRef.current) {
            player.mute();
          } else {
            player.unMute();
          }
          // Avoid double-loading if same song is already loaded & just paused
          if (explicitVideoId && targetId !== validYtIdRef.current) {
            recentGestureLoadRef.current = { videoId: targetId, startSec, at: Date.now() };
            player.loadVideoById({ videoId: targetId, startSeconds: startSec });
          } else if (ytStateRef.current === 2) {
            recentGestureLoadRef.current = { videoId: targetId, startSec, at: Date.now() };
            player.playVideo();
          } else {
            recentGestureLoadRef.current = { videoId: targetId, startSec, at: Date.now() };
            player.loadVideoById({ videoId: targetId, startSeconds: startSec });
            player.playVideo();
          }
          updateStatus('loading');
        } catch {
          // Player still initializing; state sync effect will take over onReady
        }
      },
      retryPlay: () => {
        const player = playerRef.current;
        const targetId = validYtIdRef.current;
        if (!player || !targetId) return;
        const startSec = Math.max(0, Math.floor(playbackRef.current.startAtSeconds));
        try {
          player.setVolume(playbackRef.current.volume);
          if (mutedRef.current) player.mute();
          else player.unMute();
          recentGestureLoadRef.current = { videoId: targetId, startSec, at: Date.now() };
          const curState = player.getPlayerState?.() ?? -1;
          if (curState === 2 || curState === 5) {
            player.playVideo();
          } else {
            player.loadVideoById({
              videoId: targetId,
              startSeconds: startSec,
            });
          }
          updateStatus('loading');
        } catch {
          // ignore
        }
      },
      pause: () => {
        recentGestureLoadRef.current = null;
        try {
          playerRef.current?.pauseVideo();
        } catch {
          // ignore
        }
      },
    }),
    []
  );

  // Synchronize video load, seek, play/pause, volume from authoritative server state
  useEffect(() => {
    const player = playerRef.current;
    if (!ready || !player || !validYtId) return;

    const loadKey = `${validYtId}:${playback.seekToken}`;
    const startSec = Math.max(0, Math.floor(playback.startAtSeconds));
    try {
      player.setVolume(playback.volume);
      if (muted) {
        player.mute();
      } else {
        player.unMute();
      }

      if (loadKey !== lastLoadKeyRef.current) {
        lastLoadKeyRef.current = loadKey;
        if (playback.playing) {
          const recent = recentGestureLoadRef.current;
          const justLoadedByGesture =
            recent &&
            recent.videoId === validYtId &&
            recent.startSec === startSec &&
            Date.now() - recent.at < 1400;
          if (justLoadedByGesture) {
            recentGestureLoadRef.current = null;
            const curState = player.getPlayerState?.() ?? ytStateRef.current;
            if (curState !== 1 && curState !== 3) {
              player.playVideo();
            }
          } else {
            updateStatus('loading');
            player.loadVideoById({
              videoId: validYtId,
              startSeconds: startSec,
            });
          }
        } else {
          recentGestureLoadRef.current = null;
          updateStatus('idle');
          player.cueVideoById({
            videoId: validYtId,
            startSeconds: startSec,
          });
        }
      } else if (playback.playing) {
        const curState = player.getPlayerState?.() ?? ytStateRef.current;
        if (curState !== 1 && curState !== 3) {
          updateStatus('loading');
          player.playVideo();
        }
      } else {
        recentGestureLoadRef.current = null;
        player.pauseVideo();
        updateStatus('idle');
      }
    } catch {
      // YouTube player transitioning
    }
  }, [
    ready,
    validYtId,
    playback.seekToken,
    playback.startAtSeconds,
    playback.playing,
    playback.volume,
    muted,
  ]);

  // Autoplay watchdog: detect if browser silently blocked unmuted playback & retry once before surfacing prompt
  useEffect(() => {
    if (!ready || !audioUnlocked || muted || !playback.playing || !validYtId) return;
    if (playback.embedErrorCode !== null) return;
    if (status === 'playing' || status === 'error') return;

    const retryTimer = window.setTimeout(() => {
      const player = playerRef.current;
      if (!player) return;
      const st = player.getPlayerState?.() ?? ytStateRef.current;
      if (st === 1) {
        updateStatus('playing');
        return;
      }
      try {
        player.unMute();
        player.setVolume(playbackRef.current.volume);
        player.playVideo();
      } catch {
        // ignore
      }
    }, 1800);

    const blockTimer = window.setTimeout(() => {
      const player = playerRef.current;
      const st = player?.getPlayerState?.() ?? ytStateRef.current;
      if (st === 1) {
        updateStatus('playing');
      } else if (st !== 3 && playbackRef.current.playing && !mutedRef.current) {
        updateStatus('blocked');
      }
    }, 4400);

    return () => {
      window.clearTimeout(retryTimer);
      window.clearTimeout(blockTimer);
    };
  }, [
    ready,
    audioUnlocked,
    muted,
    playback.playing,
    playback.seekToken,
    playback.embedErrorCode,
    validYtId,
    status,
  ]);

  const isRevealed = !audioOnly && playback.videoRevealed && Boolean(song);
  const hasError = playback.embedErrorCode !== null;
  const externalUrl = validYtId
    ? `https://www.youtube.com/watch?v=${validYtId}&t=${Math.max(0, Math.floor(playback.startAtSeconds))}s`
    : null;

  // Keep blind audio container at REAL in-viewport size and full opacity behind an opaque shield
  // so Chrome/Safari/YouTube never throttle or suppress off-screen/zero-opacity iframes,
  // while guaranteeing zero video/title leak before reveal!
  const blindWrapperClass = audioOnly
    ? status === 'blocked' && !muted && playback.playing
      ? 'relative w-full overflow-hidden rounded-xl border border-[#F5A524]/70 bg-[#07111F]'
      : 'pointer-events-none fixed bottom-0 left-0 z-0 h-[180px] w-[320px] overflow-hidden'
    : 'pointer-events-none fixed bottom-0 left-0 z-0 h-[180px] w-[320px] overflow-hidden';

  const isInteractiveBlockedInDj =
    audioOnly && status === 'blocked' && !muted && playback.playing && !hasError;

  return (
    <div
      data-testid={audioOnly ? 'dj-youtube-audio-player' : 'beamer-youtube-player'}
      data-yt-status={status}
      className={
        isRevealed
          ? 'relative w-full max-w-4xl overflow-hidden rounded-2xl border-2 border-warm-strong bg-[#07111F] transition-all duration-300 shadow-2xl'
          : blindWrapperClass
      }
      aria-hidden={!isRevealed && !isInteractiveBlockedInDj}
    >
      <div className={isInteractiveBlockedInDj ? 'relative h-[120px] w-full bg-[#07111F]' : 'aspect-video w-full bg-[#07111F] relative'}>
        <div ref={hostRef} className="h-full w-full" />

        {/* Opaque blind cover mask: hides YouTube frame & title while keeping iframe opacity: 1 */}
        {!isRevealed && !isInteractiveBlockedInDj && (
          <div
            className="pointer-events-none absolute inset-0 z-10 bg-[#07111F]"
            aria-hidden="true"
          />
        )}

        {/* Revealed Error Fallback */}
        {isRevealed && hasError && song && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0F1E33] p-8 text-center">
            <Music className="h-14 w-14 text-[#F5A524]" aria-hidden="true" />
            <h4 className="mt-4 font-display text-3xl font-bold text-[#F7F3EB]">
              {t.ytFallbackTitle} (Code {playback.embedErrorCode})
            </h4>
            <p className="mt-2 max-w-xl text-lg text-[#CBD7E6]">{t.ytFallbackDesc}</p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
              {externalUrl && (
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F5A524] px-6 py-3.5 text-lg font-bold text-[#07111F] hover:bg-[#FFB63D]"
                >
                  <ExternalLink className="h-5 w-5" aria-hidden="true" />
                  <span>{t.openInYouTube}</span>
                </a>
              )}
              <button
                type="button"
                onClick={onTriggerRiff}
                className="inline-flex items-center gap-2 rounded-xl border border-warm-strong bg-[#162A45] px-6 py-3.5 text-lg font-semibold text-[#F7F3EB] hover:border-[#2EC4B6]"
              >
                <Volume2 className="h-5 w-5 text-[#2EC4B6]" aria-hidden="true" />
                <span>{t.playRiffFallback}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {isRevealed && song && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-warm-strong bg-[#0F1E33] px-7 py-5">
          <div className="min-w-0">
            <p className="font-display text-3xl sm:text-4xl font-bold text-[#F7F3EB] leading-tight">
              {song.title}
            </p>
            <p className="mt-1 text-lg sm:text-xl font-medium text-[#CBD7E6]">
              {song.artist} <span aria-hidden="true">·</span> {song.year}{' '}
              <span aria-hidden="true">·</span> {song.genre}
            </p>
          </div>
          {externalUrl && (
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-warm-strong bg-[#162A45] px-4 py-2.5 text-sm font-semibold text-[#F7F3EB] hover:border-[#F5A524] whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-4 w-4 text-[#F5A524]" aria-hidden="true" />
              <span>{t.openInYouTube}</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
});
