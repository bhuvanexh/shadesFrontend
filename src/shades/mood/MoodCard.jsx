import MoodIcon from './MoodIcon';

const MoodCard = ({ data }) => (
  <article className="card-soft-sm space-y-2">
    <header className="flex items-center gap-2 text-coral-500">
      <MoodIcon className="w-4 h-4" />
      <h3 className="font-semibold text-sm uppercase tracking-wider">Mood</h3>
    </header>
    {data?.mood && (
      <p className="text-lg font-semibold text-slate-800">{data.mood}</p>
    )}
    {data?.description && (
      <p className="text-sm text-slate-600">{data.description}</p>
    )}
  </article>
);

export default MoodCard;
