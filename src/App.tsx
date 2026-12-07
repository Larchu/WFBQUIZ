import { useCallback, useEffect, useState } from 'react';
import { OfflineIndicator } from './components/PWAInstallButton';
import { detectBrowserLang, UI_STRINGS } from './shared/i18n';
import type { Lang } from './shared/types';
import { AdminView } from './views/AdminView';
import { BeamerView } from './views/BeamerView';
import { GuideView } from './views/GuideView';
import { HomeView } from './views/HomeView';
import { PlayView } from './views/PlayView';

type AppRoute = '/' | '/play' | '/beamer' | '/admin' | '/guide';

function normalizeRoute(pathname: string, search = '', hash = ''): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/play') return '/play';
  if (clean === '/beamer') return '/beamer';
  if (clean === '/admin') return '/admin';
  if (clean === '/guide') return '/guide';
  if (clean === '/') {
    const viewParam = new URLSearchParams(search).get('view')?.toLowerCase();
    if (viewParam === 'play') return '/play';
    if (viewParam === 'beamer') return '/beamer';
    if (viewParam === 'admin') return '/admin';
    if (viewParam === 'guide') return '/guide';
    const hashClean = hash.replace(/^#/, '').split('?')[0].replace(/\/+$/, '');
    if (hashClean === '/play' || hashClean === 'play') return '/play';
    if (hashClean === '/beamer' || hashClean === 'beamer') return '/beamer';
    if (hashClean === '/admin' || hashClean === 'admin') return '/admin';
    if (hashClean === '/guide' || hashClean === 'guide') return '/guide';
  }
  return '/';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined'
      ? normalizeRoute(window.location.pathname, window.location.search, window.location.hash)
      : '/'
  );
  const [lang, setLangState] = useState<Lang>(() => detectBrowserLang());

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem('wfb_lang', next);
      document.documentElement.lang = next;
    } catch {
      // ignore storage failure
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const onPopState = () => setRoute(normalizeRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const next = normalizeRoute(path.split('?')[0]);
    if (window.location.pathname + window.location.search !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const t = UI_STRINGS[lang];

  return (
    <>
      {route === '/play' && (
        <PlayView lang={lang} setLang={setLang} t={t} navigate={navigate} />
      )}
      {route === '/beamer' && <BeamerView lang={lang} navigate={navigate} />}
      {route === '/admin' && (
        <AdminView lang={lang} setLang={setLang} t={t} navigate={navigate} />
      )}
      {route === '/guide' && <GuideView lang={lang} navigate={navigate} />}
      {route === '/' && (
        <HomeView lang={lang} setLang={setLang} t={t} navigate={navigate} />
      )}
      <OfflineIndicator t={t} />
    </>
  );
}
