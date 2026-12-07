import type { Lang, QuestionCategory, ReactionKind } from './types.ts';

export const LANG_LABELS: Record<Lang, { short: string; native: string }> = {
  es: { short: 'ES', native: 'Español' },
  en: { short: 'EN', native: 'English' },
  de: { short: 'DE', native: 'Deutsch' },
};

export function detectBrowserLang(): Lang {
  if (typeof window === 'undefined') return 'de';
  const stored = window.localStorage.getItem('wfb_lang');
  if (stored === 'de' || stored === 'en' || stored === 'es') return stored;
  const nav = (window.navigator.language || 'de').toLowerCase();
  if (nav.startsWith('es')) return 'es';
  if (nav.startsWith('en')) return 'en';
  if (nav.startsWith('de')) return 'de';
  return 'de';
}

export interface UIStrings {
  brand: string;
  locationLine: string;
  heroTitle: string;
  heroSubtitle: string;
  navPlay: string;
  navBeamer: string;
  navAdmin: string;
  navHall: string;
  navGuide: string;
  installApp: string;
  installIOS: string;
  installIOSTitle: string;
  installIOSStep1: string;
  installIOSStep2: string;
  installFallbackTitle: string;
  installFallbackBody: string;
  close: string;
  cancel: string;
  save: string;
  delete: string;
  confirm: string;
  backHome: string;
  offlineBanner: string;
  reconnecting: string;
  connected: string;
  disconnected: string;

  // Roles
  rolePlayTitle: string;
  rolePlayDesc: string;
  rolePlayCta: string;
  roleBeamerTitle: string;
  roleBeamerDesc: string;
  roleBeamerCta: string;
  roleAdminTitle: string;
  roleAdminDesc: string;
  roleAdminCta: string;

  // Game modes
  modesHeading: string;
  modeSong: string;
  modeSongDesc: string;
  modeMillionaire: string;
  modeMillionaireDesc: string;
  modeSolo: string;
  modeSoloDesc: string;

  // Categories
  categories: Record<QuestionCategory, string>;

  // Hall of Fame
  hallOfFame: string;
  tonight: string;
  allTime: string;
  points: string;
  players: string;
  noScoresYet: string;
  saveToHall: string;

  // Play view / Onboarding
  wifiStepTitle: string;
  wifiStepDesc: string;
  wifiNetwork: string;
  wifiPassword: string;
  copy: string;
  copied: string;
  wifiConfirmedLabel: string;
  joinTitle: string;
  nicknameLabel: string;
  nicknamePlaceholder: string;
  nicknameError: string;
  joinRoleLabel: string;
  roleTeamPlayer: string;
  roleSoloPlayer: string;
  roleSpectator: string;
  chooseTeam: string;
  waitForAdmin: string;
  countryLabel: string;
  countryPlaceholder: string;
  caminoLabel: string;
  caminoNone: string;
  caminoLocal: string;
  caminoVisitor: string;
  optionalDetails: string;
  wifiQuickCopy: string;
  quickPasteToggle: string;
  avatarColorLabel: string;
  enterShow: string;
  leaveShow: string;

  // Play tabs
  tabStage: string;
  tabBoard: string;
  tabInfo: string;

  // Buzzer & Gameplay
  buzzerReady: string;
  buzzerHit: string;
  buzzerSteal: string;
  buzzerLockedOut: string;
  buzzerWaiting: string;
  buzzedBy: string;
  stealCountdown: string;
  stealOpenAll: string;
  stealOnlyTeam: string;
  yourTeam: string;
  unassignedTeam: string;
  rosterLockedNote: string;
  songBlindListening: string;
  songHintLabel: string;
  songRevealed: string;
  answerLocked: string;
  lockAnswer: string;
  chooseOption: string;
  correctLabel: string;
  wrongLabel: string;
  timeoutLabel: string;
  stealWinLabel: string;
  audienceVotePrompt: string;
  audienceVoteThanks: string;
  spectatorNote: string;
  reactions: Record<ReactionKind, string>;

  // Beamer view
  activateStage: string;
  activateStageDesc: string;
  qrWifiStep: string;
  qrWifiHint: string;
  qrJoinStep: string;
  qrJoinHint: string;
  hideControls: string;
  showControls: string;
  fullscreen: string;
  audioOn: string;
  audioMuted: string;
  openInYouTube: string;
  ytFallbackTitle: string;
  ytFallbackDesc: string;
  playRiffFallback: string;
  prizeLadder: string;
  safetyNet: string;
  waitingPlayers: string;
  roundLabel: string;
  reactionTime: string;
  podiumTitle: string;
  cameraLabel: string;
  subtitleLabel: string;
  subtitleOff: string;

