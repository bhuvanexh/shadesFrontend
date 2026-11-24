import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { OTHER_SHADE, SHADE_IDS, shadeRegistry } from '../../shades/registry';
import AuthShell from '../auth/AuthShell';
import '../../components/account/account.css';
import Soon from '../../components/feedback/Soon';

const safeNext = (raw) => (raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/');

/**
 * After the profile sheet (spec §5.1, Phase 2): "Fill one shade to open profiles" → choose a
 * shade → editor → back to where they were. Skippable.
 */
const Onboarding = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));

  return (
    <AuthShell
      title="Fill one shade"
      subtitle="Share a few favourites to open other people’s profiles and see how you match."
      wrapClassName="acct-sheet-wrap"
    >
      <div className="grid gap-2">
        {SHADE_IDS.map((id) => {
          const shade = shadeRegistry[id];
          return (
            <button
              key={id}
              type="button"
              className="acct-option flex items-center gap-3"
              onClick={() =>
                navigate(`/shades/${id}/edit?onboarding=1&next=${encodeURIComponent(next)}`)
              }
            >
              <shade.icon className="w-5 h-5" aria-hidden="true" />
              <span className="flex-1">
                <strong>{shade.name}</strong>
                <span className="block text-xs text-slate-500">
                  {shade.lists.map((l) => l.label).join(' · ')}
                </span>
              </span>
            </button>
          );
        })}
        <Soon
          as="div"
          className="acct-option flex items-center gap-3"
          aria-label={`${OTHER_SHADE.name}, coming soon`}
        >
          <OTHER_SHADE.icon className="w-5 h-5" aria-hidden="true" />
          <strong className="flex-1">{OTHER_SHADE.name}</strong>
        </Soon>
      </div>
      <Link to={next} replace className="btn-ghost w-full text-center block text-sm">
        Later
      </Link>
    </AuthShell>
  );
};

export default Onboarding;
