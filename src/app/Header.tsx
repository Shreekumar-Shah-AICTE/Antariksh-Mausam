/** The top bar: brand, section links, language and explain level, presenter mode and the tour. */
import { LANGUAGES, LANGUAGE_INFO, LEVELS, type Language } from '../../shared/config/languages.js';
import { SECTIONS } from '../../shared/contracts/assistant.js';
import { usePrefs } from '../state/prefs.js';
import { Choice } from '../ui/Choice.js';
import { Logo } from './Logo.js';

const NATIVE = Object.fromEntries(LANGUAGES.map((lang) => [lang, LANGUAGE_INFO[lang].native])) as Record<Language, string>;
const TAGS = Object.fromEntries(LANGUAGES.map((lang) => [lang, LANGUAGE_INFO[lang].bcp47])) as Record<Language, string>;

interface Props {
  readonly onPresent: () => void;
  readonly onTour: () => void;
}

export function Header({ onPresent, onTour }: Props) {
  const { t, lang, level, setLang, setLevel } = usePrefs();
  return (
    <header className="topbar">
      <a className="brand" href="#now">
        <Logo />
        <span>
          <strong>{t.appName}</strong>
          <small>{t.tagline}</small>
        </span>
      </a>
      <nav aria-label={t.appName}>
        <ul>
          {SECTIONS.map((id) => (
            <li key={id}>
              <a href={`#${id}`}>{t.nav[id]}</a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="controls">
        <Choice label={t.controls.language} options={LANGUAGES} value={lang} names={NATIVE} langs={TAGS} onChange={setLang} />
        <Choice label={t.controls.level} options={LEVELS} value={level} names={t.levels} onChange={setLevel} />
        <button type="button" className="ghost small" onClick={onTour}>
          {t.controls.tour}
        </button>
        <button type="button" className="ghost small" onClick={onPresent}>
          ▣ {t.controls.presenter}
        </button>
      </div>
    </header>
  );
}
