import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  activeShade: null,
  // Theme override for the time-of-day palette. 'auto' follows the current IST
  // band; any other value pins that theme. Persisted via redux-persist, so a
  // choice survives reloads (PRODUCT.md §2.4).
  themeMode: 'auto',
  profileDrawer: { open: false, userId: null, username: null },
  shadeSwitcherOpen: false,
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
  },
});

export const {
  setActiveShade,
  setThemeMode,
  openProfileDrawer,
  closeProfileDrawer,
  setShadeSwitcherOpen,
} = uiSlice.actions;
export default uiSlice.reducer;
