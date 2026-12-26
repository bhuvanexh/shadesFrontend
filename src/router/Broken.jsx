import { useEffect } from 'react';
import { useRouteError } from 'react-router-dom';

const RELOADED = 'shades_reloaded_at';

/** After an update, a page left open asks for files that are gone: loading it again is the cure. */
const isOldPage = (error) =>
  /dynamically imported module|importing a module script|preload css/i.test(error?.message || '');

/** A page broke (Phase 56). Says so plainly, with a way on, instead of the router's own error text. */
const Broken = () => {
  const error = useRouteError();
  const old = isOldPage(error);

  useEffect(() => {
    if (!old) return;
    const last = Number(sessionStorage.getItem(RELOADED)) || 0;
    if (Date.now() - last < 60_000) return; // tried just now: show the page below instead
    sessionStorage.setItem(RELOADED, String(Date.now()));
    window.location.reload();
  }, [old]);

  return (
    <main className="broken">
      <h1>This page broke.</h1>
      <p>Nothing you saved is lost. Try loading it again.</p>
      <div>
        <button type="button" onClick={() => window.location.reload()}>
          Load it again
        </button>
        <a href="/">Back to the globe</a>
      </div>
    </main>
  );
};

export default Broken;
