import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Flame,
  Hand,
  Info,
  Music,
  Pencil,
  Radio,
  Shell,
  Trophy,
  Wifi,
  Wine,
  XCircle,
} from 'lucide-react';
import { useShowSocket } from '../client/useShowSocket';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { PWAInstallButton } from '../components/PWAInstallButton';
import {
  formatScore,
  getQuestionTranslation,
  getSongHint,
  tallyAudienceVotes,
  validateNickname,
} from '../shared/gameLogic';
import { formatCaminoTag, type UIStrings } from '../shared/i18n';
import type { Lang, PlayerRole, ReactionKind } from '../shared/types';
import {
  CAMINO_ROUTES,
  GUEST_ORIGIN_LOCAL,
  GUEST_ORIGIN_VISITOR,
  LOGO_ASSET_PATH,
  MILLIONAIRE_LADDER,
  REACTION_COOLDOWN_MS,
  TEAM_COLOR_PRESETS,
  WIFI_PASSWORD,
  WIFI_SSID,
} from '../shared/types';

interface PlayViewProps {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: UIStrings;
  navigate: (path: string) => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function PlayView({ lang, setLang, t, navigate }: PlayViewProps) {
  const [registered, setRegistered] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [activeTab, setActiveTab] = useState<'stage' | 'board' | 'info'>('stage');
  const [boardTab, setBoardTab] = useState<'tonight' | 'allTime'>('tonight');

  // Form fields restored from localStorage for painless bar reconnects
  const [nickname, setNickname] = useState(() => localStorage.getItem('wfb_nick') ?? '');
  const [role, setRole] = useState<PlayerRole>(() => {
    const r = localStorage.getItem('wfb_role');
    return r === 'SOLO_PLAYER' || r === 'SPECTATOR' ? r : 'TEAM_PLAYER';
  });
  const [teamId, setTeamId] = useState<string>(() => localStorage.getItem('wfb_team') ?? '');
  const [country, setCountry] = useState(() => localStorage.getItem('wfb_country') ?? '');
  const [caminoRoute, setCaminoRoute] = useState(() => localStorage.getItem('wfb_camino') ?? '');
  const [avatarColor, setAvatarColor] = useState<string>(
    () => localStorage.getItem('wfb_color') ?? TEAM_COLOR_PRESETS[0]
  );
  const [wifiConfirmed, setWifiConfirmed] = useState(
    () => localStorage.getItem('wfb_wifi_ok') === '1'
  );
  const [showOptionalFields, setShowOptionalFields] = useState(false);
  const [showWifiDetails, setShowWifiDetails] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'ssid' | 'pass' | null>(null);

  // Gameplay local interaction states
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [votedChoice, setVotedChoice] = useState<number | null>(null);
  const [reactionCooldownUntil, setReactionCooldownUntil] = useState(0);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [buzzerPressedVisual, setBuzzerPressedVisual] = useState(false);

  const { state, connected, clockOffsetMs, clientId, send } = useShowSocket({
    role: 'play',
    onRegistered: () => {
      setRegistered(true);
      setEditingProfile(false);
    },
  });

  // Auto-detect if already registered on server after reconnect
  const me = useMemo(
    () => state?.players.find((p) => p.id === clientId) ?? null,
    [state?.players, clientId]
  );

  useEffect(() => {
    if (me && !editingProfile) {
      setRegistered(true);
    }
  }, [me, editingProfile]);

  // Reset choice when question changes
  const activeQuestionId = state?.activeQuestion?.id ?? null;
  const activePhase = state?.phase ?? 'LOBBY';
  useEffect(() => {
    setSelectedChoice(null);
    setVotedChoice(null);
  }, [activeQuestionId, state?.roundNumber]);

  // Fast 100ms ticker only when a countdown is live
  const hasLiveTimer = Boolean(
    state?.stealEndsAt ||
      state?.millionaire.audienceVotingEndsAt ||
      reactionCooldownUntil > nowTick
  );
  useEffect(() => {
    if (!hasLiveTimer) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [hasLiveTimer]);

  // Default team selection if empty
  useEffect(() => {
    if (!teamId && state?.teams.length && role === 'TEAM_PLAYER') {
      setTeamId(state.teams[0].id);
    }
  }, [state?.teams, teamId, role]);

  // Vibrate gently when 5-second steal opens!
  useEffect(() => {
    if (activePhase === 'STEAL_WINDOW' && registered && 'vibrate' in navigator) {
      try {
        navigator.vibrate([80, 50, 80]);
      } catch {
        // ignore unsupported
      }
    }
  }, [activePhase, registered]);

  const copyToClipboard = async (text: string, field: 'ssid' | 'pass') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback noop
    }
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = validateNickname(nickname);
    if (!cleaned) {
      setFormError(t.nicknameError);
      return;
    }
    setFormError(null);
    localStorage.setItem('wfb_nick', cleaned);
    localStorage.setItem('wfb_role', role);
    localStorage.setItem('wfb_team', role === 'TEAM_PLAYER' ? teamId : '');
    localStorage.setItem('wfb_country', country.trim());
    localStorage.setItem('wfb_camino', caminoRoute);
    localStorage.setItem('wfb_color', avatarColor);
    localStorage.setItem('wfb_wifi_ok', wifiConfirmed ? '1' : '0');

    send({
      type: 'player:register',
      clientId,
      nickname: cleaned,
      role,
      teamId: role === 'TEAM_PLAYER' && teamId ? teamId : null,
      country: country.trim(),
      caminoRoute,
      avatarColor,
      wifiConfirmed,
    });
  };

