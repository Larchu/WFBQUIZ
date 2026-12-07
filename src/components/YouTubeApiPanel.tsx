import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ListMusic,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type {
  Lang,
  YouTubeApiTrack,
  YouTubeCatalogCheckResult,
  YouTubeSong,
} from '../shared/types';
import { formatDurationSeconds } from '../shared/youtubeHelpers';

interface YouTubeApiPanelProps {
  token: string;
  lang: Lang;
  variant: 'compact' | 'full';
  existingYoutubeIds: Set<string>;
  onSongAdded: (song: YouTubeSong, autoPlayBlind: boolean) => void;
  onCatalogRefresh: () => Promise<void>;
  onCatalogVerified?: (results: YouTubeCatalogCheckResult[]) => void;
  replaceTarget?: YouTubeSong | null;
  onCancelReplace?: () => void;
  onSongReplaced?: (updated: YouTubeSong) => void;
  initialQuery?: string;
}

const COPY: Record<
  Lang,
  {
    title: string;
    tabSearch: string;
    tabPlaylist: string;
    tabVerify: string;
    searchPlaceholder: string;
    searchBtn: string;
    musicOnly: string;
    playlistPlaceholder: string;
    previewPlaylist: string;
    importEmbeddable: string;
    onlyEmbeddable: string;
    genreLabel: string;
    verifyDesc: string;
    verifyBtn: string;
    embeddable: string;
    blocked: string;
    inDeck: string;
    addDeck: string;
    playBlind: string;
    replaceBtn: string;
    replacingLabel: string;
    startAt: string;
    noResults: string;
    notConfiguredTitle: string;
    notConfiguredBody: string;
    importedSummary: (added: number, dup: number, blocked: number) => string;
    verifiedSummary: (ok: number, blocked: number, missing: number) => string;
    cancel: string;
    quotaError: string;
    keyError: string;
  }
