import { useState } from 'react';
import { ArrowRight, Monitor, SlidersHorizontal, Smartphone, Trophy } from 'lucide-react';
import { useShowSocket } from '../client/useShowSocket';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { formatScore } from '../shared/gameLogic';
import type { UIStrings } from '../shared/i18n';
import type { Lang } from '../shared/types';
import { LOGO_ASSET_PATH, WIFI_PASSWORD, WIFI_SSID } from '../shared/types';

interface HomeViewProps {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: UIStrings;
  navigate: (path: string) => void;
}

export function HomeView({ lang, setLang, t, navigate }: HomeViewProps) {
  const { state } = useShowSocket({ role: 'home' });
  const [boardTab, setBoardTab] = useState<'allTime' | 'tonight'>('allTime');

  const tonightTeams = [...(state?.teams ?? [])].sort((a, b) => b.score - a.score);
  const hallEntries = state?.hallOfFame ?? [];
  const totalQuestions = state?.counts.questions ?? 18;
  const totalSongs = state?.counts.songs ?? 12;

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F7F3EB] flex flex-col">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-warm bg-[#07111F]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-5 py-2.5 sm:px-8">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navigate('/');
            }}
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#F7F3EB] whitespace-nowrap shrink-0"
          >
            <img
              src={LOGO_ASSET_PATH}
              alt=""
              width={32}
              height={32}
              className="h-8 w-8 rounded-full object-cover border border-warm-strong"
            />
            <span>{t.brand}</span>
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9FB1C8]"
          >
            <a
              href="/play"
              onClick={(e) => {
                e.preventDefault();
                navigate('/play');
              }}
              className="hover:text-[#F7F3EB] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navPlay}
            </a>
            <a
              href="/beamer"
              onClick={(e) => {
                e.preventDefault();
                navigate('/beamer');
              }}
              className="hover:text-[#F7F3EB] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navBeamer}
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                navigate('/admin');
              }}
              className="hover:text-[#F7F3EB] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navAdmin}
            </a>
            <a
              href="/guide"
              onClick={(e) => {
                e.preventDefault();
                navigate('/guide');
              }}
              className="hover:text-[#F7F3EB] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navGuide}
            </a>
            <a
              href="#hall-of-fame"
              className="hover:text-[#F7F3EB] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navHall}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <PWAInstallButton t={t} variant="primary" />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section — Balanced 2-Column Fisterra Sunset Showcase */}
        <section className="relative overflow-hidden border-b border-warm">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 70% 55% at 75% 45%, rgba(245, 165, 36, 0.14) 0%, rgba(232, 93, 63, 0.06) 40%, rgba(7, 17, 31, 0) 75%)',
            }}
          />
          <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-5 py-7 sm:px-8 lg:grid-cols-12 lg:py-9">
            <div className="flex flex-col justify-center lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-medium text-[#F5A524]">{t.locationLine}</p>
                <LanguageSwitch lang={lang} onChange={setLang} size="sm" />
              </div>

              <h1 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,3rem)] font-bold leading-[1.08] tracking-tight text-[#F7F3EB] max-w-2xl">
                {t.heroTitle}
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#9FB1C8]">
                {t.heroSubtitle}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('/play')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F5A524] px-5 py-2.5 text-sm font-bold text-[#07111F] hover:bg-[#FFB63D] transition-colors min-h-[44px] whitespace-nowrap shrink-0"
                >
                  <Smartphone className="h-4 w-4" aria-hidden="true" />
                  <span>{t.rolePlayCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/beamer')}
                  className="inline-flex items-center gap-2 rounded-xl border border-warm-strong bg-[#0F1E33] px-4 py-2.5 text-sm font-semibold text-[#F7F3EB] hover:bg-[#162A45] transition-colors min-h-[44px] whitespace-nowrap shrink-0"
                >
                  <Monitor className="h-4 w-4 text-[#2EC4B6]" aria-hidden="true" />
                  <span>{t.roleBeamerCta}</span>
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9FB1C8] tabular-nums">
                <span>
                  Wi-Fi: <strong className="font-mono text-[#F7F3EB]">{WIFI_SSID}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.wifiPassword}:{' '}
                  <strong className="font-mono text-[#F7F3EB]">{WIFI_PASSWORD}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>{totalQuestions} Quiz</span>
                <span aria-hidden="true">·</span>
                <span>{totalSongs} YouTube</span>
              </div>
            </div>

            <div className="flex items-center justify-center lg:col-span-4">
              <div className="relative w-full max-w-[240px] lg:max-w-[270px] aspect-square overflow-hidden rounded-2xl border border-warm-strong bg-[#060C16] p-2">
                <img
                  src={LOGO_ASSET_PATH}
                  alt="World Family Bar Fisterra rainbow mosaic disco ball emblem"
                  className="h-full w-full rounded-xl object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-2 bottom-2 h-16 rounded-b-xl bg-gradient-to-t from-[#07111F]/90 via-[#07111F]/35 to-transparent"
                />
                <p className="absolute inset-x-4 bottom-3 text-center text-[11px] font-medium text-[#F7F3EB]/90">
                  Español <span aria-hidden="true">·</span> English{' '}
                  <span aria-hidden="true">·</span> Deutsch
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Three Synchronized Roles */}
        <section className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <article className="flex flex-col justify-between rounded-2xl border border-warm bg-[#0F1E33] p-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <Smartphone className="h-5 w-5 text-[#F5A524] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-[#F7F3EB]">
                    {t.rolePlayTitle}
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9FB1C8]">{t.rolePlayDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/play')}
                className="mt-4 inline-flex w-full items-center justify-between rounded-xl border border-warm-strong bg-[#162A45] px-3.5 py-2 text-xs font-semibold text-[#F7F3EB] hover:border-[#F5A524] transition-colors min-h-[40px]"
              >
                <span>{t.rolePlayCta}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#F5A524]" aria-hidden="true" />
              </button>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-warm bg-[#0F1E33] p-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <Monitor className="h-5 w-5 text-[#2EC4B6] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-[#F7F3EB]">
                    {t.roleBeamerTitle}
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9FB1C8]">{t.roleBeamerDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/beamer')}
                className="mt-4 inline-flex w-full items-center justify-between rounded-xl border border-warm-strong bg-[#162A45] px-3.5 py-2 text-xs font-semibold text-[#F7F3EB] hover:border-[#2EC4B6] transition-colors min-h-[40px]"
              >
                <span>{t.roleBeamerCta}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#2EC4B6]" aria-hidden="true" />
              </button>
            </article>

            <article className="flex flex-col justify-between rounded-2xl border border-warm bg-[#0F1E33] p-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="h-5 w-5 text-[#E85D3F] shrink-0" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-[#F7F3EB]">
                    {t.roleAdminTitle}
                  </h2>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#9FB1C8]">{t.roleAdminDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="mt-4 inline-flex w-full items-center justify-between rounded-xl border border-warm-strong bg-[#162A45] px-3.5 py-2 text-xs font-semibold text-[#F7F3EB] hover:border-[#E85D3F] transition-colors min-h-[40px]"
              >
                <span>{t.roleAdminCta}</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#E85D3F]" aria-hidden="true" />
              </button>
            </article>
          </div>
        </section>

        {/* Show Modes — Compact Horizontal Strip */}
        <section className="border-y border-warm bg-[#0A1627]">
          <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
            <h2 className="font-display text-lg font-bold text-[#F7F3EB] sm:text-xl">
              {t.modesHeading}
            </h2>
            <div className="mt-4 grid grid-cols-1 divide-y divide-[rgba(248,213,148,0.14)] md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="py-3 md:py-1 md:pr-6">
                <p className="font-mono text-[11px] font-semibold text-[#E85D3F]">01. {t.modeSong}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#9FB1C8]">{t.modeSongDesc}</p>
              </div>
              <div className="py-3 md:px-6 md:py-1">
                <p className="font-mono text-[11px] font-semibold text-[#F5A524]">
                  02. {t.modeMillionaire}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#9FB1C8]">
                  {t.modeMillionaireDesc}
                </p>
              </div>
              <div className="py-3 md:py-1 md:pl-6">
                <p className="font-mono text-[11px] font-semibold text-[#2EC4B6]">03. {t.modeSolo}</p>
                <p className="mt-1 text-xs leading-relaxed text-[#9FB1C8]">{t.modeSoloDesc}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Live Leaderboard & Hall of Fame */}
        <section id="hall-of-fame" className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Trophy className="h-5 w-5 text-[#F5A524]" aria-hidden="true" />
              <h2 className="font-display text-2xl font-bold text-[#F7F3EB]">{t.hallOfFame}</h2>
            </div>

            <div className="inline-flex items-center rounded-lg border border-warm bg-[#0F1E33] p-1">
              <button
                type="button"
                onClick={() => setBoardTab('allTime')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  boardTab === 'allTime'
                    ? 'bg-[#F5A524] text-[#07111F]'
                    : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                }`}
              >
                {t.allTime}
              </button>
              <button
                type="button"
                onClick={() => setBoardTab('tonight')}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  boardTab === 'tonight'
                    ? 'bg-[#F5A524] text-[#07111F]'
                    : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                }`}
              >
                {t.tonight}
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border border-warm bg-[#0F1E33]">
            {boardTab === 'allTime' ? (
              hallEntries.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#9FB1C8]">{t.noScoresYet}</p>
              ) : (
                <ul className="divide-y divide-[rgba(248,213,148,0.12)]">
                  {hallEntries.slice(0, 6).map((entry, idx) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-mono text-xs font-bold tabular-nums w-5 ${
                            idx === 0
                              ? 'text-[#F5A524]'
                              : idx === 1
                                ? 'text-[#F7F3EB]'
                                : idx === 2
                                  ? 'text-[#E85D3F]'
                                  : 'text-[#9FB1C8]'
                          }`}
                        >
                          {idx + 1}.
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#F7F3EB] truncate">
                            {entry.winnerName}
                          </p>
                          <p className="text-[11px] text-[#9FB1C8]">
                            {entry.mode === 'TEAM' ? 'Team' : 'Solo'}{' '}
                            <span aria-hidden="true">·</span> {entry.categoryHighlight}{' '}
                            <span aria-hidden="true">·</span> {entry.playersCount} {t.players}{' '}
                            <span aria-hidden="true">·</span>{' '}
                            {new Date(entry.date).toLocaleDateString(lang)}
                          </p>
                        </div>
                      </div>
                      <p className="font-mono text-sm font-bold text-[#F5A524] tabular-nums shrink-0">
                        {formatScore(entry.points)} {t.points}
                      </p>
                    </li>
                  ))}
                </ul>
              )
            ) : (
              <ul className="divide-y divide-[rgba(248,213,148,0.12)]">
                {tonightTeams.map((team, idx) => (
                  <li
                    key={team.id}
                    className="flex items-center justify-between gap-3 px-4 py-2.5"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#9FB1C8] tabular-nums w-5">
                        {idx + 1}.
                      </span>
                      <span
                        className="h-3 w-3 rounded-sm shrink-0"
                        style={{ backgroundColor: team.color }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-[#F7F3EB] truncate">
                        {team.name}
                      </span>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#F7F3EB] tabular-nums shrink-0">
                      {formatScore(team.score)} {t.points}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t border-warm py-4 text-center text-[11px] text-[#9FB1C8]">
        World Family Bar <span aria-hidden="true">·</span> Avenida da Coruña 63, 15155 Fisterra{' '}
        <span aria-hidden="true">·</span> El Regreso <span aria-hidden="true">·</span>{' '}
        <a
          href="/guide"
          onClick={(e) => {
            e.preventDefault();
            navigate('/guide');
          }}
          className="text-[#F5A524] hover:underline"
        >
          {t.navGuide} (DE / ES)
        </a>
      </footer>
    </div>
  );
}
