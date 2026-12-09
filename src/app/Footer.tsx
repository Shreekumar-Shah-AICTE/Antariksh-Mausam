/** Sources, the honest disclaimer, and the code. */
import { usePrefs } from '../state/prefs.js';

const REPO = 'https://github.com/Shreekumar-Shah-AICTE/Antariksh-Mausam';

export function Footer() {
  const { t } = usePrefs();
  return (
    <footer className="footer">
      <p>{t.footer.sources}</p>
      <p>{t.footer.disclaimer}</p>
      <p>
        <a href={REPO} target="_blank" rel="noreferrer">
          {t.footer.code}
        </a>
      </p>
    </footer>
  );
}
