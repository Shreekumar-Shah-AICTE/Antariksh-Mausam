/**
 * The visitor's choices: language and explain level. Saved in localStorage, applied to <html lang>,
 * and shared through context with the copy for the chosen language.
 */
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LANGUAGES, LANGUAGE_INFO, LEVELS, type ExplainLevel, type Language } from '../../shared/config/languages.js';
import { COPY, type Copy } from '../i18n/index.js';
import { readStored, writeStored } from './storage.js';

export interface Prefs {
  readonly lang: Language;
  readonly level: ExplainLevel;
  readonly t: Copy;
  readonly setLang: (lang: Language) => void;
  readonly setLevel: (level: ExplainLevel) => void;
}

const KEYS = { lang: 'antariksh.lang', level: 'antariksh.level' } as const;

const PrefsContext = createContext<Prefs | null>(null);

const isLanguage = (value: string | null): value is Language => LANGUAGES.some((lang) => lang === value);
const isLevel = (value: string | null): value is ExplainLevel => LEVELS.some((level) => level === value);

/** The saved language, else the browser's first supported one, else English. */
function startLanguage(): Language {
  const saved = readStored(KEYS.lang);
  if (isLanguage(saved)) return saved;
  const browser = navigator.language.slice(0, 2);
  return isLanguage(browser) ? browser : 'en';
}

function startLevel(): ExplainLevel {
  const saved = readStored(KEYS.level);
  return isLevel(saved) ? saved : 'student';
}

export function PrefsProvider({ children }: { readonly children: ReactNode }) {
  const [lang, setLang] = useState<Language>(startLanguage);
  const [level, setLevel] = useState<ExplainLevel>(startLevel);
  useEffect(() => {
    document.documentElement.lang = LANGUAGE_INFO[lang].bcp47;
    writeStored(KEYS.lang, lang);
  }, [lang]);
  useEffect(() => {
    writeStored(KEYS.level, level);
  }, [level]);
  const value = useMemo(() => ({ lang, level, t: COPY[lang], setLang, setLevel }), [lang, level]);
  return <PrefsContext value={value}>{children}</PrefsContext>;
}

/** The visitor's choices and the copy in their language. */
export function usePrefs(): Prefs {
  const prefs = use(PrefsContext);
  if (prefs === null) throw new Error('usePrefs needs a PrefsProvider');
  return prefs;
}
