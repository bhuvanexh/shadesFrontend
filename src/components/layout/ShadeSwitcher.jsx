import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import clsx from 'clsx';
import { shadeRegistry, SHADE_IDS } from '../../shades/registry';
import { setActiveShade } from '../../redux/slices/uiSlice';
import { useMyShades } from '../../api/shades';

const ShadeSwitcher = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const activeShade = useSelector((s) => s.ui.activeShade);
  const { data: myShades = [] } = useMyShades();
  const unlockedSet = new Set(myShades.map((s) => s.shade));

  return (
    <div className="inline-flex flex-wrap gap-1.5 bg-white/70 backdrop-blur-soft rounded-pill px-1.5 py-1 shadow-soft">
      {SHADE_IDS.map((id) => {
        const shade = shadeRegistry[id];
        const Icon = shade.icon;
        const unlocked = unlockedSet.has(id);
        const active = activeShade === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              if (unlocked) dispatch(setActiveShade(id));
              else navigate(`/shades/${id}/unlock`);
            }}
            className={clsx(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-pill text-xs font-medium transition-colors',
              active
                ? 'bg-periwinkle-400 text-white shadow-soft'
                : 'text-slate-600 hover:bg-cream-100',
              !unlocked && 'opacity-60',
            )}
            aria-pressed={active}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{shade.name}</span>
            {!unlocked && <Lock className="w-3 h-3" />}
          </button>
        );
      })}
    </div>
  );
};

export default ShadeSwitcher;