  // Admin view
  adminTitle: string;
  adminSetupTitle: string;
  adminSetupDesc: string;
  adminLoginTitle: string;
  adminLoginDesc: string;
  adminPinLabel: string;
  adminPinConfirmLabel: string;
  adminPinPlaceholder: string;
  adminPinMismatch: string;
  adminPinMinError: string;
  adminClaimCta: string;
  adminLoginCta: string;
  adminLogout: string;
  adminInvalidPin: string;
  showControl: string;
  phaseLobby: string;
  phaseLeaderboard: string;
  phasePodium: string;
  buzzerJury: string;
  markCorrect: string;
  markWrongSteal: string;
  reopenBuzzer: string;
  youtubeDeck: string;
  pasteYoutubeUrl: string;
  quickAddTrack: string;
  playBlind: string;
  pauseResume: string;
  revealVideo: string;
  nextTrack: string;
  volumeLabel: string;
  startSecLabel: string;
  questionDeck: string;
  openQuestion: string;
  lockAnswers: string;
  revealAnswer: string;
  nextStep: string;
  prevStep: string;
  joker5050: string;
  jokerAudience: string;
  jokerSwap: string;
  jokerTime: string;
  teamManager: string;
  addTeam: string;
  newTeamPlaceholder: string;
  lockRoster: string;
  unlockRoster: string;
  unassignedQueue: string;
  soundboard: string;
  contentEditor: string;
  exportJson: string;
  importJson: string;
  resetSession: string;
  resetConfirmTitle: string;
  resetConfirmBody: string;
  lanUrlLabel: string;
  lanUrlHint: string;
  beamerLangLabel: string;
  addQuestion: string;
  addSong: string;
  editItem: string;
  allCategories: string;
  searchPlaceholder: string;
  backupSuccess: string;
  backupError: string;
  embedBlockedAlert: string;
  hotseatTeam: string;
  allTeamsPlay: string;
  beamerPreview: string;
  previewFloat: string;
  previewDock: string;
  previewHide: string;
  previewShow: string;
  previewMuted: string;
  setupManager: string;
  manageModes: string;
  addPlayer: string;
  editTeam: string;
  editPlayer: string;
  kickPlayer: string;
  roundMinus: string;
  roundPlus: string;
}

