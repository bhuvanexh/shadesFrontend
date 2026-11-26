import { createContext, useContext } from 'react';

// What the events panels (Plans, an event, a group) need from the map shell (Phase 11): the
// loaded events and filters (shared with the globe), the viewer's location (kept on the device),
// and the actions that touch the map (fly to an event, near me) or need sign-in (I'm in, Save).
export const EventsContext = createContext(null);

export const useEventsShell = () => {
  const value = useContext(EventsContext);
  if (!value) throw new Error('useEventsShell must be used inside the map shell');
  return value;
};
