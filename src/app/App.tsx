/** The page: providers, the live data, the sections in story order, and the assistant beside them. */
import { useCallback, useState } from 'react';
import type { Snapshot } from '../../shared/contracts/snapshot.js';
import { useIndia, useSnapshot } from '../hooks/data.js';
import { useChat } from '../hooks/useChat.js';
import { PrefsProvider, usePrefs } from '../state/prefs.js';
import { StageProvider } from '../state/stage.js';
import { Assistant } from '../features/assistant/Assistant.js';
import { IndiaLens } from '../features/india/IndiaLens.js';
import { Learn } from '../features/learn/Learn.js';
import { Hero } from '../features/now/Hero.js';
import { Presenter } from '../features/presenter/Presenter.js';
import { AntarikshRadio } from '../features/radio/AntarikshRadio.js';
import { StormReplay } from '../features/replay/StormReplay.js';
import { shareToday } from '../features/share/shareCard.js';
import { Tour } from '../features/tour/Tour.js';
import { Dashboard } from './Dashboard.js';
import { Footer } from './Footer.js';
import { Header } from './Header.js';

/** Which overlays are open, with stable callbacks for children. */
function useOverlays() {
  const [panel, setPanel] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [touring, setTouring] = useState(false);
  return {
    panel,
    presenting,
    touring,
    togglePanel: useCallback(() => {
      setPanel((open) => !open);
    }, []),
    setPanel,
    present: useCallback(() => {
      setPresenting(true);
    }, []),
    stopPresenting: useCallback(() => {
      setPresenting(false);
    }, []),
    tour: useCallback(() => {
      setTouring(true);
    }, []),
    endTour: useCallback(() => {
      setTouring(false);
    }, []),
  };
}

/** Shares today's card; the toast confirms when the card was saved or shared. */
function useShare(snapshot: Snapshot | null) {
  const { t } = usePrefs();
  const [toast, setToast] = useState('');
  const share = useCallback(() => {
    if (snapshot !== null)
      void shareToday(snapshot, t).then((done) => {
        setToast(done ? t.share.done : '');
      });
  }, [snapshot, t]);
  return { toast, share };
}

function Shell() {
  const { t } = usePrefs();
  const live = useSnapshot();
  const india = useIndia();
  const chat = useChat(live.data);
  const ui = useOverlays();
  const { toast, share } = useShare(live.data);
  const { ask } = chat;
  const { setPanel } = ui;
  const askAndOpen = useCallback(
    (question: string) => {
      ask(question);
      setPanel(true);
    },
    [ask, setPanel],
  );
  const closePanel = useCallback(() => {
    setPanel(false);
  }, [setPanel]);
  return (
    <>
      <a className="skip" href="#main">
        {t.skip}
      </a>
      <Header onPresent={ui.present} onTour={ui.tour} />
      <div className="shell">
        <main id="main" tabIndex={-1}>
          <Hero snapshot={live.data} offline={live.offline} onAsk={askAndOpen} onShare={share} />
          {live.data === null ? null : <Dashboard snapshot={live.data} onAsk={askAndOpen} />}
          <IndiaLens india={india.data} />
          <StormReplay />
          <AntarikshRadio snapshot={live.data} />
          <Learn />
        </main>
        <Assistant chat={chat} snapshot={live.data} india={india.data} open={ui.panel} onClose={closePanel} />
      </div>
      <button type="button" className="fab" aria-controls="assistant" aria-expanded={ui.panel} onClick={ui.togglePanel}>
        {t.chat.open}
      </button>
      <p className="toast" role="status">
        {toast}
      </p>
      {ui.presenting ? <Presenter onExit={ui.stopPresenting} /> : null}
      {ui.touring ? <Tour onClose={ui.endTour} /> : null}
      <Footer />
    </>
  );
}

export function App() {
  return (
    <PrefsProvider>
      <StageProvider>
        <Shell />
      </StageProvider>
    </PrefsProvider>
  );
}
