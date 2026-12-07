import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  Flame,
  Hand,
  HelpCircle,
  Keyboard,
  Lock,
  Monitor,
  Music,
  Play,
  Printer,
  QrCode,
  Radio,
  RotateCcw,
  Share,
  Shell,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Timer,
  Trophy,
  Users,
  Volume2,
  Wifi,
  Wine,
  XCircle,
} from 'lucide-react';
import type { Lang } from '../shared/types';
import { LOGO_ASSET_PATH, WIFI_PASSWORD, WIFI_SSID } from '../shared/types';

interface GuideViewProps {
  lang: Lang;
  navigate: (path: string) => void;
}

type GuideLangMode = 'de' | 'es' | 'both';
type RoleFilter = 'all' | 'guest' | 'dj' | 'beamer' | 'help';

interface BiText {
  de: string;
  es: string;
}

function Bi({
  text,
  mode,
  className = '',
  esClassName = 'text-[#9FB1C8]',
  inline = false,
}: {
  text: BiText;
  mode: GuideLangMode;
  className?: string;
  esClassName?: string;
  inline?: boolean;
}) {
  if (mode === 'de') return <span className={className}>{text.de}</span>;
  if (mode === 'es') return <span className={className}>{text.es}</span>;
  if (inline) {
    return (
      <span className={className}>
        {text.de} <span className="opacity-45">/</span>{' '}
        <span className={esClassName}>{text.es}</span>
      </span>
    );
  }
  return (
    <span className={`block space-y-0.5 ${className}`}>
      <span className="block">{text.de}</span>
      <span className={`block text-[0.9em] font-normal ${esClassName}`}>{text.es}</span>
    </span>
  );
}

const CHECKLIST_ITEMS: Array<{ id: string; text: BiText }> = [
  {
    id: 'wifi',
    text: {
      de: 'Bar-WLAN „WORLD FAMILY BAR“ aktiv und erreichbar',
      es: 'Wi-Fi del bar «WORLD FAMILY BAR» activo y con señal',
    },
  },
  {
    id: 'beamer',
    text: {
      de: 'Beamer auf /beamer im Vollbild öffnen & „Audio & 3D-Beamer aktivieren“ klicken',
      es: 'Abrir /beamer en pantalla completa y pulsar «Activar audio y proyector 3D»',
    },
  },
  {
    id: 'audio',
    text: {
      de: 'Anlage / Boxen mit Beamer-Laptop verbinden und Test-Sound (Fanfare) prüfen',
      es: 'Conectar altavoces al portátil del proyector y probar un sonido (Fanfare)',
    },
  },
  {
    id: 'admin',
    text: {
      de: 'DJ-Pult auf /admin öffnen, PIN eingeben (beim Erststart einmalig festlegen)',
      es: 'Abrir cabina en /admin e introducir PIN (en el primer inicio, crearlo una vez)',
    },
  },
  {
    id: 'qr',
    text: {
      de: 'Im Lobby-Modus prüfen, ob beide QR-Codes auf der Leinwand gut lesbar sind',
      es: 'En modo Sala, comprobar que ambos códigos QR se escanean bien en pantalla',
    },
  },
];

const TROUBLESHOOTING: Array<{ problem: BiText; cause: BiText; fix: BiText }> = [
  {
    problem: {
      de: 'Kein Ton auf dem Beamer',
      es: 'No hay sonido en el proyector',
    },
    cause: {
      de: 'Browser blockiert Autoplay bis zum ersten Klick oder Ton ist stumm (M)',
      es: 'El navegador bloquea el audio automático o está silenciado (M)',
    },
    fix: {
      de: 'Auf dem Beamer den Start-Button klicken, „M“ prüfen und YouTube-Lautstärke im Admin-Deck hochziehen.',
      es: 'Pulsar el botón inicial en /beamer, revisar la tecla «M» y subir el volumen en la cabina DJ.',
    },
  },
  {
    problem: {
      de: 'YouTube-Video gesperrt (Fehler 101 / 150)',
      es: 'Vídeo de YouTube bloqueado (error 101 / 150)',
    },
    cause: {
      de: 'Musiklabel verbietet das Einbetten dieses Videos auf externen Seiten',
      es: 'El sello discográfico restringe insertar este vídeo fuera de YouTube',
    },
    fix: {
      de: 'Im Admin-Deck erscheint automatisch eine Warnung: „In YouTube öffnen“ oder den integrierten „Show-Riff“ starten.',
      es: 'En la cabina aparece un aviso automático: pulsa «Abrir en YouTube» o reproduce el «Riff» integrado.',
    },
  },
  {
    problem: {
      de: 'Gast ist im falschen Team / Warteschlange',
      es: 'Un cliente está en el equipo equivocado / lista de espera',
    },
    cause: {
      de: 'Falsch getippt oder Team-Kader war gesperrt',
      es: 'Selección errónea o equipos bloqueados',
    },
    fix: {
      de: 'Rechts im Admin-Pult („Teams & Gäste“) per Dropdown direkt in das richtige Team verschieben.',
      es: 'A la derecha en la cabina («Equipos e invitados»), mover al jugador con el desplegable.',
    },
  },
  {
    problem: {
      de: 'QR-Code zeigt „localhost“ statt Netzwerk-IP',
      es: 'El QR muestra «localhost» en lugar de la IP local',
    },
    cause: {
      de: 'App läuft lokal auf dem Laptop ohne hinterlegte LAN-URL',
      es: 'La app corre en local sin URL LAN configurada',
    },
    fix: {
      de: 'Unter /admin → „Fragen & Songs“ → Backup/LAN die lokale URL eintragen (z. B. http://192.168.1.50:3000).',
      es: 'En /admin → «Preguntas y canciones» → Backup/LAN, guardar la IP local (ej. http://192.168.1.50:3000).',
    },
  },
  {
    problem: {
      de: 'Gast verliert kurz die Verbindung',
      es: 'Un móvil pierde la conexión un momento',
    },
    cause: {
      de: 'Display gesperrt oder kurzer WLAN-Wechsel',
      es: 'Pantalla bloqueada o cambio breve de Wi-Fi',
    },
    fix: {
      de: 'Controller verbindet automatisch neu und stellt Name, Team und Punkte sofort wieder her.',
      es: 'El mando se reconecta solo y recupera nombre, equipo y puntos al instante.',
    },
  },
];

