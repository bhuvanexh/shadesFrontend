import { useNavigate, useParams } from 'react-router-dom';
import { shadeRegistry } from '../../shades/registry';
import { useMatchingUsage, useRunMatch } from '../../api/matching';
import CoralButton from '../../components/buttons/CoralButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import Loader from '../../components/feedback/Loader';
import EmptyState from '../../components/feedback/EmptyState';
import MatchResultCard from './components/MatchResultCard';

const Matching = () => {
  const { shadeId } = useParams();
  const navigate = useNavigate();
  const shade = shadeRegistry[shadeId];
  const { data: usage } = useMatchingUsage();
  const run = useRunMatch(shadeId);

  if (!shade) {
    return (
      <div className="max-w-xl mx-auto pt-24 px-4">
        <EmptyState
          title="Unknown shade"
          description="Pick a shade from your profile to find your people in it."
        />
      </div>
    );
  }
  if (!shade.aiMatchEnabled) {
    return (
      <div className="max-w-xl mx-auto pt-24 px-4">
        <SecondaryButton onClick={() => navigate('/me')} className="text-xs mb-4">
          ← Back to your profile
        </SecondaryButton>
        <EmptyState
          title="No AI Match for this shade"
          description={`${shade.name} embeddings are too fuzzy for confident matches. Try Music, Cinema, or Books.`}
        />
      </div>
    );
  }

  const shadeUsage = usage?.[shadeId] || { used: 0, limit: 5, remaining: 5 };

  return (
    <div className="max-w-xl mx-auto pt-24 pb-12 px-4 space-y-6">
      <SecondaryButton onClick={() => navigate('/me')} className="text-xs">
        ← Back to your profile
      </SecondaryButton>
      <header className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-semibold text-slate-800">
          Find your people in {shade.name}
        </h1>
        <p className="text-sm text-slate-600">
          {shadeUsage.remaining} of {shadeUsage.limit} uses left this week.
        </p>
      </header>

      <CoralButton
        onClick={() => run.mutate()}
        disabled={shadeUsage.remaining === 0 || run.isPending}
      >
        {run.isPending ? 'Searching…' : 'Find matches'}
      </CoralButton>

      <div className="space-y-2">
        {run.isPending && (
          <div className="py-8 flex justify-center">
            <Loader label="Reading the embeddings" />
          </div>
        )}
        {Array.isArray(run.data) && run.data.length === 0 && (
          <EmptyState
            title="No matches yet"
            description="Not many people in this shade. Try again next week."
          />
        )}
        {Array.isArray(run.data) && run.data.length > 0 && (
          <ul className="space-y-2">
            {run.data.map((r) => (
              <li key={r.user?._id}>
                <MatchResultCard result={r} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Matching;
