import { createContext, useContext } from 'react';

/** Lets panel content change the sheet height, e.g. drop to peek while placing a map pin. */
export const PanelContext = createContext({ snap: 'full', setSnap: () => {}, close: () => {} });
export const usePanel = () => useContext(PanelContext);
