import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  step: 'identity',
  pickedShade: null,
  fillMethod: null,
  pendingShadeId: null,
};

const onboardingSlice = createSlice({
  name: 'onboarding',
  initialState,
  reducers: {
    setOnboardingStep: (state, action) => {
      state.step = action.payload;
    },
    setPickedShade: (state, action) => {
      state.pickedShade = action.payload;
    },
    setFillMethod: (state, action) => {
      state.fillMethod = action.payload;
    },
    setPendingShadeId: (state, action) => {
      state.pendingShadeId = action.payload;
    },
    resetOnboarding: () => initialState,
  },
});

export const {
  setOnboardingStep,
  setPickedShade,
  setFillMethod,
  setPendingShadeId,
  resetOnboarding,
} = onboardingSlice.actions;
export default onboardingSlice.reducer;
