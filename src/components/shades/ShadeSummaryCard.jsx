import { Link } from 'react-router-dom';
import { ExternalLink, PenLine } from 'lucide-react';
import { appleMusicUrl } from '../../api/itunes';
import { shadeRegistry } from '../../shades/registry';
import Cover from './Cover';
import './shades.css';

/**
 * Read-only view of one filled shade: each list's ranked items (spec §8), each with a tile
 * (cover, or a stand-in; artists, directors and authors get initials) and its subtitle. Tinted by the shade's own accent (Phase 11: the same cyan/pink/amber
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
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {lists.map((list) => {
          const entries = shade.lists[list.id];
          return (
            <div key={list.id} className="min-w-0">
              <p className="shade-summary-label">{list.label}</p>
              <ol className="shade-summary-list">
                {entries.map(({ rank, item }) => (
                  <li key={rank}>
                    <Cover url={item.thumbUrl} kind={item.kind} title={item.title} size={44} />
                    <span
                      className="shade-summary-text"
                      title={item.subtitle ? `${item.title} · ${item.subtitle}` : item.title}
                    >
                      <span className="shade-summary-title">{item.title}</span>
                      {item.subtitle && <span className="shade-summary-sub">{item.subtitle}</span>}
                    </span>
                    {appleMusicUrl(item) && (
                      <a
                        className="shade-summary-apple"
                        href={appleMusicUrl(item)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Listen to ${item.title} on Apple Music`}
                        title="Listen on Apple Music"
                      >
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default ShadeSummaryCard;
