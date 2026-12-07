import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  Hand,
  Home,
  Maximize2,
  Minimize2,
  Music,
  Play,
  Shell,
  Trophy,
  Volume2,
  VolumeX,
  Wine,
  XCircle,
} from 'lucide-react';
import { soundEngine } from '../client/soundEngine';
import { useShowSocket } from '../client/useShowSocket';
import { FisterraStage3D, type CameraPreset } from '../components/FisterraStage3D';
import { QrCodeCard } from '../components/QrCodeCard';
import {
  YouTubeStagePlayer,
  type YouTubePlayerStatus,
  type YouTubeStagePlayerHandle,
} from '../components/YouTubeStagePlayer';
import {
  formatScore,
  formatWifiQrPayload,
  getModeLabel,
  getQuestionTranslation,
  getSongHint,
  resolvePublicJoinUrl,
  tallyAudienceVotes,
} from '../shared/gameLogic';
import { formatCaminoTag, LANG_LABELS, UI_STRINGS } from '../shared/i18n';
import type { ActiveReaction, Lang, ReactionKind, SoundEffectKind } from '../shared/types';
import {
  LOGO_ASSET_PATH,
  MILLIONAIRE_LADDER,
  SAFETY_NET_INDICES,
  WIFI_PASSWORD,
  WIFI_SSID,
} from '../shared/types';

interface BeamerViewProps {
  lang: Lang;
  navigate: (path: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function BeamerView({ lang: fallbackLang, navigate }: BeamerViewProps) {
  const isPreview = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('preview') === '1';
  }, []);

