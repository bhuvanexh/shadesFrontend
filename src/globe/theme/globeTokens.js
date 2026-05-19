export const GLOBE_TOKENS = {
  // Sphere
  globeColor:         '#B0B6F9',     // periwinkle-300 (water)
  backgroundColor:    'rgba(0, 0, 0, 0)',
  atmosphereColor:    '#959CD5',     // periwinkle-400
  atmosphereAltitude: 0.15,

  // Continents (extruded GeoJSON polygons)
  continentColor:       '#A8D5BA',   // sage-300
  continentSideColor:   '#88BC9C',   // sage-400
  continentStrokeColor: 'rgba(0, 0, 0, 0)',
  continentAltitude:    0.005,

  // Country borders (subtle)
  countryBorderColor: 'rgba(81, 90, 117, 0.3)',
  countryBorderWidth: 0.5,

  // User dots
  dotColor:        '#FF8B73',        // coral-400
  dotRadius:       0.4,
  clusterDotColor: '#FF8B73',
  clusterDotScale: (count) => 0.4 + Math.log(count + 1) * 0.3,

  // Labels
  labelBackground: '#FAF8F3',
  labelTextColor:  '#2C3344',
  labelBorder:     'rgba(149, 156, 213, 0.2)',
};
