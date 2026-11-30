import { EVENT_PROPS, cleanEvent, optedOut, scrubPath } from './events';

// Analytics adapter (spec §14). One function for the app: track(EVENTS.X, props).
// Off unless VITE_ANALYTICS_PROVIDER is set. Provider: Umami (DECISIONS, Phase 9): cookieless,
// no user ids; its ~2 kB script loads from the analytics host once the page is idle.
//
// Privacy, in layers: only allow-listed events and values (events.js); the page URL, title and
// referrer are replaced before sending; page views carry only the scrubbed path (Phase 13g, owner
// request: visitor counts); Do Not Track and Global Privacy Control turn it off; development
// builds without a provider only log to the console.

/** EVENTS.FIST_BUMP_SENT === 'fist_bump_sent', one per event in events.js. */
export const EVENTS = Object.freeze(
  Object.fromEntries(Object.keys(EVENT_PROPS).map((name) => [name.toUpperCase(), name])),
);

const PROVIDER = (import.meta.env.VITE_ANALYTICS_PROVIDER || '').trim().toLowerCase();
const SCRIPT_SRC = import.meta.env.VITE_ANALYTICS_SRC || '';
const SITE_ID = import.meta.env.VITE_ANALYTICS_SITE_ID || '';
const DEBUG = import.meta.env.DEV;

const configured = () =>
  PROVIDER === 'umami' && Boolean(SCRIPT_SRC && SITE_ID) && typeof window !== 'undefined';

let state = 'idle'; // idle → loading → ready | off
const queue = [];
const QUEUE_MAX = 50;

const send = ({ name, data, url: pageUrl }) => {
  const url = scrubPath(pageUrl ?? window.location.pathname);
  // No `name` = a page view.
  window.umami?.track((props) => ({ ...props, url, title: 'Shades', referrer: '', name, data }));
};

// Last line of defence, run by the Umami script on every payload: drop any event that isn't one
// of ours (page views have no name), and scrub the URL again.
const beforeSend = (_type, payload) => {
  if (!payload || (payload.name && !(payload.name in EVENT_PROPS))) return null;
  return { ...payload, url: scrubPath(payload.url), title: 'Shades', referrer: '' };
};

const load = () => {
  if (state !== 'idle') return;
  if (!configured() || optedOut()) {
    state = 'off';
    queue.length = 0;
    return;
  }
  state = 'loading';
  window.shadesAnalyticsBeforeSend = beforeSend;
  const script = document.createElement('script');
  script.defer = true;
  script.src = SCRIPT_SRC;
  script.dataset.websiteId = SITE_ID;
  script.dataset.autoTrack = 'false'; // page views are sent by trackPageview, never automatically
  script.dataset.doNotTrack = 'true';
  script.dataset.excludeSearch = 'true';
  script.dataset.excludeHash = 'true';
  script.dataset.beforeSend = 'shadesAnalyticsBeforeSend';
  script.onload = () => {
    state = 'ready';
    queue.splice(0).forEach(send);
  };
  script.onerror = () => {
    state = 'off'; // blocked or offline: analytics never affects the app
    queue.length = 0;
  };
  document.head.appendChild(script);
};

/** Start loading the provider once the page has loaded and gone idle (after the map's paint). */
export const initAnalytics = () => {
  if (typeof window === 'undefined' || state !== 'idle') return;
  if (!configured()) {
    if (!DEBUG) state = 'off';
    return;
  }
  const start = () =>
    'requestIdleCallback' in window ? window.requestIdleCallback(load, { timeout: 8000 }) : load();
  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
};

/** track(EVENTS.FIST_BUMP_SENT) · track(EVENTS.SHADE_PICKED, { shade: 'film' }) */
export const track = (name, props) => {
  const event = cleanEvent(name, props);
  if (!event) {
    if (DEBUG) console.warn(`[analytics] unknown event dropped: ${name}`);
    return;
  }
  if (!configured()) {
    if (DEBUG) console.debug('[analytics]', event.name, event.data);
    return;
  }
  if (state === 'off') return;
  if (state === 'ready') send(event);
  else if (queue.length < QUEUE_MAX) queue.push(event);
};

export default track;

/** A page view, for visitor counts. Only the scrubbed path is sent; admin pages aren't counted. */
export const trackPageview = (path) => {
  if (!configured() || state === 'off') return;
  const url = scrubPath(path);
  if (url.startsWith('/admin')) return;
  const view = { url };
  if (state === 'ready') send(view);
  else if (queue.length < QUEUE_MAX) queue.push(view);
};
