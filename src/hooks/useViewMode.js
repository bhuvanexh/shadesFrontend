import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setViewMode } from '../redux/slices/uiSlice';

export const useViewMode = () => {
  const viewMode = useSelector((state) => state.ui.viewMode);
  const dispatch = useDispatch();
  const setMode = useCallback((mode) => dispatch(setViewMode(mode)), [dispatch]);
  return [viewMode, setMode];
};

export default useViewMode;
