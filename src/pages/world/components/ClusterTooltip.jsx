// Floating cluster label used by the World page when the user hovers a dot.
// react-globe.gl already renders HTML labels for clusters above the dots; this
// component is a manual fallback used by the List/2D modes if needed.
const ClusterTooltip = ({ x, y, label, count }) => {
  if (!label) return null;
  return (
    <div
      className="pointer-events-none absolute z-20"
      style={{ left: x, top: y, transform: 'translate(-50%, -110%)' }}
    >
      <div className="card-soft-sm py-1.5 px-3 text-xs font-medium text-slate-800">
        {label}
        {count != null && <span className="ml-2 text-slate-400">·  {count}</span>}
      </div>
    </div>
  );
};

export default ClusterTooltip;
