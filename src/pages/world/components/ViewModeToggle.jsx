import { useDispatch } from 'react-redux';
import { Globe, Map, List } from 'lucide-react';
import clsx from 'clsx';
import { setViewMode } from '../../../redux/slices/uiSlice';
import useViewMode from '../../../hooks/useViewMode';

const MODES = [
  { id: '3d', label: '3D', icon: Globe },
  { id: '2d', label: '2D', icon: Map },
  { id: 'list', label: 'List', icon: List },
];

const ViewModeToggle = () => {
  const dispatch = useDispatch();
  const [viewMode] = useViewMode();

  return (
    <div className="inline-flex bg-white/70 backdrop-blur-soft rounded-pill p-1 shadow-soft">
      {MODES.map(({ id, label, icon: Icon }) => {
        const active = viewMode === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => dispatch(setViewMode(id))}
            className={clsx(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill text-xs font-medium transition-colors',
              active ? 'bg-periwinkle-400 text-white' : 'text-slate-600 hover:bg-cream-100',
            )}
            aria-pressed={active}
            aria-label={`${label} view`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ViewModeToggle;
