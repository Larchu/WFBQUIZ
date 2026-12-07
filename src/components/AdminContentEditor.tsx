import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { parseYouTubeId, parseYouTubeStartSeconds } from '../shared/gameLogic';
import type { UIStrings } from '../shared/i18n';
import type {
  HallOfFameEntry,
  Lang,
  QuestionCategory,
  QuizQuestion,
  YouTubeCatalogCheckResult,
  YouTubeEmbedStatus,
  YouTubeSong,
} from '../shared/types';
import { formatDurationSeconds } from '../shared/youtubeHelpers';
import { YouTubeApiPanel } from './YouTubeApiPanel';

interface AdminContentEditorProps {
  token: string;
  lang: Lang;
  t: UIStrings;
  questions: QuizQuestion[];
  songs: YouTubeSong[];
  hallOfFame: HallOfFameEntry[];
  lanJoinUrl: string;
  onRefresh: () => Promise<void>;
}

const EMPTY_Q_TRANSLATIONS = {
  de: { prompt: '', options: ['', '', '', ''] as [string, string, string, string], fact: '' },
  en: { prompt: '', options: ['', '', '', ''] as [string, string, string, string], fact: '' },
  es: { prompt: '', options: ['', '', '', ''] as [string, string, string, string], fact: '' },
};

