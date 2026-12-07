import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  KeyRound,
  Lock,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sliders,
  Trash2,
  Trophy,
  Users,
  UserPlus,
  Wifi,
  X,
} from 'lucide-react';
import { formatScore, getModeDescription, getModeLabel } from '../shared/gameLogic';
import { formatCaminoTag, type UIStrings } from '../shared/i18n';
import type {
  GameMode,
  GameModeConfig,
  HallOfFameEntry,
  Lang,
  LiveGameState,
  Player,
  ShowSettings,
  Team,
} from '../shared/types';
import { DEFAULT_SHOW_SETTINGS, TEAM_COLOR_PRESETS } from '../shared/types';
import {
  PlayerFormModal,
  TeamFormModal,
  type PlayerDraft,
  type TeamDraft,
} from './TeamPlayerModals';

export type SetupSubTab = 'modes' | 'teams' | 'players' | 'settings';

interface AdminSetupManagerProps {
  token: string;
  lang: Lang;
  t: UIStrings;
  state: LiveGameState | null;
  activeSubTab: SetupSubTab;
  onSubTabChange: (tab: SetupSubTab) => void;
  envConfigured: boolean;
  send: (msg: Record<string, unknown>) => void;
  onModeActivated?: (mode: GameModeConfig) => void;
}

type PlayerFilter = 'ALL' | 'TEAM_PLAYER' | 'SOLO_PLAYER' | 'SPECTATOR' | 'QUEUE';

const COPY: Record<
  Lang,
  {
    tabs: Record<SetupSubTab, string>;
    modesHeading: string;
    modesHint: string;
    newMode: string;
    editMode: string;
    active: string;
    activate: string;
    baseEngine: string;
    baseSong: string;
    baseMill: string;
    baseSolo: string;
    defaultDeck: string;
    deckSong: string;
    deckQuiz: string;
    songPts: string;
    stealPts: string;
    stealSec: string;
    audienceSec: string;
    accent: string;
    modeName: string;
    modeDesc: string;
    autoFillHint: string;
    modeNameError: string;
    builtIn: string;
    custom: string;
    teamsHeading: string;
    teamsHint: string;
    newTeam: string;
    resetScores: string;
    confirmResetScores: string;
    members: string;
    locked: string;
    playersHeading: string;
    playersHint: string;
    newPlayer: string;
    searchPlaceholder: string;
    filterAll: string;
    filterTeam: string;
    filterSolo: string;
    filterSpectator: string;
    filterQueue: string;
    noPlayers: string;
    queue: string;
    manual: string;
    settingsHeading: string;
    settingsHint: string;
    barName: string;
    barSubtitle: string;
    wifiSsid: string;
    wifiPassword: string;
    lanUrl: string;
    defaultsHeading: string;
    saveSettings: string;
    savedSettings: string;
    liveToolsHeading: string;
    roundNumber: string;
    apply: string;
    resetUsedHistory: string;
    resetUsedDone: string;
    resetJokers: string;
    resetJokersDone: string;
    hofHeading: string;
    hofNew: string;
    hofWinner: string;
    hofPoints: string;
    hofCategory: string;
    hofPlayers: string;
    hofMode: string;
    pinHeading: string;
    pinEnvManaged: string;
    pinCurrent: string;
    pinNew: string;
    pinConfirm: string;
    pinChangeCta: string;
    pinMismatch: string;
    pinMin: string;
    pinUpdated: string;
    save: string;
    create: string;
    cancel: string;
    edit: string;
    del: string;
    confirmDel: string;
    online: string;
    offline: string;
    close: string;
  }
