import MusicIcon from './MusicIcon';

const Section = ({ label, items }) => {
  if (!items?.length) return null;
  return (
    <div className="space-y-1">
      <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.slice(0, 8).map((item) => (
          <span key={item} className="pill">
            {item}
          </span>
        ))}
      </div>
    </div>
  );
};

const MusicCard = ({ data }) => (
  <article className="card-soft-sm space-y-3">
    <header className="flex items-center gap-2 text-periwinkle-700">
      <MusicIcon className="w-4 h-4" />
      <h3 className="font-semibold text-sm uppercase tracking-wider">Music</h3>
    </header>
    <Section label="Top artists" items={data?.artists} />
    <Section label="Genres" items={data?.genres} />
    <Section label="Songs" items={data?.songs} />
    {data?.moodDescription && (
      <p className="text-sm text-slate-600 italic">"{data.moodDescription}"</p>
    )}
  </article>
);

export default MusicCard;
