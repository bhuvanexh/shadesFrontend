import HobbiesIcon from './HobbiesIcon';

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

const HobbiesCard = ({ data }) => (
  <article className="card-soft-sm space-y-3">
    <header className="flex items-center gap-2 text-sage-500">
      <HobbiesIcon className="w-4 h-4" />
      <h3 className="font-semibold text-sm uppercase tracking-wider">Hobbies & Travel</h3>
    </header>
    <Section label="Hobbies" items={data?.hobbies} />
    <Section label="Places visited" items={data?.placesVisited} />
    <Section label="Bucket list" items={data?.bucketList} />
    {data?.oneLiner && <p className="text-sm text-slate-600 italic">"{data.oneLiner}"</p>}
  </article>
);

export default HobbiesCard;