> = {
  de: {
    tabs: {
      modes: 'Spielmodi',
      teams: 'Teams',
      players: 'Spieler',
      settings: 'Bar & Regeln',
    },
    modesHeading: 'Spielmodi verwalten',
    modesHint: 'Eigene Varianten mit eigenen Punkten & Steal-Timern anlegen oder Standard-Modi anpassen.',
    newMode: 'Modus anlegen',
    editMode: 'Spielmodus bearbeiten',
    active: 'Aktiv',
    activate: 'Aktivieren',
    baseEngine: 'Spiel-Engine',
    baseSong: 'Team Song-Buzzer',
    baseMill: 'Team Millionär-Quiz',
    baseSolo: 'Solo (Jeder gegen Jeden)',
    defaultDeck: 'Start-Deck im Pult',
    deckSong: 'YouTube-Song-Deck',
    deckQuiz: 'Quiz-Fragen-Deck',
    songPts: 'Song-Punkte',
    stealPts: 'Steal-Punkte',
    stealSec: 'Steal-Zeit (s)',
    audienceSec: 'Publikumsjoker (s)',
    accent: 'Akzentfarbe',
    modeName: 'Name',
    modeDesc: 'Kurzbeschreibung',
    autoFillHint: 'Fehlende Sprachen werden automatisch aus dem ausgefüllten Feld ergänzt.',
    modeNameError: 'Bitte mindestens einen Modus-Namen (mind. 2 Zeichen) angeben.',
    builtIn: 'Standard',
    custom: 'Eigener',
    teamsHeading: 'Teams verwalten',
    teamsHint: 'Bis zu 8 Teams mit Name, Farbe, Symbol, exaktem Punktestand und Beitritts-Sperre.',
    newTeam: 'Team anlegen',
    resetScores: 'Alle Punkte auf 0',
    confirmResetScores: 'Wirklich auf 0 setzen?',
    members: 'Mitglieder',
    locked: 'Gesperrt',
    playersHeading: 'Spieler & Gäste',
    playersHint: 'Alle angemeldeten Handys und manuell angelegte Tisch-Spieler bearbeiten oder zuordnen.',
    newPlayer: 'Spieler anlegen',
    searchPlaceholder: 'Name, Land oder Team suchen…',
    filterAll: 'Alle',
    filterTeam: 'Team',
    filterSolo: 'Solo',
    filterSpectator: 'Publikum',
    filterQueue: 'Wartend',
    noPlayers: 'Keine passenden Spieler vorhanden.',
    queue: 'Warteschlange',
    manual: 'DJ-Eintrag',
    settingsHeading: 'Bar-Profil & WLAN-QR',
    settingsHint: 'Wird sofort auf dem Beamer (Titel & WLAN-QR-Code) und auf den Gäste-Handys aktualisiert.',
    barName: 'Bar-Name',
    barSubtitle: 'Untertitel / Adresse',
    wifiSsid: 'WLAN-Name (SSID)',
    wifiPassword: 'WLAN-Passwort',
    lanUrl: 'Beitritts-URL (optional)',
    defaultsHeading: 'Standard-Regeln für neue Modi',
    saveSettings: 'Einstellungen speichern',
    savedSettings: 'Gespeichert & live synchronisiert.',
    liveToolsHeading: 'Live-Runde & Verlauf',
    roundNumber: 'Aktuelle Runde',
    apply: 'Setzen',
    resetUsedHistory: 'Gespielte Songs & Fragen freigeben',
    resetUsedDone: 'Verlauf zurückgesetzt.',
    resetJokers: 'Joker wieder freischalten',
    resetJokersDone: 'Alle Joker sind wieder verfügbar.',
    hofHeading: 'Hall of Fame bearbeiten',
    hofNew: 'Eintrag hinzufügen',
    hofWinner: 'Sieger / Team',
    hofPoints: 'Punkte',
    hofCategory: 'Highlight / Motto',
    hofPlayers: 'Gäste',
    hofMode: 'Typ',
    pinHeading: 'Admin-PIN ändern',
    pinEnvManaged: 'Die PIN wird aktuell über das Server-Secret ADMIN_PIN verwaltet und ist im UI gesperrt.',
    pinCurrent: 'Aktuelle PIN',
    pinNew: 'Neue PIN (min. 4 Zeichen)',
    pinConfirm: 'Neue PIN bestätigen',
    pinChangeCta: 'PIN aktualisieren',
    pinMismatch: 'Neue PIN stimmt nicht überein.',
    pinMin: 'Mindestens 4 Zeichen erforderlich.',
    pinUpdated: 'Admin-PIN aktualisiert.',
    save: 'Speichern',
    create: 'Anlegen',
    cancel: 'Abbrechen',
    edit: 'Bearbeiten',
    del: 'Löschen',
    confirmDel: 'Bestätigen',
    online: 'Online',
    offline: 'Offline',
    close: 'Schließen',
  },
  en: {
    tabs: {
      modes: 'Game Modes',
      teams: 'Teams',
      players: 'Players',
      settings: 'Bar & Rules',
    },
    modesHeading: 'Manage Game Modes',
    modesHint: 'Create custom variants with your own points & steal timers or edit built-in modes.',
    newMode: 'Add mode',
    editMode: 'Edit game mode',
    active: 'Active',
    activate: 'Activate',
    baseEngine: 'Base engine',
    baseSong: 'Team Song Buzzer',
    baseMill: 'Team Millionaire Quiz',
    baseSolo: 'Solo (Free-for-All)',
    defaultDeck: 'Default DJ deck',
    deckSong: 'YouTube Song Deck',
    deckQuiz: 'Quiz Question Deck',
    songPts: 'Song points',
    stealPts: 'Steal points',
    stealSec: 'Steal timer (s)',
    audienceSec: 'Audience vote (s)',
    accent: 'Accent color',
    modeName: 'Name',
    modeDesc: 'Short description',
    autoFillHint: 'Missing languages are filled automatically from the completed field.',
    modeNameError: 'Please enter at least one mode name (min 2 chars).',
    builtIn: 'Built-in',
    custom: 'Custom',
    teamsHeading: 'Manage Teams',
    teamsHint: 'Up to 8 teams with name, color, emblem, exact score, and self-join lock.',
    newTeam: 'Add team',
    resetScores: 'Reset all scores to 0',
    confirmResetScores: 'Confirm zero scores?',
    members: 'members',
    locked: 'Locked',
    playersHeading: 'Players & Guests',
    playersHint: 'Edit connected phones or add manual table players directly from the desk.',
    newPlayer: 'Add player',
    searchPlaceholder: 'Search name, country, or team…',
    filterAll: 'All',
    filterTeam: 'Team',
    filterSolo: 'Solo',
    filterSpectator: 'Audience',
    filterQueue: 'Queue',
    noPlayers: 'No matching players.',
    queue: 'Waiting queue',
    manual: 'DJ entry',
    settingsHeading: 'Bar Profile & Wi-Fi QR',
    settingsHint: 'Updates live immediately on the projector (title & Wi-Fi QR) and guest phones.',
    barName: 'Bar name',
    barSubtitle: 'Subtitle / address',
    wifiSsid: 'Wi-Fi name (SSID)',
    wifiPassword: 'Wi-Fi password',
    lanUrl: 'Join URL override (optional)',
    defaultsHeading: 'Default rules for new modes',
    saveSettings: 'Save settings',
    savedSettings: 'Saved & synced live.',
    liveToolsHeading: 'Live Round & History',
    roundNumber: 'Current round',
    apply: 'Apply',
    resetUsedHistory: 'Clear played songs & questions',
    resetUsedDone: 'Played history cleared.',
    resetJokers: 'Reset all lifelines',
    resetJokersDone: 'All lifelines restored.',
    hofHeading: 'Edit Hall of Fame',
    hofNew: 'Add entry',
    hofWinner: 'Winner / Team',
    hofPoints: 'Points',
    hofCategory: 'Highlight / Theme',
    hofPlayers: 'Players',
    hofMode: 'Type',
    pinHeading: 'Change Admin PIN',
    pinEnvManaged: 'PIN is managed via server secret ADMIN_PIN and cannot be modified in the UI.',
    pinCurrent: 'Current PIN',
    pinNew: 'New PIN (min 4 chars)',
    pinConfirm: 'Confirm new PIN',
    pinChangeCta: 'Update PIN',
    pinMismatch: 'New PIN confirmation does not match.',
    pinMin: 'At least 4 characters required.',
    pinUpdated: 'Admin PIN updated.',
    save: 'Save',
    create: 'Create',
    cancel: 'Cancel',
    edit: 'Edit',
    del: 'Delete',
    confirmDel: 'Confirm',
    online: 'Online',
    offline: 'Offline',
    close: 'Close',
  },
  es: {
    tabs: {
      modes: 'Modos',
      teams: 'Equipos',
      players: 'Jugadores',
      settings: 'Bar y reglas',
    },
    modesHeading: 'Gestionar modos de juego',
    modesHint: 'Crea variantes con tus propios puntos y tiempos de robo o edita los modos base.',
    newMode: 'Nuevo modo',
    editMode: 'Editar modo de juego',
    active: 'Activo',
    activate: 'Activar',
    baseEngine: 'Motor base',
    baseSong: 'Pulsador de canciones',
    baseMill: 'Quiz Millonario',
    baseSolo: 'Individual (Todos contra todos)',
    defaultDeck: 'Panel inicial DJ',
    deckSong: 'Panel YouTube',
    deckQuiz: 'Panel de preguntas',
    songPts: 'Puntos canción',
    stealPts: 'Puntos robo',
    stealSec: 'Tiempo robo (s)',
    audienceSec: 'Voto público (s)',
    accent: 'Color de acento',
    modeName: 'Nombre',
    modeDesc: 'Descripción breve',
    autoFillHint: 'Los idiomas vacíos se completan automáticamente desde el campo relleno.',
    modeNameError: 'Introduce al menos un nombre de modo (mín. 2 caracteres).',
    builtIn: 'Base',
    custom: 'Propio',
    teamsHeading: 'Gestionar equipos',
    teamsHint: 'Hasta 8 equipos con nombre, color, símbolo, puntuación exacta y bloqueo.',
    newTeam: 'Nuevo equipo',
    resetScores: 'Poner puntos a 0',
    confirmResetScores: '¿Confirmar a 0?',
    members: 'miembros',
    locked: 'Bloqueado',
    playersHeading: 'Jugadores e invitados',
    playersHint: 'Edita móviles conectados o añade mesas manualmente desde la cabina.',
    newPlayer: 'Añadir jugador',
    searchPlaceholder: 'Buscar nombre, país o equipo…',
    filterAll: 'Todos',
    filterTeam: 'Equipo',
    filterSolo: 'Solo',
    filterSpectator: 'Público',
    filterQueue: 'Espera',
    noPlayers: 'No hay jugadores que coincidan.',
    queue: 'Lista de espera',
    manual: 'Entrada DJ',
    settingsHeading: 'Perfil del bar y QR Wi-Fi',
    settingsHint: 'Se actualiza al instante en el proyector (título y QR Wi-Fi) y en los móviles.',
    barName: 'Nombre del bar',
    barSubtitle: 'Subtítulo / dirección',
    wifiSsid: 'Nombre Wi-Fi (SSID)',
    wifiPassword: 'Contraseña Wi-Fi',
    lanUrl: 'URL de acceso (opcional)',
    defaultsHeading: 'Reglas por defecto para nuevos modos',
    saveSettings: 'Guardar ajustes',
    savedSettings: 'Guardado y sincronizado en vivo.',
    liveToolsHeading: 'Ronda en vivo e historial',
    roundNumber: 'Ronda actual',
    apply: 'Aplicar',
    resetUsedHistory: 'Liberar canciones y preguntas usadas',
    resetUsedDone: 'Historial reiniciado.',
    resetJokers: 'Restablecer comodines',
    resetJokersDone: 'Comodines disponibles de nuevo.',
    hofHeading: 'Editar Salón de la Fama',
    hofNew: 'Añadir registro',
    hofWinner: 'Ganador / Equipo',
    hofPoints: 'Puntos',
    hofCategory: 'Tema / Destacado',
    hofPlayers: 'Jugadores',
    hofMode: 'Tipo',
    pinHeading: 'Cambiar PIN de admin',
    pinEnvManaged: 'El PIN se gestiona mediante el secreto ADMIN_PIN del servidor.',
    pinCurrent: 'PIN actual',
    pinNew: 'Nuevo PIN (mín. 4 caracteres)',
    pinConfirm: 'Confirmar nuevo PIN',
    pinChangeCta: 'Actualizar PIN',
    pinMismatch: 'El nuevo PIN no coincide.',
    pinMin: 'Mínimo 4 caracteres.',
    pinUpdated: 'PIN actualizado.',
    save: 'Guardar',
    create: 'Crear',
    cancel: 'Cancelar',
    edit: 'Editar',
    del: 'Eliminar',
    confirmDel: 'Confirmar',
    online: 'En línea',
    offline: 'Desconectado',
    close: 'Cerrar',
  },
};

