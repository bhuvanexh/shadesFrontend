import { useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveShade } from '../redux/slices/uiSlice';

export const useActiveShade = () => {
  const activeShade = useSelector((state) => state.ui.activeShade);
  const dispatch = useDispatch();
  const setShade = useCallback((shadeId) => dispatch(setActiveShade(shadeId)), [dispatch]);
  return [activeShade, setShade];
};

export default useActiveShade;
