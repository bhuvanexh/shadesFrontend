import { animate } from 'framer-motion';
import { GLOBE_TOKENS } from '../theme/globeTokens';

const TOP_LABEL_CAP = 80;

// ── Label element construction ────────────────────────────────────────────────
//
// Each cluster label is a pill with three parts:
//   [● dot]  [text span]  [count badge]
//
// The dot is shade-coloured (periwinkle / coral / sage depending on shade).
// The text span is updated IN-PLACE via updateTextInElement() — we never
// rebuild the element just to change text.
// The count badge shows when count > 1 and uses abbreviated notation (1.2k).
//
// Positioning: `translate(-50%, calc(-100% - 12px))` centres the pill above
// the cluster point using a FIXED pixel gap instead of a percentage offset.
// Percentage offsets behave unpredictably at extreme zoom scales where the
// CSS perspective transform makes elements appear very large or very small.

const pillStyle = (accentColor) => `
  pointer-events: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transform: translate(-50%, calc(-100% - 12px));
  background: ${GLOBE_TOKENS.labelBackground};
  color: ${GLOBE_TOKENS.labelTextColor};
  border: 1px solid ${GLOBE_TOKENS.labelBorder};
  padding: 5px 10px 5px 7px;
  border-radius: 9999px;
  font-size: 11px;
  font-weight: 600;
  font-family: Manrope, Inter, sans-serif;
  white-space: nowrap;
  box-shadow: 0 4px 18px rgba(149,156,213,0.20), 0 1px 4px rgba(0,0,0,0.05);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  letter-spacing: 0.015em;
  line-height: 1;
`;

const dotStyle = (accentColor) => `
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: ${accentColor};
  flex-shrink: 0;
  box-shadow: 0 0 0 2px ${accentColor}30;
`;

const badgeStyle = `
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 17px;
  height: 15px;
  padding: 0 3px;
  border-radius: 9999px;
  background: rgba(149,156,213,0.15);
  color: rgba(44,51,68,0.55);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0;
  flex-shrink: 0;
`;

const formatCount = (n) => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}k`;
  return String(n);
};

/**
 * Build the DOM element for one cluster label.
 * Called once per cluster when htmlElementsData changes.
 *
 * @param {{ id, count, initialText, accentColor }} opts
 * @returns {HTMLElement}
 */
export const buildLabelElement = ({ count = 1, initialText = '', accentColor }) => {
  const color = accentColor || GLOBE_TOKENS.shadeColors.default;

  const el = document.createElement('div');
  el.style.cssText = pillStyle(color);

  // Shade-coloured accent dot
  const dot = document.createElement('span');
  dot.style.cssText = dotStyle(color);
  el.appendChild(dot);

  // Label text — updated in-place by updateTextInElement
  const textSpan = document.createElement('span');
  textSpan.className = 'lbl-text';
  textSpan.textContent = initialText || (count > 0 ? formatCount(count) : '');
  el.appendChild(textSpan);

  // Count badge (hidden when count ≤ 1)
  if (count > 1) {
    const badge = document.createElement('span');
    badge.style.cssText = badgeStyle;
    badge.textContent = formatCount(count);
    el.appendChild(badge);
  }

  return el;
};

// ── Deep-zoom marker card ─────────────────────────────────────────────────────
//
// At zoom ≥ 4 a cluster is rendered as a richer, TAPPABLE card instead of the
// bare dot + pill. It shows SHADE CONTENT ONLY (top artist / film / book /
// hobby / mood word) sourced from the cluster's label pool — never a username
// or avatar. Identity is revealed only after the tap opens the ProfileDrawer
// (PRODUCT §2.3, §8.4).
//
// Structure: an outer positioner (handles the translate above the point, so the
// scale animation can't clobber it) wrapping an inner card (handles styling,
// pointer events, and the scale-in).

const cardOuterStyle = `
  pointer-events: none;
  transform: translate(-50%, calc(-100% - 14px));
`;

const cardInnerStyle = (accentColor) => `
  pointer-events: auto;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  transform-origin: bottom center;
  background: ${GLOBE_TOKENS.labelBackground};
  color: ${GLOBE_TOKENS.labelTextColor};
  border: 1px solid ${accentColor}3D;
  padding: 7px 12px;
  border-radius: 14px;
  font-size: 12px;
  font-weight: 600;
  font-family: Manrope, Inter, sans-serif;
  white-space: nowrap;
  box-shadow: 0 8px 28px rgba(149,156,213,0.20), 0 2px 6px rgba(0,0,0,0.05);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  letter-spacing: 0.01em;
  line-height: 1;
`;

const cardDotStyle = (accentColor) => `
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${accentColor};
  flex-shrink: 0;
  box-shadow: 0 0 0 3px ${accentColor}26;
`;

const cardTextStyle = `
  display: inline-block;
  max-width: 168px;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
`;

/**
 * Build a tappable deep-zoom marker card for one cluster.
 * @param {{ count, initialText, accentColor, onClick }} opts
 * @returns {HTMLElement} outer positioner element
 */
export const buildMarkerCard = ({ count = 1, initialText = '', accentColor, onClick }) => {
  const color = accentColor || GLOBE_TOKENS.shadeColors.default;

  const outer = document.createElement('div');
  outer.style.cssText = cardOuterStyle;

  const card = document.createElement('div');
  card.style.cssText = cardInnerStyle(color);

  const dot = document.createElement('span');
  dot.style.cssText = cardDotStyle(color);
  card.appendChild(dot);

  // Shade content — updated in-place by updateTextInElement (same .lbl-text
  // contract as the pill), so the shuffle can still rotate a small cluster's
  // entries without a DOM rebuild.
  const textSpan = document.createElement('span');
  textSpan.className = 'lbl-text';
  textSpan.style.cssText = cardTextStyle;
  textSpan.textContent = initialText || (count > 0 ? formatCount(count) : '');
  card.appendChild(textSpan);

  if (count > 1) {
    const badge = document.createElement('span');
    badge.style.cssText = badgeStyle;
    badge.textContent = formatCount(count);
    card.appendChild(badge);
  }

  if (typeof onClick === 'function') {
    card.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick();
    });
  }

  outer.appendChild(card);

  // Scale-in via Framer Motion's imperative API — mirrors the LABEL_SWAP preset
  // (scale 0.96→1, fade in) in the 200–400ms band. Targets the inner card so
  // the outer translate that positions it stays untouched.
  card.style.opacity = '0';
  animate(
    card,
    { opacity: [0, 1], scale: [0.96, 1] },
    { duration: 0.32, ease: 'easeOut' },
  );

  return outer;
};

/**
 * Update only the `.lbl-text` child span in-place.
 * Never rebuilds the element — avoids the teardown gap that causes flickering.
 */
export const updateTextInElement = (el, text) => {
  if (!el || !text) return;
  const span = el.querySelector('.lbl-text');
  if (span && span.textContent !== text) {
    span.textContent = text;
  }
};

/** Return the top-N largest clusters for labelling. */
export const selectTopForLabels = (pointsData) => {
  if (!Array.isArray(pointsData)) return [];
  return [...pointsData]
    .sort((a, b) => (b.count || 0) - (a.count || 0))
    .slice(0, TOP_LABEL_CAP);
};