export function AdminSetupManager({
  token,
  lang,
  t,
  state,
  activeSubTab,
  onSubTabChange,
  envConfigured,
  send,
  onModeActivated,
}: AdminSetupManagerProps) {
  const c = COPY[lang];
  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  // Global feedback banner (never window.alert)
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const flash = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
  };

  // Mode modal state
  const [editingMode, setEditingMode] = useState<GameModeConfig | 'new' | null>(null);
  const [modeLangTab, setModeLangTab] = useState<Lang>(lang);
  const [modeBase, setModeBase] = useState<GameMode>('TEAM_SONG');
  const [modeDeck, setModeDeck] = useState<'song' | 'quiz'>('song');
  const [modeName, setModeName] = useState<Record<Lang, string>>({ de: '', en: '', es: '' });
  const [modeDesc, setModeDesc] = useState<Record<Lang, string>>({ de: '', en: '', es: '' });
  const [modeSongPts, setModeSongPts] = useState(100);
  const [modeStealPts, setModeStealPts] = useState(150);
  const [modeStealSec, setModeStealSec] = useState(5);
  const [modeAudienceSec, setModeAudienceSec] = useState(15);
  const [modeColor, setModeColor] = useState<string>('#F5A524');
  const [modeFormError, setModeFormError] = useState<string | null>(null);
  const [confirmDeleteModeId, setConfirmDeleteModeId] = useState<string | null>(null);

  // Team modal & confirm state
  const [editingTeam, setEditingTeam] = useState<Team | 'new' | null>(null);
  const [confirmDeleteTeamId, setConfirmDeleteTeamId] = useState<string | null>(null);
  const [confirmZeroScores, setConfirmZeroScores] = useState(false);

  // Player modal & filter state
  const [editingPlayer, setEditingPlayer] = useState<Player | 'new' | null>(null);
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerFilter, setPlayerFilter] = useState<PlayerFilter>('ALL');

  // Bar & Rules settings form
  const [settingsDraft, setSettingsDraft] = useState<ShowSettings>(
    state?.settings ?? DEFAULT_SHOW_SETTINGS
  );
  const [lanUrlDraft, setLanUrlDraft] = useState(state?.lanJoinUrl ?? '');
  const [roundDraft, setRoundDraft] = useState<number>(state?.roundNumber ?? 1);
  const [savingSettings, setSavingSettings] = useState(false);

  // Hall of Fame editor
  const [editingHof, setEditingHof] = useState<HallOfFameEntry | 'new' | null>(null);
  const [hofWinner, setHofWinner] = useState('');
  const [hofMode, setHofMode] = useState<'TEAM' | 'SOLO'>('TEAM');
  const [hofPoints, setHofPoints] = useState(500);
  const [hofCategory, setHofCategory] = useState('Fisterra');
  const [hofPlayers, setHofPlayers] = useState(6);

  // PIN change form
  const [pinCurrent, setPinCurrent] = useState('');
  const [pinNew, setPinNew] = useState('');
  const [pinConfirm, setPinConfirm] = useState('');

  useEffect(() => {
    if (state?.settings) {
      setSettingsDraft(state.settings);
    }
  }, [state?.settings]);

  useEffect(() => {
    if (state?.lanJoinUrl !== undefined) {
      setLanUrlDraft(state.lanJoinUrl);
    }
  }, [state?.lanJoinUrl]);

  useEffect(() => {
    if (state?.roundNumber !== undefined) {
      setRoundDraft(state.roundNumber);
    }
  }, [state?.roundNumber]);

  const gameModes = state?.gameModes ?? [];
  const teams = state?.teams ?? [];
  const players = state?.players ?? [];
  const hallOfFame = state?.hallOfFame ?? [];

  const openNewMode = () => {
    const def = state?.settings ?? DEFAULT_SHOW_SETTINGS;
    setEditingMode('new');
    setModeLangTab(lang);
    setModeBase('TEAM_SONG');
    setModeDeck('song');
    setModeName({ de: '', en: '', es: '' });
    setModeDesc({ de: '', en: '', es: '' });
    setModeSongPts(def.defaultSongPoints);
    setModeStealPts(def.defaultStealPoints);
    setModeStealSec(def.defaultStealDurationSec);
    setModeAudienceSec(def.defaultAudienceVoteSec);
    setModeColor(TEAM_COLOR_PRESETS[gameModes.length % TEAM_COLOR_PRESETS.length]);
    setModeFormError(null);
  };

  const openEditMode = (m: GameModeConfig) => {
    setEditingMode(m);
    setModeLangTab(lang);
    setModeBase(m.baseMode);
    setModeDeck(m.defaultDeck);
    setModeName({ de: m.name.de, en: m.name.en, es: m.name.es });
    setModeDesc({ de: m.description.de, en: m.description.en, es: m.description.es });
    setModeSongPts(m.songPoints);
    setModeStealPts(m.stealPoints);
    setModeStealSec(m.stealDurationSec);
    setModeAudienceSec(m.audienceVoteSec);
    setModeColor(m.accentColor);
    setModeFormError(null);
  };

  const handleSaveMode = async (e: React.FormEvent) => {
    e.preventDefault();
    const anyName = modeName.de.trim() || modeName.en.trim() || modeName.es.trim();
    if (anyName.length < 2) {
      setModeFormError(c.modeNameError);
      return;
    }
    setModeFormError(null);
    const payload = {
      baseMode: modeBase,
      defaultDeck: modeDeck,
      name: modeName,
      description: modeDesc,
      songPoints: Number(modeSongPts) || 100,
      stealPoints: Number(modeStealPts) || 150,
      stealDurationSec: Number(modeStealSec) || 5,
      audienceVoteSec: Number(modeAudienceSec) || 15,
      accentColor: modeColor,
    };
    const isNew = editingMode === 'new';
    const url = isNew ? '/api/modes' : `/api/modes/${(editingMode as GameModeConfig).id}`;
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: authHeaders,
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setModeFormError(data.error ?? 'Error saving game mode.');
      return;
    }
    setEditingMode(null);
    flash('ok', c.savedSettings);
  };

  const handleDeleteMode = async (id: string) => {
    const res = await fetch(`/api/modes/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    setConfirmDeleteModeId(null);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      flash('err', data.error ?? 'Delete failed.');
      return;
    }
    flash('ok', c.savedSettings);
  };

  const handleTeamSubmit = (draft: TeamDraft) => {
    if (editingTeam === 'new') {
      send({
        type: 'admin:teamCreate',
        name: draft.name,
        color: draft.color,
        emblem: draft.emblem,
        score: draft.score,
      });
    } else if (editingTeam) {
      send({
        type: 'admin:teamUpdate',
        teamId: editingTeam.id,
        name: draft.name,
        color: draft.color,
        emblem: draft.emblem,
        score: draft.score,
        locked: draft.locked,
      });
    }
    setEditingTeam(null);
  };

  const handlePlayerSubmit = (draft: PlayerDraft) => {
    if (editingPlayer === 'new') {
      send({
        type: 'admin:playerCreate',
        ...draft,
      });
    } else if (editingPlayer) {
      send({
        type: 'admin:playerUpdate',
        playerId: editingPlayer.id,
        ...draft,
      });
    }
    setEditingPlayer(null);
  };

  const filteredPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    return players.filter((p) => {
      if (playerFilter === 'QUEUE') {
        if (!(p.role === 'TEAM_PLAYER' && !p.teamId)) return false;
      } else if (playerFilter !== 'ALL' && p.role !== playerFilter) {
        return false;
      }
      if (!q) return true;
      const teamName = teams.find((tm) => tm.id === p.teamId)?.name ?? '';
      return (
        p.nickname.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        teamName.toLowerCase().includes(q)
      );
    });
  }, [players, playerFilter, playerSearch, teams]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: authHeaders,
        body: JSON.stringify({
          settings: settingsDraft,
          lanJoinUrl: lanUrlDraft.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        flash('err', data.error ?? 'Error saving settings.');
        return;
      }
      flash('ok', c.savedSettings);
    } finally {
      setSavingSettings(false);
    }
  };

  const openNewHof = () => {
    setEditingHof('new');
    setHofWinner('');
    setHofMode('TEAM');
    setHofPoints(500);
    setHofCategory('Fisterra');
    setHofPlayers(Math.max(1, players.length || 6));
  };

  const openEditHof = (entry: HallOfFameEntry) => {
    setEditingHof(entry);
    setHofWinner(entry.winnerName);
    setHofMode(entry.mode);
    setHofPoints(entry.points);
    setHofCategory(entry.categoryHighlight);
    setHofPlayers(entry.playersCount);
  };

  const handleSaveHof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hofWinner.trim().length < 2) return;
    const isNew = editingHof === 'new';
    const url = isNew
      ? '/api/hall-of-fame'
      : `/api/hall-of-fame/${(editingHof as HallOfFameEntry).id}`;
    const res = await fetch(url, {
      method: isNew ? 'POST' : 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        winnerName: hofWinner.trim(),
        mode: hofMode,
        points: Number(hofPoints) || 0,
        categoryHighlight: hofCategory.trim() || 'Fisterra',
        playersCount: Number(hofPlayers) || 1,
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      flash('err', data.error ?? 'Error saving Hall of Fame entry.');
      return;
    }
    setEditingHof(null);
    flash('ok', c.savedSettings);
  };

  const handleDeleteHof = async (id: string) => {
    const res = await fetch(`/api/hall-of-fame/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) flash('ok', c.savedSettings);
  };

  const handleChangePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pinNew.trim().length < 4) {
      flash('err', c.pinMin);
      return;
    }
    if (pinNew.trim() !== pinConfirm.trim()) {
      flash('err', c.pinMismatch);
      return;
    }
    const res = await fetch('/api/admin/change-pin', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ currentPin: pinCurrent.trim(), newPin: pinNew.trim() }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      flash('err', data.error ?? 'Error updating PIN.');
      return;
    }
    setPinCurrent('');
    setPinNew('');
    setPinConfirm('');
    flash('ok', c.pinUpdated);
  };

  const baseModeLabel = (base: GameMode) =>
    base === 'TEAM_MILLIONAIRE'
      ? c.baseMill
      : base === 'SOLO_HYBRID'
        ? c.baseSolo
        : c.baseSong;

  const subTabs: Array<{ id: SetupSubTab; label: string; count?: number; icon: typeof Sliders }> = [
    { id: 'modes', label: c.tabs.modes, count: gameModes.length, icon: Sliders },
    { id: 'teams', label: c.tabs.teams, count: teams.length, icon: Shield },
    { id: 'players', label: c.tabs.players, count: players.length, icon: Users },
    { id: 'settings', label: c.tabs.settings, icon: Settings },
  ];

  return (
    <div className="space-y-4 pb-24">
      {/* Compact single-row subtab bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="DJ Setup"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-warm bg-[#0F1E33] p-1"
        >
          {subTabs.map((st) => {
            const Icon = st.icon;
            const active = activeSubTab === st.id;
            return (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSubTabChange(st.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? 'bg-[#F5A524] text-[#07111F]'
                    : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{st.label}</span>
                {st.count !== undefined && (
                  <span
                    className={`ml-0.5 font-mono text-[10px] tabular-nums ${
                      active ? 'text-[#07111F]/80' : 'text-[#9FB1C8]/80'
                    }`}
                  >
                    ({st.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {notice && (
          <div
            role="status"
            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              notice.kind === 'ok'
                ? 'border-[#22C55E]/50 bg-[#22C55E]/15 text-[#22C55E]'
                : 'border-[#E85D3F]/60 bg-[#E85D3F]/15 text-[#E85D3F]'
            }`}
          >
            {notice.kind === 'ok' && <Check className="h-3.5 w-3.5" />}
            <span>{notice.text}</span>
            <button
              type="button"
              aria-label={c.close}
              onClick={() => setNotice(null)}
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: GAME MODES */}
      {activeSubTab === 'modes' && (
        <section className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#F7F3EB]">
                {c.modesHeading}{' '}
                <span className="font-mono text-xs font-normal text-[#9FB1C8]">
                  ({gameModes.length}/12)
                </span>
              </h2>
              <p className="text-xs text-[#9FB1C8] mt-0.5">{c.modesHint}</p>
            </div>
            <button
              type="button"
              disabled={gameModes.length >= 12}
              onClick={openNewMode}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F5A524] px-4 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D] disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              <span>{c.newMode}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {gameModes.map((m) => {
              const isActive = state?.activeModeId === m.id;
              return (
                <div
                  key={m.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 space-y-3 transition ${
                    isActive
                      ? 'border-[#F5A524] bg-[#162A45]'
                      : 'border-warm bg-[#0A1627] hover:border-warm-strong'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3.5 w-3.5 rounded-sm shrink-0"
                          style={{ backgroundColor: m.accentColor }}
                        />
                        <h3 className="font-display text-sm font-bold text-[#F7F3EB] truncate">
                          {getModeLabel(m, lang)}
                        </h3>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                          isActive
                            ? 'bg-[#F5A524] text-[#07111F]'
                            : 'border border-warm bg-[#0F1E33] text-[#9FB1C8]'
                        }`}
                      >
                        {isActive ? c.active : m.isBuiltIn ? c.builtIn : c.custom}
                      </span>
                    </div>

                    <p className="text-xs text-[#9FB1C8] leading-relaxed min-h-[32px]">
                      {getModeDescription(m, lang) || baseModeLabel(m.baseMode)}
                    </p>

                    <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] font-mono tabular-nums text-[#9FB1C8]">
                      <div className="rounded-lg border border-warm bg-[#0F1E33] px-2.5 py-1.5">
                        <span className="block text-[10px] font-sans opacity-75">{c.baseEngine}</span>
                        <span className="text-[#F7F3EB] font-sans font-semibold text-[11px]">
                          {baseModeLabel(m.baseMode)}
                        </span>
                      </div>
                      <div className="rounded-lg border border-warm bg-[#0F1E33] px-2.5 py-1.5">
                        <span className="block text-[10px] font-sans opacity-75">{c.songPts} / Steal</span>
                        <span className="text-[#F5A524] font-bold">
                          +{m.songPoints} / +{m.stealPoints}
                        </span>
                      </div>
                      <div className="rounded-lg border border-warm bg-[#0F1E33] px-2.5 py-1.5">
                        <span className="block text-[10px] font-sans opacity-75">{c.stealSec}</span>
                        <span className="text-[#2EC4B6] font-bold">{m.stealDurationSec}s</span>
                      </div>
                      <div className="rounded-lg border border-warm bg-[#0F1E33] px-2.5 py-1.5">
                        <span className="block text-[10px] font-sans opacity-75">{c.audienceSec}</span>
                        <span className="text-[#F7F3EB] font-bold">{m.audienceVoteSec}s</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-warm pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        send({ type: 'admin:setMode', modeId: m.id });
                        onModeActivated?.(m);
                      }}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition ${
                        isActive
                          ? 'bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/50'
                          : 'bg-[#F5A524] text-[#07111F] hover:bg-[#FFB63D]'
                      }`}
                    >
                      <Play className="h-3 w-3" />
                      <span>{isActive ? c.active : c.activate}</span>
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditMode(m)}
                        aria-label={`${c.edit} ${getModeLabel(m, lang)}`}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-warm bg-[#0F1E33] px-2.5 text-xs font-semibold text-[#F7F3EB] hover:border-[#F5A524]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{c.edit}</span>
                      </button>

                      {gameModes.length > 1 &&
                        (confirmDeleteModeId === m.id ? (
                          <button
                            type="button"
                            onClick={() => void handleDeleteMode(m.id)}
                            className="inline-flex min-h-[34px] items-center rounded-lg bg-[#E85D3F] px-2.5 text-xs font-bold text-[#F7F3EB]"
                          >
                            {c.confirmDel}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteModeId(m.id)}
                            aria-label={`${c.del} ${getModeLabel(m, lang)}`}
                            className="inline-flex min-h-[34px] items-center rounded-lg border border-warm bg-[#0F1E33] p-2 text-[#E85D3F] hover:border-[#E85D3F]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: TEAMS */}
      {activeSubTab === 'teams' && (
        <section className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#F7F3EB]">
                {c.teamsHeading}{' '}
                <span className="font-mono text-xs font-normal text-[#9FB1C8]">
                  ({teams.length}/8)
                </span>
              </h2>
              <p className="text-xs text-[#9FB1C8] mt-0.5">{c.teamsHint}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {confirmZeroScores ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      send({ type: 'admin:resetScores' });
                      setConfirmZeroScores(false);
                      flash('ok', c.savedSettings);
                    }}
                    className="min-h-[38px] rounded-xl bg-[#E85D3F] px-3 text-xs font-bold text-[#F7F3EB]"
                  >
                    {c.confirmResetScores}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmZeroScores(false)}
                    className="min-h-[38px] rounded-xl border border-warm px-3 text-xs text-[#9FB1C8]"
                  >
                    {c.cancel}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmZeroScores(true)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-warm bg-[#162A45] px-3.5 text-xs font-semibold text-[#E85D3F] hover:border-[#E85D3F]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>{c.resetScores}</span>
                </button>
              )}
              <button
                type="button"
                disabled={teams.length >= 8}
                onClick={() => setEditingTeam('new')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F5A524] px-4 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                <span>{c.newTeam}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {teams.map((tm) => {
              const members = players.filter((p) => p.teamId === tm.id);
              return (
                <div
                  key={tm.id}
                  className="rounded-2xl border border-warm bg-[#0A1627] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-base font-bold text-[#07111F] shrink-0"
                        style={{ backgroundColor: tm.color }}
                      >
                        {tm.emblem}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-sm font-bold text-[#F7F3EB] truncate">
                            {tm.name}
                          </h3>
                          {tm.locked && (
                            <span className="inline-flex items-center gap-0.5 rounded border border-[#E85D3F]/50 bg-[#E85D3F]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#E85D3F]">
                              <Lock className="h-2.5 w-2.5" />
                              {c.locked}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#9FB1C8] font-mono tabular-nums">
                          {members.length} {c.members}
                          {tm.avgReactionMs !== null ? ` · Ø ${tm.avgReactionMs} ms` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          send({ type: 'admin:adjustScore', teamId: tm.id, delta: -100 })
                        }
                        className="rounded-lg border border-warm bg-[#0F1E33] px-2 py-1 text-[#9FB1C8] hover:text-[#F7F3EB]"
                      >
                        −100
                      </button>
                      <span className="min-w-[54px] text-center font-bold text-[#F5A524] text-sm">
                        {formatScore(tm.score)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          send({ type: 'admin:adjustScore', teamId: tm.id, delta: 100 })
                        }
                        className="rounded-lg border border-warm bg-[#0F1E33] px-2 py-1 text-[#9FB1C8] hover:text-[#F7F3EB]"
                      >
                        +100
                      </button>
                    </div>
                  </div>

                  {members.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {members.map((m) => (
                        <span
                          key={m.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-warm bg-[#0F1E33] px-2 py-1 text-[11px] text-[#F7F3EB]"
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              m.connected ? 'bg-[#22C55E]' : 'bg-[#9FB1C8]/40'
                            }`}
                          />
                          {m.nickname}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 border-t border-warm pt-2.5">
                    <button
                      type="button"
                      onClick={() => setEditingTeam(tm)}
                      aria-label={`${c.edit} ${tm.name}`}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-warm bg-[#0F1E33] px-3 text-xs font-semibold text-[#F7F3EB] hover:border-[#F5A524]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>{c.edit}</span>
                    </button>
                    {teams.length > 2 &&
                      (confirmDeleteTeamId === tm.id ? (
                        <button
                          type="button"
                          onClick={() => {
                            send({ type: 'admin:teamDelete', teamId: tm.id });
                            setConfirmDeleteTeamId(null);
                          }}
                          className="inline-flex min-h-[34px] items-center rounded-lg bg-[#E85D3F] px-3 text-xs font-bold text-[#F7F3EB]"
                        >
                          {c.confirmDel}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTeamId(tm.id)}
                          aria-label={`${c.del} ${tm.name}`}
                          className="inline-flex min-h-[34px] items-center rounded-lg border border-warm bg-[#0F1E33] p-2 text-[#E85D3F] hover:border-[#E85D3F]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: PLAYERS */}
      {activeSubTab === 'players' && (
        <section className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#F7F3EB]">
                {c.playersHeading}{' '}
                <span className="font-mono text-xs font-normal text-[#9FB1C8]">
                  ({players.length})
                </span>
              </h2>
              <p className="text-xs text-[#9FB1C8] mt-0.5">{c.playersHint}</p>
            </div>
            <button
              type="button"
              onClick={() => setEditingPlayer('new')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#F5A524] px-4 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
            >
              <UserPlus className="h-4 w-4" />
              <span>{c.newPlayer}</span>
            </button>
          </div>

          {/* Search & role filter */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9FB1C8]" />
              <input
                type="search"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder={c.searchPlaceholder}
                aria-label={c.searchPlaceholder}
                className="w-full min-h-[36px] rounded-xl border border-warm bg-[#0A1627] pl-8 pr-3 text-xs text-[#F7F3EB]"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              {(
                [
                  ['ALL', c.filterAll],
                  ['TEAM_PLAYER', c.filterTeam],
                  ['SOLO_PLAYER', c.filterSolo],
                  ['SPECTATOR', c.filterSpectator],
                  ['QUEUE', c.filterQueue],
                ] as Array<[PlayerFilter, string]>
              ).map(([fId, fLabel]) => (
                <button
                  key={fId}
                  type="button"
                  onClick={() => setPlayerFilter(fId)}
                  className={`min-h-[32px] rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                    playerFilter === fId
                      ? 'border-[#2EC4B6] bg-[#2EC4B6]/20 text-[#2EC4B6]'
                      : 'border-warm bg-[#0A1627] text-[#9FB1C8] hover:text-[#F7F3EB]'
                  }`}
                >
                  {fLabel}
                </button>
              ))}
            </div>
          </div>

          {filteredPlayers.length === 0 ? (
            <div className="rounded-xl border border-warm bg-[#0A1627] p-8 text-center text-xs text-[#9FB1C8]">
              {c.noPlayers}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-warm bg-[#0A1627]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-warm bg-[#0F1E33]/80 text-[11px] text-[#9FB1C8]">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Spieler</th>
                    <th className="px-3 py-2.5 font-semibold">Rolle</th>
                    <th className="px-3 py-2.5 font-semibold">Team</th>
                    <th className="px-3 py-2.5 font-semibold text-right">Punkte</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">Aktionen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(248,213,148,0.1)]">
                  {filteredPlayers.map((p) => {
                    const originTag = formatCaminoTag(p.caminoRoute, t);
                    const isManual = p.id.startsWith('dj_p_');
                    return (
                      <tr key={p.id} className="hover:bg-[#162A45]/40">
                        <td className="px-3.5 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="h-3 w-3 rounded-full shrink-0 border border-white/20"
                              style={{ backgroundColor: p.avatarColor }}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                    p.connected ? 'bg-[#22C55E]' : 'bg-[#9FB1C8]/40'
                                  }`}
                                  title={p.connected ? c.online : c.offline}
                                />
                                <span className="font-semibold text-[#F7F3EB] truncate">
                                  {p.nickname}
                                </span>
                                {isManual && (
                                  <span className="rounded bg-[#162A45] px-1.5 py-0.5 text-[9px] text-[#9FB1C8]">
                                    {c.manual}
                                  </span>
                                )}
                              </div>
                              {(p.country || originTag) && (
                                <p className="text-[10px] text-[#9FB1C8] truncate">
                                  {[p.country, originTag].filter(Boolean).join(' · ')}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-[#9FB1C8] whitespace-nowrap">
                          {p.role === 'SOLO_PLAYER'
                            ? c.filterSolo
                            : p.role === 'SPECTATOR'
                              ? c.filterSpectator
                              : c.filterTeam}
                        </td>
                        <td className="px-3 py-2.5">
                          {p.role === 'TEAM_PLAYER' ? (
                            <select
                              aria-label={`Team ${p.nickname}`}
                              value={p.teamId ?? ''}
                              onChange={(e) =>
                                send({
                                  type: 'admin:playerAssignTeam',
                                  playerId: p.id,
                                  teamId: e.target.value || null,
                                })
                              }
                              className="rounded-lg border border-warm bg-[#162A45] px-2 py-1 text-[11px] text-[#F7F3EB]"
                            >
                              <option value="">{c.queue}</option>
                              {teams.map((tm) => (
                                <option key={tm.id} value={tm.id}>
                                  {tm.emblem} {tm.name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-[#9FB1C8]/60">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`-100 ${p.nickname}`}
                              onClick={() =>
                                send({ type: 'admin:adjustScore', playerId: p.id, delta: -100 })
                              }
                              className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[10px] text-[#9FB1C8] hover:text-[#F7F3EB]"
                            >
                              −100
                            </button>
                            <span className="min-w-[46px] text-center font-bold text-[#F5A524]">
                              {formatScore(p.score)}
                            </span>
                            <button
                              type="button"
                              aria-label={`+100 ${p.nickname}`}
                              onClick={() =>
                                send({ type: 'admin:adjustScore', playerId: p.id, delta: 100 })
                              }
                              className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[10px] text-[#9FB1C8] hover:text-[#F7F3EB]"
                            >
                              +100
                            </button>
                          </div>
                        </td>
                        <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingPlayer(p)}
                              aria-label={`${c.edit} ${p.nickname}`}
                              className="rounded-lg border border-warm bg-[#0F1E33] p-1.5 text-[#F7F3EB] hover:border-[#F5A524]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => send({ type: 'admin:playerKick', playerId: p.id })}
                              aria-label={`${t.kickPlayer} ${p.nickname}`}
                              className="rounded-lg border border-warm bg-[#0F1E33] p-1.5 text-[#E85D3F] hover:border-[#E85D3F]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 4: BAR & RULES */}
      {activeSubTab === 'settings' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-start">
          {/* Bar profile + Wi-Fi + Defaults */}
          <form
            onSubmit={(e) => void handleSaveSettings(e)}
            className="lg:col-span-7 rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-[#2EC4B6]" />
              <div>
                <h2 className="font-display text-base font-bold text-[#F7F3EB]">
                  {c.settingsHeading}
                </h2>
                <p className="text-xs text-[#9FB1C8]">{c.settingsHint}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="set-bar-name" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.barName}
                </label>
                <input
                  id="set-bar-name"
                  type="text"
                  maxLength={48}
                  value={settingsDraft.barName}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, barName: e.target.value }))
                  }
                  className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
                />
              </div>
              <div>
                <label htmlFor="set-bar-sub" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.barSubtitle}
                </label>
                <input
                  id="set-bar-sub"
                  type="text"
                  maxLength={80}
                  value={settingsDraft.barSubtitle}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, barSubtitle: e.target.value }))
                  }
                  className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
                />
              </div>
              <div>
                <label htmlFor="set-wifi-ssid" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.wifiSsid}
                </label>
                <input
                  id="set-wifi-ssid"
                  type="text"
                  maxLength={48}
                  value={settingsDraft.wifiSsid}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, wifiSsid: e.target.value }))
                  }
                  className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-xs text-[#F7F3EB]"
                />
              </div>
              <div>
                <label htmlFor="set-wifi-pass" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.wifiPassword}
                </label>
                <input
                  id="set-wifi-pass"
                  type="text"
                  maxLength={64}
                  value={settingsDraft.wifiPassword}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({ ...s, wifiPassword: e.target.value }))
                  }
                  className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-xs text-[#F7F3EB]"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="set-lan-url" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.lanUrl}
                </label>
                <input
                  id="set-lan-url"
                  type="url"
                  value={lanUrlDraft}
                  onChange={(e) => setLanUrlDraft(e.target.value)}
                  placeholder="https://… oder http://192.168.1.50:3000"
                  className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-xs text-[#F7F3EB]"
                />
                <p className="mt-1 text-[11px] leading-relaxed text-[#9FB1C8]">
                  {lang === 'es'
                    ? 'Si los móviles muestran error 403 al escanear, usa la URL pública desplegada (Deploy/Share) o la IP local Wi-Fi del portátil (ej. http://192.168.1.50:3000).'
                    : lang === 'en'
                      ? 'If phones show HTTP 403 when scanning, publish/share the app and paste the public URL or your bar laptop’s local Wi-Fi IP (e.g. http://192.168.1.50:3000).'
                      : 'Wenn Handys beim Scannen „403“ zeigen, ist die private Vorschau aktiv: App veröffentlichen/freigeben und die öffentliche URL oder lokale WLAN-IP (z. B. http://192.168.1.50:3000) eintragen.'}
                </p>
              </div>
            </div>

            <div className="border-t border-warm pt-3 space-y-2.5">
              <p className="text-xs font-semibold text-[#F5A524]">{c.defaultsHeading}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label htmlFor="def-song-pts" className="block text-[11px] text-[#9FB1C8]">
                    {c.songPts}
                  </label>
                  <input
                    id="def-song-pts"
                    type="number"
                    min={10}
                    max={10000}
                    step={10}
                    value={settingsDraft.defaultSongPoints}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        defaultSongPoints: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                  />
                </div>
                <div>
                  <label htmlFor="def-steal-pts" className="block text-[11px] text-[#9FB1C8]">
                    {c.stealPts}
                  </label>
                  <input
                    id="def-steal-pts"
                    type="number"
                    min={10}
                    max={10000}
                    step={10}
                    value={settingsDraft.defaultStealPoints}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        defaultStealPoints: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                  />
                </div>
                <div>
                  <label htmlFor="def-steal-sec" className="block text-[11px] text-[#9FB1C8]">
                    {c.stealSec}
                  </label>
                  <input
                    id="def-steal-sec"
                    type="number"
                    min={2}
                    max={30}
                    value={settingsDraft.defaultStealDurationSec}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        defaultStealDurationSec: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                  />
                </div>
                <div>
                  <label htmlFor="def-aud-sec" className="block text-[11px] text-[#9FB1C8]">
                    {c.audienceSec}
                  </label>
                  <input
                    id="def-aud-sec"
                    type="number"
                    min={5}
                    max={60}
                    value={settingsDraft.defaultAudienceVoteSec}
                    onChange={(e) =>
                      setSettingsDraft((s) => ({
                        ...s,
                        defaultAudienceVoteSec: Number(e.target.value),
                      }))
                    }
                    className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingSettings}
                className="min-h-[40px] rounded-xl bg-[#F5A524] px-5 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D] disabled:opacity-50"
              >
                {c.saveSettings}
              </button>
            </div>
          </form>

          {/* Right column: Live Round tools + Admin PIN */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#F7F3EB]">
                {c.liveToolsHeading}
              </h3>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send({ type: 'admin:setRound', roundNumber: roundDraft });
                  flash('ok', c.savedSettings);
                }}
                className="flex items-end gap-2"
              >
                <div className="flex-1">
                  <label htmlFor="set-round-num" className="block text-xs text-[#9FB1C8]">
                    {c.roundNumber}
                  </label>
                  <input
                    id="set-round-num"
                    type="number"
                    min={1}
                    max={999}
                    value={roundDraft}
                    onChange={(e) => setRoundDraft(Number(e.target.value))}
                    className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-sm text-[#F7F3EB]"
                  />
                </div>
                <button
                  type="submit"
                  className="min-h-[38px] rounded-xl border border-[#F5A524] bg-[#F5A524]/15 px-4 text-xs font-bold text-[#F5A524] hover:bg-[#F5A524] hover:text-[#07111F] transition"
                >
                  {c.apply}
                </button>
              </form>

              <div className="space-y-2 border-t border-warm pt-3">
                <button
                  type="button"
                  onClick={() => {
                    send({ type: 'admin:resetUsedHistory' });
                    flash('ok', c.resetUsedDone);
                  }}
                  className="flex w-full min-h-[38px] items-center justify-center gap-2 rounded-xl border border-warm bg-[#162A45] px-3 text-xs font-semibold text-[#F7F3EB] hover:border-[#2EC4B6]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#2EC4B6]" />
                  <span>{c.resetUsedHistory}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    send({ type: 'admin:resetJokers' });
                    flash('ok', c.resetJokersDone);
                  }}
                  className="flex w-full min-h-[38px] items-center justify-center gap-2 rounded-xl border border-warm bg-[#162A45] px-3 text-xs font-semibold text-[#F7F3EB] hover:border-[#F5A524]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#F5A524]" />
                  <span>{c.resetJokers}</span>
                </button>
              </div>
            </div>

            {/* Admin PIN card */}
            <div className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 text-[#F5A524]" />
                <h3 className="font-display text-sm font-bold text-[#F7F3EB]">{c.pinHeading}</h3>
              </div>
              {envConfigured ? (
                <p className="rounded-xl border border-warm bg-[#0A1627] p-3 text-xs leading-relaxed text-[#9FB1C8]">
                  {c.pinEnvManaged}
                </p>
              ) : (
                <form onSubmit={(e) => void handleChangePin(e)} className="space-y-2.5">
                  <input
                    type="password"
                    value={pinCurrent}
                    onChange={(e) => setPinCurrent(e.target.value)}
                    placeholder={c.pinCurrent}
                    aria-label={c.pinCurrent}
                    className="w-full min-h-[36px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-xs text-[#F7F3EB]"
                  />
                  <input
                    type="password"
                    value={pinNew}
                    onChange={(e) => setPinNew(e.target.value)}
                    placeholder={c.pinNew}
                    aria-label={c.pinNew}
                    className="w-full min-h-[36px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-xs text-[#F7F3EB]"
                  />
                  <input
                    type="password"
                    value={pinConfirm}
                    onChange={(e) => setPinConfirm(e.target.value)}
                    placeholder={c.pinConfirm}
                    aria-label={c.pinConfirm}
                    className="w-full min-h-[36px] rounded-xl border border-warm bg-[#162A45] px-3 font-mono text-xs text-[#F7F3EB]"
                  />
                  <button
                    type="submit"
                    className="w-full min-h-[38px] rounded-xl bg-[#162A45] border border-warm-strong text-xs font-bold text-[#F5A524] hover:border-[#F5A524]"
                  >
                    {c.pinChangeCta}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Full-width Hall of Fame editor */}
          <div className="lg:col-span-12 rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#F5A524]" />
                <h3 className="font-display text-sm font-bold text-[#F7F3EB]">
                  {c.hofHeading}{' '}
                  <span className="font-mono text-xs font-normal text-[#9FB1C8]">
                    ({hallOfFame.length})
                  </span>
                </h3>
              </div>
              <button
                type="button"
                onClick={openNewHof}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#F5A524] px-3 text-xs font-bold text-[#07111F]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{c.hofNew}</span>
              </button>
            </div>

            {editingHof && (
              <form
                onSubmit={(e) => void handleSaveHof(e)}
                className="grid grid-cols-1 gap-2.5 rounded-xl border border-[#F5A524]/50 bg-[#0A1627] p-3.5 sm:grid-cols-12"
              >
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={hofWinner}
                  onChange={(e) => setHofWinner(e.target.value)}
                  placeholder={c.hofWinner}
                  aria-label={c.hofWinner}
                  className="sm:col-span-3 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
                />
                <select
                  value={hofMode}
                  onChange={(e) => setHofMode(e.target.value as 'TEAM' | 'SOLO')}
                  aria-label={c.hofMode}
                  className="sm:col-span-2 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2 text-xs text-[#F7F3EB]"
                >
                  <option value="TEAM">TEAM</option>
                  <option value="SOLO">SOLO</option>
                </select>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={hofPoints}
                  onChange={(e) => setHofPoints(Number(e.target.value))}
                  aria-label={c.hofPoints}
                  className="sm:col-span-2 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                />
                <input
                  type="text"
                  maxLength={80}
                  value={hofCategory}
                  onChange={(e) => setHofCategory(e.target.value)}
                  placeholder={c.hofCategory}
                  aria-label={c.hofCategory}
                  className="sm:col-span-2 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
                />
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={hofPlayers}
                  onChange={(e) => setHofPlayers(Number(e.target.value))}
                  aria-label={c.hofPlayers}
                  className="sm:col-span-1 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2 font-mono text-xs text-[#F7F3EB]"
                />
                <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingHof(null)}
                    className="min-h-[36px] rounded-lg border border-warm px-2.5 text-xs text-[#9FB1C8]"
                  >
                    {c.cancel}
                  </button>
                  <button
                    type="submit"
                    className="min-h-[36px] rounded-lg bg-[#22C55E] px-3 text-xs font-bold text-[#07111F]"
                  >
                    {c.save}
                  </button>
                </div>
              </form>
            )}

            <div className="max-h-56 overflow-y-auto rounded-xl border border-warm bg-[#0A1627] divide-y divide-[rgba(248,213,148,0.1)]">
              {hallOfFame.map((h, idx) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-5 font-mono font-bold text-[#F5A524]">{idx + 1}.</span>
                    <span className="font-semibold text-[#F7F3EB] truncate">{h.winnerName}</span>
                    <span className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[10px] text-[#9FB1C8]">
                      {h.mode}
                    </span>
                    <span className="hidden sm:inline text-[11px] text-[#9FB1C8] truncate">
                      {h.categoryHighlight} · {h.playersCount}p
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono tabular-nums">
                    <span className="font-bold text-[#F5A524]">{formatScore(h.points)}</span>
                    <button
                      type="button"
                      onClick={() => openEditHof(h)}
                      aria-label={`${c.edit} ${h.winnerName}`}
                      className="rounded border border-warm bg-[#0F1E33] p-1 text-[#F7F3EB] hover:border-[#F5A524]"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteHof(h.id)}
                      aria-label={`${c.del} ${h.winnerName}`}
                      className="rounded border border-warm bg-[#0F1E33] p-1 text-[#E85D3F] hover:border-[#E85D3F]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODE CREATE / EDIT MODAL */}
      {editingMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mode-modal-title"
        >
          <form
            onSubmit={(e) => void handleSaveMode(e)}
            className="w-full max-w-lg rounded-2xl border border-warm-strong bg-[#0F1E33] p-5 space-y-4 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 id="mode-modal-title" className="font-display text-base font-bold text-[#F7F3EB]">
                {editingMode === 'new' ? c.newMode : c.editMode}
              </h3>
              <button
                type="button"
                onClick={() => setEditingMode(null)}
                aria-label={c.close}
                className="rounded-lg border border-warm bg-[#162A45] p-1.5 text-[#9FB1C8] hover:text-[#F7F3EB]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Language sub-tabs for Name & Description */}
            <div className="space-y-2.5 rounded-xl border border-warm bg-[#0A1627] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex gap-1 rounded-lg bg-[#0F1E33] p-0.5 border border-warm">
                  {(['de', 'en', 'es'] as Lang[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setModeLangTab(code)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold uppercase ${
                        modeLangTab === code
                          ? 'bg-[#F5A524] text-[#07111F]'
                          : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
                <span className="text-[10px] text-[#9FB1C8]">{c.autoFillHint}</span>
              </div>

              <div>
                <label htmlFor="mode-modal-name" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.modeName} ({modeLangTab.toUpperCase()})
                </label>
                <input
                  id="mode-modal-name"
                  type="text"
                  autoFocus
                  maxLength={44}
                  value={modeName[modeLangTab]}
                  onChange={(e) => {
                    const v = e.target.value;
                    setModeName((prev) => ({ ...prev, [modeLangTab]: v }));
                    setModeFormError(null);
                  }}
                  placeholder="80er Rock Blitz"
                  className="mt-1 w-full min-h-[38px] rounded-lg border border-warm bg-[#162A45] px-3 text-sm text-[#F7F3EB]"
                />
              </div>

              <div>
                <label htmlFor="mode-modal-desc" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.modeDesc} ({modeLangTab.toUpperCase()})
                </label>
                <input
                  id="mode-modal-desc"
                  type="text"
                  maxLength={120}
                  value={modeDesc[modeLangTab]}
                  onChange={(e) => {
                    const v = e.target.value;
                    setModeDesc((prev) => ({ ...prev, [modeLangTab]: v }));
                  }}
                  className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="mode-modal-base" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.baseEngine}
                </label>
                <select
                  id="mode-modal-base"
                  value={modeBase}
                  onChange={(e) => {
                    const next = e.target.value as GameMode;
                    setModeBase(next);
                    if (next === 'TEAM_MILLIONAIRE') setModeDeck('quiz');
                    if (next === 'TEAM_SONG') setModeDeck('song');
                  }}
                  className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
                >
                  <option value="TEAM_SONG">{c.baseSong}</option>
                  <option value="TEAM_MILLIONAIRE">{c.baseMill}</option>
                  <option value="SOLO_HYBRID">{c.baseSolo}</option>
                </select>
              </div>
              <div>
                <label htmlFor="mode-modal-deck" className="block text-xs font-semibold text-[#9FB1C8]">
                  {c.defaultDeck}
                </label>
                <select
                  id="mode-modal-deck"
                  value={modeDeck}
                  onChange={(e) => setModeDeck(e.target.value as 'song' | 'quiz')}
                  className="mt-1 w-full min-h-[38px] rounded-xl border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
                >
                  <option value="song">{c.deckSong}</option>
                  <option value="quiz">{c.deckQuiz}</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="mode-song-pts" className="block text-[11px] font-semibold text-[#9FB1C8]">
                  {c.songPts}
                </label>
                <input
                  id="mode-song-pts"
                  type="number"
                  min={10}
                  max={10000}
                  step={10}
                  value={modeSongPts}
                  onChange={(e) => setModeSongPts(Number(e.target.value))}
                  className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                />
              </div>
              <div>
                <label htmlFor="mode-steal-pts" className="block text-[11px] font-semibold text-[#9FB1C8]">
                  {c.stealPts}
                </label>
                <input
                  id="mode-steal-pts"
                  type="number"
                  min={10}
                  max={10000}
                  step={10}
                  value={modeStealPts}
                  onChange={(e) => setModeStealPts(Number(e.target.value))}
                  className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                />
              </div>
              <div>
                <label htmlFor="mode-steal-sec" className="block text-[11px] font-semibold text-[#9FB1C8]">
                  {c.stealSec}
                </label>
                <input
                  id="mode-steal-sec"
                  type="number"
                  min={2}
                  max={30}
                  value={modeStealSec}
                  onChange={(e) => setModeStealSec(Number(e.target.value))}
                  className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                />
              </div>
              <div>
                <label htmlFor="mode-aud-sec" className="block text-[11px] font-semibold text-[#9FB1C8]">
                  {c.audienceSec}
                </label>
                <input
                  id="mode-aud-sec"
                  type="number"
                  min={5}
                  max={60}
                  value={modeAudienceSec}
                  onChange={(e) => setModeAudienceSec(Number(e.target.value))}
                  className="mt-1 w-full min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 font-mono text-xs text-[#F7F3EB]"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-[#9FB1C8]">{c.accent}</span>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                {TEAM_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    aria-label={`${c.accent} ${preset}`}
                    onClick={() => setModeColor(preset)}
                    className={`h-6 w-6 rounded-md border transition ${
                      modeColor.toUpperCase() === preset.toUpperCase()
                        ? 'border-white scale-110 ring-2 ring-[#F5A524]/60'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset }}
                  />
                ))}
                <input
                  type="color"
                  aria-label={c.accent}
                  value={modeColor}
                  onChange={(e) => setModeColor(e.target.value)}
                  className="h-6 w-7 cursor-pointer rounded border border-warm bg-transparent p-0"
                />
              </div>
            </div>

            {modeFormError && (
              <p role="alert" className="text-xs font-medium text-[#E85D3F]">
                {modeFormError}
              </p>
            )}

            <div className="flex justify-end gap-2 border-t border-warm pt-3">
              <button
                type="button"
                onClick={() => setEditingMode(null)}
                className="min-h-[38px] rounded-lg border border-warm px-4 text-xs font-semibold text-[#9FB1C8] hover:text-[#F7F3EB]"
              >
                {c.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[38px] rounded-lg bg-[#F5A524] px-5 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
              >
                {editingMode === 'new' ? c.create : c.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TEAM CREATE / EDIT MODAL */}
      {editingTeam && (
        <TeamFormModal
          lang={lang}
          team={editingTeam === 'new' ? null : editingTeam}
          defaultIndex={teams.length}
          onClose={() => setEditingTeam(null)}
          onSubmit={handleTeamSubmit}
        />
      )}

      {/* PLAYER CREATE / EDIT MODAL */}
      {editingPlayer && (
        <PlayerFormModal
          lang={lang}
          player={editingPlayer === 'new' ? null : editingPlayer}
          teams={teams}
          defaultIndex={players.length}
          onClose={() => setEditingPlayer(null)}
          onSubmit={handlePlayerSubmit}
        />
      )}
    </div>
  );
}