> = {
  de: {
    title: 'YouTube Data API v3',
    tabSearch: 'Song suchen',
    tabPlaylist: 'Playlist-Import',
    tabVerify: 'Katalog prüfen',
    searchPlaceholder: 'Song oder Künstler suchen (z. B. Queen, Manu Chao)…',
    searchBtn: 'Suchen',
    musicOnly: 'Nur Musik',
    playlistPlaceholder: 'YouTube-Playlist-Link oder ID (PL…) einfügen',
    previewPlaylist: 'Vorschau',
    importEmbeddable: 'Importieren',
    onlyEmbeddable: 'Nur einbettbare Videos',
    genreLabel: 'Genre-Tag',
    verifyDesc: 'Prüft alle Songs in deiner Bar-Playlist in einem Rutsch auf Einbettbarkeit (verhindert Fehler 101/150 auf dem Beamer).',
    verifyBtn: 'Alle Songs jetzt prüfen',
    embeddable: 'Einbettbar',
    blocked: 'Gesperrt',
    inDeck: 'Im Deck',
    addDeck: '+ Deck',
    playBlind: 'Blind spielen',
    replaceBtn: 'Ersetzen',
    replacingLabel: 'Ersatz suchen für:',
    startAt: 'Start',
    noResults: 'Keine passenden Videos gefunden.',
    notConfiguredTitle: 'YouTube Data API noch nicht verbunden',
    notConfiguredBody:
      'Hinterlege deinen Google YouTube Data API v3 Schlüssel als Secret YOUTUBE_API_KEY (Einstellungen → Secrets). Danach funktionieren Live-Suche, Playlist-Import und Einbettungs-Prüfung automatisch; manuelles Einfügen von Links bleibt jederzeit verfügbar.',
    importedSummary: (a, d, b) =>
      `${a} Songs importiert${d > 0 ? ` · ${d} schon vorhanden` : ''}${b > 0 ? ` · ${b} gesperrt übersprungen` : ''}.`,
    verifiedSummary: (ok, bl, miss) =>
      `Prüfung fertig: ${ok} einbettbar · ${bl} für Einbettung gesperrt · ${miss} nicht verfügbar.`,
    cancel: 'Abbrechen',
    quotaError: 'Tageskontingent der YouTube Data API erreicht. Morgen erneut versuchen oder Link manuell einfügen.',
    keyError: 'Server-Schlüssel YOUTUBE_API_KEY wurde von YouTube abgelehnt. Bitte Schlüssel & Aktivierung der YouTube Data API v3 prüfen.',
  },
  en: {
    title: 'YouTube Data API v3',
    tabSearch: 'Search songs',
    tabPlaylist: 'Import playlist',
    tabVerify: 'Verify library',
    searchPlaceholder: 'Search song or artist (e.g. Queen, Manu Chao)…',
    searchBtn: 'Search',
    musicOnly: 'Music only',
    playlistPlaceholder: 'Paste YouTube playlist link or ID (PL…)',
    previewPlaylist: 'Preview',
    importEmbeddable: 'Import',
    onlyEmbeddable: 'Embeddable videos only',
    genreLabel: 'Genre tag',
    verifyDesc: 'Checks every song in your bar playlist at once for embeddability (prevents error 101/150 on the projector).',
    verifyBtn: 'Verify all songs now',
    embeddable: 'Embeddable',
    blocked: 'Blocked',
    inDeck: 'In deck',
    addDeck: '+ Deck',
    playBlind: 'Play blind',
    replaceBtn: 'Replace',
    replacingLabel: 'Finding replacement for:',
    startAt: 'Start',
    noResults: 'No matching videos found.',
    notConfiguredTitle: 'YouTube Data API not configured yet',
    notConfiguredBody:
      'Add your Google YouTube Data API v3 key as the server secret YOUTUBE_API_KEY (Settings → Secrets). Live search, playlist import, and embed checks activate automatically; pasting links manually always works.',
    importedSummary: (a, d, b) =>
      `Imported ${a} tracks${d > 0 ? ` · ${d} duplicates skipped` : ''}${b > 0 ? ` · ${b} blocked skipped` : ''}.`,
    verifiedSummary: (ok, bl, miss) =>
      `Check complete: ${ok} embeddable · ${bl} blocked from embedding · ${miss} unavailable.`,
    cancel: 'Cancel',
    quotaError: 'YouTube Data API daily quota reached. Try tomorrow or paste a link manually.',
    keyError: 'YouTube rejected the configured YOUTUBE_API_KEY secret. Check that YouTube Data API v3 is enabled.',
  },
  es: {
    title: 'YouTube Data API v3',
    tabSearch: 'Buscar canción',
    tabPlaylist: 'Importar playlist',
    tabVerify: 'Verificar lista',
    searchPlaceholder: 'Buscar canción o artista (ej. Queen, Manu Chao)…',
    searchBtn: 'Buscar',
    musicOnly: 'Solo música',
    playlistPlaceholder: 'Pega enlace o ID de playlist de YouTube (PL…)',
    previewPlaylist: 'Vista previa',
    importEmbeddable: 'Importar',
    onlyEmbeddable: 'Solo vídeos insertables',
    genreLabel: 'Género',
    verifyDesc: 'Comprueba todas las canciones de tu lista en un solo paso para evitar errores 101/150 en el proyector.',
    verifyBtn: 'Verificar todas las canciones',
    embeddable: 'Insertable',
    blocked: 'Bloqueado',
    inDeck: 'En lista',
    addDeck: '+ Lista',
    playBlind: 'Tocar a ciegas',
    replaceBtn: 'Reemplazar',
    replacingLabel: 'Buscando reemplazo para:',
    startAt: 'Inicio',
    noResults: 'No se encontraron vídeos.',
    notConfiguredTitle: 'YouTube Data API aún no conectada',
    notConfiguredBody:
      'Añade tu clave de Google YouTube Data API v3 como secreto del servidor YOUTUBE_API_KEY (Ajustes → Secrets). La búsqueda en vivo, importación de playlists y verificación se activarán automáticamente.',
    importedSummary: (a, d, b) =>
      `${a} canciones importadas${d > 0 ? ` · ${d} repetidas` : ''}${b > 0 ? ` · ${b} bloqueadas omitidas` : ''}.`,
    verifiedSummary: (ok, bl, miss) =>
      `Verificación lista: ${ok} insertables · ${bl} bloqueadas · ${miss} no disponibles.`,
    cancel: 'Cancelar',
    quotaError: 'Cuota diaria de YouTube Data API agotada. Intenta mañana o pega el enlace manualmente.',
    keyError: 'YouTube rechazó el secreto YOUTUBE_API_KEY. Comprueba que YouTube Data API v3 esté activada.',
  },
};

