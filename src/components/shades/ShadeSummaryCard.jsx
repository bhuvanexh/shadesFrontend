import { Link } from 'react-router-dom';
import { PenLine } from 'lucide-react';
import { shadeRegistry } from '../../shades/registry';
import './shades.css';

/**
 * Read-only view of one filled shade: each list's ranked items (spec §8). Typographic: no cover
 * art on cards (spec §11.1). Tinted by the shade's own accent (Phase 11: the same cyan/pink/amber
 * as the share cards and the intro's shade chips), so a glance tells Music from Film from Books.
 */
const ShadeSummaryCard = ({ shade, editable = false }) => {
  const definition = shadeRegistry[shade.shade];
  if (!definition) return null;
  const Icon = definition.icon;
  const lists = definition.lists.filter((list) => shade.lists?.[list.id]?.length);

  return (
    <section
      className={`card-soft shade-summary-card shade-summary-card--${shade.shade} space-y-3`}
      aria-label={`${definition.name} shade`}
    >
      <header className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-800 inline-flex items-center gap-2.5">
          <span className="shade-summary-icon" aria-hidden="true">
            <Icon className="w-4 h-4" />
          </span>
          {definition.name}
        </h3>
        {editable && (
          <Link
            to={`/shades/${shade.shade}/edit`}
            className="shade-summary-edit text-xs inline-flex items-center gap-1"
          >
            <PenLine className="w-3 h-3" aria-hidden="true" /> Edit
          </Link>
        )}
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {lists.map((list) => (
          <div key={list.id} className="min-w-0">
            <p className="shade-summary-label">{list.label}</p>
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