export const UI_STRINGS: Record<Lang, UIStrings> = {
  de: {
    brand: 'World Family Bar',
    locationLine: 'Avenida da Coruña 63 · Fisterra · Finis Terrae',
    heroTitle: 'Live 3D Quiz & Musik-Show am Ende der Welt',
    heroSubtitle:
      'Verbinde dein Smartphone mit dem Bar-Beamer: YouTube-Songtitel-Raten mit Millisekunden-Buzzer & 5-Sekunden-Steal, Fisterra- & Camino-Quiz und „Wer wird Millionär“ — gleichzeitig auf Deutsch, Englisch und Spanisch.',
    navPlay: 'Mitspielen',
    navBeamer: 'Beamer',
    navAdmin: 'Regie',
    navHall: 'Bestenliste',
    navGuide: 'Anleitung',
    installApp: 'App installieren',
    installIOS: 'Auf iPhone installieren',
    installIOSTitle: 'Auf iPhone / iPad installieren',
    installIOSStep1: '1. Tippe unten in Safari auf das Teilen-Symbol (Quadrat mit Pfeil).',
    installIOSStep2: '2. Scrolle nach unten und tippe auf „Zum Home-Bildschirm“.',
    installFallbackTitle: 'App zum Startbildschirm hinzufügen',
    installFallbackBody:
      'Öffne das Browser-Menü (⋮ oder Teilen) und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“.',
    close: 'Schließen',
    cancel: 'Abbrechen',
    save: 'Speichern',
    delete: 'Löschen',
    confirm: 'Bestätigen',
    backHome: 'Startseite',
    offlineBanner: 'Offline-Modus — Zwischengespeicherte App aktiv',
    reconnecting: 'Verbinde neu …',
    connected: 'Live verbunden',
    disconnected: 'Getrennt',

    rolePlayTitle: 'Handy-Controller',
    rolePlayDesc:
      'Für Gäste, Teams, Einzelspieler und Publikum. WLAN-Check-in, riesiger Touch-Buzzer, A/B/C/D-Tasten und Live-Reaktionen.',
    rolePlayCta: 'Als Gast beitreten',
    roleBeamerTitle: '3D Beamer-Bühne',
    roleBeamerDesc:
      '16:9-Vollbildshow mit Cabo-Fisterra-Leuchtturm, 3D-Plattenteller, YouTube-Video-Reveal, QR-Einlass und Live-Effekten.',
    roleBeamerCta: 'Beamer starten',
    roleAdminTitle: 'DJ & Moderator-Pult',
    roleAdminDesc:
      'PIN-geschützte Live-Regie für Teams, YouTube-Playlist, Buzzer-Jury, Millionär-Joker, Fragen-Editor und Soundboard.',
    roleAdminCta: 'Regie öffnen',

    modesHeading: 'Drei Show-Modi auf einer Bühne',
    modeSong: 'Songtitel erraten',
    modeSongDesc:
      'Blinde YouTube-Wiedergabe auf dem 3D-Plattenteller. Erster Buzzer stoppt den Track — bei falscher Antwort startet der 5-Sekunden-Steal.',
    modeMillionaire: 'Wer wird Millionär',
    modeMillionaireDesc:
      '15 Gewinnstufen bis 1.000.000 Punkte mit 50:50, Live-Publikumsjoker (15 s) und Frage tauschen.',
    modeSolo: 'Jeder gegen Jeden',
    modeSoloDesc:
      'Hybrid-Show für alle Gäste, Einheimische & Pilger: Speed-Quiz und Song-Buzzer im Wechsel mit Serien-Bonus und 3D-Podium.',

    categories: {
      WORLD_FAMILY_BAR: 'World Family Bar',
      FISTERRA: 'Fisterra & Finis Terrae',
      CAMINOS: 'Die Caminos',
    },

    hallOfFame: 'Ewige Bestenliste',
    tonight: 'Heute Abend',
    allTime: 'Hall of Fame',
    points: 'Punkte',
    players: 'Spieler',
    noScoresYet: 'Noch keine Punkte vergeben.',
    saveToHall: 'Sieger in Hall of Fame speichern',

    wifiStepTitle: '1. Bar-WLAN prüfen',
    wifiStepDesc:
      'Verbinde dein Smartphone mit dem WLAN der World Family Bar, damit Buzzer und Abstimmung ohne Verzögerung laufen.',
    wifiNetwork: 'WLAN-Name (SSID)',
    wifiPassword: 'Passwort',
    copy: 'Kopieren',
    copied: 'Kopiert',
    wifiConfirmedLabel: 'Ich bin im WLAN „WORLD FAMILY BAR“ (oder mobil verbunden)',
    joinTitle: 'In die Show einchecken',
    nicknameLabel: 'Dein Name / Tisch',
    nicknamePlaceholder: 'z. B. Lukas · Tisch 4',
    nicknameError: 'Bitte gib einen Namen mit 2 bis 24 Zeichen ein.',
    joinRoleLabel: 'Modus',
    roleTeamPlayer: 'Team',
    roleSoloPlayer: 'Solo',
    roleSpectator: 'Publikum',
    chooseTeam: 'Team wählen',
    waitForAdmin: 'Warteschlange (Moderator weist zu)',
    countryLabel: 'Land (optional)',
    countryPlaceholder: 'z. B. Deutschland',
    caminoLabel: 'Camino / Besuch (optional)',
    caminoNone: 'Kein Camino / Keine Angabe',
    caminoLocal: 'Einheimisch (Fisterra / Galicien)',
    caminoVisitor: 'Urlaub / Zu Besuch',
    optionalDetails: 'Optional: Farbe, Land & Camino',
    wifiQuickCopy: 'Passwort kopieren',
    quickPasteToggle: 'YouTube-Link',
    avatarColorLabel: 'Farbe',
    enterShow: 'Der Show beitreten',
    leaveShow: 'Profil ändern',

    tabStage: 'Show',
    tabBoard: 'Rangliste',
    tabInfo: 'WLAN & Info',

    buzzerReady: 'BUZZER',
    buzzerHit: 'GEBUZZERT!',
    buzzerSteal: 'STEAL! JETZT!',
    buzzerLockedOut: 'Diese Runde gesperrt',
    buzzerWaiting: 'Warte auf Song-Start …',
    buzzedBy: 'Gebuzzert von',
    stealCountdown: '5-Sekunden-Steal',
    stealOpenAll: 'Alle übrigen dürfen nachbuzzern!',
    stealOnlyTeam: 'Chance für',
    yourTeam: 'Dein Team',
    unassignedTeam: 'Warte auf Team-Zuweisung …',
    rosterLockedNote: 'Team-Kader ist vom Moderator gesperrt.',
    songBlindListening: 'Hör genau hin — Song läuft verdeckt',
    songHintLabel: 'Hinweis',
    songRevealed: 'Auflösung',
    answerLocked: 'Antwort eingeloggt',
    lockAnswer: 'Antwort einloggen',
    chooseOption: 'Wähle A, B, C oder D',
    correctLabel: 'Richtig',
    wrongLabel: 'Falsch',
    timeoutLabel: 'Zeit abgelaufen',
    stealWinLabel: 'Steal geglückt!',
    audienceVotePrompt: 'Publikumsjoker aktiv — stimme jetzt ab!',
    audienceVoteThanks: 'Deine Stimme wurde gezählt.',
    spectatorNote: 'Du bist im Publikum — sende Reaktionen & hilf beim Publikumsjoker!',
    reactions: {
      APPLAUSE: 'Applaus',
      LANTERN: 'Laterne',
      CHEERS: 'Prost',
      SHELL: 'Muschel',
      MUSIC: 'Musik',
    },

    activateStage: 'Audio & 3D-Beamer aktivieren',
    activateStageDesc:
      'Ein Klick entsperrt YouTube-Audio und die prozedurale Show-Sound-Engine für den Abend.',
    qrWifiStep: 'Schritt 1 · Bar-WLAN',
    qrWifiHint: 'Mit Kamera scannen oder Passwort eingeben',
    qrJoinStep: 'Schritt 2 · Mitspielen',
    qrJoinHint: 'Scannt direkt zum Handy-Controller',
    hideControls: 'Leiste ausblenden (H)',
    showControls: 'Leiste zeigen (H)',
    fullscreen: 'Vollbild',
    audioOn: 'Ton an',
    audioMuted: 'Stumm',
    openInYouTube: 'In YouTube öffnen',
    ytFallbackTitle: 'Einbettung vom Label gesperrt',
    ytFallbackDesc:
      'Starte das Video direkt in YouTube oder spiele den integrierten Show-Riff ab, damit die Runde weiterläuft.',
    playRiffFallback: 'Show-Riff abspielen',
    prizeLadder: 'Gewinnleiter',
    safetyNet: 'Sicherheitsstufe',
    waitingPlayers: 'Gäste in der Lobby',
    roundLabel: 'Runde',
    reactionTime: 'Reaktionszeit',
    podiumTitle: 'Siegertreppchen · Fisterra',
    cameraLabel: 'Kamera',
    subtitleLabel: 'Untertitel',
    subtitleOff: 'Aus',

    adminTitle: 'Live-Regie',
    adminSetupTitle: 'Admin-PIN festlegen (Erststart)',
    adminSetupDesc:
      'Es ist noch keine ADMIN_PIN konfiguriert. Lege jetzt einmalig die PIN für das DJ- und Moderator-Pult fest.',
    adminLoginTitle: 'DJ & Moderator Anmeldung',
    adminLoginDesc: 'Gib die Regie-PIN ein, um Teams, Songs, Buzzer und Fragen zu steuern.',
    adminPinLabel: 'Admin-PIN',
    adminPinConfirmLabel: 'PIN wiederholen',
    adminPinPlaceholder: 'Mind. 4 Zeichen',
    adminPinMismatch: 'Die beiden PINs stimmen nicht überein.',
    adminPinMinError: 'Die PIN muss mindestens 4 Zeichen lang sein.',
    adminClaimCta: 'PIN speichern & Regie öffnen',
    adminLoginCta: 'Anmelden',
    adminLogout: 'Abmelden',
    adminInvalidPin: 'Ungültige PIN. Bitte erneut versuchen.',
    showControl: 'Show-Steuerung',
    phaseLobby: 'Lobby / QR',
    phaseLeaderboard: 'Bestenliste',
    phasePodium: '3D-Podium',
    buzzerJury: 'Buzzer-Jury',
    markCorrect: 'Richtig (+Punkte & Video)',
    markWrongSteal: 'Falsch → 5s Steal',
    reopenBuzzer: 'Buzzer wieder öffnen',
    youtubeDeck: 'YouTube Song-Deck',
    pasteYoutubeUrl: 'YouTube-Link oder 11-Zeichen-ID einfügen …',
    quickAddTrack: 'Zur Liste',
    playBlind: 'Blind abspielen',
    pauseResume: 'Pause / Weiter',
    revealVideo: 'Video aufdecken',
    nextTrack: 'Nächster Song',
    volumeLabel: 'Lautstärke',
    startSecLabel: 'Start (s)',
    questionDeck: 'Quiz- & Millionär-Deck',
    openQuestion: 'Frage starten',
    lockAnswers: 'Antworten sperren',
    revealAnswer: 'Auflösen',
    nextStep: 'Nächste Stufe',
    prevStep: 'Stufe zurück',
    joker5050: '50:50',
    jokerAudience: 'Publikum (15 s)',
    jokerSwap: 'Frage tauschen',
    jokerTime: '+15 s Zeit',
    teamManager: 'Teams & Gäste',
    addTeam: 'Team anlegen',
    newTeamPlaceholder: 'Neuer Teamname',
    lockRoster: 'Kader sperren',
    unlockRoster: 'Kader öffnen',
    unassignedQueue: 'Warteschlange',
    soundboard: 'Soundboard & 3D-FX',
    contentEditor: 'Fragen & Songs',
    exportJson: 'JSON Export',
    importJson: 'JSON Import',
    resetSession: 'Show zurücksetzen',
    resetConfirmTitle: 'Laufende Show zurücksetzen?',
    resetConfirmBody:
      'Setzt alle Team- und Spielerpunkte der heutigen Session auf 0 und kehrt in die Lobby zurück. Fragen, Songs und die Ewige Bestenliste bleiben erhalten.',
    lanUrlLabel: 'Optionale LAN-Beitritts-URL (für QR-Code)',
    lanUrlHint: 'Leer lassen für automatische Server-URL (z. B. http://192.168.1.50:3000)',
    beamerLangLabel: 'Beamer-Sprache',
    addQuestion: 'Neue Frage',
    addSong: 'Neuer Song',
    editItem: 'Bearbeiten',
    allCategories: 'Alle Themen',
    searchPlaceholder: 'Suchen …',
    backupSuccess: 'Backup erfolgreich importiert.',
    backupError: 'Ungültige JSON-Datei.',
    embedBlockedAlert: 'YouTube-Einbettung blockiert (Fehler',
    hotseatTeam: 'Aktives Team (Hotseat)',
    allTeamsPlay: 'Alle Teams gleichzeitig',
    beamerPreview: 'Beamer-Vorschau',
    previewFloat: 'Als schwebendes Fenster öffnen',
    previewDock: 'In Seitenleiste andocken',
    previewHide: 'Vorschau ausblenden',
    previewShow: 'Beamer-Vorschau',
    previewMuted: 'Stummgeschaltet (kein Echo)',
    setupManager: 'Setup & Modi',
    manageModes: 'Spielmodi verwalten',
    addPlayer: 'Spieler',
    editTeam: 'Team bearbeiten',
    editPlayer: 'Spieler bearbeiten',
    kickPlayer: 'Spieler entfernen',
    roundMinus: 'Runde zurück',
    roundPlus: 'Nächste Runde',
  },

  en: {
    brand: 'World Family Bar',
    locationLine: 'Avenida da Coruña 63 · Fisterra · Finis Terrae',
    heroTitle: 'Live 3D Quiz & Music Show at the End of the World',
    heroSubtitle:
      'Connect your phone to the bar projector: blind YouTube song guessing with millisecond buzzer & 5-second steal, Fisterra & Camino trivia, and Who Wants to Be a Millionaire — live in English, Spanish, and German.',
    navPlay: 'Play',
    navBeamer: 'Projector',
    navAdmin: 'Host Desk',
    navHall: 'Leaderboard',
    navGuide: 'Guide',
    installApp: 'Install App',
    installIOS: 'Install on iPhone',
    installIOSTitle: 'Install on iPhone / iPad',
    installIOSStep1: '1. Tap the Share button in the Safari toolbar.',
    installIOSStep2: '2. Scroll down and tap “Add to Home Screen”.',
    installFallbackTitle: 'Add App to Home Screen',
    installFallbackBody:
      'Open your browser menu (⋮ or Share) and choose “Install app” or “Add to Home Screen”.',
    close: 'Close',
    cancel: 'Cancel',
    save: 'Save',
    delete: 'Delete',
    confirm: 'Confirm',
    backHome: 'Home',
    offlineBanner: 'Offline mode — cached shell active',
    reconnecting: 'Reconnecting …',
    connected: 'Live connected',
    disconnected: 'Disconnected',

    rolePlayTitle: 'Phone Controller',
    rolePlayDesc:
      'For guests, teams, solo players, and audience. Wi-Fi check-in, giant haptic buzzer, A/B/C/D buttons, and live reactions.',
    rolePlayCta: 'Join as Guest',
    roleBeamerTitle: '3D Projector Stage',
    roleBeamerDesc:
      'Fullscreen 16:9 Three.js stage with Cabo Fisterra lighthouse, 3D vinyl turntable, YouTube video reveal, and QR onboarding.',
    roleBeamerCta: 'Launch Projector',
    roleAdminTitle: 'DJ & Host Desk',
    roleAdminDesc:
      'PIN-protected live control for teams, YouTube deck, buzzer jury, Millionaire lifelines, content editor, and soundboard.',
    roleAdminCta: 'Open Host Desk',

    modesHeading: 'Three Show Modes on One Stage',
    modeSong: 'Guess the Song',
    modeSongDesc:
      'Blind YouTube audio on the 3D turntable. First buzzer pauses the track — a wrong guess triggers an automatic 5-second steal.',
    modeMillionaire: 'Millionaire Quiz',
    modeMillionaireDesc:
      '15 prize tiers up to 1,000,000 points with 50:50, live 15s audience poll, and question swap.',
    modeSolo: 'Free-for-All',
    modeSoloDesc:
      'Hybrid show for all guests, locals & pilgrims: alternating speed trivia and song buzzers with streak bonuses and 3D podium.',

    categories: {
      WORLD_FAMILY_BAR: 'World Family Bar',
      FISTERRA: 'Fisterra & Finis Terrae',
      CAMINOS: 'The Caminos',
    },

    hallOfFame: 'Hall of Fame',
    tonight: 'Tonight',
    allTime: 'Hall of Fame',
    points: 'pts',
    players: 'players',
    noScoresYet: 'No scores yet.',
    saveToHall: 'Save winner to Hall of Fame',

    wifiStepTitle: '1. Check Bar Wi-Fi',
    wifiStepDesc:
      'Join the World Family Bar Wi-Fi for instant, lag-free buzzing and live voting.',
    wifiNetwork: 'Wi-Fi Name (SSID)',
    wifiPassword: 'Password',
    copy: 'Copy',
    copied: 'Copied',
    wifiConfirmedLabel: 'I am connected to “WORLD FAMILY BAR” Wi-Fi (or mobile data)',
    joinTitle: 'Check In to the Show',
    nicknameLabel: 'Your Name / Table',
    nicknamePlaceholder: 'e.g. Maya · Table 4',
    nicknameError: 'Please enter a name between 2 and 24 characters.',
    joinRoleLabel: 'Mode',
    roleTeamPlayer: 'Team',
    roleSoloPlayer: 'Solo',
    roleSpectator: 'Audience',
    chooseTeam: 'Choose Team',
    waitForAdmin: 'Waiting queue (Host assigns)',
    countryLabel: 'Country (optional)',
    countryPlaceholder: 'e.g. Ireland',
    caminoLabel: 'Camino / Visit (optional)',
    caminoNone: 'No Camino / Skip',
    caminoLocal: 'Local (Fisterra / Galicia)',
    caminoVisitor: 'Visiting / Traveler',
    optionalDetails: 'Optional: Color, Country & Camino',
    wifiQuickCopy: 'Copy password',
    quickPasteToggle: 'YouTube link',
    avatarColorLabel: 'Color',
    enterShow: 'Join Live Show',
    leaveShow: 'Edit Profile',

    tabStage: 'Show',
    tabBoard: 'Scores',
    tabInfo: 'Wi-Fi & Info',

    buzzerReady: 'BUZZER',
    buzzerHit: 'BUZZED!',
    buzzerSteal: 'STEAL NOW!',
    buzzerLockedOut: 'Locked out this round',
    buzzerWaiting: 'Waiting for track …',
    buzzedBy: 'Buzzed by',
    stealCountdown: '5-Second Steal',
    stealOpenAll: 'All remaining players can buzz now!',
    stealOnlyTeam: 'Chance for',
    yourTeam: 'Your Team',
    unassignedTeam: 'Waiting for team assignment …',
    rosterLockedNote: 'Team roster is locked by the host.',
    songBlindListening: 'Listen closely — video hidden',
    songHintLabel: 'Hint',
    songRevealed: 'Revealed',
    answerLocked: 'Answer locked in',
    lockAnswer: 'Lock in answer',
    chooseOption: 'Pick A, B, C, or D',
    correctLabel: 'Correct',
    wrongLabel: 'Wrong',
    timeoutLabel: 'Time is up',
    stealWinLabel: 'Steal successful!',
    audienceVotePrompt: 'Ask the Audience — vote now!',
    audienceVoteThanks: 'Your vote has been counted.',
    spectatorNote: 'You are in the audience — send reactions & vote on lifelines!',
    reactions: {
      APPLAUSE: 'Applause',
      LANTERN: 'Lantern',
      CHEERS: 'Cheers',
      SHELL: 'Shell',
      MUSIC: 'Music',
    },

    activateStage: 'Enable Audio & 3D Projector',
    activateStageDesc:
      'One click unlocks YouTube audio playback and the procedural Web Audio show effects.',
    qrWifiStep: 'Step 1 · Bar Wi-Fi',
    qrWifiHint: 'Scan with camera or type password',
    qrJoinStep: 'Step 2 · Join Game',
    qrJoinHint: 'Opens the smartphone controller',
    hideControls: 'Hide bar (H)',
    showControls: 'Show bar (H)',
    fullscreen: 'Fullscreen',
    audioOn: 'Sound on',
    audioMuted: 'Muted',
    openInYouTube: 'Open in YouTube',
    ytFallbackTitle: 'Embedding restricted by label',
    ytFallbackDesc:
      'Open the track directly in YouTube or trigger the built-in Web Audio riff so the show never stops.',
    playRiffFallback: 'Play Show Riff',
    prizeLadder: 'Prize Ladder',
    safetyNet: 'Safety net',
    waitingPlayers: 'Guests in lobby',
    roundLabel: 'Round',
    reactionTime: 'Reaction',
    podiumTitle: 'Winners Podium · Fisterra',
    cameraLabel: 'Camera',
    subtitleLabel: 'Subtitles',
    subtitleOff: 'Off',

    adminTitle: 'Host Desk',
    adminSetupTitle: 'Set Admin PIN (First Run)',
    adminSetupDesc:
      'No ADMIN_PIN is configured yet. Choose your one-time PIN to protect the DJ & Host Desk.',
    adminLoginTitle: 'DJ & Host Sign In',
    adminLoginDesc: 'Enter the host PIN to control teams, YouTube songs, buzzers, and trivia.',
    adminPinLabel: 'Admin PIN',
    adminPinConfirmLabel: 'Confirm PIN',
    adminPinPlaceholder: 'Min. 4 characters',
    adminPinMismatch: 'PINs do not match.',
    adminPinMinError: 'PIN must be at least 4 characters.',
    adminClaimCta: 'Save PIN & Open Desk',
    adminLoginCta: 'Sign In',
    adminLogout: 'Sign Out',
    adminInvalidPin: 'Invalid PIN. Please try again.',
    showControl: 'Show Controls',
    phaseLobby: 'Lobby / QR',
    phaseLeaderboard: 'Leaderboard',
    phasePodium: '3D Podium',
    buzzerJury: 'Buzzer Jury',
    markCorrect: 'Correct (+Pts & Video)',
    markWrongSteal: 'Wrong → 5s Steal',
    reopenBuzzer: 'Reopen Buzzer',
    youtubeDeck: 'YouTube Song Deck',
    pasteYoutubeUrl: 'Paste YouTube link or 11-char ID …',
    quickAddTrack: 'Add Track',
    playBlind: 'Play Blind',
    pauseResume: 'Pause / Play',
    revealVideo: 'Reveal Video',
    nextTrack: 'Next Track',
    volumeLabel: 'Volume',
    startSecLabel: 'Start (s)',
    questionDeck: 'Quiz & Millionaire Deck',
    openQuestion: 'Start Question',
    lockAnswers: 'Lock Answers',
    revealAnswer: 'Reveal Answer',
    nextStep: 'Next Tier',
    prevStep: 'Prev Tier',
    joker5050: '50:50',
    jokerAudience: 'Audience (15s)',
    jokerSwap: 'Swap Question',
    jokerTime: '+15s Time',
    teamManager: 'Teams & Guests',
    addTeam: 'Add Team',
    newTeamPlaceholder: 'New team name',
    lockRoster: 'Lock Roster',
    unlockRoster: 'Unlock Roster',
    unassignedQueue: 'Waiting Queue',
    soundboard: 'Soundboard & 3D FX',
    contentEditor: 'Questions & Songs',
    exportJson: 'Export JSON',
    importJson: 'Import JSON',
    resetSession: 'Reset Show',
    resetConfirmTitle: 'Reset current show?',
    resetConfirmBody:
      'Resets all team and player scores for tonight to 0 and returns to the lobby. Questions, songs, and the Hall of Fame remain saved.',
    lanUrlLabel: 'Optional LAN Join URL (for QR code)',
    lanUrlHint: 'Leave empty for automatic server URL (e.g. http://192.168.1.50:3000)',
    beamerLangLabel: 'Projector Language',
    addQuestion: 'New Question',
    addSong: 'New Song',
    editItem: 'Edit',
    allCategories: 'All Topics',
    searchPlaceholder: 'Search …',
    backupSuccess: 'Backup imported successfully.',
    backupError: 'Invalid JSON backup file.',
    embedBlockedAlert: 'YouTube embed blocked (error',
    hotseatTeam: 'Hotseat Team',
    allTeamsPlay: 'All teams simultaneously',
    beamerPreview: 'Projector Preview',
    previewFloat: 'Pop out floating window',
    previewDock: 'Dock in sidebar',
    previewHide: 'Hide preview',
    previewShow: 'Projector Preview',
    previewMuted: 'Muted (no audio echo)',
    setupManager: 'Setup & Modes',
    manageModes: 'Manage game modes',
    addPlayer: 'Player',
    editTeam: 'Edit team',
    editPlayer: 'Edit player',
    kickPlayer: 'Remove player',
    roundMinus: 'Previous round',
    roundPlus: 'Next round',
  },

  es: {
    brand: 'World Family Bar',
    locationLine: 'Avenida da Coruña 63 · Fisterra · Finis Terrae',
    heroTitle: 'Show en Vivo 3D de Quiz y Música en el Fin del Mundo',
    heroSubtitle:
      'Conecta tu móvil al proyector del bar: adivina canciones de YouTube con pulsador al milisegundo y robo de 5 segundos, preguntas de Fisterra y los Caminos, y «¿Quién quiere ser millonario?» — a la vez en español, inglés y alemán.',
    navPlay: 'Jugar',
    navBeamer: 'Proyector',
    navAdmin: 'Cabina',
    navHall: 'Ranking',
    navGuide: 'Guía',
    installApp: 'Instalar App',
    installIOS: 'Instalar en iPhone',
    installIOSTitle: 'Instalar en iPhone / iPad',
    installIOSStep1: '1. Pulsa el botón Compartir en la barra de Safari.',
    installIOSStep2: '2. Baja y pulsa «Añadir a pantalla de inicio».',
    installFallbackTitle: 'Añadir a pantalla de inicio',
    installFallbackBody:
      'Abre el menú del navegador (⋮ o Compartir) y selecciona «Instalar app» o «Añadir a pantalla de inicio».',
    close: 'Cerrar',
    cancel: 'Cancelar',
    save: 'Guardar',
    delete: 'Eliminar',
    confirm: 'Confirmar',
    backHome: 'Inicio',
    offlineBanner: 'Modo sin conexión — app en caché activa',
    reconnecting: 'Reconectando …',
    connected: 'Conectado en vivo',
    disconnected: 'Desconectado',

    rolePlayTitle: 'Mando Móvil',
    rolePlayDesc:
      'Para clientes, equipos, modo individual y público. Check-in Wi-Fi, gran pulsador háptico, botones A/B/C/D y reacciones.',
    rolePlayCta: 'Entrar a jugar',
    roleBeamerTitle: 'Escenario 3D Proyector',
    roleBeamerDesc:
      'Pantalla completa 16:9 con el faro de Cabo Fisterra, tocadiscos 3D, vídeo de YouTube al revelar y códigos QR.',
    roleBeamerCta: 'Abrir Proyector',
    roleAdminTitle: 'Cabina DJ y Presentador',
    roleAdminDesc:
      'Control en vivo con PIN para equipos, playlist de YouTube, jurado de pulsador, comodines, editor y mesa de sonidos.',
    roleAdminCta: 'Abrir Cabina',

    modesHeading: 'Tres modos de show en un solo escenario',
    modeSong: 'Adivina la canción',
    modeSongDesc:
      'Reproducción a ciegas de YouTube en el tocadiscos 3D. El primer pulsador detiene la música; si falla, empieza el robo de 5 s.',
    modeMillionaire: '¿Quién quiere ser millonario?',
    modeMillionaireDesc:
      '15 niveles hasta 1.000.000 de puntos con 50:50, comodín del público (15 s) y cambio de pregunta.',
    modeSolo: 'Todos contra todos',
    modeSoloDesc:
      'Show híbrido para locales, viajeros y peregrinos: rondas rápidas y pulsador musical con racha y podio 3D.',

    categories: {
      WORLD_FAMILY_BAR: 'World Family Bar',
      FISTERRA: 'Fisterra y Finis Terrae',
      CAMINOS: 'Los Caminos',
    },

    hallOfFame: 'Salón de la Fama',
    tonight: 'Esta noche',
    allTime: 'Histórico',
    points: 'pts',
    players: 'jugadores',
    noScoresYet: 'Aún no hay puntos.',
    saveToHall: 'Guardar ganador en el histórico',

    wifiStepTitle: '1. Comprobar Wi-Fi del bar',
    wifiStepDesc:
      'Conéctate al Wi-Fi de World Family Bar para pulsar y votar al instante sin retraso.',
    wifiNetwork: 'Red Wi-Fi (SSID)',
    wifiPassword: 'Contraseña',
    copy: 'Copiar',
    copied: 'Copiado',
    wifiConfirmedLabel: 'Estoy conectado al Wi-Fi «WORLD FAMILY BAR» (o datos móviles)',
    joinTitle: 'Entrar al show',
    nicknameLabel: 'Tu nombre / Mesa',
    nicknamePlaceholder: 'ej. Mateo · Mesa 4',
    nicknameError: 'Introduce un nombre de entre 2 y 24 caracteres.',
    joinRoleLabel: 'Modo',
    roleTeamPlayer: 'Equipo',
    roleSoloPlayer: 'Solo',
    roleSpectator: 'Público',
    chooseTeam: 'Elegir equipo',
    waitForAdmin: 'Lista de espera (asigna el DJ)',
    countryLabel: 'País (opcional)',
    countryPlaceholder: 'ej. España',
    caminoLabel: 'Camino / Visita (opcional)',
    caminoNone: 'Sin Camino / Omitir',
    caminoLocal: 'Local (Fisterra / Galicia)',
    caminoVisitor: 'De visita / Viajero',
    optionalDetails: 'Opcional: Color, país y Camino',
    wifiQuickCopy: 'Copiar clave',
    quickPasteToggle: 'Enlace YouTube',
    avatarColorLabel: 'Color',
    enterShow: 'Unirse al show',
    leaveShow: 'Cambiar perfil',

    tabStage: 'Show',
    tabBoard: 'Ranking',
    tabInfo: 'Wi-Fi e Info',

    buzzerReady: 'PULSADOR',
    buzzerHit: '¡PULSADO!',
    buzzerSteal: '¡ROBO! ¡AHORA!',
    buzzerLockedOut: 'Bloqueado esta ronda',
    buzzerWaiting: 'Esperando canción …',
    buzzedBy: 'Pulsado por',
    stealCountdown: 'Robo de 5 segundos',
    stealOpenAll: '¡Todos los demás pueden pulsar ahora!',
    stealOnlyTeam: 'Turno para',
    yourTeam: 'Tu equipo',
    unassignedTeam: 'Esperando asignación de equipo …',
    rosterLockedNote: 'Los equipos están bloqueados por el presentador.',
    songBlindListening: 'Escucha bien — vídeo oculto',
    songHintLabel: 'Pista',
    songRevealed: 'Solución',
    answerLocked: 'Respuesta fijada',
    lockAnswer: 'Confirmar respuesta',
    chooseOption: 'Elige A, B, C o D',
    correctLabel: 'Correcto',
    wrongLabel: 'Incorrecto',
    timeoutLabel: 'Tiempo agotado',
    stealWinLabel: '¡Robo conseguido!',
    audienceVotePrompt: 'Comodín del público — ¡vota ahora!',
    audienceVoteThanks: 'Tu voto ha sido registrado.',
    spectatorNote: 'Estás en el público — ¡envía reacciones y ayuda con los comodines!',
    reactions: {
      APPLAUSE: 'Aplauso',
      LANTERN: 'Farol',
      CHEERS: 'Salud',
      SHELL: 'Vieira',
      MUSIC: 'Música',
    },

    activateStage: 'Activar audio y proyector 3D',
    activateStageDesc:
      'Un clic desbloquea el audio de YouTube y los efectos sonoros en directo.',
    qrWifiStep: 'Paso 1 · Wi-Fi del Bar',
    qrWifiHint: 'Escanea con la cámara o introduce la clave',
    qrJoinStep: 'Paso 2 · Unirse al juego',
    qrJoinHint: 'Abre el mando en tu smartphone',
    hideControls: 'Ocultar barra (H)',
    showControls: 'Mostrar barra (H)',
    fullscreen: 'Pantalla completa',
    audioOn: 'Sonido sí',
    audioMuted: 'Silencio',
    openInYouTube: 'Abrir en YouTube',
    ytFallbackTitle: 'Inserción bloqueada por el sello',
    ytFallbackDesc:
      'Abre el vídeo directamente en YouTube o reproduce el riff integrado para que el show no pare.',
    playRiffFallback: 'Reproducir riff',
    prizeLadder: 'Escalera de premios',
    safetyNet: 'Nivel seguro',
    waitingPlayers: 'Invitados en sala',
    roundLabel: 'Ronda',
    reactionTime: 'Reacción',
    podiumTitle: 'Podio de ganadores · Fisterra',
    cameraLabel: 'Cámara',
    subtitleLabel: 'Subtítulos',
    subtitleOff: 'No',

    adminTitle: 'Cabina DJ',
    adminSetupTitle: 'Crear PIN de cabina (primer inicio)',
    adminSetupDesc:
      'Aún no hay ADMIN_PIN configurada. Crea ahora un PIN para proteger la cabina de DJ y presentador.',
    adminLoginTitle: 'Acceso DJ y Presentador',
    adminLoginDesc: 'Introduce el PIN para controlar equipos, canciones, pulsadores y preguntas.',
    adminPinLabel: 'PIN de cabina',
    adminPinConfirmLabel: 'Repetir PIN',
    adminPinPlaceholder: 'Mín. 4 caracteres',
    adminPinMismatch: 'Los PIN no coinciden.',
    adminPinMinError: 'El PIN debe tener al menos 4 caracteres.',
    adminClaimCta: 'Guardar PIN y abrir cabina',
    adminLoginCta: 'Entrar',
    adminLogout: 'Salir',
    adminInvalidPin: 'PIN incorrecto. Inténtalo de nuevo.',
    showControl: 'Control del show',
    phaseLobby: 'Sala / QR',
    phaseLeaderboard: 'Ranking',
    phasePodium: 'Podio 3D',
    buzzerJury: 'Jurado del pulsador',
    markCorrect: 'Correcto (+Pts y vídeo)',
    markWrongSteal: 'Fallo → Robo 5 s',
    reopenBuzzer: 'Reabrir pulsador',
    youtubeDeck: 'Mesa YouTube',
    pasteYoutubeUrl: 'Pega enlace de YouTube o ID de 11 caracteres …',
    quickAddTrack: 'Añadir',
    playBlind: 'Sonar a ciegas',
    pauseResume: 'Pausa / Seguir',
    revealVideo: 'Mostrar vídeo',
    nextTrack: 'Siguiente',
    volumeLabel: 'Volumen',
    startSecLabel: 'Inicio (s)',
    questionDeck: 'Mesa de Quiz y Millonario',
    openQuestion: 'Lanzar pregunta',
    lockAnswers: 'Bloquear respuestas',
    revealAnswer: 'Revelar solución',
    nextStep: 'Subir nivel',
    prevStep: 'Bajar nivel',
    joker5050: '50:50',
    jokerAudience: 'Público (15 s)',
    jokerSwap: 'Cambiar pregunta',
    jokerTime: '+15 s tiempo',
    teamManager: 'Equipos e invitados',
    addTeam: 'Crear equipo',
    newTeamPlaceholder: 'Nombre del equipo',
    lockRoster: 'Bloquear equipos',
    unlockRoster: 'Abrir equipos',
    unassignedQueue: 'Lista de espera',
    soundboard: 'Sonidos y FX 3D',
    contentEditor: 'Preguntas y canciones',
    exportJson: 'Exportar JSON',
    importJson: 'Importar JSON',
    resetSession: 'Reiniciar show',
    resetConfirmTitle: '¿Reiniciar el show actual?',
    resetConfirmBody:
      'Pone a 0 los puntos de esta noche y vuelve a la sala QR. Las preguntas, canciones y el histórico se mantienen guardados.',
    lanUrlLabel: 'URL LAN opcional (para código QR)',
    lanUrlHint: 'Dejar vacío para usar la URL automática (ej. http://192.168.1.50:3000)',
    beamerLangLabel: 'Idioma del proyector',
    addQuestion: 'Nueva pregunta',
    addSong: 'Nueva canción',
    editItem: 'Editar',
    allCategories: 'Todos los temas',
    searchPlaceholder: 'Buscar …',
    backupSuccess: 'Copia importada correctamente.',
    backupError: 'Archivo JSON no válido.',
    embedBlockedAlert: 'Vídeo bloqueado para insertar (error',
    hotseatTeam: 'Equipo activo (Hotseat)',
    allTeamsPlay: 'Todos los equipos a la vez',
    beamerPreview: 'Vista proyector',
    previewFloat: 'Ventana flotante',
    previewDock: 'Anclar en la barra',
    previewHide: 'Ocultar vista previa',
    previewShow: 'Vista proyector',
    previewMuted: 'Silenciada (sin eco)',
    setupManager: 'Ajustes y modos',
    manageModes: 'Gestionar modos',
    addPlayer: 'Jugador',
    editTeam: 'Editar equipo',
    editPlayer: 'Editar jugador',
    kickPlayer: 'Quitar jugador',
    roundMinus: 'Ronda anterior',
    roundPlus: 'Siguiente ronda',
  },
};

export function formatCaminoTag(value: string | undefined | null, t: UIStrings): string {
  const v = (value ?? '').trim();
  if (!v) return '';
  if (v === '__LOCAL__' || v === 'Local / Fisterra') return t.caminoLocal;
  if (v === '__VISITOR__') return t.caminoVisitor;
  return v;
}
