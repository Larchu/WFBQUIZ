import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  Lock,
  LogOut,
  Monitor,
  Music,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  SkipForward,
  Sliders,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import { soundEngine } from '../client/soundEngine';
import { useShowSocket } from '../client/useShowSocket';
import { AdminContentEditor } from '../components/AdminContentEditor';
import { AdminSetupManager, type SetupSubTab } from '../components/AdminSetupManager';
import {
  BeamerPreviewMonitor,
  type PreviewDisplayMode,
} from '../components/BeamerPreviewMonitor';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { PlayerFormModal, TeamFormModal } from '../components/TeamPlayerModals';
import { YouTubeApiPanel } from '../components/YouTubeApiPanel';
import {
  YouTubeStagePlayer,
  type YouTubePlayerStatus,
  type YouTubeStagePlayerHandle,
} from '../components/YouTubeStagePlayer';
import {
  formatScore,
  getModeLabel,
  getQuestionTranslation,
  parseYouTubeId,
  parseYouTubeStartSeconds,
} from '../shared/gameLogic';
import {
  resolveDjAudioActive,
  type DjAudioPreference,
} from '../shared/youtubeHelpers';
import { LANG_LABELS, type UIStrings } from '../shared/i18n';
import type {
  Lang,
  Player,
  QuizQuestion,
  SoundEffectKind,
  Team,
  YouTubeSong,
} from '../shared/types';
import {
  DEFAULT_GAME_MODES,
  LOGO_ASSET_PATH,
  MILLIONAIRE_LADDER,
  TEAM_COLOR_PRESETS,
} from '../shared/types';

