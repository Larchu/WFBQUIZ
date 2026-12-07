import type { Lang } from '../shared/types';
import { LANG_LABELS } from '../shared/i18n';

interface LanguageSwitchProps {
  lang: Lang;
  onChange: (lang: Lang) => void;
  size?: 'sm' | 'md';
  label?: string;
}

const ORDER: Lang[] = ['es', 'en', 'de'];

export function LanguageSwitch({
  lang,
  onChange,
  size = 'sm',
  label = 'Language',
}: LanguageSwitchProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex items-center rounded-lg border border-warm bg-[#0F1E33] p-0.5 shrink-0"
    >
      {ORDER.map((code) => {
        const active = lang === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => onChange(code)}
            aria-pressed={active}
            className={`rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 ${
              size === 'sm' ? 'px-2.5 py-1 text-xs min-h-[32px]' : 'px-3 py-1.5 text-xs min-h-[38px]'
            } ${
              active
                ? 'bg-[#F5A524] text-[#07111F]'
                : 'text-[#9FB1C8] hover:text-[#F7F3EB]'
            }`}
          >
            {LANG_LABELS[code].short}
          </button>
        );
      })}
    </div>
  );
}
