import clsx from 'clsx';

const OPTIONS = [
  { id: 'manual', label: 'Fill it yourself' },
  { id: 'link', label: 'Drop a link' },
];

const ShadeMethodToggle = ({ method, onChange, linkLabel }) => (
  <div className="inline-flex bg-cream-100 rounded-pill p-1 gap-1">
    {OPTIONS.map((opt) => {
      const active = method === opt.id;
      return (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange?.(opt.id)}
          className={clsx(
            'px-4 py-2 rounded-pill text-sm font-medium transition-all duration-200',
            active
              ? 'bg-white text-slate-800 shadow-soft'
              : 'text-slate-600 hover:text-slate-800',
          )}
        >
          {opt.id === 'link' && linkLabel ? linkLabel : opt.label}
        </button>
      );
    })}
  </div>
);

export default ShadeMethodToggle;
