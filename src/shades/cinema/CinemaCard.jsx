import CinemaIcon from './CinemaIcon';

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

const CinemaCard = ({ data }) => (
  <article className="card-soft-sm space-y-3">
    <header className="flex items-center gap-2 text-coral-500">
      <CinemaIcon className="w-4 h-4" />
      <h3 className="font-semibold text-sm uppercase tracking-wider">Cinema</h3>
    </header>
    <Section label="Films" items={data?.films} />
    <Section label="Directors" items={data?.directors} />
    <Section label="Genres" items={data?.genres} />
    {data?.line && <p className="text-sm text-slate-600 italic">"{data.line}"</p>}
  </article>
);

export default CinemaCard;