export function GuideView({ lang, navigate }: GuideViewProps) {
  const [mode, setMode] = useState<GuideLangMode>(() => (lang === 'es' ? 'es' : 'both'));
  const [filter, setFilter] = useState<RoleFilter>('all');
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const toggleCheck = (id: string) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const showSection = (group: Exclude<RoleFilter, 'all'>) =>
    filter === 'all' || filter === group;

  const doneCount = CHECKLIST_ITEMS.filter((i) => checked[i.id]).length;

  return (
    <div className="min-h-screen bg-[#07111F] text-[#F7F3EB] flex flex-col">
      {/* Compact Sticky 3-Zone Top Bar (hidden when printing) */}
      <header className="sticky top-0 z-30 border-b border-warm bg-[#07111F]/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex min-h-[38px] items-center gap-2 font-display text-sm sm:text-base font-bold text-[#F7F3EB] hover:text-[#F5A524] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <img
              src={LOGO_ASSET_PATH}
              alt=""
              className="h-7 w-7 rounded-full object-cover border border-warm-strong"
            />
            <span className="hidden sm:inline">World Family Bar</span>
          </button>

          {/* DE / ES / DE+ES Switcher */}
          <div
            role="group"
            aria-label="Anleitungssprache / Idioma de la guía"
            className="inline-flex items-center rounded-lg border border-warm bg-[#0F1E33] p-0.5 text-xs font-semibold"
          >
            {(
              [
                ['de', 'DE'],
                ['both', 'DE + ES'],
                ['es', 'ES'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setMode(val)}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  mode === val
                    ? 'bg-[#F5A524] text-[#07111F]'
                    : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-warm-strong bg-[#0F1E33] px-3 text-xs font-semibold text-[#F7F3EB] hover:border-[#F5A524] whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5 text-[#F5A524]" aria-hidden="true" />
            <span className="hidden sm:inline">
              {mode === 'es' ? 'Imprimir / PDF' : mode === 'de' ? 'Drucken / PDF' : 'PDF'}
            </span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 space-y-6">
        {/* Compact Title Banner */}
        <section className="rounded-2xl border border-warm-strong bg-[#0F1E33] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F5A524]">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>World Family Bar · Avenida da Coruña 63 · Fisterra</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F7F3EB]">
                <Bi
                  mode={mode}
                  text={{
                    de: 'Bedienungsanleitung — Live 3D Quiz & Musik-Show',
                    es: 'Guía visual de uso — Show en vivo 3D de Quiz y Música',
                  }}
                />
              </h1>
              <p className="text-xs sm:text-sm text-[#9FB1C8] leading-relaxed">
                <Bi
                  mode={mode}
                  text={{
                    de: 'Alle Abläufe für Gäste, DJ/Moderation und Beamer auf einen Blick — kompakt, bebildert und ideal zum Ausdrucken für die Theke.',
                    es: 'Todos los pasos para clientes, DJ/presentador y proyector de un vistazo — guía compacta, visual y lista para imprimir en la barra.',
                  }}
                />
              </p>
            </div>

            <div className="flex flex-wrap gap-2 print:hidden">
              <button
                type="button"
                onClick={() => navigate('/play')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#F5A524] px-3 text-xs font-bold text-[#07111F] hover:bg-[#FFB63D]"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>/play</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/beamer')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-warm-strong bg-[#162A45] px-3 text-xs font-semibold text-[#2EC4B6]"
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>/beamer</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-warm-strong bg-[#162A45] px-3 text-xs font-semibold text-[#E85D3F]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>/admin</span>
              </button>
            </div>
          </div>

          {/* Quick Role Filter Tabs */}
          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-warm pt-3.5 print:hidden">
            {(
              [
                ['all', { de: 'Alle', es: 'Todo' }],
                ['guest', { de: '1. Gäste', es: '1. Clientes' }],
                ['dj', { de: '2. DJ & Regie', es: '2. Cabina DJ' }],
                ['beamer', { de: '3. Beamer', es: '3. Proyector' }],
                ['help', { de: '4. PWA & Hilfe', es: '4. PWA y ayuda' }],
              ] as Array<[RoleFilter, BiText]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition whitespace-nowrap ${
                  filter === key
                    ? 'border-[#F5A524] bg-[#F5A524]/20 text-[#F5A524]'
                    : 'border-warm bg-[#162A45] text-[#9FB1C8] hover:text-[#F7F3EB]'
                }`}
              >
                <Bi mode={mode} text={label} inline esClassName="opacity-85" />
              </button>
            ))}
          </div>
        </section>

        {/* DIAGRAM 1: 3-DEVICE LIVE ARCHITECTURE */}
        {filter === 'all' && (
          <section className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#F7F3EB]">
                <Bi
                  mode={mode}
                  inline
                  text={{
                    de: 'So greifen die 3 Bildschirme ineinander',
                    es: 'Cómo se conectan las 3 pantallas en vivo',
                  }}
                />
              </h2>
              <span className="font-mono text-[11px] text-[#2EC4B6] hidden sm:inline">
                WebSocket · Echtzeit / Tiempo real
              </span>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-11">
              {/* Node 1: Guest Phones */}
              <div className="md:col-span-3 rounded-xl border border-[#F5A524]/50 bg-[#162A45] p-3.5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <Smartphone className="h-5 w-5 text-[#F5A524]" />
                    <span className="font-mono text-[11px] font-bold text-[#F5A524]">/play</span>
                  </div>
                  <p className="mt-2 font-display text-sm font-bold text-[#F7F3EB]">
                    <Bi mode={mode} text={{ de: 'Smartphones der Gäste', es: 'Móviles de los clientes' }} />
                  </p>
                  <p className="mt-1 text-[11px] text-[#9FB1C8]">
                    <Bi
                      mode={mode}
                      text={{
                        de: 'Buzzer, A/B/C/D, Publikumsjoker & Live-Reaktionen. Jedes Handy wählt ES, EN oder DE unabhängig!',
                        es: 'Pulsador, A/B/C/D, comodín del público y reacciones. ¡Cada móvil elige ES, EN o DE por separado!',
                      }}
                    />
                  </p>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 font-mono text-[10px]">
                  <span className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[#F5A524]">ES</span>
                  <span className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[#2EC4B6]">EN</span>
                  <span className="rounded border border-warm bg-[#0F1E33] px-1.5 py-0.5 text-[#E85D3F]">DE</span>
                </div>
              </div>

              {/* Arrow 1 */}
              <div className="md:col-span-1 flex items-center justify-center text-[#F5A524]">
                <ArrowRight className="h-5 w-5 rotate-90 md:rotate-0" aria-hidden="true" />
              </div>

              {/* Node 2: Central Server + Wi-Fi */}
              <div className="md:col-span-3 rounded-xl border border-[#2EC4B6]/60 bg-[#0A1627] p-3.5 flex flex-col justify-center text-center">
                <Wifi className="mx-auto h-6 w-6 text-[#2EC4B6]" />
                <p className="mt-1.5 font-mono text-xs font-bold text-[#F7F3EB]">{WIFI_SSID}</p>
                <p className="font-mono text-[11px] text-[#F5A524]">
                  {mode === 'es' ? 'Clave' : mode === 'de' ? 'Passwort' : 'Passwort / Clave'}:{' '}
                  {WIFI_PASSWORD}
                </p>
                <p className="mt-2 text-[10px] text-[#9FB1C8] leading-snug">
                  <Bi
                    mode={mode}
                    text={{
                      de: 'Server misst Buzzer-Zeiten (ms), startet 5-s-Steal & speichert Fragen, Songs und Hall of Fame.',
                      es: 'El servidor mide el pulsador (ms), lanza el robo de 5 s y guarda preguntas, canciones y ranking.',
                    }}
                  />
                </p>
              </div>

              {/* Arrow 2 */}
              <div className="md:col-span-1 flex items-center justify-center text-[#2EC4B6]">
                <ArrowRight className="h-5 w-5 rotate-90 md:rotate-0" aria-hidden="true" />
              </div>

              {/* Node 3: Beamer + Admin stack */}
              <div className="md:col-span-3 space-y-2.5 flex flex-col justify-between">
                <div className="rounded-xl border border-[#2EC4B6]/50 bg-[#162A45] p-3">
                  <div className="flex items-center justify-between">
                    <Monitor className="h-4 w-4 text-[#2EC4B6]" />
                    <span className="font-mono text-[10px] font-bold text-[#2EC4B6]">/beamer</span>
                  </div>
                  <p className="mt-1 font-display text-xs font-bold text-[#F7F3EB]">
                    <Bi mode={mode} inline text={{ de: '3D-Beamer-Show', es: 'Proyector 3D' }} />
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#9FB1C8]">
                    <Bi
                      mode={mode}
                      text={{
                        de: '16:9-Leinwand, YouTube-Ton & Video, QR-Codes, Konfetti.',
                        es: 'Pantalla 16:9, audio/vídeo YouTube, códigos QR y confeti.',
                      }}
                    />
                  </p>
                </div>
                <div className="rounded-xl border border-[#E85D3F]/50 bg-[#162A45] p-3">
                  <div className="flex items-center justify-between">
                    <SlidersHorizontal className="h-4 w-4 text-[#E85D3F]" />
                    <span className="font-mono text-[10px] font-bold text-[#E85D3F]">/admin</span>
                  </div>
                  <p className="mt-1 font-display text-xs font-bold text-[#F7F3EB]">
                    <Bi mode={mode} inline text={{ de: 'DJ- & Regiepult (PIN)', es: 'Cabina DJ (PIN)' }} />
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#9FB1C8]">
                    <Bi
                      mode={mode}
                      text={{
                        de: 'Startet Songs/Fragen, bewertet Buzzer & verwaltet Teams.',
                        es: 'Lanza canciones/preguntas, valora pulsador y gestiona equipos.',
                      }}
                    />
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 1: GUEST CONTROLLER (/play) */}
        {showSection('guest') && (
          <section className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-warm pb-3">
              <Smartphone className="h-5 w-5 text-[#F5A524]" />
              <div>
                <h2 className="font-display text-lg font-bold text-[#F7F3EB]">
                  <Bi
                    mode={mode}
                    inline
                    text={{
                      de: '1. Anleitung für Gäste (Handy-Controller · /play)',
                      es: '1. Guía para clientes (Mando móvil · /play)',
                    }}
                  />
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* 4 Compact Steps */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-8">
                {[
                  {
                    num: '01',
                    color: '#2EC4B6',
                    Icon: QrCode,
                    title: { de: 'WLAN verbinden', es: 'Conectar al Wi-Fi' },
                    body: {
                      de: 'Linken QR-Code auf dem Beamer scannen oder manuell mit „WORLD FAMILY BAR“ verbinden (Passwort: buscamadera — auch per 1-Klick kopierbar).',
                      es: 'Escanea el QR izquierdo del proyector o conéctate a «WORLD FAMILY BAR» (clave: buscamadera — también copiable con 1 toque).',
                    },
                  },
                  {
                    num: '02',
                    color: '#F5A524',
                    Icon: Smartphone,
                    title: { de: 'App öffnen & Sprache wählen', es: 'Abrir app y elegir idioma' },
                    body: {
                      de: 'Rechten QR-Code scannen (/play). Oben rechts ES, EN oder DE tippen — jeder Gast spielt dieselbe Live-Runde in seiner eigenen Sprache!',
                      es: 'Escanea el QR derecho (/play). Pulsa ES, EN o DE arriba a la derecha — ¡cada persona juega la misma ronda en su propio idioma!',
                    },
                  },
                  {
                    num: '03',
                    color: '#22C55E',
                    Icon: Users,
                    title: { de: 'Kurz einchecken (ohne Camino-Zwang)', es: 'Registro rápido (sin Camino obligatorio)' },
                    body: {
                      de: 'Name eingeben, Modus wählen (Team, Solo oder Publikum) und Team antippen. Farbe, Land und Camino sind komplett optional und standardmäßig eingeklappt.',
                      es: 'Escribe tu nombre, elige modo (Equipo, Solo o Público) y toca tu equipo. Color, país y Camino son totalmente opcionales y están plegados por defecto.',
                    },
                  },
                  {
                    num: '04',
                    color: '#E85D3F',
                    Icon: Radio,
                    title: { de: 'Spielen & Reaktionen senden', es: 'Jugar y enviar reacciones' },
                    body: {
                      de: 'Im Musikmodus auf den großen Buzzer drücken (mit Vibration). Im Quiz A/B/C/D antippen. Unten fliegen Live-Reaktionen direkt auf den Beamer!',
                      es: 'En modo música pulsa el gran botón rojo (con vibración). En el quiz toca A/B/C/D. ¡Abajo puedes lanzar reacciones en vivo al proyector!',
                    },
                  },
                ].map((step) => (
                  <div
                    key={step.num}
                    className="rounded-xl border border-warm bg-[#162A45] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="font-mono text-xs font-bold"
                        style={{ color: step.color }}
                      >
                        {step.num}
                      </span>
                      <step.Icon className="h-4 w-4" style={{ color: step.color }} />
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#F7F3EB]">
                      <Bi mode={mode} text={step.title} />
                    </h3>
                    <p className="text-xs leading-relaxed text-[#9FB1C8]">
                      <Bi mode={mode} text={step.body} />
                    </p>
                  </div>
                ))}
              </div>

              {/* Miniature Visual Phone Mockup */}
              <div className="lg:col-span-4 flex justify-center">
                <div className="w-full max-w-[240px] rounded-3xl border-2 border-warm-strong bg-[#07111F] p-3 space-y-2.5 shadow-lg">
                  <div className="flex items-center justify-between border-b border-warm pb-1.5 text-[10px]">
                    <span className="font-display font-bold text-[#F7F3EB]">World Family</span>
                    <span className="font-mono text-[#F5A524]">ES | EN | DE</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-warm bg-[#0F1E33] px-2.5 py-1.5 text-[10px]">
                    <div>
                      <p className="font-semibold text-[#F7F3EB]">Ana · Tisch 4</p>
                      <p className="text-[9px] text-[#2EC4B6]">Faro Fisterra</p>
                    </div>
                    <span className="font-mono font-bold text-[#F5A524]">1.200</span>
                  </div>
                  <div className="flex flex-col items-center py-2">
                    <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full border-4 border-[#FFA88F] bg-gradient-to-b from-[#FF7A5C] to-[#C83B1F] text-[#F7F3EB]">
                      <Radio className="h-5 w-5 mb-0.5" />
                      <span className="font-display text-xs font-bold">BUZZER</span>
                    </div>
                    <span className="mt-1.5 text-[9px] text-[#9FB1C8]">
                      <Bi
                        mode={mode}
                        inline
                        text={{ de: 'Gold bei 5-s-Steal!', es: '¡Dorado en robo 5 s!' }}
                      />
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1 rounded-lg border border-warm bg-[#0F1E33] p-1">
                    {[Hand, Flame, Wine, Shell, Music].map((Icon, i) => (
                      <div
                        key={i}
                        className="flex h-6 items-center justify-center rounded bg-[#162A45]"
                      >
                        <Icon className="h-3 w-3 text-[#F5A524]" />
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 border-t border-warm pt-1 text-center text-[9px] text-[#9FB1C8]">
                    <span className="text-[#F5A524] font-semibold">Show</span>
                    <span>Ranking</span>
                    <span>Wi-Fi</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SONG + 5-SECOND STEAL VISUAL FLOW */}
            <div className="rounded-xl border border-warm bg-[#0A1627] p-4 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#F5A524] flex items-center gap-2">
                <Timer className="h-4 w-4" />
                <Bi
                  mode={mode}
                  inline
                  text={{
                    de: 'Ablauf: Songtitel-Raten & automatischer 5-Sekunden-Steal',
                    es: 'Flujo: Adivina la canción y robo automático de 5 segundos',
                  }}
                />
              </h3>

              <div className="grid grid-cols-1 gap-2 md:grid-cols-4 items-stretch text-xs">
                <div className="rounded-lg border border-warm bg-[#162A45] p-3">
                  <p className="font-mono text-[10px] text-[#2EC4B6] font-bold">STEP 1</p>
                  <p className="mt-0.5 font-semibold text-[#F7F3EB]">
                    <Bi mode={mode} text={{ de: 'Blind abspielen', es: 'Sonar a ciegas' }} />
                  </p>
                  <p className="mt-1 text-[11px] text-[#9FB1C8]">
                    <Bi
                      mode={mode}
                      text={{
                        de: 'Nur Ton läuft, 3D-Plattenteller dreht sich, Video bleibt verdeckt.',
                        es: 'Solo suena el audio, gira el tocadiscos 3D y el vídeo queda oculto.',
                      }}
                    />
                  </p>
                </div>

                <div className="rounded-lg border border-[#F5A524]/60 bg-[#162A45] p-3">
                  <p className="font-mono text-[10px] text-[#F5A524] font-bold">STEP 2</p>
                  <p className="mt-0.5 font-semibold text-[#F7F3EB]">
                    <Bi mode={mode} text={{ de: 'Erster Buzzer stoppt', es: 'El 1.er pulsador frena' }} />
                  </p>
                  <p className="mt-1 text-[11px] text-[#9FB1C8]">
                    <Bi
                      mode={mode}
                      text={{
                        de: 'Musik pausiert. Beamer zeigt Team + Reaktionszeit in ms.',
                        es: 'La música se pausa. El proyector muestra equipo y tiempo en ms.',
                      }}
                    />
                  </p>
                </div>

                <div className="rounded-lg border border-[#22C55E]/60 bg-[#22C55E]/10 p-3">
                  <p className="font-mono text-[10px] text-[#22C55E] font-bold flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> OK
                  </p>
                  <p className="mt-0.5 font-semibold text-[#F7F3EB]">
                    <Bi mode={mode} text={{ de: 'Richtig → Video & Punkte', es: 'Correcto → Vídeo y puntos' }} />
                  </p>
                  <p className="mt-1 text-[11px] text-[#9FB1C8]">
                    <Bi
                      mode={mode}
                      text={{
                        de: '+Punkte, 3D-Konfetti und das Musikvideo erscheint sichtbar!',
                        es: '+Puntos, confeti 3D ¡y el videoclip aparece en pantalla!',
                      }}
                    />
                  </p>
                </div>

                <div className="rounded-lg border border-[#E85D3F]/70 bg-[#E85D3F]/10 p-3">
                  <p className="font-mono text-[10px] text-[#E85D3F] font-bold flex items-center gap-1">
                    <XCircle className="h-3 w-3" /> STEAL 5.0s
                  </p>
                  <p className="mt-0.5 font-semibold text-[#F7F3EB]">
                    <Bi mode={mode} text={{ de: 'Falsch → 5-s-Steal!', es: 'Fallo → ¡Robo de 5 s!' }} />
                  </p>
                  <p className="mt-1 text-[11px] text-[#9FB1C8]">
                    <Bi
                      mode={mode}
                      text={{
                        de: 'Team gesperrt; Gegner hat 5,0 s Zeit, den Song zu stehlen!',
                        es: 'Equipo bloqueado; ¡los rivales tienen 5,0 s para robar el punto!',
                      }}
                    />
                  </p>
                </div>
              </div>
            </div>

            {/* MILLIONAIRE + 4 LIFELINES VISUAL */}
            <div className="rounded-xl border border-warm bg-[#0A1627] p-4 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#2EC4B6] flex items-center gap-2">
                <Trophy className="h-4 w-4" />
                <Bi
                  mode={mode}
                  inline
                  text={{
                    de: '„Wer wird Millionär“: 15 Stufen & 4 Joker',
                    es: '«¿Quién quiere ser millonario?»: 15 niveles y 4 comodines',
                  }}
                />
              </h3>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
                <div className="md:col-span-5 grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="rounded-lg border border-warm bg-[#162A45] px-2.5 py-2 text-[#F7F3EB]">
                    <span className="font-mono font-bold text-[#F5A524]">A:</span> Rúa Real 12
                  </div>
                  <div className="rounded-lg border border-[#22C55E] bg-[#22C55E]/20 px-2.5 py-2 text-[#F7F3EB] font-semibold">
                    <span className="font-mono font-bold text-[#22C55E]">B:</span> Av. da Coruña 63 ✓
                  </div>
                  <div className="rounded-lg border border-warm bg-[#0F1E33] px-2.5 py-2 text-[#9FB1C8] opacity-35 line-through">
                    C: — (50:50)
                  </div>
                  <div className="rounded-lg border border-warm bg-[#0F1E33] px-2.5 py-2 text-[#9FB1C8] opacity-35 line-through">
                    D: — (50:50)
                  </div>
                </div>
                <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                  {[
                    {
                      tag: '50:50',
                      color: '#F5A524',
                      desc: { de: 'Streicht 2 falsche Antworten', es: 'Elimina 2 opciones falsas' },
                    },
                    {
                      tag: '15 s',
                      color: '#2EC4B6',
                      desc: { de: 'Live-Abstimmung im Balkendiagramm', es: 'Votación en vivo con gráfico' },
                    },
                    {
                      tag: 'Swap',
                      color: '#F7F3EB',
                      desc: { de: 'Tauscht die aktuelle Frage aus', es: 'Cambia la pregunta actual' },
                    },
                    {
                      tag: '+15 s',
                      color: '#A78BFA',
                      desc: { de: 'Schenkt 15 s Bedenkzeit', es: 'Añade 15 s extra de tiempo' },
                    },
                  ].map((j) => (
                    <div key={j.tag} className="rounded-lg border border-warm bg-[#162A45] p-2.5">
                      <p className="font-mono text-xs font-bold" style={{ color: j.color }}>
                        {j.tag}
                      </p>
                      <p className="mt-0.5 text-[10px] text-[#9FB1C8] leading-snug">
                        <Bi mode={mode} text={j.desc} />
                      </p>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-[#9FB1C8] font-mono">
                <Bi
                  mode={mode}
                  inline
                  text={{
                    de: 'Sicherheitsstufen: Stufe 5 (1.000) · Stufe 10 (32.000) · Stufe 15 (1.000.000)',
                    es: 'Niveles seguros: Nivel 5 (1.000) · Nivel 10 (32.000) · Nivel 15 (1.000.000)',
                  }}
                />
              </p>
            </div>
          </section>
        )}

        {/* SECTION 2: DJ / ADMIN DESK (/admin) */}
        {showSection('dj') && (
          <section className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warm pb-3">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="h-5 w-5 text-[#E85D3F]" />
                <h2 className="font-display text-lg font-bold text-[#F7F3EB]">
                  <Bi
                    mode={mode}
                    inline
                    text={{
                      de: '2. Anleitung für DJ & Moderation (Live-Regie · /admin)',
                      es: '2. Guía para DJ y presentador (Cabina en vivo · /admin)',
                    }}
                  />
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#F5A524]">
                <Lock className="h-3.5 w-3.5" />
                <Bi
                  mode={mode}
                  inline
                  text={{ de: 'PIN-geschützt', es: 'Protegido con PIN' }}
                />
              </span>
            </div>

            {/* First-run PIN notice */}
            <div className="rounded-xl border border-[#F5A524]/40 bg-[#F5A524]/10 px-4 py-3 text-xs text-[#F7F3EB]">
              <strong className="text-[#F5A524]">
                <Bi mode={mode} inline text={{ de: 'Erststart-PIN:', es: 'PIN inicial:' }} />
              </strong>{' '}
              <Bi
                mode={mode}
                text={{
                  de: 'Beim allerersten Öffnen von /admin legst du deine eigene PIN (mind. 4 Zeichen) fest — oder du hinterlegst sie als ADMIN_PIN in den App-Secrets. Nach dem Neuladen der Seite meldest du dich aus Sicherheitsgründen erneut kurz an.',
                  es: 'La primera vez que abras /admin creas tu propio PIN (mín. 4 caracteres) — o lo defines como ADMIN_PIN en los secretos de la app. Por seguridad, la sesión no se guarda en localStorage.',
                }}
              />
            </div>

            {/* Visual 3-Column Admin Map */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12 text-xs">
              <div className="md:col-span-3 rounded-xl border border-warm bg-[#162A45] p-3.5 space-y-2">
                <p className="font-mono text-[10px] font-bold text-[#E85D3F]">
                  {mode === 'es' ? 'COLUMNA IZQ.' : mode === 'de' ? 'LINKE SPALTE' : 'LINKS / IZQ.'}
                </p>
                <p className="font-display text-sm font-bold text-[#F7F3EB]">
                  <Bi mode={mode} text={{ de: 'Modi, Phasen & Jury', es: 'Modos, fases y jurado' }} />
                </p>
                <ul className="space-y-1.5 text-[11px] text-[#9FB1C8]">
                  <li>
                    •{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Modus wechseln (schaltet Deck automatisch um)',
                        es: 'Cambiar modo (cambia la mesa sola)',
                      }}
                    />
                  </li>
                  <li>
                    •{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Live-Beamer-Vorschau (16:9, stumm & als PiP-Fenster)',
                        es: 'Vista previa del proyector en vivo (16:9, muda y flotante)',
                      }}
                    />
                  </li>
                  <li>
                    •{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Schnellwahl: Lobby/QR · Bestenliste · 3D-Podium',
                        es: 'Acceso directo: Sala/QR · Ranking · Podio 3D',
                      }}
                    />
                  </li>
                  <li>
                    •{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Buzzer-Jury: Grün = Richtig, Rot = Falsch → 5 s Steal',
                        es: 'Jurado: Verde = Correcto, Rojo = Fallo → Robo 5 s',
                      }}
                    />
                  </li>
                  <li>
                    •{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Sieger in Hall of Fame speichern & Show-Reset',
                        es: 'Guardar ganador en histórico y reiniciar show',
                      }}
                    />
                  </li>
                </ul>
              </div>

              <div className="md:col-span-5 rounded-xl border border-[#F5A524]/50 bg-[#162A45] p-3.5 space-y-2">
                <p className="font-mono text-[10px] font-bold text-[#F5A524]">
                  {mode === 'es' ? 'COLUMNA CENTRAL' : mode === 'de' ? 'MITTLERE SPALTE' : 'MITTE / CENTRO'}
                </p>
                <p className="font-display text-sm font-bold text-[#F7F3EB]">
                  <Bi
                    mode={mode}
                    text={{
                      de: 'YouTube-Deck ⇄ Quiz-Deck (1 Klick)',
                      es: 'Mesa YouTube ⇄ Mesa Quiz (1 clic)',
                    }}
                  />
                </p>
                <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-warm bg-[#0A1627] p-1 text-center font-mono text-[10px]">
                  <span className="rounded bg-[#F5A524] py-1 font-bold text-[#07111F]">
                    ♪ YouTube Deck
                  </span>
                  <span className="rounded py-1 text-[#9FB1C8]">🏆 Quiz / Millonario</span>
                </div>
                <ul className="space-y-1.5 text-[11px] text-[#9FB1C8]">
                  <li className="flex items-start gap-1.5">
                    <Play className="h-3.5 w-3.5 text-[#F5A524] shrink-0 mt-0.5" />
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: '„Blind abspielen“ startet nur den Ton; „Video aufdecken“ zeigt das Musikvideo.',
                        es: '«Sonar a ciegas» reproduce solo audio; «Mostrar vídeo» revela el clip.',
                      }}
                    />
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Music className="h-3.5 w-3.5 text-[#2EC4B6] shrink-0 mt-0.5" />
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: '„+ YouTube-Link“ fügt beliebige Links/IDs samt Start-Sekunde (?t=55) hinzu.',
                        es: '«+ Enlace YouTube» añade cualquier enlace/ID con segundo inicial (?t=55).',
                      }}
                    />
                  </li>
                  <li className="flex items-start gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#E85D3F] shrink-0 mt-0.5" />
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Bei YouTube-Sperre (101/150): „In YouTube öffnen“ oder „Riff“ drücken.',
                        es: 'Si un vídeo está bloqueado (101/150): pulsar «Abrir en YouTube» o «Riff».',
                      }}
                    />
                  </li>
                </ul>
              </div>

              <div className="md:col-span-4 rounded-xl border border-warm bg-[#162A45] p-3.5 space-y-2">
                <p className="font-mono text-[10px] font-bold text-[#2EC4B6]">
                  {mode === 'es' ? 'COLUMNA DER.' : mode === 'de' ? 'RECHTE SPALTE' : 'RECHTS / DER.'}
                </p>
                <p className="font-display text-sm font-bold text-[#F7F3EB]">
                  <Bi mode={mode} text={{ de: 'Teams, Gäste & Soundboard', es: 'Equipos, invitados y FX' }} />
                </p>
                <ul className="space-y-1.5 text-[11px] text-[#9FB1C8]">
                  <li className="flex items-start gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#2EC4B6] shrink-0 mt-0.5" />
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: '2–6 Teams anlegen, Farbe per Klick aufs Quadrat wechseln, Kader sperren.',
                        es: 'Crear 2–6 equipos, cambiar color tocando el cuadro, bloquear equipos.',
                      }}
                    />
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-[#F5A524] shrink-0 mt-0.5" />
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: '3D-Konfetti, Faro-Blitz, Drumroll, Applaus, Airhorn & Fanfare.',
                        es: 'Confeti 3D, destello del faro, redoble, aplauso, bocina y fanfarria.',
                      }}
                    />
                  </li>
                  <li className="flex items-start gap-1.5">
                    <Download className="h-3.5 w-3.5 text-[#9FB1C8] shrink-0 mt-0.5" />
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Tab „Fragen & Songs“: Eigene Inhalte (DE/EN/ES) & JSON-Backup.',
                        es: 'Pestaña «Preguntas y canciones»: editar (DE/EN/ES) y copia JSON.',
                      }}
                    />
                  </li>
                </ul>
              </div>
            </div>

            {/* Interactive Pre-Show Checklist */}
            <div className="rounded-xl border border-warm bg-[#0A1627] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-sm font-bold text-[#F7F3EB]">
                  <Bi
                    mode={mode}
                    inline
                    text={{
                      de: 'Checkliste vor dem Show-Start (abhakbar)',
                      es: 'Checklist antes de empezar (marcable)',
                    }}
                  />
                </h3>
                <span className="font-mono text-xs text-[#22C55E] tabular-nums">
                  {doneCount}/{CHECKLIST_ITEMS.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {CHECKLIST_ITEMS.map((item) => {
                  const isDone = Boolean(checked[item.id]);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleCheck(item.id)}
                      className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition ${
                        isDone
                          ? 'border-[#22C55E]/60 bg-[#22C55E]/10 text-[#F7F3EB]'
                          : 'border-warm bg-[#0F1E33] text-[#9FB1C8] hover:text-[#F7F3EB]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          isDone
                            ? 'border-[#22C55E] bg-[#22C55E] text-[#07111F]'
                            : 'border-warm-strong'
                        }`}
                      >
                        {isDone && <Check className="h-3 w-3" />}
                      </span>
                      <span className={isDone ? 'line-through opacity-80' : ''}>
                        <Bi mode={mode} text={item.text} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 3: BEAMER 3D STAGE (/beamer) */}
        {showSection('beamer') && (
          <section className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-4">
            <div className="flex items-center gap-2.5 border-b border-warm pb-3">
              <Monitor className="h-5 w-5 text-[#2EC4B6]" />
              <h2 className="font-display text-lg font-bold text-[#F7F3EB]">
                <Bi
                  mode={mode}
                  inline
                  text={{
                    de: '3. 3D Beamer-Bühne & Tastenkürzel (/beamer)',
                    es: '3. Escenario 3D del proyector y atajos (/beamer)',
                  }}
                />
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* Keyboard shortcuts */}
              <div className="md:col-span-6 rounded-xl border border-warm bg-[#162A45] p-4 space-y-2.5">
                <p className="flex items-center gap-2 font-display text-sm font-bold text-[#F7F3EB]">
                  <Keyboard className="h-4 w-4 text-[#F5A524]" />
                  <Bi mode={mode} inline text={{ de: 'Tastenkürzel', es: 'Atajos de teclado' }} />
                </p>
                <div className="space-y-2 text-xs">
                  {[
                    {
                      keys: 'Enter / Space',
                      desc: { de: 'Audio & 3D-Bühne entsperren', es: 'Activar audio y escenario 3D' },
                    },
                    {
                      keys: 'H',
                      desc: {
                        de: 'Untere Steuerleiste aus-/einblenden (Kino-Modus)',
                        es: 'Ocultar / mostrar barra inferior (modo cine)',
                      },
                    },
                    {
                      keys: 'M',
                      desc: { de: 'Alle Show-Sounds stummschalten', es: 'Silenciar / activar sonidos' },
                    },
                  ].map((k) => (
                    <div
                      key={k.keys}
                      className="flex items-center justify-between gap-3 rounded-lg border border-warm bg-[#0F1E33] px-3 py-2"
                    >
                      <kbd className="rounded border border-warm-strong bg-[#07111F] px-2 py-0.5 font-mono text-[11px] font-bold text-[#F5A524] whitespace-nowrap">
                        {k.keys}
                      </kbd>
                      <span className="text-right text-[#9FB1C8]">
                        <Bi mode={mode} text={k.desc} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Camera presets & bilingual subtitles */}
              <div className="md:col-span-6 rounded-xl border border-warm bg-[#162A45] p-4 space-y-3 text-xs">
                <p className="flex items-center gap-2 font-display text-sm font-bold text-[#F7F3EB]">
                  <Volume2 className="h-4 w-4 text-[#2EC4B6]" />
                  <Bi
                    mode={mode}
                    inline
                    text={{ de: 'Kamera-Ansichten & Untertitel', es: 'Cámaras y subtítulos' }}
                  />
                </p>
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  {['Auto', 'Wide', 'Vinyl', 'Faro', 'Podium'].map((preset, i) => (
                    <span
                      key={preset}
                      className={`rounded-md px-2.5 py-1 font-semibold ${
                        i === 0
                          ? 'bg-[#F5A524] text-[#07111F]'
                          : 'border border-warm bg-[#0F1E33] text-[#F7F3EB]'
                      }`}
                    >
                      {preset}
                    </span>
                  ))}
                </div>
                <p className="text-[#9FB1C8] leading-relaxed">
                  <Bi
                    mode={mode}
                    text={{
                      de: 'Im Modus „Auto“ fährt die 3D-Kamera selbstständig zum Plattenteller (Musik), Leuchtturm-Panorama (Lobby/Quiz) oder Siegertreppchen (Podium). Im Admin-Pult kannst du jederzeit die Beamer-Hauptsprache (ES/EN/DE) plus optionale zweisprachige Untertitel aktivieren.',
                      es: 'En modo «Auto», la cámara 3D enfoca sola el tocadiscos (música), la panorámica del faro (sala/quiz) o el podio final. Desde /admin puedes cambiar el idioma principal del proyector (ES/EN/DE) y activar subtítulos en un segundo idioma.',
                    }}
                  />
                </p>
                <p className="text-[11px] text-[#2EC4B6] font-mono">
                  <ExternalLink className="mr-1 inline h-3 w-3" />
                  Tipp: <span className="text-[#F7F3EB]">/beamer?autostart=1</span>{' '}
                  <Bi
                    mode={mode}
                    inline
                    text={{ de: 'überspringt den Start-Overlay.', es: 'omite la pantalla inicial.' }}
                  />
                </p>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4: PWA INSTALL & TROUBLESHOOTING */}
        {showSection('help') && (
          <section className="space-y-4">
            {/* PWA Install iOS vs Android */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-4 space-y-2.5">
                <p className="flex items-center gap-2 font-display text-sm font-bold text-[#F7F3EB]">
                  <Share className="h-4 w-4 text-[#F5A524]" />
                  <span>iPhone / iPad (Safari)</span>
                </p>
                <ol className="space-y-1.5 text-xs text-[#9FB1C8]">
                  <li>
                    <strong className="font-mono text-[#F5A524]">1.</strong>{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Unten in Safari auf das Teilen-Symbol (Quadrat mit Pfeil) tippen.',
                        es: 'Toca el botón Compartir abajo en Safari (cuadrado con flecha).',
                      }}
                    />
                  </li>
                  <li>
                    <strong className="font-mono text-[#F5A524]">2.</strong>{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: '„Zum Home-Bildschirm“ wählen und oben auf „Hinzufügen“ tippen.',
                        es: 'Selecciona «Añadir a pantalla de inicio» y pulsa «Añadir».',
                      }}
                    />
                  </li>
                </ol>
              </div>

              <div className="rounded-2xl border border-warm bg-[#0F1E33] p-4 space-y-2.5">
                <p className="flex items-center gap-2 font-display text-sm font-bold text-[#F7F3EB]">
                  <Download className="h-4 w-4 text-[#2EC4B6]" />
                  <span>Android / Desktop (Chrome / Edge)</span>
                </p>
                <ol className="space-y-1.5 text-xs text-[#9FB1C8]">
                  <li>
                    <strong className="font-mono text-[#2EC4B6]">1.</strong>{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Oben rechts auf „App installieren“ klicken (oder Browser-Menü ⋮).',
                        es: 'Pulsa «Instalar App» arriba a la derecha (o menú ⋮ del navegador).',
                      }}
                    />
                  </li>
                  <li>
                    <strong className="font-mono text-[#2EC4B6]">2.</strong>{' '}
                    <Bi
                      mode={mode}
                      inline
                      text={{
                        de: 'Installation bestätigen — App startet danach im Vollbild ohne Adressleiste.',
                        es: 'Confirma la instalación — la app se abrirá en pantalla completa.',
                      }}
                    />
                  </li>
                </ol>
              </div>
            </div>

            {/* Troubleshooting Table */}
            <div className="rounded-2xl border border-warm bg-[#0F1E33] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-[#F5A524]" />
                <h2 className="font-display text-lg font-bold text-[#F7F3EB]">
                  <Bi
                    mode={mode}
                    inline
                    text={{
                      de: '4. Schnelle Problemlösung & Tipps',
                      es: '4. Solución rápida de problemas',
                    }}
                  />
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-warm text-[#9FB1C8]">
                      <th className="py-2 pr-3 font-semibold">
                        <Bi mode={mode} inline text={{ de: 'Problem', es: 'Problema' }} />
                      </th>
                      <th className="py-2 pr-3 font-semibold hidden sm:table-cell">
                        <Bi mode={mode} inline text={{ de: 'Ursache', es: 'Causa' }} />
                      </th>
                      <th className="py-2 font-semibold">
                        <Bi mode={mode} inline text={{ de: 'Lösung', es: 'Solución' }} />
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[rgba(248,213,148,0.12)]">
                    {TROUBLESHOOTING.map((row, idx) => (
                      <tr key={idx} className="align-top">
                        <td className="py-2.5 pr-3 font-semibold text-[#F7F3EB]">
                          <Bi mode={mode} text={row.problem} />
                        </td>
                        <td className="py-2.5 pr-3 text-[#9FB1C8] hidden sm:table-cell">
                          <Bi mode={mode} text={row.cause} />
                        </td>
                        <td className="py-2.5 text-[#F7F3EB]/90">
                          <Bi mode={mode} text={row.fix} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <p className="flex items-center gap-1.5 border-t border-warm pt-3 text-[11px] text-[#9FB1C8]">
                <RotateCcw className="h-3.5 w-3.5 text-[#2EC4B6] shrink-0" />
                <Bi
                  mode={mode}
                  inline
                  text={{
                    de: 'Hinweis: „Show zurücksetzen“ setzt nur die heutigen Punkte auf 0 — eigene Fragen, Songs und die Hall of Fame bleiben gespeichert.',
                    es: 'Nota: «Reiniciar show» solo pone a 0 los puntos de hoy — tus preguntas, canciones y el Salón de la Fama se conservan.',
                  }}
                />
              </p>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-warm py-4 text-center text-[11px] text-[#9FB1C8]">
        World Family Bar · Avenida da Coruña 63, 15155 Fisterra · Wi-Fi: {WIFI_SSID} ({WIFI_PASSWORD})
      </footer>
    </div>
  );
}
