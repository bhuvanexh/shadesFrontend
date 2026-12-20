// A random id this browser keeps (Phase 41), sent only with shooting-star requests so the server can
// count "this phone" (limits, one catch each, "your stars") without an account. It says nothing about
// the person and is hashed on arrival.
const KEY = 'shades_device_id';
let memo = null;

const fresh = () =>
  globalThis.crypto?.randomUUID?.() ||
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

export const deviceId = () => {
  if (memo) return memo;
  try {
    memo = window.localStorage.getItem(KEY);
    if (!memo || !/^[A-Za-z0-9-]{16,64}$/.test(memo)) {
      memo = fresh();
      window.localStorage.setItem(KEY, memo);
    }
  } catch {
    memo = memo || fresh();
  }
  return memo;
};