  const myTeam = useMemo(
    () => (me?.teamId ? state?.teams.find((tm) => tm.id === me.teamId) ?? null : null),
    [me?.teamId, state?.teams]
  );

  const isSoloMode = state?.mode === 'SOLO_HYBRID';
  const isSpectator = (me?.role ?? role) === 'SPECTATOR';
  const myEntityId = isSoloMode ? me?.id ?? null : myTeam?.id ?? null;

  const isLockedOut = Boolean(myEntityId && state?.lockedOutIds.includes(myEntityId));
  const stealRemainingSec = state?.stealEndsAt
    ? Math.max(0, (state.stealEndsAt - (nowTick + clockOffsetMs)) / 1000)
    : 0;
  const audienceRemainingSec = state?.millionaire.audienceVotingEndsAt
    ? Math.max(0, (state.millionaire.audienceVotingEndsAt - (nowTick + clockOffsetMs)) / 1000)
    : 0;

  const canBuzz =
    !isSpectator &&
    Boolean(myEntityId) &&
    !isLockedOut &&
    (activePhase === 'SONG_PLAYING' ||
      (activePhase === 'STEAL_WINDOW' &&
        (!state?.stealTargetTeamId || state.stealTargetTeamId === myEntityId)));

  const handleBuzz = () => {
    if (!canBuzz && activePhase !== 'BUZZED') return;
    setBuzzerPressedVisual(true);
    window.setTimeout(() => setBuzzerPressedVisual(false), 180);
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate([55, 25, 45]);
      } catch {
        // ignore
      }
    }
    send({ type: 'buzzer:press', clientId });
  };

  const lockedSubmission =
    myEntityId && state?.millionaire.answers ? state.millionaire.answers[myEntityId] : undefined;

  const canAnswerQuestion =
    activePhase === 'QUESTION_OPEN' &&
    !isSpectator &&
    Boolean(myEntityId) &&
    (!state?.millionaire.activeTeamId ||
      isSoloMode ||
      state.millionaire.activeTeamId === myEntityId);

  const handleLockAnswer = (choiceIdx: number) => {
    if (!canAnswerQuestion) return;
    if (state?.millionaire.fiftyFiftyRemoved.includes(choiceIdx)) return;
    setSelectedChoice(choiceIdx);
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(30);
      } catch {
        // ignore
      }
    }
    send({ type: 'answer:submit', clientId, choiceIndex: choiceIdx });
  };

  const handleAudienceVote = (choiceIdx: number) => {
    if (!state?.millionaire.audienceVotingActive) return;
    if (state.millionaire.fiftyFiftyRemoved.includes(choiceIdx)) return;
    setVotedChoice(choiceIdx);
    send({ type: 'audience:vote', clientId, choiceIndex: choiceIdx });
  };

  const sendReaction = (kind: ReactionKind) => {
    const now = Date.now();
    if (now < reactionCooldownUntil) return;
    setReactionCooldownUntil(now + REACTION_COOLDOWN_MS);
    setNowTick(now);
    send({ type: 'audience:reaction', kind });
  };

  const reactionLocked = nowTick < reactionCooldownUntil;

  const sortedTeams = [...(state?.teams ?? [])].sort((a, b) => b.score - a.score);
  const sortedPlayers = [...(state?.players ?? [])]
    .filter((p) => p.role !== 'SPECTATOR')
    .sort((a, b) => b.score - a.score);

  const showOnboarding = !registered || editingProfile;

  const renderReactionsBar = () => {
    const items: Array<{ kind: ReactionKind; Icon: typeof Hand }> = [
      { kind: 'APPLAUSE', Icon: Hand },
      { kind: 'LANTERN', Icon: Flame },
      { kind: 'CHEERS', Icon: Wine },
      { kind: 'SHELL', Icon: Shell },
      { kind: 'MUSIC', Icon: Music },
    ];
    return (
      <div
        aria-label="Live Reactions"
        className="grid grid-cols-5 gap-1 rounded-xl border border-warm bg-[#0F1E33] p-1"
      >
        {items.map(({ kind, Icon }) => (
          <button
            key={kind}
            type="button"
            disabled={reactionLocked}
            onClick={() => sendReaction(kind)}
            className="flex min-h-[40px] flex-col items-center justify-center rounded-lg bg-[#162A45] px-1 py-1 text-[10px] font-medium text-[#F7F3EB] hover:bg-[#1E3658] active:scale-95 disabled:opacity-45 transition"
          >
            <Icon className="h-3.5 w-3.5 text-[#F5A524]" aria-hidden="true" />
            <span className="mt-0.5 truncate max-w-full leading-none">{t.reactions[kind]}</span>
          </button>
        ))}
      </div>
    );
  };

  const renderLeaderboard = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#F7F3EB]">{t.hallOfFame}</h2>
        <div className="inline-flex rounded-lg border border-warm bg-[#0F1E33] p-0.5">
          <button
            type="button"
            onClick={() => setBoardTab('tonight')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              boardTab === 'tonight'
                ? 'bg-[#F5A524] text-[#07111F]'
                : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
            }`}
          >
            {t.tonight}
          </button>
          <button
            type="button"
            onClick={() => setBoardTab('allTime')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              boardTab === 'allTime'
                ? 'bg-[#F5A524] text-[#07111F]'
                : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
            }`}
          >
            {t.allTime}
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-warm bg-[#0F1E33]">
        {boardTab === 'tonight' ? (
          isSoloMode ? (
            sortedPlayers.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#9FB1C8]">{t.noScoresYet}</p>
            ) : (
              <ul className="divide-y divide-[rgba(248,213,148,0.12)]">
                {sortedPlayers.map((p, idx) => {
                  const meta = [
                    formatCaminoTag(p.caminoRoute, t),
                    p.country,
                    p.avgReactionMs !== null ? `${p.avgReactionMs} ms` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ');
                  return (
                    <li
                      key={p.id}
                      className={`flex items-center justify-between gap-3 px-3.5 py-2.5 ${
                        p.id === clientId ? 'bg-[#162A45]' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 font-mono text-xs font-bold text-[#F5A524] tabular-nums">
                          {idx + 1}.
                        </span>
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: p.avatarColor }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F7F3EB] truncate">
                            {p.nickname}
                          </p>
                          {meta && (
                            <p className="text-[11px] text-[#9FB1C8] truncate">{meta}</p>
                          )}
                        </div>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#F7F3EB] tabular-nums shrink-0">
                        {formatScore(p.score)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )
          ) : (
            <ul className="divide-y divide-[rgba(248,213,148,0.12)]">
              {sortedTeams.map((tm, idx) => (
                <li
                  key={tm.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3.5 ${
                    tm.id === myTeam?.id ? 'bg-[#162A45]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 font-mono text-sm font-bold text-[#F5A524] tabular-nums">
                      {idx + 1}.
                    </span>
                    <span
                      className="h-3.5 w-3.5 rounded-sm shrink-0"
                      style={{ backgroundColor: tm.color }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F7F3EB] truncate">{tm.name}</p>
                      {tm.avgReactionMs !== null && (
                        <p className="text-xs text-[#9FB1C8] font-mono tabular-nums">
                          Ø {tm.avgReactionMs} ms
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="font-mono text-sm font-bold text-[#F7F3EB] tabular-nums shrink-0">
                    {formatScore(tm.score)}
                  </span>
                </li>
              ))}
            </ul>
          )
        ) : (
          <ul className="divide-y divide-[rgba(248,213,148,0.12)]">
            {(state?.hallOfFame ?? []).map((h, idx) => (
              <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 font-mono text-sm font-bold text-[#F5A524] tabular-nums">
                    {idx + 1}.
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F7F3EB] truncate">{h.winnerName}</p>
                    <p className="text-xs text-[#9FB1C8] truncate">
                      {h.categoryHighlight} · {h.playersCount} {t.players}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-[#F5A524] tabular-nums shrink-0">
                  {formatScore(h.points)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );

  const wifiSsid = state?.wifiSsid || WIFI_SSID;
  const wifiPassword = state?.wifiPassword || WIFI_PASSWORD;
  const barName = state?.settings?.barName?.trim() || t.brand;

  const renderWifiAndInfo = () => (
    <div className="space-y-2.5 rounded-2xl border border-warm bg-[#0F1E33] p-4">
      <div className="flex items-center gap-2 text-[#F5A524]">
        <Wifi className="h-4 w-4" aria-hidden="true" />
        <h3 className="font-display text-sm font-semibold text-[#F7F3EB]">{t.wifiStepTitle}</h3>
      </div>
      <p className="text-[11px] leading-relaxed text-[#9FB1C8]">{t.wifiStepDesc}</p>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-warm bg-[#162A45] px-3 py-2">
          <div className="min-w-0">
            <p className="text-[10px] text-[#9FB1C8]">{t.wifiNetwork}</p>
            <p className="font-mono text-xs font-semibold text-[#F7F3EB] truncate">{wifiSsid}</p>
          </div>
          <button
            type="button"
            onClick={() => void copyToClipboard(wifiSsid, 'ssid')}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-warm bg-[#0F1E33] px-2.5 text-[11px] font-semibold text-[#F7F3EB] hover:border-[#F5A524] whitespace-nowrap shrink-0"
          >
            {copiedField === 'ssid' ? (
              <Check className="h-3 w-3 text-[#22C55E]" />
            ) : (
              <Copy className="h-3 w-3 text-[#9FB1C8]" />
            )}
            <span>{copiedField === 'ssid' ? t.copied : t.copy}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-warm bg-[#162A45] px-3 py-2">
          <div className="min-w-0">
            <p className="text-[10px] text-[#9FB1C8]">{t.wifiPassword}</p>
            <p className="font-mono text-xs font-semibold text-[#F7F3EB] truncate">
              {wifiPassword}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void copyToClipboard(wifiPassword, 'pass')}
            className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-warm bg-[#0F1E33] px-2.5 text-[11px] font-semibold text-[#F7F3EB] hover:border-[#F5A524] whitespace-nowrap shrink-0"
          >
            {copiedField === 'pass' ? (
              <Check className="h-3 w-3 text-[#22C55E]" />
            ) : (
              <Copy className="h-3 w-3 text-[#9FB1C8]" />
            )}
            <span>{copiedField === 'pass' ? t.copied : t.copy}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-warm pt-3">
        <button
          type="button"
          onClick={() => navigate('/guide')}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-warm bg-[#162A45] px-3 py-1.5 text-xs font-semibold text-[#F7F3EB] hover:border-[#F5A524]"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#F5A524]" aria-hidden="true" />
          <span>{t.navGuide} (DE / ES)</span>
        </button>
        {registered && (
          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton t={t} variant="subtle" />
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              className="min-h-[36px] rounded-lg border border-warm-strong px-3 py-1.5 text-xs font-semibold text-[#F7F3EB] hover:bg-[#162A45]"
            >
              {t.leaveShow}
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const renderStageArea = () => {
    const isSongRound =
      activePhase === 'SONG_PLAYING' ||
      activePhase === 'BUZZED' ||
      activePhase === 'STEAL_WINDOW' ||
      (activePhase === 'REVEAL' && state?.youtube.videoRevealed);

    const isQuestionRound =
      activePhase === 'QUESTION_OPEN' ||
      activePhase === 'QUESTION_LOCKED' ||
      (activePhase === 'REVEAL' && state?.millionaire.revealCorrect);

    const q = state?.activeQuestion ?? null;
    const qTr = q ? getQuestionTranslation(q, lang) : null;
    const audienceTally = state ? tallyAudienceVotes(state.millionaire.audienceVotes) : null;

    const soloSubtitle =
      [formatCaminoTag(me?.caminoRoute ?? caminoRoute, t), me?.country ?? country]
        .filter(Boolean)
        .join(' · ') || t.roleSoloPlayer;

    return (
      <div className="flex flex-1 flex-col justify-between gap-3">
        {/* Compact Player Identity Strip with 1-tap edit */}
        <div className="flex items-center justify-between gap-2.5 rounded-xl border border-warm bg-[#0F1E33] px-3.5 py-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-3 w-3 rounded-full shrink-0"
              style={{ backgroundColor: myTeam?.color ?? me?.avatarColor ?? avatarColor }}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F7F3EB] leading-tight truncate">
                {me?.nickname ?? nickname}
              </p>
              <p className="text-[11px] text-[#9FB1C8] truncate">
                {isSpectator
                  ? t.roleSpectator
                  : isSoloMode
                    ? soloSubtitle
                    : myTeam
                      ? myTeam.name
                      : t.unassignedTeam}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {!isSpectator && (
              <div className="text-right">
                <p className="font-mono text-base font-bold text-[#F5A524] tabular-nums leading-none">
                  {formatScore(isSoloMode ? me?.score ?? 0 : myTeam?.score ?? 0)}
                </p>
                <p className="mt-0.5 text-[10px] text-[#9FB1C8] leading-none">{t.points}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => setEditingProfile(true)}
              aria-label={t.leaveShow}
              title={t.leaveShow}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-warm bg-[#162A45] text-[#9FB1C8] hover:border-[#F5A524] hover:text-[#F7F3EB]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Contextual Play Surface */}
        {isSongRound && state?.activeSong ? (
          <div className="flex flex-1 flex-col justify-between gap-3">
            {/* Status header */}
            <div className="rounded-xl border border-warm bg-[#0F1E33] px-4 py-3.5 text-center">
              {activePhase === 'SONG_PLAYING' && (
                <>
                  <p className="text-xs font-semibold text-[#2EC4B6]">{t.modeSong}</p>
                  <p className="mt-1 font-display text-xl font-bold text-[#F7F3EB]">
                    {t.songBlindListening}
                  </p>
                  {getSongHint(state.activeSong, lang) && (
                    <p className="mt-3 text-sm text-[#9FB1C8]">
                      <strong className="text-[#F5A524]">{t.songHintLabel}:</strong>{' '}
                      {getSongHint(state.activeSong, lang)}
                    </p>
                  )}
                </>
              )}

              {activePhase === 'BUZZED' && state.buzzerWinner && (
                <>
                  <p className="text-xs font-semibold text-[#F5A524]">{t.buzzedBy}</p>
                  <p
                    className="mt-1 font-display text-2xl font-bold"
                    style={{ color: state.buzzerWinner.color }}
                  >
                    {state.buzzerWinner.teamName ?? state.buzzerWinner.playerName}
                  </p>
                  <p className="mt-1 text-xs text-[#9FB1C8] font-mono tabular-nums">
                    {state.buzzerWinner.playerName} · {state.buzzerWinner.reactionMs} ms
                  </p>
                  {state.buzzerLog.length > 1 && (
                    <p className="mt-2 font-mono text-xs text-[#9FB1C8] tabular-nums">
                      {state.buzzerLog
                        .slice(1, 4)
                        .map((b) => `${b.teamName ?? b.playerName} +${b.deltaFromFirstMs} ms`)
                        .join(' · ')}
                    </p>
                  )}
                </>
              )}

              {activePhase === 'STEAL_WINDOW' && (
                <>
                  <p className="text-xs font-semibold text-[#E85D3F]">{t.stealCountdown}</p>
                  <p className="mt-1 font-mono text-5xl font-bold text-[#F5A524] tabular-nums">
                    {stealRemainingSec.toFixed(1)}s
                  </p>
                  <p className="mt-2 text-sm text-[#F7F3EB]">
                    {state.stealTargetTeamId
                      ? `${t.stealOnlyTeam} ${
                          state.teams.find((x) => x.id === state.stealTargetTeamId)?.name ?? ''
                        }`
                      : t.stealOpenAll}
                  </p>
                </>
              )}

              {activePhase === 'REVEAL' && (
                <>
                  <p className="text-xs font-semibold text-[#22C55E]">{t.songRevealed}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#F7F3EB]">
                    {state.activeSong.title}
                  </p>
                  <p className="mt-1 text-sm text-[#9FB1C8]">
                    {state.activeSong.artist} · {state.activeSong.year}
                  </p>
                  {state.songResult.winnerName && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#22C55E]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {state.songResult.status === 'STEAL_CORRECT'
                          ? t.stealWinLabel
                          : t.correctLabel}{' '}
                        · {state.songResult.winnerName} (+{state.songResult.pointsAwarded})
                      </span>
                    </p>
                  )}
                  {state.songResult.status === 'TIMEOUT' && (
                    <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#E85D3F]">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>{t.timeoutLabel}</span>
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Giant Tactile Buzzer anchored in the natural bottom thumb zone */}
            {!isSpectator && activePhase !== 'REVEAL' && (
              <div className="flex flex-col items-center justify-center py-1">
                <button
                  type="button"
                  data-testid="mobile-buzzer-button"
                  onClick={handleBuzz}
                  disabled={!canBuzz}
                  className={`flex h-48 w-48 sm:h-56 sm:w-56 flex-col items-center justify-center rounded-full border-4 text-center select-none ${
                    activePhase === 'STEAL_WINDOW' && canBuzz
                      ? 'buzzer-pad buzzer-pad-steal border-[#FFE08A] text-[#07111F]'
                      : canBuzz
                        ? 'buzzer-pad border-[#FFA88F] text-[#F7F3EB]'
                        : 'buzzer-pad-locked border-warm text-[#9FB1C8] cursor-not-allowed'
                  } ${buzzerPressedVisual ? 'buzzer-pad-pressed' : ''}`}
                >
                  <Radio className="h-8 w-8 mb-1.5" aria-hidden="true" />
                  <span className="font-display text-2xl font-bold tracking-tight">
                    {isLockedOut
                      ? t.wrongLabel
                      : activePhase === 'STEAL_WINDOW' && canBuzz
                        ? t.buzzerSteal
                        : activePhase === 'BUZZED'
                          ? t.buzzerHit
                          : canBuzz
                            ? t.buzzerReady
                            : t.buzzerWaiting}
                  </span>
                  {isLockedOut && (
                    <span className="mt-1 text-xs opacity-80">{t.buzzerLockedOut}</span>
                  )}
                </button>
                {!myEntityId && !isSoloMode && (
                  <p className="mt-4 text-xs text-[#F5A524]">{t.unassignedTeam}</p>
                )}
              </div>
            )}

            {isSpectator && (
              <p className="rounded-xl border border-warm bg-[#0F1E33] p-4 text-center text-sm text-[#9FB1C8]">
                {t.spectatorNote}
              </p>
            )}
          </div>
        ) : isQuestionRound && q && qTr && state ? (
          <div className="flex flex-1 flex-col justify-between gap-2.5">
            <div className="rounded-xl border border-warm bg-[#0F1E33] px-4 py-3">
              <p className="text-[11px] text-[#F5A524] font-medium tabular-nums">
                {t.categories[q.category]} <span aria-hidden="true">·</span>{' '}
                {formatScore(MILLIONAIRE_LADDER[state.millionaire.stepIndex] ?? 100)} {t.points}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold leading-snug text-[#F7F3EB]">
                {qTr.prompt}
              </h2>
            </div>

            {/* Live Audience Joker Banner */}
            {state.millionaire.audienceVotingActive && (
              <div className="rounded-xl border border-[#2EC4B6]/50 bg-[#0F1E33] px-3 py-2 text-center">
                <p className="text-xs font-semibold text-[#2EC4B6] tabular-nums">
                  {t.audienceVotePrompt} · {Math.ceil(audienceRemainingSec)}s
                  {votedChoice !== null ? ` · ✓ ${OPTION_LETTERS[votedChoice]}` : ''}
                </p>
              </div>
            )}

            {/* 4 Large Touch A/B/C/D Pads in Bottom Thumb Zone */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {qTr.options.map((opt, idx) => {
                const removed = state.millionaire.fiftyFiftyRemoved.includes(idx);
                const isRevealed = state.millionaire.revealCorrect;
                const isCorrect = isRevealed && q.correctIndex === idx;
                const isLockedChoice = lockedSubmission?.choiceIndex === idx;
                const isWrongPick = isRevealed && isLockedChoice && !isCorrect;
                const isAudienceVote = state.millionaire.audienceVotingActive && votedChoice === idx;

                const onPress = () => {
                  if (state.millionaire.audienceVotingActive && (isSpectator || lockedSubmission)) {
                    handleAudienceVote(idx);
                  } else if (canAnswerQuestion) {
                    handleLockAnswer(idx);
                    if (state.millionaire.audienceVotingActive) {
                      handleAudienceVote(idx);
                    }
                  } else if (state.millionaire.audienceVotingActive) {
                    handleAudienceVote(idx);
                  }
                };

                const enabled =
                  !removed &&
                  (canAnswerQuestion || state.millionaire.audienceVotingActive);

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={!enabled && !isRevealed}
                    onClick={onPress}
                    className={`flex min-h-[50px] items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      removed
                        ? 'border-warm bg-[#0A1424] opacity-25 line-through cursor-not-allowed'
                        : isCorrect
                          ? 'border-[#22C55E] bg-[#22C55E]/20 text-[#F7F3EB]'
                          : isWrongPick
                            ? 'border-[#E85D3F] bg-[#E85D3F]/20 text-[#F7F3EB]'
                            : isLockedChoice || selectedChoice === idx
                              ? 'border-[#F5A524] bg-[#F5A524]/20 text-[#F7F3EB]'
                              : isAudienceVote
                                ? 'border-[#2EC4B6] bg-[#2EC4B6]/20 text-[#F7F3EB]'
                                : 'border-warm-strong bg-[#162A45] text-[#F7F3EB] hover:border-[#F5A524]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-sm font-bold text-[#F5A524] shrink-0">
                        {OPTION_LETTERS[idx]}
                      </span>
                      <span className="text-sm font-semibold leading-snug">{opt}</span>
                    </div>
                    {isCorrect && (
                      <CheckCircle2 className="h-5 w-5 text-[#22C55E] shrink-0" aria-label={t.correctLabel} />
                    )}
                    {isWrongPick && (
                      <XCircle className="h-5 w-5 text-[#E85D3F] shrink-0" aria-label={t.wrongLabel} />
                    )}
                    {!isRevealed && audienceTally && audienceTally.total > 0 && (
                      <span className="font-mono text-xs text-[#2EC4B6] tabular-nums shrink-0">
                        {audienceTally.percentages[idx]}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {lockedSubmission && !state.millionaire.revealCorrect && (
              <p className="text-center text-xs font-semibold text-[#F5A524]">
                <Check className="mr-1 inline h-3.5 w-3.5" aria-hidden="true" />
                {t.answerLocked}: {OPTION_LETTERS[lockedSubmission.choiceIndex]}
              </p>
            )}

            {state.millionaire.revealCorrect && qTr.fact && (
              <div className="rounded-xl border border-warm bg-[#0F1E33] p-4 text-sm leading-relaxed text-[#9FB1C8]">
                {qTr.fact}
              </div>
            )}
          </div>
        ) : (
          /* Lobby / Leaderboard / Podium waiting view */
          <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-warm bg-[#0F1E33] p-7 text-center">
            <img
              src={LOGO_ASSET_PATH}
              alt="World Family Bar"
              className="h-24 w-24 rounded-full object-cover border border-warm-strong"
            />
            <h2 className="mt-4 font-display text-2xl font-bold text-[#F7F3EB]">
              {activePhase === 'PODIUM'
                ? t.podiumTitle
                : activePhase === 'LEADERBOARD'
                  ? t.hallOfFame
                  : state?.mode === 'TEAM_MILLIONAIRE'
                    ? t.modeMillionaire
                    : state?.mode === 'SOLO_HYBRID'
                      ? t.modeSolo
                      : t.modeSong}
            </h2>
            <p className="mt-2 max-w-sm text-sm text-[#9FB1C8]">
              {isSpectator
                ? t.spectatorNote
                : !myTeam && !isSoloMode
                  ? t.unassignedTeam
                  : t.buzzerWaiting}
            </p>
            <p className="mt-4 font-mono text-xs text-[#F5A524] tabular-nums">
              {state?.counts.connectedPlayers ?? 0} {t.players}
            </p>
          </div>
        )}

        {/* Audience Reaction Bar pinned above bottom tab bar */}
        {renderReactionsBar()}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F7F3EB] flex flex-col">
      {/* Compact Sticky Top Bar (~50px to respect 15% mobile sticky cap) */}
      <header className="sticky top-0 z-30 h-[52px] border-b border-warm bg-[#07111F]/95 px-4">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label={t.backHome}
            className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#F7F3EB] hover:text-[#F5A524] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="font-display">{barName}</span>
          </button>

          <div className="flex items-center gap-2.5 shrink-0">
            {!connected && (
              <span className="text-[11px] font-medium text-[#E85D3F] whitespace-nowrap">
                {t.reconnecting}
              </span>
            )}
            <LanguageSwitch lang={lang} onChange={setLang} size="sm" />
          </div>
        </div>
      </header>

      {/* Main Content — compact single-screen mobile, 2 columns on desktop */}
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3.5 py-3 pb-16 lg:pb-6">
        {showOnboarding ? (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:gap-5 items-start">
            {/* Mobile compact Wi-Fi strip (1 row with quick password copy + expand toggle) */}
            <div className="lg:hidden">
              <div className="flex items-center justify-between gap-2 rounded-xl border border-warm bg-[#0F1E33] px-3 py-2">
                <button
                  type="button"
                  onClick={() => setShowWifiDetails((v) => !v)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <Wifi className="h-4 w-4 text-[#2EC4B6] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-[#F7F3EB] truncate">
                      {wifiSsid}
                    </p>
                    <p className="text-[10px] text-[#9FB1C8] truncate">
                      {t.wifiPassword}: <span className="font-mono text-[#F5A524]">{wifiPassword}</span>
                    </p>
                  </div>
                  {showWifiDetails ? (
                    <ChevronUp className="h-4 w-4 text-[#9FB1C8] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[#9FB1C8] shrink-0" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void copyToClipboard(wifiPassword, 'pass')}
                  aria-label={t.wifiQuickCopy}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-warm bg-[#162A45] px-2.5 text-[11px] font-semibold text-[#F7F3EB] hover:border-[#F5A524] shrink-0"
                >
                  {copiedField === 'pass' ? (
                    <Check className="h-3.5 w-3.5 text-[#22C55E]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-[#9FB1C8]" />
                  )}
                  <span>{copiedField === 'pass' ? t.copied : t.copy}</span>
                </button>
              </div>
              {showWifiDetails && (
                <div className="mt-2 space-y-2">
                  {renderWifiAndInfo()}
                </div>
              )}
            </div>

            {/* Registration form — PRIMARY & above the fold on mobile */}
            <form
              onSubmit={handleJoinSubmit}
              className="space-y-3.5 rounded-2xl border border-warm bg-[#0F1E33] p-4 sm:p-5 lg:col-span-7"
            >
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-display text-lg font-bold text-[#F7F3EB]">{t.joinTitle}</h1>
                <span className="font-mono text-[11px] text-[#9FB1C8] tabular-nums">
                  {state?.counts.connectedPlayers ?? 0} {t.players}
                </span>
              </div>

              <div>
                <label
                  htmlFor="play-nickname"
                  className="block text-[11px] font-semibold text-[#9FB1C8]"
                >
                  {t.nicknameLabel}
                </label>
                <input
                  id="play-nickname"
                  type="text"
                  maxLength={24}
                  value={nickname}
                  onChange={(e) => {
                    setNickname(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t.nicknamePlaceholder}
                  className="mt-1 w-full min-h-[44px] rounded-xl border border-warm-strong bg-[#162A45] px-3.5 text-base text-[#F7F3EB] placeholder:text-[#9FB1C8]/55"
                />
                {formError && (
                  <p role="alert" className="mt-1 text-xs font-medium text-[#E85D3F]">
                    {formError}
                  </p>
                )}
              </div>

              <div>
                <p className="text-[11px] font-semibold text-[#9FB1C8]">{t.joinRoleLabel}</p>
                <div className="mt-1 grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['TEAM_PLAYER', t.roleTeamPlayer],
                      ['SOLO_PLAYER', t.roleSoloPlayer],
                      ['SPECTATOR', t.roleSpectator],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRole(val)}
                      className={`min-h-[40px] rounded-lg border px-2 text-xs font-semibold transition-colors ${
                        role === val
                          ? 'border-[#F5A524] bg-[#F5A524] text-[#07111F]'
                          : 'border-warm bg-[#162A45] text-[#F7F3EB] hover:border-warm-strong'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {role === 'TEAM_PLAYER' && (
                <div>
                  <label htmlFor="play-team" className="block text-[11px] font-semibold text-[#9FB1C8]">
                    {t.chooseTeam}
                  </label>
                  {state?.rosterLocked ? (
                    <p className="mt-1 rounded-xl border border-warm bg-[#162A45] px-3 py-2.5 text-xs text-[#F5A524]">
                      {t.rosterLockedNote}
                    </p>
                  ) : (
                    <div id="play-team" className="mt-1 grid grid-cols-2 gap-1.5">
                      {(state?.teams ?? []).map((tm) => (
                        <button
                          key={tm.id}
                          type="button"
                          onClick={() => setTeamId(tm.id)}
                          className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3 text-left text-xs font-semibold transition ${
                            teamId === tm.id
                              ? 'border-[#F5A524] bg-[#162A45] text-[#F7F3EB]'
                              : 'border-warm bg-[#0A1627] text-[#9FB1C8] hover:text-[#F7F3EB]'
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-sm shrink-0"
                            style={{ backgroundColor: tm.color }}
                          />
                          <span className="truncate">{tm.name}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setTeamId('')}
                        className={`col-span-2 flex min-h-[36px] items-center justify-center rounded-lg border px-3 text-[11px] font-medium transition ${
                          teamId === ''
                            ? 'border-[#2EC4B6] bg-[#162A45] text-[#F7F3EB]'
                            : 'border-warm bg-[#0A1627] text-[#9FB1C8] hover:text-[#F7F3EB]'
                        }`}
                      >
                        <span>{t.waitForAdmin}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Collapsible optional details — Camino is NEVER required */}
              <div className="rounded-xl border border-warm bg-[#0A1627]/70">
                <button
                  type="button"
                  aria-expanded={showOptionalFields}
                  onClick={() => setShowOptionalFields((v) => !v)}
                  className="flex w-full min-h-[38px] items-center justify-between px-3 text-xs font-medium text-[#9FB1C8] hover:text-[#F7F3EB]"
                >
                  <span className="truncate">{t.optionalDetails}</span>
                  {showOptionalFields ? (
                    <ChevronUp className="h-4 w-4 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0" />
                  )}
                </button>
                {showOptionalFields && (
                  <div className="space-y-3 border-t border-warm p-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="play-camino"
                          className="block text-[11px] font-semibold text-[#9FB1C8]"
                        >
                          {t.caminoLabel}
                        </label>
                        <select
                          id="play-camino"
                          value={caminoRoute}
                          onChange={(e) => setCaminoRoute(e.target.value)}
                          className="mt-1 w-full min-h-[40px] rounded-lg border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
                        >
                          <option value="">{t.caminoNone}</option>
                          <option value={GUEST_ORIGIN_LOCAL}>{t.caminoLocal}</option>
                          <option value={GUEST_ORIGIN_VISITOR}>{t.caminoVisitor}</option>
                          {CAMINO_ROUTES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="play-country"
                          className="block text-[11px] font-semibold text-[#9FB1C8]"
                        >
                          {t.countryLabel}
                        </label>
                        <input
                          id="play-country"
                          type="text"
                          maxLength={40}
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          placeholder={t.countryPlaceholder}
                          className="mt-1 w-full min-h-[40px] rounded-lg border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB] placeholder:text-[#9FB1C8]/55"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#9FB1C8]">
                        {t.avatarColorLabel}
                      </span>
                      <div className="flex items-center gap-2">
                        {TEAM_COLOR_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() => setAvatarColor(hex)}
                            aria-label={hex}
                            className={`h-7 w-7 rounded-full border-2 transition-transform ${
                              avatarColor === hex
                                ? 'scale-110 border-[#F7F3EB]'
                                : 'border-transparent'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 px-0.5 text-[11px] text-[#9FB1C8]">
                <input
                  type="checkbox"
                  checked={wifiConfirmed}
                  onChange={(e) => setWifiConfirmed(e.target.checked)}
                  className="h-4 w-4 accent-[#F5A524] shrink-0"
                />
                <span className="leading-snug">{t.wifiConfirmedLabel}</span>
              </label>

              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-xl bg-[#F5A524] px-5 text-sm font-bold text-[#07111F] hover:bg-[#FFB63D] transition-colors"
                >
                  {t.enterShow}
                </button>
                {editingProfile && (
                  <button
                    type="button"
                    onClick={() => setEditingProfile(false)}
                    className="min-h-[48px] rounded-xl border border-warm px-4 text-xs font-semibold text-[#9FB1C8] hover:text-[#F7F3EB]"
                  >
                    {t.cancel}
                  </button>
                )}
              </div>

              <div className="flex justify-center pt-1 lg:hidden">
                <button
                  type="button"
                  onClick={() => navigate('/guide')}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9FB1C8] hover:text-[#F5A524] transition-colors"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#F5A524]" aria-hidden="true" />
                  <span>{t.navGuide} (DE / ES)</span>
                </button>
              </div>
            </form>

            {/* Desktop side column: Wi-Fi & App Info */}
            <aside className="hidden lg:block lg:col-span-5 space-y-3">
              {renderWifiAndInfo()}
            </aside>
          </div>
        ) : (
          /* Active Controller: 2-column on desktop, tabbed thumb-zone on mobile */
          <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
            <div
              className={`flex flex-col lg:col-span-7 ${
                activeTab === 'stage' ? 'flex' : 'hidden lg:flex'
              }`}
            >
              {renderStageArea()}
            </div>
            <aside className="space-y-4 lg:col-span-5">
              <div className={activeTab === 'board' ? 'block' : 'hidden lg:block'}>
                {renderLeaderboard()}
              </div>
              <div className={activeTab === 'info' ? 'block' : 'hidden lg:block'}>
                {renderWifiAndInfo()}
              </div>
            </aside>
          </div>
        )}
      </main>

      {/* Mobile Bottom Tab Bar (~56px — combined sticky height ~108px < 15% of 844px) */}
      {!showOnboarding && (
        <nav
          aria-label="Controller Tabs"
          className="fixed bottom-0 left-0 right-0 z-30 h-[56px] border-t border-warm bg-[#07111F]/95 pb-safe lg:hidden"
        >
          <div className="grid h-full grid-cols-3">
            {(
              [
                ['stage', t.tabStage, Radio],
                ['board', t.tabBoard, Trophy],
                ['info', t.tabInfo, Info],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex flex-col items-center justify-center text-[10px] font-semibold transition-colors ${
                    active ? 'text-[#F5A524]' : 'text-[#9FB1C8]'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  <span className="mt-0.5">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
