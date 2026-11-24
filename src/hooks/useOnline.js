import { useSyncExternalStore } from 'react';

// navigator.onLine as React state (Phase 9: offline behaviour).
const subscribe = (callback) => {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
};
const getSnapshot = () => navigator.onLine !== false;
const getServerSnapshot = () => true;

const useOnline = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

export default useOnline;
