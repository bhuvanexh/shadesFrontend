// Map colours per theme. Ported verbatim from docs/prototype/ncr-map-prototype.html —
// these values are the approved design, not suggestions.
//
// UI colours live separately, as CSS custom properties in tokens.css. The split is
// deliberate: a theme swap must not rebuild class names, and the map needs imperative
// setPaintProperty calls (see style/paint.js).

export const PALETTE = {
  dawn: {
    land: '#ffe6dc',
    water: '#a9d4ff',
    park: '#c8efc0',
    road: '#ffffff',
    roadMinor: '#fff1ea',
    building: '#ffcfc0',
    border: '#e7a9b8',
    veil: '#ffd9e2',
    veilOp: 0.55,
    ring: '#ff5c8a',
    fog: {
      color: '#ffe0d6',
      'high-color': '#ffb0c8',
      'space-color': '#f8c4d8',
      'horizon-blend': 0.08,
      'star-intensity': 0,
    },
  },
  day: {
    land: '#eef5e3',
    water: '#86ceff',
    park: '#bbe7a0',
    road: '#ffffff',
    roadMinor: '#f7faef',
    building: '#dde8cf',
    border: '#a9bfd8',
    veil: '#e3ecf7',
    veilOp: 0.5,
    ring: '#3d7bff',
    fog: {
      color: '#eaf5ff',
      'high-color': '#8fcaff',
      'space-color': '#c4e4ff',
      'horizon-blend': 0.06,
      'star-intensity': 0,
    },
  },
  dusk: {
    land: '#4b3572',
    water: '#2c2766',
    park: '#5c4a8c',
    road: '#ff9f6b',
    roadMinor: '#6d5294',
    building: '#6a4d90',
    border: '#8a6fb0',
    veil: '#1e1236',
    veilOp: 0.55,
    ring: '#ffa24c',
    fog: {
      color: '#ff9e8a',
      'high-color': '#8c5ad8',
      'space-color': '#28164e',
      'horizon-blend': 0.12,
      'star-intensity': 0.25,
    },
  },
  night: {
    land: '#16204a',
    water: '#0a1130',
    park: '#1b2a57',
    road: '#ffc15e',
    roadMinor: '#243466',
    building: '#23326a',
    border: '#34458a',
    veil: '#04060f',
    veilOp: 0.6,
    ring: '#ffd166',
    fog: {
      color: '#1c2760',
      'high-color': '#0c1235',
      'space-color': '#03040d',
      'horizon-blend': 0.1,
      'star-intensity': 0.8,
    },
  },
};

export default PALETTE;
