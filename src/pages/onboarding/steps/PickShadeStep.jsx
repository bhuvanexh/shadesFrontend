import { useDispatch } from 'react-redux';
import clsx from 'clsx';
import { shadeRegistry, SHADE_IDS } from '../../../shades/registry';
import {
  setPickedShade,
  setOnboardingStep,
  setFillMethod,
} from '../../../redux/slices/onboardingSlice';

const SHADE_BLURBS = {
  music: 'Songs, artists, the soundtrack of your hours.',
  cinema: 'Films that stayed with you, directors you trust.',
  books: 'What is on your nightstand, what shaped you.',
  hobbies: 'How you spend the unbooked time. Where you have wandered.',
  mood: 'One word for how you feel today.',
};

const PickShadeStep = () => {
  const dispatch = useDispatch();

  const pick = (id) => {
    dispatch(setPickedShade(id));
    dispatch(setFillMethod('manual'));
    dispatch(setOnboardingStep('fillShade'));
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <header className="text-center mb-10 space-y-2">
        <h1 className="text-3xl md:text-4xl font-semibold text-slate-800">
          To see the world in your shade, first share yours.
        </h1>
        <p className="text-slate-600">Pick a shade to unlock the world through it.</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {SHADE_IDS.map((id) => {
          const shade = shadeRegistry[id];
          const Icon = shade.icon;
          const featured = id === 'music';
          return (
            <button
              key={id}
              type="button"
              onClick={() => pick(id)}
              className={clsx(
                'card-soft text-left flex flex-col gap-3 transition-all duration-200 hover:shadow-soft-md hover:-translate-y-0.5',
                featured &&
                  'md:col-span-1 sm:scale-[1.02] ring-1 ring-periwinkle-200 shadow-soft-md',
              )}
            >
              <span
                className={clsx(
                  'w-10 h-10 rounded-soft-sm flex items-center justify-center',
                  featured
                    ? 'bg-periwinkle-100 text-periwinkle-700'
                    : 'bg-cream-100 text-slate-600',
                )}
              >
                <Icon className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-semibold text-slate-800">{shade.name}</h3>
                <p className="text-sm text-slate-600 mt-1">{SHADE_BLURBS[id]}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PickShadeStep;
