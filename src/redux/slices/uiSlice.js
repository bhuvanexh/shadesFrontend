import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  activeShade: null,
  // Theme override: 'day' or 'night' (spec §15). Persisted via redux-persist, so a
  // choice survives reloads. Night is the default.
  themeMode: 'night',
  // Which half of a profile is open: 'shades' or 'events' (remembered per device).
  profileTab: 'shades',
  profileDrawer: { open: false, userId: null, username: null },
  shadeSwitcherOpen: false,
  // Fireflies drifting over the map (Phase 41): on unless this device hid them.
  firefliesOn: true,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setActiveShade: (state, action) => {
      state.activeShade = action.payload;
    },
    setThemeMode: (state, action) => {
      state.themeMode = action.payload;
    },
    setProfileTab: (state, action) => {
      state.profileTab = action.payload === 'events' ? 'events' : 'shades';
    },
    openProfileDrawer: (state, action) => {
      const payload = action.payload || {};
      const userId = typeof payload === 'string' ? payload : payload.userId || null;
      const username = typeof payload === 'string' ? null : payload.username || null;
      state.profileDrawer = { open: true, userId, username };
    },
    closeProfileDrawer: (state) => {
      state.profileDrawer = { open: false, userId: null, username: null };
    },
    setShadeSwitcherOpen: (state, action) => {
      state.shadeSwitcherOpen = action.payload;
    },
    setFirefliesOn: (state, action) => {
      state.firefliesOn = Boolean(action.payload);
    },
  },
});

export const {
  setActiveShade,
  setThemeMode,
  setProfileTab,
  openProfileDrawer,
  closeProfileDrawer,
  setShadeSwitcherOpen,
  setFirefliesOn,
} = uiSlice.actions;
export default uiSlice.reducer;
