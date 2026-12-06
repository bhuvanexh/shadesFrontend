/**
 * The one panel header (Phase 38), in the intro's style: a mono kicker with a katakana tag in the
 * panel's accent, a display-font title with one word lit in neon, and an optional muted line.
 *   kana, kicker  — the tag line (either may be empty)
 *   title         — a string or a node; `accent` lights one word of a string title
 *   sub           — the muted line under the title
 *   size          — 'md' (pages) or 'sm' (half sheets: preview, area, lists)
 *   as            — the title's tag (h1 for pages, h2 inside another page)
 *   accentColor   — a CSS colour for the kana and the lit word (defaults to the shade accent, or pink)
 */
const lit = (title, accent) => {
  if (typeof title !== 'string' || !accent) return title;
  const at = title.indexOf(accent);
  if (at < 0) return title;
  return (
    <>
      {title.slice(0, at)}
      <em>{accent}</em>
      {title.slice(at + accent.length)}
    </>
  );
};

const PanelHead = ({
  kana,
  kicker,
  title,
  accent,
  sub,
  size = 'md',
  as: Tag = 'h1',
  accentColor,
  className = '',
  titleClassName = '',
  children,
}) => (
  <header
    className={`ph ph--${size} ${className}`.trim()}
    style={accentColor ? { '--ph-accent': accentColor } : undefined}
  >
    {(kana || kicker) && (
      <p className="ph-kicker">
        {kana && <span className="ph-kana">{kana}</span>}
        {kicker && <span>{kicker}</span>}
      </p>
    )}
    {title !== undefined && title !== null && (
      <Tag className={`ph-title ${titleClassName}`.trim()}>{lit(title, accent)}</Tag>
    )}
    {sub && <p className="ph-sub">{sub}</p>}
    {children}
  </header>
);

export default PanelHead;
