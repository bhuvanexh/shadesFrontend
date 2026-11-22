import { Link } from 'react-router-dom';
import { PenLine } from 'lucide-react';
import { shadeRegistry } from '../../shades/registry';
import './shades.css';

/**
 * Read-only view of one filled shade: each list's ranked items (spec §8). Typographic: no cover
 * art on cards (spec §11.1).
 */
const ShadeSummaryCard = ({ shade, editable = false }) => {
  const definition = shadeRegistry[shade.shade];
  if (!definition) return null;
  const Icon = definition.icon;
  const lists = definition.lists.filter((list) => shade.lists?.[list.id]?.length);

  return (
    <section className="card-soft space-y-3" aria-label={`${definition.name} shade`}>
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-800 inline-flex items-center gap-2">
          <Icon className="w-4 h-4" aria-hidden="true" /> {definition.name}
        </h3>
        {editable && (
          <Link
            to={`/shades/${shade.shade}/edit`}
            className="btn-ghost text-xs inline-flex items-center gap-1"
          >
            <PenLine className="w-3 h-3" aria-hidden="true" /> Edit
          </Link>
        )}
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {lists.map((list) => (
          <div key={list.id} className="min-w-0">
            <p className="text-xs uppercase tracking-wider text-slate-400 mb-1">{list.label}</p>
            <ol className="shade-summary-list">
              {shade.lists[list.id].map(({ rank, item }) => (
                <li key={rank}>
                  <span
                    className="truncate"
                    title={item.subtitle ? `${item.title} · ${item.subtitle}` : item.title}
                  >
                    {item.title}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
};

export default ShadeSummaryCard;
