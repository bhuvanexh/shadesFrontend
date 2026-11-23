import { createContext, useContext } from 'react';

// Panels reach the one map (spec §7.1) through this ref: camera moves, and the venue pin used by
// "Submit an event" (pickPlace). It never creates a second map.
export const MapControlsContext = createContext({ current: null });
export const useMapControls = () => useContext(MapControlsContext);