export function AdminContentEditor({
  token,
  lang,
  t,
  questions,
  songs,
  hallOfFame,
  lanJoinUrl,
  onRefresh,
}: AdminContentEditorProps) {
  const [tab, setTab] = useState<'questions' | 'songs' | 'backup'>('questions');
  const [catFilter, setCatFilter] = useState<'ALL' | QuestionCategory>('ALL');
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Question modal state
  const [editingQ, setEditingQ] = useState<QuizQuestion | 'NEW' | null>(null);
  const [qLangTab, setQLangTab] = useState<Lang>(lang);
  const [qCategory, setQCategory] = useState<QuestionCategory>('WORLD_FAMILY_BAR');
  const [qDifficulty, setQDifficulty] = useState(3);
  const [qCorrect, setQCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [qTranslations, setQTranslations] = useState(structuredClone(EMPTY_Q_TRANSLATIONS));
  const [qError, setQError] = useState<string | null>(null);

  // Song modal state
  const [editingSong, setEditingSong] = useState<YouTubeSong | 'NEW' | null>(null);
  const [sUrl, setSUrl] = useState('');
  const [sTitle, setSTitle] = useState('');
  const [sArtist, setSArtist] = useState('');
  const [sYear, setSYear] = useState(1995);
  const [sGenre, setSGenre] = useState('Bar Classic');
  const [sStart, setSStart] = useState(20);
  const [sClip, setSClip] = useState(35);
  const [sHint, setSHint] = useState<Record<Lang, string>>({ de: '', en: '', es: '' });
  const [sError, setSError] = useState<string | null>(null);

  // LAN URL state
  const [lanDraft, setLanDraft] = useState(lanJoinUrl);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // YouTube Data API v3 verification & replacement state
  const [embedStatusMap, setEmbedStatusMap] = useState<Record<string, YouTubeEmbedStatus>>({});
  const [replaceTargetSong, setReplaceTargetSong] = useState<YouTubeSong | null>(null);
  const existingYoutubeIds = useMemo(
    () => new Set(songs.map((s) => s.youtubeId)),
    [songs]
  );

  const handleCatalogVerified = (results: YouTubeCatalogCheckResult[]) => {
    const next: Record<string, YouTubeEmbedStatus> = {};
    for (const r of results) {
      next[r.songId] = r.status;
    }
    setEmbedStatusMap(next);
    void onRefresh();
  };

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  const openNewQuestion = () => {
    setEditingQ('NEW');
    setQLangTab(lang);
    setQCategory('WORLD_FAMILY_BAR');
    setQDifficulty(3);
    setQCorrect(0);
    setQTranslations(structuredClone(EMPTY_Q_TRANSLATIONS));
    setQError(null);
  };

  const openEditQuestion = (q: QuizQuestion) => {
    setEditingQ(q);
    setQLangTab(lang);
    setQCategory(q.category);
    setQDifficulty(q.difficulty);
    setQCorrect(q.correctIndex);
    setQTranslations(structuredClone(q.translations));
    setQError(null);
  };

  const saveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setQError(null);
    const url =
      editingQ === 'NEW' ? '/api/questions' : `/api/questions/${(editingQ as QuizQuestion).id}`;
    const method = editingQ === 'NEW' ? 'POST' : 'PUT';
    const res = await fetch(url, {
      method,
      headers: authHeaders,
      body: JSON.stringify({
        category: qCategory,
        difficulty: qDifficulty,
        correctIndex: qCorrect,
        translations: qTranslations,
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setQError(data.error ?? 'Error saving question.');
      return;
    }
    setEditingQ(null);
    await onRefresh();
  };

  const deleteQuestion = async (id: string) => {
    await fetch(`/api/questions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await onRefresh();
  };

  const openNewSong = () => {
    setEditingSong('NEW');
    setSUrl('');
    setSTitle('');
    setSArtist('');
    setSYear(2000);
    setSGenre('Bar Classic');
    setSStart(20);
    setSClip(35);
    setSHint({ de: '', en: '', es: '' });
    setSError(null);
  };

  const openEditSong = (s: YouTubeSong) => {
    setEditingSong(s);
    setSUrl(s.youtubeId);
    setSTitle(s.title);
    setSArtist(s.artist);
    setSYear(s.year);
    setSGenre(s.genre);
    setSStart(s.startSeconds);
    setSClip(s.clipSeconds);
    setSHint({ ...s.hint });
    setSError(null);
  };

  const saveSong = async (e: React.FormEvent) => {
    e.preventDefault();
    const ytId = parseYouTubeId(sUrl);
    if (!ytId) {
      setSError('Invalid YouTube URL or 11-character ID.');
      return;
    }
    if (!sTitle.trim() || !sArtist.trim()) {
      setSError('Title and Artist are required.');
      return;
    }
    setSError(null);
    const url = editingSong === 'NEW' ? '/api/songs' : `/api/songs/${(editingSong as YouTubeSong).id}`;
    const method = editingSong === 'NEW' ? 'POST' : 'PUT';
    const res = await fetch(url, {
      method,
      headers: authHeaders,
      body: JSON.stringify({
        youtubeId: ytId,
        title: sTitle.trim(),
        artist: sArtist.trim(),
        year: sYear,
        genre: sGenre.trim() || 'Pop',
        startSeconds: sStart,
        clipSeconds: sClip,
        hint: sHint,
      }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setSError(data.error ?? 'Error saving song.');
      return;
    }
    setEditingSong(null);
    await onRefresh();
  };

  const deleteSong = async (id: string) => {
    await fetch(`/api/songs/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await onRefresh();
  };

  const deleteHallEntry = async (id: string) => {
    await fetch(`/api/hall-of-fame/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    await onRefresh();
  };

  const handleExport = async () => {
    const res = await fetch('/api/data/export', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `world-family-bar-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch('/api/data/import', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(parsed),
      });
      if (!res.ok) {
        setStatusMsg({ ok: false, text: t.backupError });
      } else {
        setStatusMsg({ ok: true, text: t.backupSuccess });
        await onRefresh();
      }
    } catch {
      setStatusMsg({ ok: false, text: t.backupError });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const saveLanUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/settings/lan-url', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ lanJoinUrl: lanDraft }),
    });
    if (!res.ok) {
      setStatusMsg({ ok: false, text: 'URL must start with http:// or https://' });
      return;
    }
    setStatusMsg({ ok: true, text: t.save + ' ✓' });
    await onRefresh();
  };

  const needle = search.trim().toLowerCase();
  const filteredQuestions = questions.filter((q) => {
    if (catFilter !== 'ALL' && q.category !== catFilter) return false;
    if (!needle) return true;
    return (
      q.translations.de.prompt.toLowerCase().includes(needle) ||
      q.translations.en.prompt.toLowerCase().includes(needle) ||
      q.translations.es.prompt.toLowerCase().includes(needle)
    );
  });

  const filteredSongs = songs.filter((s) => {
    if (!needle) return true;
    return (
      s.title.toLowerCase().includes(needle) ||
      s.artist.toLowerCase().includes(needle) ||
      s.genre.toLowerCase().includes(needle)
    );
  });

  return (
    <div className="space-y-5">
      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl border border-warm bg-[#0F1E33] p-1">
          <button
            type="button"
            onClick={() => setTab('questions')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              tab === 'questions' ? 'bg-[#F5A524] text-[#07111F]' : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
            }`}
          >
            Quiz ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('songs')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              tab === 'songs' ? 'bg-[#F5A524] text-[#07111F]' : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
            }`}
          >
            YouTube Songs ({songs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('backup')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold ${
              tab === 'backup' ? 'bg-[#F5A524] text-[#07111F]' : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
            }`}
          >
            Backup &amp; LAN
          </button>
        </div>

        {tab !== 'backup' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9FB1C8]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="min-h-[40px] rounded-lg border border-warm bg-[#0F1E33] pl-9 pr-3 text-xs text-[#F7F3EB]"
              />
            </div>
            {tab === 'questions' && (
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as 'ALL' | QuestionCategory)}
                className="min-h-[40px] rounded-lg border border-warm bg-[#0F1E33] px-3 text-xs text-[#F7F3EB]"
              >
                <option value="ALL">{t.allCategories}</option>
                <option value="WORLD_FAMILY_BAR">{t.categories.WORLD_FAMILY_BAR}</option>
                <option value="FISTERRA">{t.categories.FISTERRA}</option>
                <option value="CAMINOS">{t.categories.CAMINOS}</option>
              </select>
            )}
            <button
              type="button"
              onClick={tab === 'questions' ? openNewQuestion : openNewSong}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#F5A524] px-4 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
            >
              <Plus className="h-4 w-4" />
              <span>{tab === 'questions' ? t.addQuestion : t.addSong}</span>
            </button>
          </div>
        )}
      </div>

      {statusMsg && (
        <p
          role="status"
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            statusMsg.ok
              ? 'border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E]'
              : 'border-[#E85D3F]/40 bg-[#E85D3F]/10 text-[#E85D3F]'
          }`}
        >
          {statusMsg.text}
        </p>
      )}

      {/* QUESTIONS LIST */}
      {tab === 'questions' && (
        <div className="overflow-hidden rounded-2xl border border-warm bg-[#0F1E33]">
          <ul className="divide-y divide-[rgba(248,213,148,0.12)]">
            {filteredQuestions.map((q) => (
              <li
                key={q.id}
                className="flex flex-wrap items-start justify-between gap-4 px-5 py-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#F5A524] tabular-nums">
                    {t.categories[q.category]} · Lvl {q.difficulty}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[#F7F3EB]">
                    {q.translations[lang].prompt}
                  </p>
                  <p className="mt-1 text-xs text-[#9FB1C8]">
                    ✓ {q.translations[lang].options[q.correctIndex]}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEditQuestion(q)}
                    aria-label={`${t.editItem} ${q.translations[lang].prompt}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-warm bg-[#162A45] text-[#F7F3EB] hover:border-[#F5A524]"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteQuestion(q.id)}
                    aria-label={`${t.delete} ${q.translations[lang].prompt}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-warm bg-[#162A45] text-[#E85D3F] hover:border-[#E85D3F]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* SONGS LIST + YOUTUBE DATA API V3 STUDIO */}
      {tab === 'songs' && (
        <div className="space-y-4">
          <YouTubeApiPanel
            token={token}
            lang={lang}
            variant="full"
            existingYoutubeIds={existingYoutubeIds}
            onSongAdded={(song) => {
              setStatusMsg({ ok: true, text: `+ ${song.title} — ${song.artist}` });
            }}
            onCatalogRefresh={onRefresh}
            onCatalogVerified={handleCatalogVerified}
            replaceTarget={replaceTargetSong}
            onCancelReplace={() => setReplaceTargetSong(null)}
            onSongReplaced={(updated) => {
              setEmbedStatusMap((prev) => ({ ...prev, [updated.id]: 'OK' }));
              setReplaceTargetSong(null);
            }}
          />

          <div className="overflow-hidden rounded-2xl border border-warm bg-[#0F1E33]">
            <ul className="divide-y divide-[rgba(248,213,148,0.12)]">
              {filteredSongs.map((s) => {
                const checkStatus = embedStatusMap[s.id];
                return (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {s.thumbnailUrl && (
                        <img
                          src={s.thumbnailUrl}
                          alt=""
                          loading="lazy"
                          className="hidden sm:block h-10 w-16 rounded-md object-cover border border-warm shrink-0 bg-[#07111F]"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#F7F3EB] truncate">
                            {s.title} — <span className="text-[#9FB1C8]">{s.artist}</span>
                          </p>
                          {checkStatus === 'OK' && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#22C55E]/40 bg-[#22C55E]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#22C55E]">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                              OK
                            </span>
                          )}
                          {checkStatus && checkStatus !== 'OK' && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#E85D3F]/50 bg-[#E85D3F]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#E85D3F]">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {checkStatus === 'NOT_EMBEDDABLE'
                                ? lang === 'es'
                                  ? 'Bloqueado'
                                  : lang === 'en'
                                    ? 'Blocked'
                                    : 'Gesperrt'
                                : lang === 'es'
                                  ? 'No disp.'
                                  : lang === 'en'
                                    ? 'Missing'
                                    : 'Fehlt'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#9FB1C8] font-mono tabular-nums">
                          ID: {s.youtubeId} · {s.year} · {s.genre} · {t.startSecLabel}: {s.startSeconds}s
                          {s.durationSeconds ? ` · ${formatDurationSeconds(s.durationSeconds)}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setReplaceTargetSong(s)}
                        aria-label={`YouTube API ${s.title}`}
                        title={
                          lang === 'es'
                            ? 'Buscar reemplazo en YouTube API'
                            : lang === 'en'
                              ? 'Find replacement via YouTube API'
                              : 'Ersatz über YouTube API suchen'
                        }
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                          checkStatus && checkStatus !== 'OK'
                            ? 'border-[#F5A524] bg-[#F5A524]/20 text-[#F5A524]'
                            : 'border-warm bg-[#162A45] text-[#2EC4B6] hover:border-[#2EC4B6]'
                        }`}
                      >
                        <RefreshCw className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditSong(s)}
                        aria-label={`${t.editItem} ${s.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-warm bg-[#162A45] text-[#F7F3EB] hover:border-[#F5A524]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteSong(s.id)}
                        aria-label={`${t.delete} ${s.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-warm bg-[#162A45] text-[#E85D3F] hover:border-[#E85D3F]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* BACKUP & LAN SETTINGS */}
      {tab === 'backup' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-warm bg-[#0F1E33] p-6">
            <h3 className="font-display text-lg font-semibold text-[#F7F3EB]">
              JSON Export &amp; Import
            </h3>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F5A524] px-4 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
              >
                <Download className="h-4 w-4" />
                <span>{t.exportJson}</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-warm-strong bg-[#162A45] px-4 text-xs font-semibold text-[#F7F3EB] hover:border-[#2EC4B6]"
              >
                <Upload className="h-4 w-4 text-[#2EC4B6]" />
                <span>{t.importJson}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={(e) => void handleImportFile(e)}
                className="hidden"
              />
            </div>

            <form onSubmit={(e) => void saveLanUrl(e)} className="border-t border-warm pt-4 space-y-2.5">
              <label htmlFor="admin-lan-url" className="block text-xs font-semibold text-[#F7F3EB]">
                {t.lanUrlLabel}
              </label>
              <input
                id="admin-lan-url"
                type="text"
                value={lanDraft}
                onChange={(e) => setLanDraft(e.target.value)}
                placeholder="http://192.168.1.50:3000"
                className="w-full min-h-[44px] rounded-xl border border-warm bg-[#162A45] px-3.5 text-sm text-[#F7F3EB]"
              />
              <p className="text-xs text-[#9FB1C8]">{t.lanUrlHint}</p>
              <button
                type="submit"
                className="min-h-[40px] rounded-lg border border-warm-strong bg-[#162A45] px-4 text-xs font-semibold text-[#F7F3EB] hover:border-[#F5A524]"
              >
                {t.save}
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-warm bg-[#0F1E33] p-6">
            <h3 className="font-display text-lg font-semibold text-[#F7F3EB]">{t.hallOfFame}</h3>
            <ul className="mt-4 divide-y divide-[rgba(248,213,148,0.12)] max-h-[320px] overflow-y-auto">
              {hallOfFame.map((h) => (
                <li key={h.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#F7F3EB] truncate">{h.winnerName}</p>
                    <p className="text-[#9FB1C8] font-mono tabular-nums">
                      {h.points.toLocaleString('de-DE')} · {h.categoryHighlight}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteHallEntry(h.id)}
                    aria-label={`${t.delete} ${h.winnerName}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-[#E85D3F] hover:bg-[#162A45]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* QUESTION EDITOR MODAL */}
      {editingQ && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void saveQuestion(e)}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-warm-strong bg-[#0F1E33] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F7F3EB]">
                {editingQ === 'NEW' ? t.addQuestion : t.editItem}
              </h3>
              <button
                type="button"
                onClick={() => setEditingQ(null)}
                aria-label={t.close}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9FB1C8] hover:bg-[#162A45]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={qCategory}
                onChange={(e) => setQCategory(e.target.value as QuestionCategory)}
                className="min-h-[42px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              >
                <option value="WORLD_FAMILY_BAR">{t.categories.WORLD_FAMILY_BAR}</option>
                <option value="FISTERRA">{t.categories.FISTERRA}</option>
                <option value="CAMINOS">{t.categories.CAMINOS}</option>
              </select>
              <label className="flex items-center gap-2 text-xs text-[#9FB1C8]">
                <span>Lvl (1–15)</span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={qDifficulty}
                  onChange={(e) => setQDifficulty(Number(e.target.value))}
                  className="w-full min-h-[42px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-[#9FB1C8]">
                <span>✓</span>
                <select
                  value={qCorrect}
                  onChange={(e) => setQCorrect(Number(e.target.value) as 0 | 1 | 2 | 3)}
                  className="w-full min-h-[42px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
                >
                  <option value={0}>A</option>
                  <option value={1}>B</option>
                  <option value={2}>C</option>
                  <option value={3}>D</option>
                </select>
              </label>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-warm bg-[#07111F] p-1 w-fit">
              {(['de', 'en', 'es'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setQLangTab(code)}
                  className={`rounded px-3 py-1 text-xs font-semibold ${
                    qLangTab === code ? 'bg-[#F5A524] text-[#07111F]' : 'text-[#9FB1C8]'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={qTranslations[qLangTab].prompt}
              onChange={(e) =>
                setQTranslations((prev) => ({
                  ...prev,
                  [qLangTab]: { ...prev[qLangTab], prompt: e.target.value },
                }))
              }
              placeholder={`Prompt (${qLangTab.toUpperCase()})`}
              className="w-full rounded-xl border border-warm bg-[#162A45] p-3 text-sm text-[#F7F3EB]"
            />

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
                <input
                  key={letter}
                  type="text"
                  value={qTranslations[qLangTab].options[idx]}
                  onChange={(e) =>
                    setQTranslations((prev) => {
                      const nextOpts = [...prev[qLangTab].options] as [
                        string,
                        string,
                        string,
                        string,
                      ];
                      nextOpts[idx] = e.target.value;
                      return {
                        ...prev,
                        [qLangTab]: { ...prev[qLangTab], options: nextOpts },
                      };
                    })
                  }
                  placeholder={`${letter} (${qLangTab.toUpperCase()})`}
                  className="min-h-[42px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
                />
              ))}
            </div>

            <input
              type="text"
              value={qTranslations[qLangTab].fact}
              onChange={(e) =>
                setQTranslations((prev) => ({
                  ...prev,
                  [qLangTab]: { ...prev[qLangTab], fact: e.target.value },
                }))
              }
              placeholder={`Bar Fact / Explanation (${qLangTab.toUpperCase()})`}
              className="w-full min-h-[42px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
            />

            {qError && (
              <p role="alert" className="text-xs font-medium text-[#E85D3F]">
                {qError}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingQ(null)}
                className="min-h-[42px] rounded-lg border border-warm px-4 text-xs font-semibold text-[#9FB1C8]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#F5A524] px-5 text-xs font-bold text-[#07111F]"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SONG EDITOR MODAL */}
      {editingSong && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07111F]/85 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void saveSong(e)}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-warm-strong bg-[#0F1E33] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F7F3EB]">
                {editingSong === 'NEW' ? t.addSong : t.editItem}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSong(null)}
                aria-label={t.close}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9FB1C8] hover:bg-[#162A45]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <input
              type="text"
              value={sUrl}
              onChange={(e) => {
                setSUrl(e.target.value);
                const parsedT = parseYouTubeStartSeconds(e.target.value);
                if (parsedT !== null) setSStart(parsedT);
              }}
              placeholder={t.pasteYoutubeUrl}
              className="w-full min-h-[44px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={sTitle}
                onChange={(e) => setSTitle(e.target.value)}
                placeholder="Song Title"
                className="min-h-[42px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              />
              <input
                type="text"
                value={sArtist}
                onChange={(e) => setSArtist(e.target.value)}
                placeholder="Artist"
                className="min-h-[42px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <input
                type="number"
                value={sYear}
                onChange={(e) => setSYear(Number(e.target.value))}
                placeholder="Year"
                className="min-h-[40px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              />
              <input
                type="text"
                value={sGenre}
                onChange={(e) => setSGenre(e.target.value)}
                placeholder="Genre"
                className="min-h-[40px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              />
              <input
                type="number"
                min={0}
                value={sStart}
                onChange={(e) => setSStart(Number(e.target.value))}
                placeholder="Start s"
                className="min-h-[40px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              />
              <input
                type="number"
                min={5}
                value={sClip}
                onChange={(e) => setSClip(Number(e.target.value))}
                placeholder="Clip s"
                className="min-h-[40px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              />
            </div>

            {(['de', 'en', 'es'] as Lang[]).map((code) => (
              <input
                key={code}
                type="text"
                value={sHint[code]}
                onChange={(e) => setSHint((prev) => ({ ...prev, [code]: e.target.value }))}
                placeholder={`Hint (${code.toUpperCase()})`}
                className="w-full min-h-[40px] rounded-lg border border-warm bg-[#162A45] px-3 text-xs text-[#F7F3EB]"
              />
            ))}

            {sError && (
              <p role="alert" className="text-xs font-medium text-[#E85D3F]">
                {sError}
              </p>
            )}

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingSong(null)}
                className="min-h-[42px] rounded-lg border border-warm px-4 text-xs font-semibold text-[#9FB1C8]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-lg bg-[#F5A524] px-5 text-xs font-bold text-[#07111F]"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
