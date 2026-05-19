import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  activeShade: null,
  viewMode: '3d',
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
    setViewMode: (state, action) => {
      state.viewMode = action.payload;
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
  setViewMode,
  openProfileDrawer,
  closeProfileDrawer,
  setShadeSwitcherOpen,
} = uiSlice.actions;
export default uiSlice.reducer;