interface AdminViewProps {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: UIStrings;
  navigate: (path: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function AdminView({ lang, setLang, t, navigate }: AdminViewProps) {
  // Admin Bearer token kept strictly in JS memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [pinConfigured, setPinConfigured] = useState(true);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);

  // Admin workspace tabs
  const [viewMode, setViewMode] = useState<'live' | 'setup' | 'editor'>('live');
  const [setupTab, setSetupTab] = useState<SetupSubTab>('modes');
  const [activeDeck, setActiveDeck] = useState<'song' | 'quiz'>('song');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showYtSearch, setShowYtSearch] = useState(false);
  const [replaceDeckSong, setReplaceDeckSong] = useState<YouTubeSong | null>(null);
  const [quickLookupBusy, setQuickLookupBusy] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewDisplayMode>('docked');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [songs, setSongs] = useState<YouTubeSong[]>([]);
  const existingYoutubeIds = useMemo(
    () => new Set(songs.map((s) => s.youtubeId)),
    [songs]
  );

  // Inline quick modals on Live Desk
  const [quickEditTeam, setQuickEditTeam] = useState<Team | null>(null);
  const [quickEditPlayer, setQuickEditPlayer] = useState<Player | 'new' | null>(null);

  // Quick forms
  const [newTeamName, setNewTeamName] = useState('');
  const [quickYtUrl, setQuickYtUrl] = useState('');
  const [quickYtTitle, setQuickYtTitle] = useState('');
  const [quickYtArtist, setQuickYtArtist] = useState('');
  const [quickYtStart, setQuickYtStart] = useState(20);
  const [quickYtError, setQuickYtError] = useState<string | null>(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());

  // Local DJ desk audio playback (auto-plays when no external /beamer has unlocked audio,
  // auto-mutes once a real external /beamer takes over so there is never double audio echo)
  const [djAudioPref, setDjAudioPref] = useState<DjAudioPreference>('auto');
  const [djAudioUnlocked, setDjAudioUnlocked] = useState(false);
  const [djYtStatus, setDjYtStatus] = useState<YouTubePlayerStatus>('idle');
  const djPlayerRef = useRef<YouTubeStagePlayerHandle | null>(null);
  const djAudioActiveRef = useRef(false);

  const handleDjFx = useCallback(
    (kind: SoundEffectKind, meta: Record<string, unknown>) => {
      if (djAudioActiveRef.current) {
        soundEngine.play(kind, meta);
      }
    },
    []
  );

  const { state, connected, clockOffsetMs, send } = useShowSocket({
    role: 'admin',
    adminToken: token,
    onFx: handleDjFx,
    onAuthResult: (ok) => {
      if (!ok) setToken(null);
    },
  });

  const unlockedBeamers = state?.counts.unlockedBeamers ?? 0;
  const connectedBeamers = state?.counts.connectedBeamers ?? 0;
  const djAudioActive =
    djAudioUnlocked && resolveDjAudioActive(djAudioPref, unlockedBeamers);
  djAudioActiveRef.current = djAudioActive;

  // Keep local fallback riff in sync when DJ desk is the active audio output
  useEffect(() => {
    if (djAudioActive && state?.youtube.fallbackRiffActive) {
      soundEngine.unlock();
      soundEngine.setMuted(false);
      soundEngine.startRiff(state.activeSong?.riffPreset ?? 0);
    } else {
      soundEngine.stopRiff();
    }
  }, [djAudioActive, state?.youtube.fallbackRiffActive, state?.activeSong?.riffPreset]);

  // Synchronously unlock & trigger local YouTube audio inside click gestures
  const triggerPlayBlindSong = useCallback(
    (song: { id: string; youtubeId?: string; startSeconds?: number }) => {
      const shouldPlayLocally = resolveDjAudioActive(djAudioPref, unlockedBeamers);
      if (shouldPlayLocally) {
        soundEngine.unlock();
        soundEngine.setMuted(false);
        setDjAudioUnlocked(true);
        djPlayerRef.current?.unlockAndPlay(song.youtubeId, song.startSeconds);
      }
      send({ type: 'admin:songPlayBlind', songId: song.id });
    },
    [djAudioPref, unlockedBeamers, send]
  );

  const handleTogglePlay = useCallback(() => {
    const willPlay = !state?.youtube.playing;
    if (willPlay && resolveDjAudioActive(djAudioPref, unlockedBeamers)) {
      soundEngine.unlock();
      soundEngine.setMuted(false);
      setDjAudioUnlocked(true);
      djPlayerRef.current?.unlockAndPlay(
        state?.activeSong?.youtubeId,
        state?.youtube.startAtSeconds
      );
    } else if (!willPlay) {
      djPlayerRef.current?.pause();
    }
    send({ type: 'admin:songTogglePlay' });
  }, [state?.youtube.playing, state?.youtube.startAtSeconds, state?.activeSong?.youtubeId, djAudioPref, unlockedBeamers, send]);

  const handleToggleDjAudio = useCallback(() => {
    if (djAudioActive) {
      setDjAudioPref('off');
      soundEngine.stopRiff();
      djPlayerRef.current?.pause();
    } else {
      soundEngine.unlock();
      soundEngine.setMuted(false);
      setDjAudioUnlocked(true);
      setDjAudioPref('on');
      if (state?.youtube.playing && state.activeSong) {
        djPlayerRef.current?.unlockAndPlay(
          state.activeSong.youtubeId,
          state.youtube.startAtSeconds
        );
      }
    }
  }, [djAudioActive, state?.youtube.playing, state?.youtube.startAtSeconds, state?.activeSong]);

  // Check whether ADMIN_PIN is configured on server
  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d: { configured: boolean; envConfigured?: boolean }) => {
        setPinConfigured(Boolean(d.configured));
        setEnvConfigured(Boolean(d.envConfigured));
      })
      .catch(() => setPinConfigured(true))
      .finally(() => setAuthLoading(false));
  }, []);

  const loadCatalog = useCallback(async () => {
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };
    const [qRes, sRes] = await Promise.all([
      fetch('/api/questions', { headers }),
      fetch('/api/songs', { headers }),
    ]);
    if (qRes.status === 401 || sRes.status === 401) {
      setToken(null);
      return;
    }
    if (qRes.ok) {
      const qData = (await qRes.json()) as { questions: QuizQuestion[] };
      setQuestions(qData.questions);
    }
    if (sRes.ok) {
      const sData = (await sRes.json()) as { songs: YouTubeSong[] };
      setSongs(sData.songs);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      void loadCatalog();
    }
  }, [token, loadCatalog]);

  // Fast ticker for steal countdown
  useEffect(() => {
    if (!state?.stealEndsAt && !state?.millionaire.audienceVotingEndsAt) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [state?.stealEndsAt, state?.millionaire.audienceVotingEndsAt]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmed = pinInput.trim();
    if (trimmed.length < 4) {
      setAuthError(t.adminPinMinError);
      return;
    }
    if (!pinConfigured) {
      if (trimmed !== pinConfirm.trim()) {
        setAuthError(t.adminPinMismatch);
        return;
      }
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: trimmed }),
      });
      const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error ?? t.adminInvalidPin);
        if (res.status === 409) setPinConfigured(true);
        return;
      }
      setPinConfigured(true);
      setToken(data.token);
      setPinInput('');
      setPinConfirm('');
      return;
    }

    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: trimmed }),
    });
    const data = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
    if (!res.ok || !data.token) {
      setAuthError(data.error ?? t.adminInvalidPin);
      return;
    }
    setToken(data.token);
    setPinInput('');
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    setToken(null);
  };

  const handleQuickAddSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const ytId = parseYouTubeId(quickYtUrl);
    if (!ytId) {
      setQuickYtError('Invalid YouTube URL / 11-char ID.');
      return;
    }
    if (!quickYtTitle.trim() || !quickYtArtist.trim()) {
      setQuickYtError('Enter title & artist.');
      return;
    }
    setQuickYtError(null);
    const res = await fetch('/api/songs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        youtubeId: ytId,
        title: quickYtTitle.trim(),
        artist: quickYtArtist.trim(),
        startSeconds: quickYtStart,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { song: YouTubeSong };
      setQuickYtUrl('');
      setQuickYtTitle('');
      setQuickYtArtist('');
      await loadCatalog();
      send({ type: 'admin:songLoad', songId: data.song.id });
    }
  };

  const handleQuickLookupYouTube = async () => {
    if (!token) return;
    const ytId = parseYouTubeId(quickYtUrl);
    if (!ytId) {
      setQuickYtError('Invalid YouTube URL / 11-char ID.');
      return;
    }
    setQuickYtError(null);
    setQuickLookupBusy(true);
    try {
      const res = await fetch(`/api/youtube/video/${ytId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        track?: {
          title: string;
          artist: string;
          suggestedStartSeconds: number;
          embeddable: boolean;
        };
        error?: string;
      };
      if (!res.ok || !data.track) {
        setQuickYtError(data.error ?? 'YouTube API lookup failed.');
        return;
      }
      setQuickYtTitle(data.track.title);
      setQuickYtArtist(data.track.artist);
      if (parseYouTubeStartSeconds(quickYtUrl) === null) {
        setQuickYtStart(data.track.suggestedStartSeconds);
      }
      if (!data.track.embeddable) {
        setQuickYtError(
          lang === 'es'
            ? 'Aviso: vídeo bloqueado para insertar en proyector.'
            : lang === 'en'
              ? 'Warning: video blocked from embedding on projector.'
              : 'Hinweis: Video ist für Einbettung auf dem Beamer gesperrt.'
        );
      }
    } finally {
      setQuickLookupBusy(false);
    }
  };

  const handleCreateTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTeamName.trim();
    if (cleaned.length < 2) return;
    send({ type: 'admin:teamCreate', name: cleaned });
    setNewTeamName('');
  };

  // PIN Auth Gate
  if (!token) {
    return (
      <div className="min-h-screen bg-[#07111F] text-[#F7F3EB] flex flex-col">
        <header className="border-b border-warm px-6 py-3.5">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#F7F3EB] hover:text-[#F5A524]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="font-display">{t.brand}</span>
            </button>
            <LanguageSwitch lang={lang} onChange={setLang} />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center p-6">
          <form
            onSubmit={(e) => void handleAuthSubmit(e)}
            className="w-full max-w-md space-y-5 rounded-3xl border border-warm-strong bg-[#0F1E33] p-7"
          >
            <div className="flex items-center gap-3">
              <img
                src={LOGO_ASSET_PATH}
                alt="World Family Bar"
                className="h-12 w-12 rounded-full object-cover border border-warm-strong"
              />
              <div>
                <h1 className="font-display text-xl font-bold text-[#F7F3EB]">
                  {authLoading
                    ? t.adminTitle
                    : pinConfigured
                      ? t.adminLoginTitle
                      : t.adminSetupTitle}
                </h1>
                <p className="text-xs text-[#9FB1C8]">World Family Bar · Fisterra</p>
              </div>
            </div>

            {!authLoading && (
              <>
                <p className="text-sm leading-relaxed text-[#9FB1C8]">
                  {pinConfigured ? t.adminLoginDesc : t.adminSetupDesc}
                </p>

                <div>
                  <label htmlFor="admin-pin" className="block text-xs font-semibold text-[#9FB1C8]">
                    {t.adminPinLabel}
                  </label>
                  <input
                    id="admin-pin"
                    type="password"
                    autoFocus
                    maxLength={32}
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value);
                      setAuthError(null);
                    }}
                    placeholder={t.adminPinPlaceholder}
                    className="mt-1.5 w-full min-h-[48px] rounded-xl border border-warm-strong bg-[#162A45] px-4 font-mono text-base text-[#F7F3EB]"
                  />
                </div>

                {!pinConfigured && (
                  <div>
                    <label
                      htmlFor="admin-pin-confirm"
                      className="block text-xs font-semibold text-[#9FB1C8]"
                    >
                      {t.adminPinConfirmLabel}
                    </label>
                    <input
                      id="admin-pin-confirm"
                      type="password"
                      maxLength={32}
                      value={pinConfirm}
                      onChange={(e) => {
                        setPinConfirm(e.target.value);
                        setAuthError(null);
                      }}
                      placeholder={t.adminPinPlaceholder}
                      className="mt-1.5 w-full min-h-[48px] rounded-xl border border-warm-strong bg-[#162A45] px-4 font-mono text-base text-[#F7F3EB]"
                    />
                  </div>
                )}

                {authError && (
                  <p role="alert" className="text-xs font-medium text-[#E85D3F]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-[#F5A524] text-sm font-bold text-[#07111F] hover:bg-[#FFB63D] transition-colors"
                >
                  {pinConfigured ? t.adminLoginCta : t.adminClaimCta}
                </button>
              </>
            )}
          </form>
        </main>
      </div>
    );
  }

  const phase = state?.phase ?? 'LOBBY';
  const stealRemaining = state?.stealEndsAt
    ? Math.max(0, (state.stealEndsAt - (nowTick + clockOffsetMs)) / 1000)
    : 0;
  const audienceRemaining = state?.millionaire.audienceVotingEndsAt
    ? Math.max(0, (state.millionaire.audienceVotingEndsAt - (nowTick + clockOffsetMs)) / 1000)
    : 0;
  const unassignedPlayers = (state?.players ?? []).filter(
    (p) => p.role === 'TEAM_PLAYER' && !p.teamId
  );

  const fxButtons: Array<{ kind: SoundEffectKind; label: string }> = [
    { kind: 'CONFETTI', label: '3D Konfetti' },
    { kind: 'LIGHTHOUSE_FLASH', label: 'Faro Flash' },
    { kind: 'DRUMROLL', label: 'Drumroll' },
    { kind: 'APPLAUSE', label: 'Applaus' },
    { kind: 'AIRHORN', label: 'Airhorn' },
    { kind: 'FANFARE', label: 'Fanfare' },
  ];

  const djAudioCopy =
    lang === 'es'
      ? {
          localOn: 'Audio: Mesa DJ',
          beamerOn: 'Audio: Proyector',
          localOff: 'Audio local: OFF',
          playing: 'Sonando en mesa DJ',
          loading: 'Cargando audio YouTube…',
          blockedTitle: 'El navegador bloqueó el audio automático.',
          blockedCta: 'Activar sonido aquí',
          beamerWait: 'Sin proyector con audio — sonará aquí al pulsar Play.',
          toggleTitle: 'Activar o silenciar audio en este dispositivo DJ',
        }
      : lang === 'en'
        ? {
            localOn: 'Audio: DJ Desk',
            beamerOn: 'Audio: Projector',
            localOff: 'Local audio: OFF',
            playing: 'Playing on DJ desk',
            loading: 'Loading YouTube audio…',
            blockedTitle: 'Browser blocked autoplay audio.',
            blockedCta: 'Start sound here',
            beamerWait: 'No projector audio active — plays here when you press Play.',
            toggleTitle: 'Toggle audio playback on this DJ device',
          }
        : {
            localOn: 'Ton: DJ-Pult',
            beamerOn: 'Ton: Beamer',
            localOff: 'DJ-Ton: AUS',
            playing: 'Läuft über DJ-Pult',
            loading: 'YouTube-Ton lädt…',
            blockedTitle: 'Browser blockiert automatischen YouTube-Ton.',
            blockedCta: 'Ton jetzt starten',
            beamerWait: 'Kein Beamer-Ton aktiv — beim Start spielt der Song direkt hier.',
            toggleTitle: 'Ton-Wiedergabe direkt auf diesem DJ-Gerät umschalten',
          };

  return (
    <div className="relative min-h-screen bg-[#07111F] text-[#F7F3EB] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-warm bg-[#07111F]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-5 py-3">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="flex items-center gap-2.5 font-display text-base font-bold text-[#F7F3EB] whitespace-nowrap shrink-0"
          >
            <img
              src={LOGO_ASSET_PATH}
              alt=""
              className="h-7 w-7 rounded-full object-cover border border-warm-strong"
            />
            <span>{t.brand}</span>
          </a>

          <nav className="flex items-center gap-5 text-sm font-medium text-[#9FB1C8]">
            <button
              type="button"
              onClick={() => setViewMode('live')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'live' ? 'text-[#F5A524]' : 'hover:text-[#F7F3EB]'
              }`}
            >
              {t.showControl}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('setup')}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'setup' ? 'text-[#F5A524]' : 'hover:text-[#F7F3EB]'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.setupManager}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                viewMode === 'editor' ? 'text-[#F5A524]' : 'hover:text-[#F7F3EB]'
              }`}
            >
              {t.contentEditor}
            </button>
            <a
              href="/beamer"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 hover:text-[#F7F3EB] whitespace-nowrap shrink-0"
            >
              <Monitor className="h-3.5 w-3.5 text-[#2EC4B6]" />
              <span>{t.navBeamer}</span>
            </a>
            <button
              type="button"
              onClick={() => navigate('/guide')}
              className="hidden md:inline-flex items-center gap-1 hover:text-[#F7F3EB] whitespace-nowrap shrink-0 transition-colors"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#F5A524]" />
              <span>{t.navGuide}</span>
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-warm bg-[#0F1E33] px-3.5 text-xs font-semibold text-[#F7F3EB] hover:border-[#E85D3F] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-3.5 w-3.5 text-[#E85D3F]" />
              <span>{t.adminLogout}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 bg-[#07111F] px-4 py-3 space-y-3">
        {/* Quiet live status bar inside workspace toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-warm pb-2.5 text-xs text-[#9FB1C8]">
          <div className="flex flex-wrap items-center gap-3 tabular-nums">
            <span className={connected ? 'text-[#22C55E] font-semibold' : 'text-[#E85D3F]'}>
              {connected ? t.connected : t.reconnecting}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Phase: <strong className="font-mono text-[#F7F3EB]">{phase}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <span>{t.roundLabel}:</span>
              <button
                type="button"
                aria-label={t.roundMinus}
                onClick={() =>
                  send({
                    type: 'admin:setRound',
                    roundNumber: Math.max(1, (state?.roundNumber ?? 1) - 1),
                  })
                }
                className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0 text-[11px] text-[#9FB1C8] hover:border-[#F5A524] hover:text-[#F7F3EB]"
              >
                −
              </button>
              <strong className="font-mono text-[#F7F3EB] min-w-[16px] text-center">
                {state?.roundNumber ?? 1}
              </strong>
              <button
                type="button"
                aria-label={t.roundPlus}
                onClick={() =>
                  send({
                    type: 'admin:setRound',
                    roundNumber: Math.min(999, (state?.roundNumber ?? 1) + 1),
                  })
                }
                className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0 text-[11px] text-[#9FB1C8] hover:border-[#F5A524] hover:text-[#F7F3EB]"
              >
                +
              </button>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {state?.counts.connectedPlayers ?? 0} {t.players}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setPreviewMode((prev) => (prev === 'hidden' ? 'docked' : 'hidden'))
              }
              aria-pressed={previewMode !== 'hidden'}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                previewMode !== 'hidden'
                  ? 'border-[#2EC4B6]/60 bg-[#2EC4B6]/15 text-[#2EC4B6]'
                  : 'border-warm bg-[#0F1E33] text-[#9FB1C8] hover:text-[#F7F3EB]'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.previewShow}</span>
            </button>
            <div className="flex items-center gap-2">
              <span>UI:</span>
              <LanguageSwitch lang={lang} onChange={setLang} size="sm" />
            </div>
            {state && (
              <div className="flex items-center gap-2">
                <span>{t.beamerLangLabel}:</span>
                <select
                  aria-label={t.beamerLangLabel}
                  value={state.beamerLang}
                  onChange={(e) =>
                    send({
                      type: 'admin:setBeamerLang',
                      lang: e.target.value,
                      subtitleLang: state.beamerSubtitleLang,
                    })
                  }
                  className="rounded-lg border border-warm bg-[#0F1E33] px-2 py-1 text-xs text-[#F7F3EB]"
                >
                  {(['es', 'en', 'de'] as Lang[]).map((c) => (
                    <option key={c} value={c}>
                      {LANG_LABELS[c].native}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={t.subtitleLabel}
                  value={state.beamerSubtitleLang ?? ''}
                  onChange={(e) =>
                    send({
                      type: 'admin:setBeamerLang',
                      lang: state.beamerLang,
                      subtitleLang: e.target.value || null,
                    })
                  }
                  className="rounded-lg border border-warm bg-[#0F1E33] px-2 py-1 text-xs text-[#F7F3EB]"
                >
                  <option value="">
                    {t.subtitleLabel}: {t.subtitleOff}
                  </option>
                  {(['es', 'en', 'de'] as Lang[])
                    .filter((c) => c !== state.beamerLang)
                    .map((c) => (
                      <option key={c} value={c}>
                        + {LANG_LABELS[c].short}
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {viewMode === 'editor' ? (
          <AdminContentEditor
            token={token}
            lang={lang}
            t={t}
            questions={questions}
            songs={songs}
            hallOfFame={state?.hallOfFame ?? []}
            lanJoinUrl={state?.lanJoinUrl ?? ''}
            onRefresh={loadCatalog}
          />
        ) : viewMode === 'setup' ? (
          <AdminSetupManager
            token={token}
            lang={lang}
            t={t}
            state={state}
            activeSubTab={setupTab}
            onSubTabChange={setSetupTab}
            envConfigured={envConfigured}
            send={send}
            onModeActivated={(cfg) => setActiveDeck(cfg.defaultDeck)}
          />
        ) : (
          /* 3-COLUMN COMPACT LIVE REGIE DESK (fits single laptop screen) */
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12 items-start">
            {/* LEFT COLUMN: Live Beamer Preview, Modes, Phases & Buzzer Jury */}
            <section className="space-y-3 lg:col-span-3">
              {previewMode === 'docked' && (
                <BeamerPreviewMonitor
                  mode="docked"
                  onModeChange={setPreviewMode}
                  phase={phase}
                  t={t}
                  audioActive={djAudioActive}
                  audioLabel={djAudioCopy.toggleTitle}
                  onToggleAudio={handleToggleDjAudio}
                />
              )}

              {/* Dynamic Mode selector (includes custom DJ modes) */}
              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#F7F3EB]">
                    {t.showControl}
                  </h2>
                  <button
                    type="button"
                    aria-label={t.manageModes}
                    title={t.manageModes}
                    onClick={() => {
                      setSetupTab('modes');
                      setViewMode('setup');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-warm bg-[#162A45] px-1.5 py-0.5 text-[10px] font-semibold text-[#9FB1C8] hover:border-[#F5A524] hover:text-[#F5A524]"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                </div>
                <div className="space-y-1.5 max-h-[176px] overflow-y-auto pr-0.5">
                  {(state?.gameModes?.length ? state.gameModes : DEFAULT_GAME_MODES).map((cfg) => {
                    const isActive = state?.activeModeId
                      ? state.activeModeId === cfg.id
                      : state?.mode === cfg.baseMode;
                    return (
                      <button
                        key={cfg.id}
                        type="button"
                        onClick={() => {
                          send({ type: 'admin:setMode', modeId: cfg.id });
                          setActiveDeck(cfg.defaultDeck);
                        }}
                        className={`flex w-full min-h-[36px] items-center justify-between gap-2 rounded-xl border px-3 text-left text-xs font-semibold transition ${
                          isActive
                            ? 'border-[#F5A524] bg-[#F5A524] text-[#07111F]'
                            : 'border-warm bg-[#162A45] text-[#F7F3EB] hover:border-warm-strong'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 rounded-sm shrink-0 border border-black/20"
                            style={{ backgroundColor: isActive ? '#07111F' : cfg.accentColor }}
                          />
                          <span className="truncate">{getModeLabel(cfg, lang)}</span>
                        </span>
                        {!cfg.isBuiltIn && (
                          <span
                            className={`font-mono text-[10px] shrink-0 ${
                              isActive ? 'text-[#07111F]/80' : 'text-[#9FB1C8]'
                            }`}
                          >
                            +{cfg.songPoints}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-1.5 border-t border-warm pt-3">
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:setPhase', phase: 'LOBBY' })}
                    className={`min-h-[38px] rounded-lg border text-[11px] font-semibold ${
                      phase === 'LOBBY'
                        ? 'border-[#2EC4B6] bg-[#2EC4B6]/20 text-[#2EC4B6]'
                        : 'border-warm bg-[#162A45] text-[#F7F3EB]'
                    }`}
                  >
                    {t.phaseLobby}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:setPhase', phase: 'LEADERBOARD' })}
                    className={`min-h-[38px] rounded-lg border text-[11px] font-semibold ${
                      phase === 'LEADERBOARD'
                        ? 'border-[#F5A524] bg-[#F5A524]/20 text-[#F5A524]'
                        : 'border-warm bg-[#162A45] text-[#F7F3EB]'
                    }`}
                  >
                    {t.phaseLeaderboard}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:setPhase', phase: 'PODIUM' })}
                    className={`min-h-[38px] rounded-lg border text-[11px] font-semibold ${
                      phase === 'PODIUM'
                        ? 'border-[#F5A524] bg-[#F5A524]/20 text-[#F5A524]'
                        : 'border-warm bg-[#162A45] text-[#F7F3EB]'
                    }`}
                  >
                    {t.phasePodium}
                  </button>
                </div>
              </div>

              {/* Buzzer Jury Card */}
              <div
                className={`rounded-2xl border p-4 space-y-3 ${
                  phase === 'BUZZED'
                    ? 'border-[#F5A524] bg-[#162A45]'
                    : phase === 'STEAL_WINDOW'
                      ? 'border-[#E85D3F] bg-[#162A45]'
                      : 'border-warm bg-[#0F1E33]'
                }`}
              >
                <h2 className="font-display text-sm font-bold text-[#F7F3EB]">{t.buzzerJury}</h2>

                {phase === 'BUZZED' && state?.buzzerWinner ? (
                  <div className="space-y-3">
                    <div className="rounded-xl border border-warm bg-[#07111F] p-3">
                      <p className="text-[11px] text-[#9FB1C8]">{t.buzzedBy}</p>
                      <p
                        className="font-display text-xl font-bold"
                        style={{ color: state.buzzerWinner.color }}
                      >
                        {state.buzzerWinner.teamName ?? state.buzzerWinner.playerName}
                      </p>
                      <p className="font-mono text-xs text-[#9FB1C8] tabular-nums">
                        {state.buzzerWinner.playerName} · {state.buzzerWinner.reactionMs} ms
                      </p>
                      {state.buzzerLog.length > 1 && (
                        <p className="mt-1.5 font-mono text-[11px] text-[#9FB1C8] tabular-nums">
                          {state.buzzerLog
                            .slice(1)
                            .map((b) => `${b.teamName ?? b.playerName} +${b.deltaFromFirstMs}ms`)
                            .join(' · ')}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => send({ type: 'admin:buzzerJudge', verdict: 'CORRECT' })}
                      className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#22C55E] px-4 text-xs font-bold text-[#07111F] hover:bg-[#34D36E]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>{t.markCorrect}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => send({ type: 'admin:buzzerJudge', verdict: 'WRONG' })}
                      className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#E85D3F] px-4 text-xs font-bold text-[#F7F3EB] hover:bg-[#F36E52]"
                    >
                      <XCircle className="h-4 w-4" />
                      <span>{t.markWrongSteal}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => send({ type: 'admin:buzzerReopen' })}
                      className="w-full min-h-[38px] rounded-lg border border-warm bg-[#0F1E33] text-xs font-medium text-[#9FB1C8] hover:text-[#F7F3EB]"
                    >
                      {t.reopenBuzzer}
                    </button>
                  </div>
                ) : phase === 'STEAL_WINDOW' ? (
                  <div className="rounded-xl border border-[#E85D3F]/60 bg-[#07111F] p-4 text-center">
                    <p className="text-xs font-semibold text-[#E85D3F]">{t.stealCountdown}</p>
                    <p className="mt-1 font-mono text-4xl font-bold text-[#F5A524] tabular-nums">
                      {stealRemaining.toFixed(1)}s
                    </p>
                    <button
                      type="button"
                      onClick={() => send({ type: 'admin:buzzerReopen' })}
                      className="mt-3 w-full min-h-[36px] rounded-lg border border-warm text-xs text-[#9FB1C8] hover:text-[#F7F3EB]"
                    >
                      {t.reopenBuzzer}
                    </button>
                  </div>
                ) : (
                  <p className="text-xs text-[#9FB1C8]">{t.buzzerWaiting}</p>
                )}
              </div>

              {/* Hall of Fame Save & Reset */}
              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-4 space-y-2.5">
                <button
                  type="button"
                  onClick={() => send({ type: 'admin:saveWinnerToHall' })}
                  className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-xl border border-warm-strong bg-[#162A45] px-3 text-xs font-semibold text-[#F5A524] hover:border-[#F5A524]"
                >
                  <Trophy className="h-4 w-4" />
                  <span>{t.saveToHall}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(true)}
                  className="flex w-full min-h-[40px] items-center justify-center gap-2 rounded-xl border border-warm bg-[#0A1627] px-3 text-xs font-medium text-[#E85D3F] hover:border-[#E85D3F]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{t.resetSession}</span>
                </button>
              </div>
            </section>

            {/* CENTER COLUMN: Switchable Song / Quiz Deck (zero vertical scrolling) */}
            <section className="space-y-3 lg:col-span-5">
              {/* Compact 2-Tab Deck Switcher */}
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-warm bg-[#0F1E33] p-1">
                <button
                  type="button"
                  onClick={() => setActiveDeck('song')}
                  className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                    activeDeck === 'song'
                      ? 'bg-[#F5A524] text-[#07111F]'
                      : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                  }`}
                >
                  <Music className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{t.youtubeDeck}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDeck('quiz')}
                  className={`flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                    activeDeck === 'quiz'
                      ? 'bg-[#F5A524] text-[#07111F]'
                      : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{t.questionDeck}</span>
                </button>
              </div>

              {/* YouTube Song Deck */}
              {activeDeck === 'song' && (
              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Music className="h-4 w-4 text-[#F5A524] shrink-0" />
                    <h2 className="font-display text-sm font-bold text-[#F7F3EB] truncate">
                      {t.youtubeDeck}
                    </h2>
                    {state?.activeSong && (
                      <span className="font-mono text-[11px] text-[#9FB1C8] hidden sm:inline">
                        · {state.activeSong.youtubeId}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setShowYtSearch((v) => !v);
                        setReplaceDeckSong(null);
                      }}
                      className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                        showYtSearch
                          ? 'border-[#2EC4B6] bg-[#2EC4B6]/15 text-[#2EC4B6]'
                          : 'border-warm bg-[#162A45] text-[#2EC4B6] hover:border-[#2EC4B6]'
                      }`}
                    >
                      <Search className="h-3 w-3" />
                      <span>YouTube API</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowQuickAdd((v) => !v)}
                      className={`inline-flex min-h-[30px] items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                        showQuickAdd
                          ? 'border-[#F5A524] bg-[#F5A524]/15 text-[#F5A524]'
                          : 'border-warm bg-[#162A45] text-[#9FB1C8] hover:text-[#F7F3EB]'
                      }`}
                    >
                      <Plus className="h-3 w-3" />
                      <span>{t.quickPasteToggle}</span>
                    </button>
                  </div>
                </div>

                {/* Live Embed Error Fallback Alert */}
                {state?.youtube.embedErrorCode !== null && state?.activeSong && (
                  <div className="rounded-xl border border-[#E85D3F] bg-[#E85D3F]/15 p-3.5 text-xs space-y-2">
                    <p className="flex items-center gap-1.5 font-semibold text-[#F7F3EB]">
                      <AlertTriangle className="h-4 w-4 text-[#E85D3F]" />
                      <span>
                        {t.embedBlockedAlert} {state.youtube.embedErrorCode})
                      </span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setReplaceDeckSong(state.activeSong);
                          setShowYtSearch(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#2EC4B6] px-3 py-1.5 font-bold text-[#07111F]"
                      >
                        <Search className="h-3.5 w-3.5" />
                        <span>
                          {lang === 'es'
                            ? 'Buscar reemplazo (API)'
                            : lang === 'en'
                              ? 'Find replacement (API)'
                              : 'Ersatz suchen (API)'}
                        </span>
                      </button>
                      <a
                        href={`https://www.youtube.com/watch?v=${state.activeSong.youtubeId}&t=${state.activeSong.startSeconds}s`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#F5A524] px-3 py-1.5 font-bold text-[#07111F]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{t.openInYouTube}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => send({ type: 'admin:songToggleRiff' })}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-warm-strong bg-[#162A45] px-3 py-1.5 font-semibold text-[#F7F3EB]"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-[#2EC4B6]" />
                        <span>{t.playRiffFallback}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Collapsible live YouTube Data API v3 search right inside DJ Song Deck */}
                {showYtSearch && (
                  <YouTubeApiPanel
                    token={token}
                    lang={lang}
                    variant="compact"
                    existingYoutubeIds={existingYoutubeIds}
                    replaceTarget={replaceDeckSong}
                    onCancelReplace={() => setReplaceDeckSong(null)}
                    onSongReplaced={(updated) => {
                      setReplaceDeckSong(null);
                      triggerPlayBlindSong(updated);
                    }}
                    onCatalogRefresh={loadCatalog}
                    onSongAdded={(song, autoPlayBlind) => {
                      if (autoPlayBlind) {
                        triggerPlayBlindSong(song);
                      } else {
                        send({ type: 'admin:songLoad', songId: song.id });
                      }
                    }}
                  />
                )}

                {state?.activeSong && (
                  <div className="rounded-xl border border-warm bg-[#162A45] p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-display text-lg font-bold text-[#F7F3EB] truncate">
                          {state.activeSong.title}
                        </p>
                        <p className="text-xs text-[#9FB1C8]">
                          {state.activeSong.artist} · {state.activeSong.year} ·{' '}
                          {state.activeSong.genre} · {t.startSecLabel}: {state.activeSong.startSeconds}s
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleToggleDjAudio}
                        title={djAudioCopy.toggleTitle}
                        aria-pressed={djAudioActive}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          djAudioActive
                            ? 'border-[#22C55E]/70 bg-[#22C55E]/15 text-[#22C55E]'
                            : unlockedBeamers > 0
                              ? 'border-[#2EC4B6]/60 bg-[#2EC4B6]/15 text-[#2EC4B6]'
                              : 'border-[#F5A524]/50 bg-[#0F1E33] text-[#F5A524] hover:border-[#F5A524]'
                        }`}
                      >
                        {djAudioActive || unlockedBeamers > 0 ? (
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {djAudioActive
                            ? djAudioCopy.localOn
                            : unlockedBeamers > 0
                              ? djAudioCopy.beamerOn
                              : djAudioPref === 'off'
                                ? djAudioCopy.localOff
                                : djAudioCopy.localOn}
                        </span>
                      </button>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => triggerPlayBlindSong(state.activeSong!)}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#F5A524] px-3.5 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{t.playBlind}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleTogglePlay}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-warm-strong bg-[#0F1E33] px-3 text-xs font-semibold text-[#F7F3EB]"
                      >
                        {state.youtube.playing ? (
                          <Pause className="h-3.5 w-3.5" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        <span>{t.pauseResume}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (resolveDjAudioActive(djAudioPref, unlockedBeamers)) {
                            soundEngine.unlock();
                            soundEngine.setMuted(false);
                            setDjAudioUnlocked(true);
                            djPlayerRef.current?.unlockAndPlay(
                              state.activeSong?.youtubeId,
                              state.youtube.startAtSeconds
                            );
                          }
                          send({ type: 'admin:songReveal' });
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#2EC4B6]/60 bg-[#2EC4B6]/15 px-3 text-xs font-semibold text-[#2EC4B6]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>{t.revealVideo}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => send({ type: 'admin:songNext', autoPlay: false })}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-warm bg-[#0F1E33] px-3 text-xs font-semibold text-[#9FB1C8] hover:text-[#F7F3EB]"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        <span>{t.nextTrack}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (resolveDjAudioActive(djAudioPref, unlockedBeamers)) {
                            soundEngine.unlock();
                            soundEngine.setMuted(false);
                            setDjAudioUnlocked(true);
                          }
                          send({ type: 'admin:songToggleRiff' });
                        }}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                          state.youtube.fallbackRiffActive
                            ? 'border-[#2EC4B6] bg-[#2EC4B6] text-[#07111F]'
                            : 'border-warm bg-[#0F1E33] text-[#9FB1C8] hover:text-[#F7F3EB]'
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Riff</span>
                      </button>
                    </div>

                    {/* Clear live audio output status line */}
                    {state.youtube.playing && djAudioActive && djYtStatus === 'playing' && (
                      <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#22C55E]">
                        <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{djAudioCopy.playing}</span>
                      </p>
                    )}
                    {state.youtube.playing && djAudioActive && djYtStatus === 'loading' && (
                      <p className="mt-2.5 text-[11px] font-medium text-[#2EC4B6]">
                        {djAudioCopy.loading}
                      </p>
                    )}
                    {!state.youtube.playing && unlockedBeamers === 0 && !djAudioUnlocked && djAudioPref === 'auto' && (
                      <p className="mt-2.5 text-[11px] text-[#9FB1C8]">
                        {djAudioCopy.beamerWait}
                      </p>
                    )}
                    {state.youtube.playing && djAudioActive && djYtStatus === 'blocked' && state.youtube.embedErrorCode === null && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F5A524]/70 bg-[#F5A524]/15 px-3 py-2 text-[11px]">
                        <span className="font-semibold text-[#F7F3EB]">{djAudioCopy.blockedTitle}</span>
                        <button
                          type="button"
                          onClick={() => djPlayerRef.current?.retryPlay()}
                          className="inline-flex items-center gap-1 rounded-md bg-[#F5A524] px-2.5 py-1 font-bold text-[#07111F] hover:bg-[#FFB63D]"
                        >
                          <Play className="h-3 w-3" />
                          <span>{djAudioCopy.blockedCta}</span>
                        </button>
                      </div>
                    )}

                    <label className="mt-3 flex items-center gap-3 text-xs text-[#9FB1C8]">
                      <span>{t.volumeLabel}</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={state.youtube.volume}
                        onChange={(e) =>
                          send({ type: 'admin:songSetVolume', volume: Number(e.target.value) })
                        }
                        className="flex-1 accent-[#F5A524]"
                      />
                      <span className="font-mono w-9 text-right tabular-nums">
                        {state.youtube.volume}%
                      </span>
                    </label>
                  </div>
                )}

                {/* Collapsible quick paste YouTube track */}
                {showQuickAdd && (
                <form
                  onSubmit={(e) => void handleQuickAddSong(e)}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-warm bg-[#0A1627] p-2.5 sm:grid-cols-12"
                >
                  <input
                    type="text"
                    value={quickYtUrl}
                    onChange={(e) => {
                      setQuickYtUrl(e.target.value);
                      const parsedT = parseYouTubeStartSeconds(e.target.value);
                      if (parsedT !== null) setQuickYtStart(parsedT);
                    }}
                    placeholder={t.pasteYoutubeUrl}
                    className="sm:col-span-6 min-h-[34px] rounded-lg border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
                  />
                  <input
                    type="text"
                    value={quickYtTitle}
                    onChange={(e) => setQuickYtTitle(e.target.value)}
                    placeholder="Title"
                    className="sm:col-span-3 min-h-[34px] rounded-lg border border-warm bg-[#162A45] px-2 text-xs text-[#F7F3EB]"
                  />
                  <input
                    type="text"
                    value={quickYtArtist}
                    onChange={(e) => setQuickYtArtist(e.target.value)}
                    placeholder="Artist"
                    className="sm:col-span-3 min-h-[34px] rounded-lg border border-warm bg-[#162A45] px-2 text-xs text-[#F7F3EB]"
                  />
                  <div className="sm:col-span-12 flex items-center justify-between gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-[#9FB1C8]">
                      <span>{t.startSecLabel}:</span>
                      <input
                        type="number"
                        min={0}
                        value={quickYtStart}
                        onChange={(e) => setQuickYtStart(Number(e.target.value))}
                        className="w-16 rounded border border-warm bg-[#162A45] px-2 py-1 text-xs text-[#F7F3EB]"
                      />
                    </label>
                    {quickYtError && (
                      <span className="text-[11px] text-[#E85D3F] truncate">{quickYtError}</span>
                    )}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={quickLookupBusy || !parseYouTubeId(quickYtUrl)}
                        onClick={() => void handleQuickLookupYouTube()}
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-warm bg-[#162A45] px-2.5 text-[11px] font-semibold text-[#2EC4B6] hover:border-[#2EC4B6] disabled:opacity-40"
                      >
                        <Search className="h-3 w-3" />
                        <span>{quickLookupBusy ? '…' : 'Auto-Fill'}</span>
                      </button>
                      <button
                        type="submit"
                        className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-[#F5A524] px-3 text-xs font-bold text-[#07111F]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{t.quickAddTrack}</span>
                      </button>
                    </div>
                  </div>
                </form>
                )}

                {/* Scrollable track playlist */}
                <div className="max-h-72 overflow-y-auto rounded-xl border border-warm bg-[#0A1627] divide-y divide-[rgba(248,213,148,0.1)]">
                  {songs.map((s) => {
                    const isActive = state?.activeSong?.id === s.id;
                    const used = state?.usedSongIds.includes(s.id);
                    return (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                          isActive ? 'bg-[#162A45]' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => send({ type: 'admin:songLoad', songId: s.id })}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span
                            className={`font-semibold truncate block ${
                              isActive ? 'text-[#F5A524]' : used ? 'text-[#9FB1C8]' : 'text-[#F7F3EB]'
                            }`}
                          >
                            {s.title} — {s.artist}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerPlayBlindSong(s)}
                          aria-label={`${t.playBlind} ${s.title}`}
                          className="rounded border border-warm bg-[#0F1E33] px-2 py-1 text-[11px] font-semibold text-[#2EC4B6] hover:border-[#2EC4B6]"
                        >
                          Play
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
              )}

              {/* Quiz & Millionaire Deck */}
              {activeDeck === 'quiz' && (
              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#F7F3EB]">
                    {t.questionDeck}
                  </h2>
                  {state && (
                    <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
                      <button
                        type="button"
                        onClick={() => send({ type: 'admin:questionStep', delta: -1 })}
                        className="rounded border border-warm bg-[#162A45] px-2 py-1 hover:border-[#F5A524]"
                      >
                        −
                      </button>
                      <span className="text-[#F5A524] font-bold px-1">
                        #{state.millionaire.stepIndex + 1} ·{' '}
                        {formatScore(MILLIONAIRE_LADDER[state.millionaire.stepIndex] ?? 100)}
                      </span>
                      <button
                        type="button"
                        onClick={() => send({ type: 'admin:questionStep', delta: 1 })}
                        className="rounded border border-warm bg-[#162A45] px-2 py-1 hover:border-[#F5A524]"
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>

                {state && state.mode !== 'SOLO_HYBRID' && (
                  <label className="flex items-center justify-between gap-3 text-xs text-[#9FB1C8]">
                    <span>{t.hotseatTeam}</span>
                    <select
                      value={state.millionaire.activeTeamId ?? ''}
                      onChange={(e) =>
                        send({
                          type: 'admin:setHotseatTeam',
                          teamId: e.target.value || null,
                        })
                      }
                      className="rounded-lg border border-warm bg-[#162A45] px-2.5 py-1.5 text-xs text-[#F7F3EB]"
                    >
                      <option value="">{t.allTeamsPlay}</option>
                      {state.teams.map((tm) => (
                        <option key={tm.id} value={tm.id}>
                          {tm.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {state?.activeQuestion && (
                  <div className="rounded-xl border border-warm bg-[#162A45] p-3.5 space-y-2">
                    <p className="text-[11px] text-[#F5A524]">
                      {t.categories[state.activeQuestion.category]} · Lvl{' '}
                      {state.activeQuestion.difficulty}
                    </p>
                    <p className="text-sm font-semibold text-[#F7F3EB]">
                      {getQuestionTranslation(state.activeQuestion, lang).prompt}
                    </p>
                    <p className="text-xs text-[#22C55E]">
                      ✓ {OPTION_LETTERS[state.activeQuestion.correctIndex]}:{' '}
                      {
                        getQuestionTranslation(state.activeQuestion, lang).options[
                          state.activeQuestion.correctIndex
                        ]
                      }
                    </p>

                    {/* Live submitted answers */}
                    {Object.keys(state.millionaire.answers).length > 0 && (
                      <p className="border-t border-warm pt-2 text-[11px] text-[#9FB1C8] font-mono tabular-nums">
                        {Object.values(state.millionaire.answers)
                          .map((a) => {
                            const label =
                              state.teams.find((x) => x.id === a.teamId)?.name ?? a.playerName;
                            return `${label}: ${OPTION_LETTERS[a.choiceIndex]}`;
                          })
                          .join(' · ')}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:questionOpen' })}
                    className="min-h-[42px] rounded-lg bg-[#F5A524] px-3.5 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
                  >
                    {t.openQuestion}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:questionLock' })}
                    disabled={phase !== 'QUESTION_OPEN'}
                    className="min-h-[42px] rounded-lg border border-warm-strong bg-[#162A45] px-3 text-xs font-semibold text-[#F7F3EB] disabled:opacity-40"
                  >
                    {t.lockAnswers}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:questionReveal' })}
                    disabled={phase !== 'QUESTION_OPEN' && phase !== 'QUESTION_LOCKED'}
                    className="min-h-[42px] rounded-lg bg-[#22C55E] px-3.5 text-xs font-bold text-[#07111F] disabled:opacity-40"
                  >
                    {t.revealAnswer}
                  </button>
                </div>

                {/* 3+1 Real Lifelines */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 border-t border-warm pt-3">
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:joker5050' })}
                    disabled={phase !== 'QUESTION_OPEN' && phase !== 'QUESTION_LOCKED'}
                    className="min-h-[38px] rounded-lg border border-warm bg-[#162A45] px-2 text-xs font-semibold text-[#F5A524] disabled:opacity-40"
                  >
                    {t.joker5050}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:jokerAudience' })}
                    disabled={phase !== 'QUESTION_OPEN'}
                    className="min-h-[38px] rounded-lg border border-warm bg-[#162A45] px-2 text-xs font-semibold text-[#2EC4B6] disabled:opacity-40 tabular-nums"
                  >
                    {state?.millionaire.audienceVotingActive
                      ? `${Math.ceil(audienceRemaining)}s`
                      : t.jokerAudience}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:jokerSwap' })}
                    className="min-h-[38px] rounded-lg border border-warm bg-[#162A45] px-2 text-xs font-semibold text-[#F7F3EB]"
                  >
                    {t.jokerSwap}
                  </button>
                  <button
                    type="button"
                    onClick={() => send({ type: 'admin:jokerTime' })}
                    disabled={phase !== 'QUESTION_OPEN'}
                    className="min-h-[38px] rounded-lg border border-warm bg-[#162A45] px-2 text-xs font-semibold text-[#F7F3EB] disabled:opacity-40"
                  >
                    {t.jokerTime}
                  </button>
                </div>

                {/* Scrollable Question Picker */}
                <div className="max-h-64 overflow-y-auto rounded-xl border border-warm bg-[#0A1627] divide-y divide-[rgba(248,213,148,0.1)]">
                  {questions.map((q) => {
                    const isUsed = state?.usedQuestionIds.includes(q.id);
                    const isActive = state?.activeQuestion?.id === q.id;
                    return (
                      <div
                        key={q.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 text-xs ${
                          isActive ? 'bg-[#162A45]' : ''
                        }`}
                      >
                        <span
                          className={`truncate flex-1 ${
                            isActive ? 'text-[#F5A524] font-semibold' : isUsed ? 'text-[#9FB1C8]' : 'text-[#F7F3EB]'
                          }`}
                        >
                          [L{q.difficulty}] {q.translations[lang].prompt}
                        </span>
                        <button
                          type="button"
                          onClick={() => send({ type: 'admin:questionOpen', questionId: q.id })}
                          className="rounded border border-warm bg-[#0F1E33] px-2 py-1 text-[11px] font-semibold text-[#F5A524] hover:border-[#F5A524] shrink-0"
                        >
                          Start
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
              )}
            </section>

            {/* RIGHT COLUMN: Team Manager, Players & Soundboard */}
            <section className="space-y-3.5 lg:col-span-4">
              {/* Team Manager */}
              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-bold text-[#F7F3EB]">
                    {t.teamManager}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setQuickEditPlayer('new')}
                      className="inline-flex items-center gap-1 rounded-lg border border-warm bg-[#162A45] px-2 py-1.5 text-[11px] font-semibold text-[#2EC4B6] hover:border-[#2EC4B6]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>+ {t.addPlayer}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => send({ type: 'admin:toggleRosterLock' })}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold ${
                        state?.rosterLocked
                          ? 'border-[#E85D3F] bg-[#E85D3F]/15 text-[#E85D3F]'
                          : 'border-warm bg-[#162A45] text-[#9FB1C8] hover:text-[#F7F3EB]'
                      }`}
                    >
                      {state?.rosterLocked ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <Unlock className="h-3.5 w-3.5" />
                      )}
                      <span className="hidden xl:inline">
                        {state?.rosterLocked ? t.unlockRoster : t.lockRoster}
                      </span>
                    </button>
                  </div>
                </div>

                {(state?.teams.length ?? 0) < 8 && (
                  <form onSubmit={handleCreateTeam} className="flex gap-2">
                    <input
                      type="text"
                      maxLength={28}
                      value={newTeamName}
                      onChange={(e) => setNewTeamName(e.target.value)}
                      placeholder={t.newTeamPlaceholder}
                      className="min-w-0 flex-1 min-h-[38px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
                    />
                    <button
                      type="submit"
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[#F5A524] px-3 text-xs font-bold text-[#07111F] shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{t.addTeam}</span>
                    </button>
                  </form>
                )}

                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-0.5">
                  {(state?.teams ?? []).map((tm) => {
                    const members = (state?.players ?? []).filter((p) => p.teamId === tm.id);
                    return (
                      <div
                        key={tm.id}
                        className="rounded-xl border border-warm bg-[#162A45] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              type="button"
                              aria-label={`Cycle color for ${tm.name}`}
                              onClick={() => {
                                const curIdx = TEAM_COLOR_PRESETS.indexOf(
                                  tm.color as (typeof TEAM_COLOR_PRESETS)[number]
                                );
                                const nextColor =
                                  TEAM_COLOR_PRESETS[(curIdx + 1) % TEAM_COLOR_PRESETS.length];
                                send({
                                  type: 'admin:teamUpdate',
                                  teamId: tm.id,
                                  color: nextColor,
                                });
                              }}
                              className="flex h-5 w-5 items-center justify-center rounded-sm shrink-0 border border-white/20 text-[10px] font-bold text-[#07111F]"
                              style={{ backgroundColor: tm.color }}
                            >
                              {tm.emblem}
                            </button>
                            <span className="text-sm font-semibold text-[#F7F3EB] truncate">
                              {tm.name}
                            </span>
                            {tm.locked && (
                              <Lock className="h-3 w-3 text-[#E85D3F] shrink-0" aria-hidden="true" />
                            )}
                          </div>
                          <div className="flex items-center gap-1 font-mono text-xs tabular-nums shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                send({ type: 'admin:adjustScore', teamId: tm.id, delta: -100 })
                              }
                              className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[#9FB1C8] hover:text-[#F7F3EB]"
                            >
                              −100
                            </button>
                            <span className="font-bold text-[#F5A524] min-w-[40px] text-center">
                              {formatScore(tm.score)}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                send({ type: 'admin:adjustScore', teamId: tm.id, delta: 100 })
                              }
                              className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[#9FB1C8] hover:text-[#F7F3EB]"
                            >
                              +100
                            </button>
                            <button
                              type="button"
                              onClick={() => setQuickEditTeam(tm)}
                              aria-label={`${t.editTeam} ${tm.name}`}
                              className="ml-0.5 rounded p-0.5 text-[#9FB1C8] hover:text-[#F5A524]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {(state?.teams.length ?? 0) > 2 && (
                              <button
                                type="button"
                                onClick={() => send({ type: 'admin:teamDelete', teamId: tm.id })}
                                aria-label={`${t.delete} ${tm.name}`}
                                className="rounded p-0.5 text-[#E85D3F] hover:opacity-80"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {members.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {members.map((m) => (
                              <div
                                key={m.id}
                                className="inline-flex items-center gap-1 rounded border border-warm bg-[#0F1E33] px-2 py-1 text-[11px]"
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    m.connected ? 'bg-[#22C55E]' : 'bg-[#9FB1C8]/40'
                                  }`}
                                  title={m.connected ? t.connected : t.disconnected}
                                />
                                <span className="text-[#F7F3EB]">{m.nickname}</span>
                                <select
                                  aria-label={`Move ${m.nickname}`}
                                  value={m.teamId ?? ''}
                                  onChange={(e) =>
                                    send({
                                      type: 'admin:playerAssignTeam',
                                      playerId: m.id,
                                      teamId: e.target.value || null,
                                    })
                                  }
                                  className="bg-transparent text-[10px] text-[#9FB1C8]"
                                >
                                  <option value="">Queue</option>
                                  {(state?.teams ?? []).map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                      {opt.name}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => setQuickEditPlayer(m)}
                                  aria-label={`${t.editPlayer} ${m.nickname}`}
                                  className="text-[#9FB1C8] hover:text-[#F5A524]"
                                >
                                  <Pencil className="h-2.5 w-2.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => send({ type: 'admin:playerKick', playerId: m.id })}
                                  aria-label={`${t.kickPlayer} ${m.nickname}`}
                                  className="text-[#E85D3F]/80 hover:text-[#E85D3F]"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Unassigned Queue */}
                {unassignedPlayers.length > 0 && (
                  <div className="border-t border-warm pt-3 space-y-2">
                    <p className="text-xs font-semibold text-[#2EC4B6]">
                      {t.unassignedQueue} ({unassignedPlayers.length})
                    </p>
                    {unassignedPlayers.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warm bg-[#0A1627] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[#F7F3EB]">{p.nickname}</span>
                        <div className="flex flex-wrap items-center gap-1">
                          {(state?.teams ?? []).map((tm) => (
                            <button
                              key={tm.id}
                              type="button"
                              onClick={() =>
                                send({
                                  type: 'admin:playerAssignTeam',
                                  playerId: p.id,
                                  teamId: tm.id,
                                })
                              }
                              className="rounded px-2 py-0.5 text-[10px] font-bold text-[#07111F]"
                              style={{ backgroundColor: tm.color }}
                            >
                              {tm.name.slice(0, 10)}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setQuickEditPlayer(p)}
                            aria-label={`${t.editPlayer} ${p.nickname}`}
                            className="ml-0.5 text-[#9FB1C8] hover:text-[#F5A524]"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => send({ type: 'admin:playerKick', playerId: p.id })}
                            aria-label={`${t.kickPlayer} ${p.nickname}`}
                            className="text-[#E85D3F]/80 hover:text-[#E85D3F]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Solo players quick score table */}
                {(state?.players ?? []).some((p) => p.role === 'SOLO_PLAYER') && (
                  <div className="border-t border-warm pt-3 space-y-1.5">
                    <p className="text-xs font-semibold text-[#9FB1C8]">Solo</p>
                    {(state?.players ?? [])
                      .filter((p) => p.role === 'SOLO_PLAYER')
                      .map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-warm bg-[#0A1627] px-3 py-1.5 text-xs"
                        >
                          <span className="truncate text-[#F7F3EB]">{p.nickname}</span>
                          <div className="flex items-center gap-1.5 font-mono tabular-nums">
                            <span className="text-[#F5A524] font-bold">{formatScore(p.score)}</span>
                            <button
                              type="button"
                              onClick={() =>
                                send({ type: 'admin:adjustScore', playerId: p.id, delta: 100 })
                              }
                              className="rounded border border-warm px-1.5 py-0.5 text-[10px]"
                            >
                              +100
                            </button>
                            <button
                              type="button"
                              onClick={() => setQuickEditPlayer(p)}
                              aria-label={`${t.editPlayer} ${p.nickname}`}
                              className="text-[#9FB1C8] hover:text-[#F5A524]"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => send({ type: 'admin:playerKick', playerId: p.id })}
                              aria-label={`${t.kickPlayer} ${p.nickname}`}
                              className="text-[#E85D3F]/80 hover:text-[#E85D3F]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Soundboard & 3D FX */}
              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-3.5 space-y-2.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#F5A524]" />
                  <h2 className="font-display text-sm font-bold text-[#F7F3EB]">{t.soundboard}</h2>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {fxButtons.map((btn) => (
                    <button
                      key={btn.kind}
                      type="button"
                      onClick={() => {
                        if (resolveDjAudioActive(djAudioPref, unlockedBeamers)) {
                          soundEngine.unlock();
                          soundEngine.setMuted(false);
                          setDjAudioUnlocked(true);
                        }
                        send({ type: 'admin:fxTrigger', kind: btn.kind });
                      }}
                      className="min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2 text-[11px] font-semibold text-[#F7F3EB] hover:border-[#F5A524] active:scale-[0.98] transition truncate"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Persistent hidden DJ local YouTube audio player (surfaces compact clickable bar only if browser blocks autoplay) */}
      <div
        className={
          djAudioActive && djYtStatus === 'blocked' && state?.youtube.playing && state.youtube.embedErrorCode === null
            ? 'fixed bottom-4 left-4 z-40 w-[320px] rounded-2xl border border-[#F5A524] bg-[#0F1E33] p-2.5 shadow-2xl space-y-1.5'
            : 'pointer-events-none'
        }
      >
        {djAudioActive && djYtStatus === 'blocked' && state?.youtube.playing && state.youtube.embedErrorCode === null && (
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#F5A524]">
            <span>{djAudioCopy.blockedCta}</span>
            <button
              type="button"
              onClick={() => setDjAudioPref('off')}
              aria-label={t.cancel}
              className="text-[#9FB1C8] hover:text-[#F7F3EB]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <YouTubeStagePlayer
          ref={djPlayerRef}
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
          audioUnlocked={Boolean(token)}
          muted={!djAudioActive}
          audioOnly
          t={t}
          onStatusChange={setDjYtStatus}
          onEmbedError={(code) => {
            if (djAudioActive && connectedBeamers === 0) {
              send({ type: 'beamer:ytError', code });
            }
          }}
          onTriggerRiff={() => {
            soundEngine.unlock();
            soundEngine.setMuted(false);
            setDjAudioUnlocked(true);
            send({ type: 'admin:songToggleRiff' });
          }}
        />
      </div>

      {/* Floating PiP Live Beamer Monitor (follows DJ into Setup & Content Editor tabs) */}
      {(previewMode === 'floating' || (previewMode === 'docked' && viewMode !== 'live')) && (
        <BeamerPreviewMonitor
          mode="floating"
          onModeChange={(next) => {
            if (next === 'docked' && viewMode !== 'live') {
              setViewMode('live');
            }
            setPreviewMode(next);
          }}
          phase={phase}
          t={t}
          audioActive={djAudioActive}
          audioLabel={djAudioCopy.toggleTitle}
          onToggleAudio={handleToggleDjAudio}
        />
      )}

      {/* Inline Quick-Edit Team Modal on Live Desk */}
      {quickEditTeam && (
        <TeamFormModal
          lang={lang}
          team={quickEditTeam}
          onClose={() => setQuickEditTeam(null)}
          onSubmit={(draft) => {
            send({
              type: 'admin:teamUpdate',
              teamId: quickEditTeam.id,
              name: draft.name,
              color: draft.color,
              emblem: draft.emblem,
              score: draft.score,
              locked: draft.locked,
            });
            setQuickEditTeam(null);
          }}
        />
      )}

      {/* Inline Quick Create / Edit Player Modal on Live Desk */}
      {quickEditPlayer && (
        <PlayerFormModal
          lang={lang}
          player={quickEditPlayer === 'new' ? null : quickEditPlayer}
          teams={state?.teams ?? []}
          defaultIndex={state?.players.length ?? 0}
          onClose={() => setQuickEditPlayer(null)}
          onSubmit={(draft) => {
            if (quickEditPlayer === 'new') {
              send({ type: 'admin:playerCreate', ...draft });
            } else {
              send({
                type: 'admin:playerUpdate',
                playerId: quickEditPlayer.id,
                ...draft,
              });
            }
            setQuickEditPlayer(null);
          }}
        />
      )}

      {/* In-app Reset Session Confirmation Modal (no window.alert / window.confirm) */}
      {showResetConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-warm-strong bg-[#0F1E33] p-6">
            <h3 id="reset-dialog-title" className="font-display text-lg font-bold text-[#F7F3EB]">
              {t.resetConfirmTitle}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#9FB1C8]">{t.resetConfirmBody}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowResetConfirm(false)}
                className="min-h-[42px] rounded-lg border border-warm px-4 text-xs font-semibold text-[#9FB1C8] hover:text-[#F7F3EB]"
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  send({ type: 'admin:resetSession' });
                  setShowResetConfirm(false);
                }}
                className="min-h-[42px] rounded-lg bg-[#E85D3F] px-5 text-xs font-bold text-[#F7F3EB] hover:bg-[#F36E52]"
              >
                {t.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