  const [audioUnlocked, setAudioUnlocked] = useState(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' || params.get('preview') === '1';
  });
  const [muted, setMuted] = useState(() => isPreview);
  const [dockOpen, setDockOpen] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('AUTO');
  const [localLangOverride, setLocalLangOverride] = useState<Lang | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [ytStatus, setYtStatus] = useState<YouTubePlayerStatus>('idle');
  const ytPlayerRef = useRef<YouTubeStagePlayerHandle | null>(null);

  const effectiveMuted = isPreview || muted;

  // 3D FX triggers
  const [confettiTrigger, setConfettiTrigger] = useState(0);
  const [confettiColor, setConfettiColor] = useState<string | null>(null);
  const [flashTrigger, setFlashTrigger] = useState(0);
  const [reactionTrigger, setReactionTrigger] = useState(0);
  const [reactions, setReactions] = useState<ActiveReaction[]>([]);
  const [nowTick, setNowTick] = useState(() => Date.now());

  const handleFx = useCallback(
    (kind: SoundEffectKind, meta: Record<string, unknown>) => {
      if (kind === 'CONFETTI') {
        setConfettiColor(typeof meta.color === 'string' ? meta.color : null);
        setConfettiTrigger((n) => n + 1);
      } else if (kind === 'LIGHTHOUSE_FLASH') {
        setFlashTrigger((n) => n + 1);
      }
      if (audioUnlocked && !effectiveMuted) {
        soundEngine.play(kind, meta);
      }
    },
    [audioUnlocked, effectiveMuted]
  );

  const handleReaction = useCallback((reaction: ActiveReaction) => {
    setReactions((prev) => [...prev.slice(-18), reaction]);
    setReactionTrigger((n) => n + 1);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
    }, 3400);
  }, []);

  const { state, connected, clockOffsetMs, send } = useShowSocket({
    role: 'beamer',
    isPreview,
    onFx: handleFx,
    onReaction: handleReaction,
  });

  // Notify server whenever real Beamer unlocks/mutes audio so DJ desk avoids echo automatically
  useEffect(() => {
    if (isPreview || !connected) return;
    send({ type: 'beamer:audioState', audioReady: audioUnlocked && !effectiveMuted });
  }, [isPreview, connected, audioUnlocked, effectiveMuted, send]);

  // Mirror state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = audioUnlocked ? 'playing' : 'title';
    return () => {
      delete document.body.dataset.state;
    };
  }, [audioUnlocked]);

  // Activate stage handler (Enter / Space / button click)
  const activateStage = useCallback(() => {
    soundEngine.unlock();
    soundEngine.setMuted(false);
    setAudioUnlocked(true);
    if (state?.youtube.playing && state.activeSong) {
      ytPlayerRef.current?.unlockAndPlay(
        state.activeSong.youtubeId,
        state.youtube.startAtSeconds
      );
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  }, [state?.youtube.playing, state?.youtube.startAtSeconds, state?.activeSong]);

  useEffect(() => {
    if (isPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!audioUnlocked && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        activateStage();
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        setMuted((prev) => {
          soundEngine.setMuted(!prev);
          return !prev;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [audioUnlocked, activateStage, isPreview]);

  // Track fullscreen status
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Keep fallback riff started/stopped accurately with audio unlock & mute state
  useEffect(() => {
    if (state?.youtube.fallbackRiffActive && !effectiveMuted && audioUnlocked) {
      soundEngine.unlock();
      soundEngine.startRiff(state.activeSong?.riffPreset ?? 0);
    } else {
      soundEngine.stopRiff();
    }
  }, [state?.youtube.fallbackRiffActive, state?.activeSong?.riffPreset, effectiveMuted, audioUnlocked]);

  // Heartbeat ticks during 5-second Steal
  useEffect(() => {
    if (state?.phase === 'STEAL_WINDOW' && state.stealEndsAt && audioUnlocked && !effectiveMuted) {
      const endsAt = state.stealEndsAt;
      soundEngine.startStealTicks(() => endsAt - (Date.now() + clockOffsetMs));
      return () => soundEngine.stopStealTicks();
    }
    soundEngine.stopStealTicks();
  }, [state?.phase, state?.stealEndsAt, clockOffsetMs, audioUnlocked, effectiveMuted]);

  // Timer tick for steal & audience poll countdowns
  const hasTimer = Boolean(state?.stealEndsAt || state?.millionaire.audienceVotingEndsAt);
  useEffect(() => {
    if (!hasTimer) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [hasTimer]);

  const activeLang: Lang = localLangOverride ?? state?.beamerLang ?? fallbackLang;
  const subLang: Lang | null =
    state?.beamerSubtitleLang && state.beamerSubtitleLang !== activeLang
      ? state.beamerSubtitleLang
      : null;

  const t = UI_STRINGS[activeLang];
  const tSub = subLang ? UI_STRINGS[subLang] : null;

  const phase = state?.phase ?? 'LOBBY';
  const isSolo = state?.mode === 'SOLO_HYBRID';

  const joinUrlInfo = useMemo(
    () =>
      resolvePublicJoinUrl(
        state?.lanJoinUrl,
        typeof window !== 'undefined' ? window.location.origin : ''
      ),
    [state?.lanJoinUrl]
  );
  const joinUrl = joinUrlInfo.url;

  const activeModeLabel = useMemo(() => {
    const cfg = state?.gameModes?.find((m) => m.id === state.activeModeId);
    if (cfg) return getModeLabel(cfg, activeLang);
    if (state?.mode === 'TEAM_MILLIONAIRE') return t.modeMillionaire;
    if (state?.mode === 'SOLO_HYBRID') return t.modeSolo;
    return t.modeSong;
  }, [state?.gameModes, state?.activeModeId, state?.mode, activeLang, t]);

  const barName = state?.settings?.barName?.trim() || t.brand;
  const barSubtitle = state?.settings?.barSubtitle?.trim() || 'Avenida da Coruña 63';
  const wifiSsid = state?.wifiSsid || WIFI_SSID;
  const wifiPassword = state?.wifiPassword || WIFI_PASSWORD;

  const wifiPayload = useMemo(
    () => formatWifiQrPayload(state?.wifiSsid ?? WIFI_SSID, state?.wifiPassword ?? WIFI_PASSWORD),
    [state?.wifiSsid, state?.wifiPassword]
  );

  const stealRemaining = state?.stealEndsAt
    ? Math.max(0, (state.stealEndsAt - (nowTick + clockOffsetMs)) / 1000)
    : 0;
  const audienceRemaining = state?.millionaire.audienceVotingEndsAt
    ? Math.max(0, (state.millionaire.audienceVotingEndsAt - (nowTick + clockOffsetMs)) / 1000)
    : 0;

  const sortedTeams = [...(state?.teams ?? [])].sort((a, b) => b.score - a.score);
  const sortedPlayers = [...(state?.players ?? [])]
    .filter((p) => p.role !== 'SPECTATOR')
    .sort((a, b) => b.score - a.score);

  const rankedEntries = isSolo
    ? sortedPlayers.map((p) => ({
        id: p.id,
        name: p.nickname,
        color: p.avatarColor,
        score: p.score,
        meta: [formatCaminoTag(p.caminoRoute, t), p.country].filter(Boolean).join(' · '),
        avgMs: p.avgReactionMs,
      }))
    : sortedTeams.map((tm) => ({
        id: tm.id,
        name: tm.name,
        color: tm.color,
        score: tm.score,
        meta: `${(state?.players ?? []).filter((p) => p.teamId === tm.id && p.connected).length} ${t.players}`,
        avgMs: tm.avgReactionMs,
      }));

  const isQuestionOverlay =
    (phase === 'QUESTION_OPEN' ||
      phase === 'QUESTION_LOCKED' ||
      (phase === 'REVEAL' && state?.millionaire.revealCorrect)) &&
    Boolean(state?.activeQuestion);

  const isSongRevealOverlay = phase === 'REVEAL' && Boolean(state?.youtube.videoRevealed);

  const audienceTally = state ? tallyAudienceVotes(state.millionaire.audienceVotes) : null;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const renderReactionIcon = (kind: ReactionKind) => {
    switch (kind) {
      case 'APPLAUSE':
        return <Hand className="h-5 w-5 text-[#F5A524]" />;
      case 'LANTERN':
        return <Flame className="h-5 w-5 text-[#E85D3F]" />;
      case 'CHEERS':
        return <Wine className="h-5 w-5 text-[#F5A524]" />;
      case 'SHELL':
        return <Shell className="h-5 w-5 text-[#2EC4B6]" />;
      case 'MUSIC':
        return <Music className="h-5 w-5 text-[#A78BFA]" />;
    }
  };

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#07111F] text-[#F7F3EB] select-none"
      data-phase={phase}
      data-mode={state?.mode ?? 'TEAM_SONG'}
    >
      {/* Hidden (full 320x180 opacity:1 behind opaque shield & 3D stage) / Revealed Official YouTube IFrame Player */}
      <div
        className={
          isSongRevealOverlay
            ? `pointer-events-auto fixed inset-0 z-20 flex flex-col items-center justify-center p-6 ${
                isPreview || !dockOpen ? 'pb-6' : 'pb-28'
              }`
            : 'pointer-events-none'
        }
        style={
          isSongRevealOverlay
            ? { backgroundColor: 'rgba(7, 17, 31, 0.78)' }
            : undefined
        }
      >
        {isSongRevealOverlay && state && (
          <div className="mb-4 text-center">
            {state.songResult.winnerName ? (
              <p
                className="inline-flex items-center gap-3 rounded-2xl border-2 border-warm-strong px-7 py-3 font-display text-3xl sm:text-4xl font-bold"
                style={{
                  backgroundColor: 'rgba(10, 22, 39, 0.96)',
                  color: state.songResult.color ?? '#22C55E',
                }}
              >
                <CheckCircle2 className="h-8 w-8 text-[#22C55E]" aria-hidden="true" />
                <span>
                  {state.songResult.status === 'STEAL_CORRECT'
                    ? t.stealWinLabel
                    : t.correctLabel}{' '}
                  · {state.songResult.winnerName} (+{state.songResult.pointsAwarded} {t.points})
                </span>
              </p>
            ) : state.songResult.status === 'TIMEOUT' ? (
              <p
                className="inline-flex items-center gap-3 rounded-2xl border-2 border-[#E85D3F]/75 px-7 py-3 font-display text-3xl font-bold text-[#E85D3F]"
                style={{ backgroundColor: 'rgba(10, 22, 39, 0.96)' }}
              >
                <XCircle className="h-7 w-7" aria-hidden="true" />
                <span>{t.timeoutLabel}</span>
              </p>
            ) : (
              <p
                className="rounded-2xl border-2 border-warm-strong px-7 py-2.5 font-display text-2xl sm:text-3xl font-bold text-[#F5A524]"
                style={{ backgroundColor: 'rgba(10, 22, 39, 0.96)' }}
              >
                {t.songRevealed}
              </p>
            )}
          </div>
        )}

        <YouTubeStagePlayer
          ref={ytPlayerRef}
          song={state?.activeSong ?? null}
          playback={
            state?.youtube ?? {
              songId: null,
              playing: false,
              videoRevealed: false,
              volume: 85,
              seekToken: 0,
              startAtSeconds: 0,
              embedErrorCode: null,
              fallbackRiffActive: false,
            }
          }
          audioUnlocked={audioUnlocked}
          muted={effectiveMuted}
          t={t}
          onStatusChange={setYtStatus}
          onEmbedError={(code) => {
            if (!isPreview) send({ type: 'beamer:ytError', code });
          }}
          onTriggerRiff={() => {
            if (isPreview) return;
            soundEngine.unlock();
            soundEngine.startRiff(state?.activeSong?.riffPreset ?? 0);
          }}
        />
      </div>

      {/* Isolated Full-Bleed 3D Cabo Fisterra Stage */}
      <FisterraStage3D
        phase={phase}
        isPlayingAudio={Boolean(state?.youtube.playing || state?.youtube.fallbackRiffActive)}
        teams={state?.teams ?? []}
        activeBuzzerTeamId={state?.buzzerWinner?.teamId ?? null}
        activeBuzzerColor={state?.buzzerWinner?.color ?? null}
        stealActive={phase === 'STEAL_WINDOW'}
        stealTargetTeamId={state?.stealTargetTeamId ?? null}
        cameraPreset={cameraPreset}
        confettiTrigger={confettiTrigger}
        confettiColor={confettiColor}
        flashTrigger={flashTrigger}
        reactionTrigger={reactionTrigger}
      />

      {/* Floating Audience Reaction Particles (DOM ribbons over 3D scene) */}
      <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
        {reactions.map((r) => (
          <div
            key={r.id}
            className="animate-float-reaction absolute bottom-20 flex items-center gap-2.5 rounded-xl border border-warm-strong px-4 py-2 text-base font-bold text-[#F7F3EB]"
            style={{
              left: `${r.x}%`,
              backgroundColor: 'rgba(10, 22, 39, 0.94)',
            }}
          >
            {renderReactionIcon(r.kind)}
            <span>{r.senderName}</span>
          </div>
        ))}
      </div>

      {/* Top High-Contrast Projector Perimeter Strip (zero backdrop-filter over WebGL!) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-5 pt-4">
        <div
          className="flex items-center gap-3.5 rounded-2xl border border-warm-strong px-4 py-2.5"
          style={{ backgroundColor: 'rgba(7, 17, 31, 0.92)' }}
        >
          <img
            src={LOGO_ASSET_PATH}
            alt="World Family Bar"
            className="h-11 w-11 rounded-full object-cover border-2 border-warm-strong"
          />
          <div>
            <p className="font-display text-xl sm:text-2xl font-bold leading-tight text-[#F7F3EB]">
              {barName}
            </p>
            <p className="text-sm font-semibold text-[#CBD7E6]">
              Fisterra <span aria-hidden="true">·</span> {activeModeLabel}
              <span aria-hidden="true"> · </span>
              {t.roundLabel} {state?.roundNumber ?? 1}
            </p>
          </div>
        </div>

        {/* High-Visibility Live Score Strip (top-right) */}
        {state && phase !== 'LOBBY' && phase !== 'PODIUM' && (
          <div
            className="flex items-center gap-6 rounded-2xl border border-warm-strong px-5 py-3 tabular-nums"
            style={{ backgroundColor: 'rgba(7, 17, 31, 0.92)' }}
          >
            {rankedEntries.slice(0, 4).map((entry) => (
              <div key={entry.id} className="flex items-center gap-2.5">
                <span
                  className="h-4 w-4 rounded-sm shrink-0"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-base font-bold text-[#CBD7E6] max-w-[140px] truncate">
                  {entry.name}
                </span>
                <span className="font-mono text-xl font-extrabold text-[#F5A524]">
                  {formatScore(entry.score)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PHASE: LOBBY — Flanking Dual QR Cards leaving 3D Cabo Fisterra Center Clear */}
      {audioUnlocked && phase === 'LOBBY' && (
        <div
          className={`pointer-events-none fixed inset-0 z-10 flex flex-col justify-between px-6 pt-22 ${
            isPreview || !dockOpen ? 'pb-6' : 'pb-28'
          }`}
        >
          <div className="mx-auto flex w-full max-w-[1520px] flex-1 items-center justify-between gap-6">
            <div className="pointer-events-auto">
              <QrCodeCard
                value={wifiPayload}
                size={212}
                label={t.qrWifiStep}
                accent="#2EC4B6"
                sublabel={wifiSsid}
                caption={`${t.wifiPassword}: ${wifiPassword} · ${t.qrWifiHint}`}
              />
            </div>

            {/* Quiet centered upper label leaving the 3D lighthouse & disco ball unobstructed */}
            <div className="hidden lg:flex flex-col items-center self-start -mt-4 text-center px-2">
              <h1
                className="font-display text-3xl xl:text-4xl font-extrabold tracking-tight text-[#F7F3EB] whitespace-nowrap"
                style={{
                  textShadow:
                    '0 3px 22px rgba(7,17,31,0.98), 0 1px 6px rgba(7,17,31,1)',
                }}
              >
                {barName} · Finis Terrae
              </h1>
              <p
                className="mt-2 rounded-xl border border-warm px-4 py-1 text-sm xl:text-lg font-bold text-[#F5A524] shadow-lg"
                style={{ backgroundColor: 'rgba(7, 17, 31, 0.80)' }}
              >
                {barSubtitle} <span aria-hidden="true">·</span> Español · English · Deutsch
              </p>
            </div>

            <div className="pointer-events-auto">
              <QrCodeCard
                value={joinUrl}
                size={212}
                label={t.qrJoinStep}
                accent="#F5A524"
                sublabel={joinUrl.replace(/^https?:\/\//, '')}
                caption={
                  joinUrlInfo.isPrivateDevPreview
                    ? activeLang === 'es'
                      ? 'Vista privada · Abre la app vía Deploy/Compartir para móviles'
                      : activeLang === 'en'
                        ? 'Private preview · Open via Deploy/Share for guest phones'
                        : 'Private Vorschau · Für Handys erst über Deploy/Teilen öffnen'
                    : t.qrJoinHint
                }
              />
            </div>
          </div>

          {/* Bottom High-Readability Team Roster Strip */}
          {state && (
            <div
              className="mx-auto flex flex-wrap items-center justify-center gap-x-7 gap-y-2 rounded-2xl border-2 border-warm-strong px-7 py-3.5 text-base sm:text-lg"
              style={{ backgroundColor: 'rgba(7, 17, 31, 0.93)' }}
            >
              <span className="font-mono text-base sm:text-lg font-bold text-[#F5A524] tabular-nums">
                {t.waitingPlayers}: {state.counts.connectedPlayers + state.counts.connectedSpectators}
              </span>
              {!isSolo &&
                state.teams.map((tm) => {
                  const members = state.players.filter(
                    (p) => p.teamId === tm.id && p.connected
                  );
                  return (
                    <div key={tm.id} className="flex items-center gap-2.5 text-base sm:text-lg">
                      <span
                        className="h-4 w-4 rounded-sm shrink-0"
                        style={{ backgroundColor: tm.color }}
                      />
                      <span className="font-bold text-[#F7F3EB]">{tm.name}</span>
                      <span className="text-[#CBD7E6] font-mono font-semibold tabular-nums">
                        ({members.length})
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* PHASE: SONG_PLAYING — Unobstructed 3D Turntable + Large Readable Hint */}
      {audioUnlocked && phase === 'SONG_PLAYING' && state?.activeSong && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-10 flex flex-col items-center px-6 text-center ${
            isPreview || !dockOpen ? 'bottom-8' : 'bottom-28'
          }`}
        >
          <div
            className="w-full max-w-4xl rounded-3xl border-2 border-warm-strong px-9 py-6 shadow-2xl"
            style={{ backgroundColor: 'rgba(7, 17, 31, 0.94)' }}
          >
            <p className="text-base sm:text-lg font-bold tracking-wide text-[#2EC4B6]">
              {t.modeSong}
              {!isPreview && !effectiveMuted && ytStatus === 'playing' && (
                <span className="ml-3 text-[#22C55E]">· ♪ Audio aktiv</span>
              )}
            </p>
            <h2 className="mt-1.5 font-display text-4xl sm:text-5xl font-extrabold text-[#F7F3EB] leading-tight">
              {t.songBlindListening}
            </h2>
            {tSub && (
              <p className="mt-1.5 text-xl sm:text-2xl font-medium text-[#CBD7E6]">
                {tSub.songBlindListening}
              </p>
            )}
            {getSongHint(state.activeSong, activeLang) && (
              <p className="mt-4 text-2xl sm:text-3xl font-bold text-[#F5A524] leading-snug">
                {t.songHintLabel}: {getSongHint(state.activeSong, activeLang)}
              </p>
            )}
            {subLang && getSongHint(state.activeSong, subLang) && (
              <p className="mt-1.5 text-lg sm:text-xl font-medium text-[#CBD7E6] leading-snug">
                {getSongHint(state.activeSong, subLang)}
              </p>
            )}
            {!isPreview && !effectiveMuted && state.youtube.playing && ytStatus === 'blocked' && state.youtube.embedErrorCode === null && (
              <div className="pointer-events-auto mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => ytPlayerRef.current?.retryPlay()}
                  className="inline-flex items-center gap-2.5 rounded-xl bg-[#F5A524] px-6 py-3 text-lg font-bold text-[#07111F] hover:bg-[#FFB63D]"
                >
                  <Volume2 className="h-5 w-5" aria-hidden="true" />
                  <span>
                    {activeLang === 'es'
                      ? 'Haz clic para iniciar el audio de YouTube'
                      : activeLang === 'en'
                        ? 'Click to start YouTube audio'
                        : 'Klick für YouTube-Ton'}
                  </span>
                </button>
              </div>
            )}
            {state.youtube.embedErrorCode !== null && (
              <p className="mt-3 text-base font-bold text-[#E85D3F]">
                {t.ytFallbackTitle} (Code {state.youtube.embedErrorCode})
              </p>
            )}
          </div>
        </div>
      )}

      {/* PHASE: BUZZED — Dramatic Team Lock Spotlight */}
      {audioUnlocked && phase === 'BUZZED' && state?.buzzerWinner && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center px-6 ${
            isPreview || !dockOpen ? 'bottom-8' : 'bottom-28'
          }`}
        >
          <div
            className="w-full max-w-4xl rounded-3xl border-4 px-10 py-7 text-center shadow-2xl"
            style={{
              backgroundColor: 'rgba(7, 17, 31, 0.96)',
              borderColor: state.buzzerWinner.color,
            }}
          >
            <p className="text-base sm:text-lg font-bold tracking-wide text-[#CBD7E6]">
              {state.buzzerWinner.isSteal ? t.stealCountdown : t.buzzedBy}
            </p>
            <h2
              className="mt-1.5 font-display text-6xl sm:text-7xl font-extrabold leading-tight"
              style={{ color: state.buzzerWinner.color }}
            >
              {state.buzzerWinner.teamName ?? state.buzzerWinner.playerName}
            </h2>
            <p className="mt-3 font-mono text-2xl sm:text-3xl font-bold text-[#F7F3EB] tabular-nums">
              {state.buzzerWinner.playerName} <span aria-hidden="true">·</span>{' '}
              {t.reactionTime}: {state.buzzerWinner.reactionMs} ms
            </p>
            {state.buzzerLog.length > 1 && (
              <p className="mt-3 font-mono text-base sm:text-lg font-medium text-[#CBD7E6] tabular-nums">
                {state.buzzerLog
                  .slice(1, 5)
                  .map((b) => `${b.teamName ?? b.playerName} +${b.deltaFromFirstMs} ms`)
                  .join(' · ')}
              </p>
            )}
          </div>
        </div>
      )}

      {/* PHASE: STEAL_WINDOW — Dramatic 5.0s Steal Countdown */}
      {audioUnlocked && phase === 'STEAL_WINDOW' && state && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center px-6 ${
            isPreview || !dockOpen ? 'bottom-8' : 'bottom-28'
          }`}
        >
          <div
            className="w-full max-w-3xl rounded-3xl border-4 border-[#E85D3F] px-10 py-7 text-center shadow-2xl"
            style={{ backgroundColor: 'rgba(7, 17, 31, 0.96)' }}
          >
            <p className="font-display text-xl sm:text-2xl font-extrabold text-[#E85D3F]">
              {t.stealCountdown}
              {tSub ? ` · ${tSub.stealCountdown}` : ''}
            </p>
            <p className="mt-1 font-mono text-8xl sm:text-9xl font-extrabold text-[#F5A524] tabular-nums leading-none">
              {stealRemaining.toFixed(1)}s
            </p>
            <p className="mt-3 font-display text-3xl sm:text-4xl font-bold text-[#F7F3EB]">
              {state.stealTargetTeamId
                ? `${t.stealOnlyTeam} ${
                    state.teams.find((x) => x.id === state.stealTargetTeamId)?.name ?? ''
                  }`
                : t.stealOpenAll}
            </p>
          </div>
        </div>
      )}

      {/* PHASE: MILLIONAIRE QUESTION / LOCKED / REVEAL — Large High-Contrast Bar Projector Board */}
      {audioUnlocked && isQuestionOverlay && state && state.activeQuestion && (() => {
        const q = state.activeQuestion;
        const tr = getQuestionTranslation(q, activeLang);
        const trSub = subLang ? getQuestionTranslation(q, subLang) : null;
        return (
          <div
            className={`pointer-events-none fixed inset-0 z-20 flex items-end justify-center px-5 pt-22 ${
              isPreview || !dockOpen ? 'pb-6' : 'pb-28'
            }`}
          >
            <div className="mx-auto grid w-full max-w-[1560px] grid-cols-1 gap-5 lg:grid-cols-12 items-end">
              {/* Main Diamond Question Board */}
              <div className="space-y-3.5 lg:col-span-9 xl:col-span-10">
                {/* Live Audience Poll Chart when used */}
                {(state.millionaire.audienceVotingActive ||
                  (audienceTally && audienceTally.total > 0)) &&
                  audienceTally && (
                    <div
                      className="max-w-xl rounded-2xl border-2 border-[#2EC4B6]/70 p-4 shadow-xl"
                      style={{ backgroundColor: 'rgba(7, 17, 31, 0.95)' }}
                    >
                      <div className="flex items-center justify-between text-base sm:text-lg font-bold text-[#2EC4B6]">
                        <span>{t.jokerAudience}</span>
                        <span className="font-mono tabular-nums">
                          {state.millionaire.audienceVotingActive
                            ? `${Math.ceil(audienceRemaining)}s`
                            : `${audienceTally.total} votes`}
                        </span>
                      </div>
                      <div className="mt-3 grid grid-cols-4 gap-4 items-end h-28">
                        {OPTION_LETTERS.map((letter, idx) => {
                          const pct = audienceTally.percentages[idx];
                          return (
                            <div key={letter} className="flex flex-col items-center h-full justify-end">
                              <span className="font-mono text-base font-bold text-[#F7F3EB] tabular-nums mb-1">
                                {pct}%
                              </span>
                              <div className="w-full rounded-t bg-[#162A45] h-16 flex items-end overflow-hidden">
                                <div
                                  className="w-full bg-[#2EC4B6] transition-all duration-300"
                                  style={{ height: `${Math.max(4, pct)}%` }}
                                />
                              </div>
                              <span className="mt-1 font-mono text-base font-extrabold text-[#F5A524]">
                                {letter}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                {/* Question Diamond Banner (Large, readable across the bar) */}
                <div
                  className="millionaire-hex border-2 border-warm-strong px-10 sm:px-14 py-5 sm:py-6 text-center shadow-2xl"
                  style={{ backgroundColor: 'rgba(7, 17, 31, 0.96)' }}
                >
                  <p className="text-base sm:text-lg xl:text-xl font-bold tracking-wide text-[#F5A524] tabular-nums">
                    {t.categories[q.category]} <span aria-hidden="true">·</span>{' '}
                    {formatScore(MILLIONAIRE_LADDER[state.millionaire.stepIndex] ?? 100)}{' '}
                    {t.points}
                    {state.millionaire.activeTeamId && !isSolo && (
                      <>
                        <span aria-hidden="true"> · </span>
                        {state.teams.find((x) => x.id === state.millionaire.activeTeamId)?.name}
                      </>
                    )}
                  </p>
                  <h2 className="mt-2 font-display text-3xl sm:text-4xl xl:text-[42px] font-extrabold leading-tight text-[#F7F3EB]">
                    {tr.prompt}
                  </h2>
                  {trSub && trSub.prompt !== tr.prompt && (
                    <p className="mt-2 text-lg sm:text-xl xl:text-2xl font-medium leading-snug text-[#CBD7E6]">
                      {trSub.prompt}
                    </p>
                  )}
                </div>

                {/* 4 Diamond A/B/C/D Answers — NEVER truncated, big high-contrast type */}
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {tr.options.map((opt, idx) => {
                    const removed = state.millionaire.fiftyFiftyRemoved.includes(idx);
                    const revealed = state.millionaire.revealCorrect;
                    const isCorrect = revealed && q.correctIndex === idx;
                    const lockCount = Object.values(state.millionaire.answers).filter(
                      (a) => a.choiceIndex === idx
                    ).length;
                    const isHighlighted =
                      isCorrect || (lockCount > 0 && phase === 'QUESTION_LOCKED');

                    return (
                      <div
                        key={idx}
                        className="millionaire-hex flex min-h-[82px] sm:min-h-[94px] items-center justify-between gap-3 border-2 border-warm-strong px-9 sm:px-11 py-3.5 transition-opacity shadow-xl"
                        style={{
                          backgroundColor: removed
                            ? 'rgba(10, 20, 36, 0.45)'
                            : isCorrect
                              ? 'rgba(34, 197, 94, 0.96)'
                              : lockCount > 0 && phase === 'QUESTION_LOCKED'
                                ? 'rgba(245, 165, 36, 0.96)'
                                : 'rgba(13, 27, 46, 0.96)',
                          color: isHighlighted ? '#07111F' : '#F7F3EB',
                          opacity: removed ? 0.22 : 1,
                        }}
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <span
                            className="font-mono text-2xl sm:text-3xl font-extrabold shrink-0"
                            style={{
                              color: isHighlighted ? '#07111F' : '#F5A524',
                            }}
                          >
                            {OPTION_LETTERS[idx]}:
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xl sm:text-2xl xl:text-[26px] font-bold leading-snug break-words">
                              {removed ? '—' : opt}
                            </p>
                            {!removed && trSub && trSub.options[idx] !== opt && (
                              <p
                                className="mt-0.5 text-sm sm:text-base font-medium leading-tight break-words"
                                style={{
                                  color: isHighlighted ? 'rgba(7, 17, 31, 0.82)' : '#CBD7E6',
                                }}
                              >
                                {trSub.options[idx]}
                              </p>
                            )}
                          </div>
                        </div>
                        {isCorrect && <CheckCircle2 className="h-8 w-8 shrink-0" />}
                        {revealed && lockCount > 0 && !isCorrect && (
                          <span className="font-mono text-lg font-extrabold text-[#E85D3F] shrink-0">
                            ×{lockCount}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {state.millionaire.revealCorrect && tr.fact && (
                  <div
                    className="rounded-2xl border-2 border-warm-strong px-8 py-4 text-center text-lg sm:text-xl xl:text-2xl font-medium leading-snug text-[#F7F3EB] shadow-xl"
                    style={{ backgroundColor: 'rgba(13, 27, 46, 0.96)' }}
                  >
                    {tr.fact}
                  </div>
                )}
              </div>

              {/* 15-Step Camino Prize Ladder (right flank, scaled cleanly for 720p+ projectors) */}
              <aside
                className="hidden lg:block lg:col-span-3 xl:col-span-2 rounded-2xl border-2 border-warm-strong p-3 shadow-xl"
                style={{ backgroundColor: 'rgba(7, 17, 31, 0.94)' }}
              >
                <p className="mb-1.5 text-center text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F5A524]">
                  {t.prizeLadder}
                </p>
                <ol className="space-y-0.5 font-mono text-sm xl:text-base leading-tight tabular-nums">
                  {[...MILLIONAIRE_LADDER].reverse().map((amt, revIdx) => {
                    const realIdx = MILLIONAIRE_LADDER.length - 1 - revIdx;
                    const isCurrent = realIdx === state.millionaire.stepIndex;
                    const isSafety = SAFETY_NET_INDICES.has(realIdx);
                    return (
                      <li
                        key={realIdx}
                        className={`flex items-center justify-between rounded px-2.5 py-0.5 ${
                          isCurrent
                            ? 'bg-[#F5A524] font-extrabold text-[#07111F] text-base xl:text-lg py-1'
                            : isSafety
                              ? 'text-[#F7F3EB] font-bold'
                              : 'text-[#CBD7E6]'
                        }`}
                      >
                        <span>{realIdx + 1}</span>
                        <span>{formatScore(amt)}</span>
                      </li>
                    );
                  })}
                </ol>
              </aside>
            </div>
          </div>
        );
      })()}

      {/* PHASE: LEADERBOARD */}
      {audioUnlocked && phase === 'LEADERBOARD' && state && (
        <div
          className={`pointer-events-none fixed inset-0 z-20 flex items-center justify-center p-8 pt-22 ${
            isPreview || !dockOpen ? 'pb-8' : 'pb-28'
          }`}
        >
          <div
            className="w-full max-w-5xl rounded-3xl border-2 border-warm-strong px-9 py-7 shadow-2xl"
            style={{ backgroundColor: 'rgba(7, 17, 31, 0.95)' }}
          >
            <div className="flex items-center justify-between gap-4 border-b border-warm-strong pb-4">
              <div className="flex items-center gap-3.5">
                <Trophy className="h-9 w-9 text-[#F5A524]" aria-hidden="true" />
                <h2 className="font-display text-4xl sm:text-5xl font-extrabold text-[#F7F3EB]">
                  {t.tonight}
                </h2>
              </div>
              <span className="font-mono text-lg font-bold text-[#CBD7E6] tabular-nums">
                {t.roundLabel} {state.roundNumber}
              </span>
            </div>
            <ul className="mt-3 divide-y divide-[rgba(248,213,148,0.16)]">
              {rankedEntries.slice(0, 6).map((entry, idx) => (
                <li key={entry.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex items-center gap-4 min-w-0">
                    <span className="w-11 font-mono text-2xl sm:text-3xl font-extrabold text-[#F5A524] tabular-nums">
                      {idx + 1}.
                    </span>
                    <span
                      className="h-5 w-5 rounded-sm shrink-0"
                      style={{ backgroundColor: entry.color }}
                    />
                    <div className="min-w-0">
                      <p className="font-display text-2xl sm:text-3xl font-bold text-[#F7F3EB] truncate">
                        {entry.name}
                      </p>
                      <p className="text-sm sm:text-base font-medium text-[#CBD7E6]">
                        {entry.meta}
                        {entry.avgMs !== null ? ` · Ø ${entry.avgMs} ms` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-[#F5A524] tabular-nums shrink-0">
                    {formatScore(entry.score)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* PHASE: PODIUM — Top 3 Labels hovering cleanly over 3D Winners Podium */}
      {audioUnlocked && phase === 'PODIUM' && (
        <div className="pointer-events-none fixed inset-x-0 top-24 z-20 flex flex-col items-center px-6 text-center">
          <h2
            className="font-display text-5xl sm:text-6xl font-extrabold text-[#F5A524]"
            style={{ textShadow: '0 3px 22px rgba(7,17,31,0.98)' }}
          >
            {t.podiumTitle}
          </h2>
          <div className="mt-6 grid w-full max-w-4xl grid-cols-3 gap-5 items-end">
            {[1, 0, 2].map((rankIdx) => {
              const entry = rankedEntries[rankIdx];
              if (!entry) return <div key={rankIdx} />;
              const place = rankIdx + 1;
              return (
                <div
                  key={entry.id}
                  className={`rounded-2xl border-2 px-5 py-5 text-center shadow-2xl ${
                    place === 1
                      ? 'border-[#F5A524] -translate-y-4'
                      : 'border-warm-strong'
                  }`}
                  style={{ backgroundColor: 'rgba(7, 17, 31, 0.94)' }}
                >
                  <p className="font-mono text-base font-extrabold text-[#F5A524]">#{place}</p>
                  <p className="mt-1 font-display text-2xl sm:text-3xl font-extrabold text-[#F7F3EB] truncate">
                    {entry.name}
                  </p>
                  <p className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[#2EC4B6] tabular-nums">
                    {formatScore(entry.score)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Start / Audio-Unlock Overlay (supports ?autostart=1, Enter, Space) */}
      {!audioUnlocked && (
        <div
          className="fixed inset-0 z-40 flex flex-col items-center justify-center p-6 text-center"
          style={{ backgroundColor: 'rgba(7, 17, 31, 0.76)' }}
        >
          <div
            className="w-full max-w-xl rounded-3xl border-2 border-warm-strong p-9 shadow-2xl"
            style={{ backgroundColor: 'rgba(13, 27, 46, 0.97)' }}
          >
            <img
              src={LOGO_ASSET_PATH}
              alt="World Family Bar"
              className="mx-auto h-32 w-32 rounded-full object-cover border-2 border-[#F5A524]"
            />
            <h1 className="mt-5 font-display text-4xl font-extrabold text-[#F7F3EB]">
              World Family Bar · 3D Stage
            </h1>
            <p className="mt-3 text-lg leading-relaxed text-[#CBD7E6]">{t.activateStageDesc}</p>
            <button
              type="button"
              data-start="true"
              onClick={activateStage}
              className="mt-7 inline-flex w-full min-h-[62px] items-center justify-center gap-3 rounded-xl bg-[#F5A524] px-6 text-xl font-extrabold text-[#07111F] hover:bg-[#FFB63D] transition-colors"
            >
              <Play className="h-6 w-6" aria-hidden="true" />
              <span>{t.activateStage}</span>
            </button>
            <p className="mt-4 text-sm font-medium text-[#CBD7E6]">
              Enter / Space <span aria-hidden="true">·</span> H: {t.hideControls}{' '}
              <span aria-hidden="true">·</span> M: {t.audioMuted}
            </p>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock (hidden inside DJ live preview iframe) */}
      {!isPreview && (
        <div className="pointer-events-none fixed inset-x-0 bottom-3 z-30 flex flex-col items-center px-4">
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-lg border border-warm px-3 py-1 text-[11px] font-medium text-[#9FB1C8] hover:text-[#F7F3EB]"
            style={{ backgroundColor: 'rgba(7, 17, 31, 0.9)' }}
          >
            {dockOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.hideControls}</span>
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.showControls}</span>
              </>
            )}
          </button>

          {dockOpen && (
            <div
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-warm px-3 py-2 text-xs"
              style={{ backgroundColor: 'rgba(7, 17, 31, 0.92)' }}
            >
              <button
                type="button"
                onClick={() => navigate('/')}
                aria-label={t.backHome}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-warm bg-[#0F1E33] px-2.5 text-[#F7F3EB] hover:border-[#F5A524]"
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.backHome}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMuted((prev) => {
                    const nextMuted = !prev;
                    soundEngine.setMuted(nextMuted);
                    if (!nextMuted) {
                      soundEngine.unlock();
                      if (state?.youtube.playing) {
                        ytPlayerRef.current?.retryPlay();
                      }
                    }
                    return nextMuted;
                  });
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-warm bg-[#0F1E33] px-2.5 text-[#F7F3EB] hover:border-[#F5A524]"
              >
                {muted ? (
                  <VolumeX className="h-3.5 w-3.5 text-[#E85D3F]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-[#22C55E]" />
                )}
                <span>{muted ? t.audioMuted : t.audioOn}</span>
              </button>

              <div className="flex items-center gap-1 rounded-lg border border-warm bg-[#0F1E33] p-0.5">
                {(['AUTO', 'LOBBY', 'SONG', 'LIGHTHOUSE', 'PODIUM'] as CameraPreset[]).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCameraPreset(preset)}
                      className={`rounded px-2 py-1 text-[11px] font-semibold transition-colors ${
                        cameraPreset === preset
                          ? 'bg-[#F5A524] text-[#07111F]'
                          : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                      }`}
                    >
                      {preset === 'AUTO'
                        ? 'Auto'
                        : preset === 'LOBBY'
                          ? 'Wide'
                          : preset === 'SONG'
                            ? 'Vinyl'
                            : preset === 'LIGHTHOUSE'
                              ? 'Faro'
                              : 'Podium'}
                    </button>
                  )
                )}
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-warm bg-[#0F1E33] p-0.5">
                {(['es', 'en', 'de'] as Lang[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLocalLangOverride(code)}
                    className={`rounded px-2 py-1 text-[11px] font-semibold ${
                      activeLang === code
                        ? 'bg-[#2EC4B6] text-[#07111F]'
                        : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                    }`}
                  >
                    {LANG_LABELS[code].short}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-warm bg-[#0F1E33] px-2.5 text-[#F7F3EB] hover:border-[#F5A524]"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-3.5 w-3.5" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" />
                )}
                <span className="hidden sm:inline">{t.fullscreen}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
