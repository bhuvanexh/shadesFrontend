import { GLOBE_TOKENS } from '../theme/globeTokens';

const TOP_LABEL_CAP = 100;

// Stable, module-scope htmlElement renderer. react-globe.gl re-evaluates
// htmlElement when its reference changes; keeping this hoisted avoids
// unnecessary teardown + re-creation of every label node on every render.
const buildLabelEl = (p) => {
  const text = p?.currentLabel || `${p?.count || 1}`;
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText = `
    pointer-events: none;
    transform: translate(-50%, -110%);
    background: ${GLOBE_TOKENS.labelBackground};
    color: ${GLOBE_TOKENS.labelTextColor};
    border: 1px solid ${GLOBE_TOKENS.labelBorder};
    padding: 4px 10px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 500;
    font-family: Manrope, Inter, sans-serif;
    white-space: nowrap;
    box-shadow: 0 4px 20px rgba(149, 156, 213, 0.16);
    animation: labelFade 0.4s ease-out;
  `;
  return el;
};

// Cap labels to top-N clusters so the DOM doesn't choke.
export const selectTopForLabels = (pointsData) => {
  if (!Array.isArray(pointsData)) return [];
  return [...pointsData]
    .sort((a, b) => (b.count || 0) - (a.count || 0))
    .slice(0, TOP_LABEL_CAP);
};

export const buildLabelsProps = ({ pointsData }) => ({
  htmlElementsData: selectTopForLabels(pointsData),
  htmlAltitude: 0.04,
  htmlElement: buildLabelEl,
});