export function YouTubeApiPanel({
  token,
  lang,
  variant,
  existingYoutubeIds,
  onSongAdded,
  onCatalogRefresh,
  onCatalogVerified,
  replaceTarget,
  onCancelReplace,
  onSongReplaced,
  initialQuery = '',
}: YouTubeApiPanelProps) {
  const c = COPY[lang];
  const [subTab, setSubTab] = useState<'search' | 'playlist' | 'verify'>('search');
  const [configured, setConfigured] = useState<boolean | null>(null);

  // Search state
  const [query, setQuery] = useState(initialQuery);
  const [musicOnly, setMusicOnly] = useState(true);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState<YouTubeApiTrack[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Playlist import state
  const [playlistInput, setPlaylistInput] = useState('');
  const [playlistGenre, setPlaylistGenre] = useState('Bar Hits');
  const [onlyEmbeddable, setOnlyEmbeddable] = useState(true);
  const [playlistTracks, setPlaylistTracks] = useState<YouTubeApiTrack[]>([]);
  const [playlistLoading, setPlaylistLoading] = useState(false);
  const [importing, setImporting] = useState(false);

  // Verify catalog state
  const [verifying, setVerifying] = useState(false);

  // Inline feedback
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  useEffect(() => {
    let active = true;
    fetch('/api/youtube/status', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : { configured: false }))
      .then((d: { configured?: boolean }) => {
        if (active) setConfigured(Boolean(d.configured));
      })
      .catch(() => {
        if (active) setConfigured(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const mapApiError = (code?: string, fallback?: string): string => {
    if (code === 'YOUTUBE_QUOTA_EXCEEDED') return c.quotaError;
    if (code === 'YOUTUBE_KEY_REJECTED') return c.keyError;
    if (code === 'YOUTUBE_API_NOT_CONFIGURED') {
      setConfigured(false);
      return c.notConfiguredTitle;
    }
    return fallback ?? 'YouTube API error.';
  };

  const runSearch = async (rawQuery: string) => {
    const cleaned = rawQuery.trim();
    if (cleaned.length < 2) return;
    setSearching(true);
    setStatusMsg(null);
    try {
      const qs = new URLSearchParams({
        q: cleaned,
        maxResults: variant === 'compact' ? '6' : '10',
        musicOnly: musicOnly ? '1' : '0',
      });
      const res = await fetch(`/api/youtube/search?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        tracks?: YouTubeApiTrack[];
        error?: string;
        code?: string;
      };
      if (!res.ok) {
        setStatusMsg({ kind: 'err', text: mapApiError(data.code, data.error) });
        setResults([]);
        return;
      }
      setResults(data.tracks ?? []);
      setHasSearched(true);
    } finally {
      setSearching(false);
    }
  };

  // Auto-populate and trigger replacement search when requested from Songs tab
  useEffect(() => {
    if (replaceTarget) {
      const q = `${replaceTarget.artist} ${replaceTarget.title}`;
      setSubTab('search');
      setQuery(q);
      if (configured) {
        void runSearch(q);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replaceTarget?.id]);

  const handleSaveTrack = async (track: YouTubeApiTrack, autoPlayBlind: boolean) => {
    setBusyId(track.youtubeId);
    setStatusMsg(null);
    try {
      if (replaceTarget && onSongReplaced) {
        const res = await fetch(`/api/songs/${replaceTarget.id}`, {
          method: 'PUT',
          headers: authHeaders,
          body: JSON.stringify({
            youtubeId: track.youtubeId,
            title: replaceTarget.title || track.title,
            artist: replaceTarget.artist || track.artist,
            startSeconds: track.suggestedStartSeconds,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as { song?: YouTubeSong; error?: string };
        if (!res.ok || !data.song) {
          setStatusMsg({ kind: 'err', text: data.error ?? 'Error updating song.' });
          return;
        }
        await onCatalogRefresh();
        onSongReplaced(data.song);
        setStatusMsg({ kind: 'ok', text: `${data.song.title} → ${track.youtubeId}` });
        return;
      }

      const res = await fetch('/api/songs', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          youtubeId: track.youtubeId,
          title: track.title,
          artist: track.artist,
          year: track.year,
          genre: 'YouTube',
          startSeconds: track.suggestedStartSeconds,
          clipSeconds: 35,
          thumbnailUrl: track.thumbnailUrl,
          durationSeconds: track.durationSeconds,
          channelTitle: track.channelTitle,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { song?: YouTubeSong; error?: string };
      if (!res.ok || !data.song) {
        setStatusMsg({ kind: 'err', text: data.error ?? 'Error adding song.' });
        return;
      }
      await onCatalogRefresh();
      onSongAdded(data.song, autoPlayBlind);
    } finally {
      setBusyId(null);
    }
  };

  const handlePreviewPlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playlistInput.trim()) return;
    setPlaylistLoading(true);
    setStatusMsg(null);
    try {
      const qs = new URLSearchParams({ url: playlistInput.trim(), maxResults: '25' });
      const res = await fetch(`/api/youtube/playlist?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => ({}))) as {
        tracks?: YouTubeApiTrack[];
        error?: string;
        code?: string;
      };
      if (!res.ok) {
        setStatusMsg({ kind: 'err', text: mapApiError(data.code, data.error) });
        setPlaylistTracks([]);
        return;
      }
      setPlaylistTracks(data.tracks ?? []);
    } finally {
      setPlaylistLoading(false);
    }
  };

  const handleImportPlaylist = async () => {
    if (!playlistInput.trim()) return;
    setImporting(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/youtube/playlist/import', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          url: playlistInput.trim(),
          maxResults: 25,
          onlyEmbeddable,
          genre: playlistGenre.trim() || 'YouTube Playlist',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        addedCount?: number;
        skippedDuplicate?: number;
        skippedBlocked?: number;
        error?: string;
        code?: string;
      };
      if (!res.ok) {
        setStatusMsg({ kind: 'err', text: mapApiError(data.code, data.error) });
        return;
      }
      await onCatalogRefresh();
      setStatusMsg({
        kind: 'ok',
        text: c.importedSummary(
          data.addedCount ?? 0,
          data.skippedDuplicate ?? 0,
          data.skippedBlocked ?? 0
        ),
      });
    } finally {
      setImporting(false);
    }
  };

  const handleVerifyCatalog = async () => {
    setVerifying(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/youtube/verify-catalog', {
        method: 'POST',
        headers: authHeaders,
      });
      const data = (await res.json().catch(() => ({}))) as {
        results?: YouTubeCatalogCheckResult[];
        error?: string;
        code?: string;
      };
      if (!res.ok || !data.results) {
        setStatusMsg({ kind: 'err', text: mapApiError(data.code, data.error) });
        return;
      }
      onCatalogVerified?.(data.results);
      const ok = data.results.filter((r) => r.status === 'OK').length;
      const blocked = data.results.filter((r) => r.status === 'NOT_EMBEDDABLE').length;
      const missing = data.results.filter((r) => r.status === 'UNAVAILABLE').length;
      setStatusMsg({ kind: 'ok', text: c.verifiedSummary(ok, blocked, missing) });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className={`rounded-xl border border-warm bg-[#0A1627] ${
        variant === 'compact' ? 'p-2.5 space-y-2' : 'p-4 space-y-3 rounded-2xl'
      }`}
    >
      {/* Header / mode pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Search className="h-3.5 w-3.5 text-[#2EC4B6]" aria-hidden="true" />
          <span className="font-display text-xs font-bold text-[#F7F3EB]">{c.title}</span>
        </div>

        {variant === 'full' && (
          <div className="inline-flex items-center gap-1 rounded-lg border border-warm bg-[#0F1E33] p-0.5">
            <button
              type="button"
              onClick={() => setSubTab('search')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                subTab === 'search'
                  ? 'bg-[#F5A524] text-[#07111F]'
                  : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
              }`}
            >
              <Search className="h-3 w-3" />
              <span>{c.tabSearch}</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('playlist')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                subTab === 'playlist'
                  ? 'bg-[#F5A524] text-[#07111F]'
                  : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
              }`}
            >
              <ListMusic className="h-3 w-3" />
              <span>{c.tabPlaylist}</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('verify')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                subTab === 'verify'
                  ? 'bg-[#F5A524] text-[#07111F]'
                  : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>{c.tabVerify}</span>
            </button>
          </div>
        )}
      </div>

      {/* Replacement banner */}
      {replaceTarget && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#F5A524]/60 bg-[#F5A524]/10 px-3 py-1.5 text-xs">
          <span className="text-[#F7F3EB] truncate">
            <strong className="text-[#F5A524]">{c.replacingLabel}</strong> {replaceTarget.title} —{' '}
            {replaceTarget.artist}
          </span>
          {onCancelReplace && (
            <button
              type="button"
              onClick={onCancelReplace}
              className="inline-flex items-center gap-1 text-[11px] text-[#9FB1C8] hover:text-[#F7F3EB] shrink-0"
            >
              <X className="h-3 w-3" />
              <span>{c.cancel}</span>
            </button>
          )}
        </div>
      )}

      {/* Calm Secrets setup hint when YOUTUBE_API_KEY is not configured on the server */}
      {configured === false && (
        <div className="rounded-lg border border-[#F5A524]/40 bg-[#0F1E33] p-3 text-xs space-y-1">
          <p className="flex items-center gap-1.5 font-semibold text-[#F5A524]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{c.notConfiguredTitle}</span>
          </p>
          <p className="text-[11px] leading-relaxed text-[#9FB1C8]">{c.notConfiguredBody}</p>
        </div>
      )}

      {/* SEARCH SUBTAB */}
      {(variant === 'compact' || subTab === 'search') && (
        <div className="space-y-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch(query);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={c.searchPlaceholder}
              aria-label={c.searchPlaceholder}
              maxLength={120}
              className="min-w-0 flex-1 min-h-[34px] rounded-lg border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
            />
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9FB1C8] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={musicOnly}
                onChange={(e) => setMusicOnly(e.target.checked)}
                className="accent-[#F5A524]"
              />
              <span>{c.musicOnly}</span>
            </label>
            <button
              type="submit"
              disabled={searching || query.trim().length < 2}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#2EC4B6] px-3 text-xs font-bold text-[#07111F] hover:bg-[#3AD3C5] disabled:opacity-40 shrink-0"
            >
              {searching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Search className="h-3.5 w-3.5" />
              )}
              <span>{c.searchBtn}</span>
            </button>
          </form>

          {results.length > 0 && (
            <ul
              className={`divide-y divide-[rgba(248,213,148,0.1)] overflow-y-auto rounded-lg border border-warm bg-[#0F1E33] ${
                variant === 'compact' ? 'max-h-52' : 'max-h-80'
              }`}
            >
              {results.map((tr) => {
                const already = existingYoutubeIds.has(tr.youtubeId) && !replaceTarget;
                const isBusy = busyId === tr.youtubeId;
                return (
                  <li
                    key={tr.youtubeId}
                    className="flex items-center justify-between gap-2.5 px-2.5 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      {tr.thumbnailUrl && (
                        <img
                          src={tr.thumbnailUrl}
                          alt=""
                          loading="lazy"
                          className="h-9 w-16 rounded object-cover border border-warm shrink-0 bg-[#07111F]"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-[#F7F3EB] truncate">
                          {tr.title}{' '}
                          <span className="font-normal text-[#9FB1C8]">— {tr.artist}</span>
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] font-mono tabular-nums text-[#9FB1C8]">
                          <span>{formatDurationSeconds(tr.durationSeconds)}</span>
                          <span>·</span>
                          <span>
                            {c.startAt} {tr.suggestedStartSeconds}s
                          </span>
                          <span>·</span>
                          {tr.embeddable ? (
                            <span className="inline-flex items-center gap-0.5 font-sans font-semibold text-[#22C55E]">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              {c.embeddable}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 font-sans font-semibold text-[#E85D3F]">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {c.blocked}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {replaceTarget ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSaveTrack(tr, false)}
                          className="inline-flex min-h-[28px] items-center gap-1 rounded-md bg-[#F5A524] px-2.5 text-[11px] font-bold text-[#07111F] disabled:opacity-40"
                        >
                          <RefreshCw className="h-3 w-3" />
                          <span>{c.replaceBtn}</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={isBusy || already}
                            onClick={() => void handleSaveTrack(tr, false)}
                            className="inline-flex min-h-[28px] items-center gap-1 rounded-md border border-warm bg-[#162A45] px-2 text-[11px] font-semibold text-[#F7F3EB] hover:border-[#F5A524] disabled:opacity-45"
                          >
                            {already ? (
                              <span>{c.inDeck}</span>
                            ) : (
                              <>
                                <Plus className="h-3 w-3" />
                                <span>{c.addDeck.replace('+ ', '')}</span>
                              </>
                            )}
                          </button>
                          {variant === 'compact' && tr.embeddable && !already && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSaveTrack(tr, true)}
                              className="inline-flex min-h-[28px] items-center gap-1 rounded-md bg-[#F5A524] px-2 text-[11px] font-bold text-[#07111F] hover:bg-[#FFB63D] disabled:opacity-40"
                            >
                              <Play className="h-3 w-3" />
                              <span className="hidden sm:inline">{c.playBlind}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {hasSearched && !searching && results.length === 0 && !statusMsg && (
            <p className="text-[11px] text-[#9FB1C8] py-1">{c.noResults}</p>
          )}
        </div>
      )}

      {/* PLAYLIST IMPORT SUBTAB (full mode) */}
      {variant === 'full' && subTab === 'playlist' && (
        <div className="space-y-3">
          <form onSubmit={(e) => void handlePreviewPlaylist(e)} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
            <input
              type="text"
              value={playlistInput}
              onChange={(e) => setPlaylistInput(e.target.value)}
              placeholder={c.playlistPlaceholder}
              aria-label={c.playlistPlaceholder}
              className="sm:col-span-6 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
            />
            <input
              type="text"
              value={playlistGenre}
              onChange={(e) => setPlaylistGenre(e.target.value)}
              placeholder={c.genreLabel}
              aria-label={c.genreLabel}
              maxLength={48}
              className="sm:col-span-2 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-2.5 text-xs text-[#F7F3EB]"
            />
            <button
              type="submit"
              disabled={playlistLoading || !playlistInput.trim()}
              className="sm:col-span-2 min-h-[36px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs font-semibold text-[#F7F3EB] hover:border-[#2EC4B6] disabled:opacity-40"
            >
              {playlistLoading ? '…' : c.previewPlaylist}
            </button>
            <button
              type="button"
              disabled={importing || !playlistInput.trim()}
              onClick={() => void handleImportPlaylist()}
              className="sm:col-span-2 min-h-[36px] rounded-lg bg-[#F5A524] px-3 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D] disabled:opacity-40"
            >
              {importing ? '…' : c.importEmbeddable}
            </button>
          </form>

          <label className="inline-flex items-center gap-2 text-xs text-[#9FB1C8] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyEmbeddable}
              onChange={(e) => setOnlyEmbeddable(e.target.checked)}
              className="accent-[#F5A524]"
            />
            <span>{c.onlyEmbeddable}</span>
          </label>

          {playlistTracks.length > 0 && (
            <ul className="max-h-64 overflow-y-auto divide-y divide-[rgba(248,213,148,0.1)] rounded-lg border border-warm bg-[#0F1E33]">
              {playlistTracks.map((tr) => (
                <li
                  key={tr.youtubeId}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <span className="truncate text-[#F7F3EB]">
                    {tr.title} — <span className="text-[#9FB1C8]">{tr.artist}</span>
                  </span>
                  <div className="flex items-center gap-2 text-[10px] font-mono shrink-0">
                    <span className="text-[#9FB1C8]">{formatDurationSeconds(tr.durationSeconds)}</span>
                    <span
                      className={`font-sans font-semibold ${
                        tr.embeddable ? 'text-[#22C55E]' : 'text-[#E85D3F]'
                      }`}
                    >
                      {tr.embeddable ? c.embeddable : c.blocked}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* VERIFY CATALOG SUBTAB (full mode) */}
      {variant === 'full' && subTab === 'verify' && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#9FB1C8] max-w-2xl leading-relaxed">{c.verifyDesc}</p>
          <button
            type="button"
            disabled={verifying}
            onClick={() => void handleVerifyCatalog()}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-[#2EC4B6] px-4 text-xs font-bold text-[#07111F] hover:bg-[#3AD3C5] disabled:opacity-40 shrink-0"
          >
            {verifying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            <span>{c.verifyBtn}</span>
          </button>
        </div>
      )}

      {/* Status banner */}
      {statusMsg && (
        <p
          role={statusMsg.kind === 'err' ? 'alert' : 'status'}
          className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
            statusMsg.kind === 'ok'
              ? 'border-[#22C55E]/50 bg-[#22C55E]/10 text-[#22C55E]'
              : 'border-[#E85D3F]/50 bg-[#E85D3F]/10 text-[#E85D3F]'
          }`}
        >
          {statusMsg.text}
        </p>
      )}
    </div>
  );
}
