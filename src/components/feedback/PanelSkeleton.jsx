/**
 * Placeholder rows while a panel loads (Phase 9 polish). Opacity-only pulse, still with reduced
 * motion (styles in theme/noir.css).
 */
const PanelSkeleton = ({ rows = 4, label = 'Loading' }) => (
  <div className="panel-skeleton" role="status" aria-label={label}>
    <span className="panel-skeleton-title" />
    {Array.from({ length: rows }, (_, i) => (
      <span key={i} className="panel-skeleton-row" />
    ))}
  </div>
);

export default PanelSkeleton;
