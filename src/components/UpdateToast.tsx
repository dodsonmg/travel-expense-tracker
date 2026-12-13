import { useCallback, useEffect, useRef, useState } from 'react';
import { useRegisterSW } from '../lib/pwaRegister';

const CHECK_INTERVAL = 15 * 60 * 1000;

export function UpdateToast({ showDetails = false }: { showDetails?: boolean }) {
  const checking = useRef(false);
  const [busy, setBusy] = useState(false);
  const [lastChecked, setLastChecked] = useState<Date>();
  const [status, setStatus] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const check = useCallback(async () => {
    if (checking.current) return;
    if (!navigator.onLine) {
      setStatus('Offline — connect to check for updates.');
      return;
    }
    checking.current = true;
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker?.getRegistration();
      if (!registration?.active) {
        setStatus('Update checks are not available yet.');
        return;
      }
      await registration.update();
      setWaiting(Boolean(registration.waiting));
      setLastChecked(new Date());
      setStatus('Check complete. An update prompt will appear if a new build is ready.');
    } catch {
      setStatus('Could not check for updates. Try again later.');
    } finally {
      checking.current = false;
      setBusy(false);
    }
  }, []);

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisteredSW: () => void check() });

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) void check();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('online', onVisible);
    const timer = window.setInterval(onVisible, CHECK_INTERVAL);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('online', onVisible);
      window.clearInterval(timer);
    };
  }, [check]);

  const available = needRefresh || waiting;
  const reload = () => void updateServiceWorker(true);

  return (
    <>
      {available && !dismissed ? (
        <div className="update-toast" role="status">
          <span>Update available. <small>Save any unfinished expense before reloading.</small></span>
          <button type="button" className="btn btn--primary" onClick={reload}>Reload</button>
          <button type="button" className="update-toast__dismiss" aria-label="Dismiss" onClick={() => setDismissed(true)}>✕</button>
        </div>
      ) : !available && offlineReady ? (
        <div className="update-toast">
          <span>Ready to work offline.</span>
          <button type="button" className="update-toast__dismiss" aria-label="Dismiss" onClick={() => setOfflineReady(false)}>✕</button>
        </div>
      ) : null}
      {showDetails && (
        <section className="card" style={{ margin: '0.75rem 1rem 0' }} aria-label="App information">
          <h2>App information</h2>
          <p>Build: {import.meta.env.VITE_APP_BUILD?.slice(0, 8) || 'Development build'}</p>
          <p>Last checked: {lastChecked ? lastChecked.toLocaleString() : 'Not yet checked'}</p>
          <p role="status">{available ? 'An update is ready. Save any unfinished expense before reloading.' : status}</p>
          <button type="button" className="btn" disabled={busy} onClick={() => void check()}>{busy ? 'Checking…' : 'Check for updates'}</button>
          {available && dismissed && <button type="button" className="btn btn--primary" onClick={reload}>Reload app</button>}
        </section>
      )}
    </>
  );
}
