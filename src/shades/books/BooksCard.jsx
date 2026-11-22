import BooksIcon from './BooksIcon';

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

const BooksCard = ({ data }) => (
  <article className="card-soft-sm space-y-3">
    <header className="flex items-center gap-2 text-sage-500">
      <BooksIcon className="w-4 h-4" />
      <h3 className="font-semibold text-sm uppercase tracking-wider">Books</h3>
    </header>
    <Section label="Top books" items={data?.books} />
    <Section label="Authors" items={data?.authors} />
    <Section label="Genres" items={data?.genres} />
    {data?.currentlyReading && (
      <p className="text-sm text-slate-600">
        Currently reading: <span className="italic">{data.currentlyReading}</span>
      </p>
    )}
  </article>
);

export default BooksCard;
