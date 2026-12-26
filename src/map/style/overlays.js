// Our own layers on top of the basemap: the veil over everything outside NCR, the
// dotted NCR edge, and the clustered events source.
//
// Added once, on the map's 'load' event. Never re-added on a theme change.

import { NCR_RING, CLUSTER } from '../config';
import { LAYER_IDS } from './buildStyle';
import { SHADE_IDS } from '../../constants/shadeCatalog';
import indiaBoundary from '../data/indiaBoundary.json';
import { placesGeoJSON } from '../markers/places';
import { CITY_MAX_ZOOM, citiesGeoJSON } from '../markers/cities';
import { ZOOM } from '../config';
import { groupByVenue } from '../../events/venues';

// Mapbox-hosted glyphs (DECISIONS, Phase 3): GPU map text can't use Rajdhani unless it is
// uploaded to the Mapbox account. The UI around the map uses Rajdhani.
export const MAP_FONT = ['DIN Pro Medium', 'Arial Unicode MS Regular'];
/** Place names (localities, cities): heavier than usernames so the two never read alike. */
export const PLACE_FONT = ['DIN Pro Bold', 'Arial Unicode MS Bold'];

export const OVERLAY_IDS = {
  veil: 'veil',
  ring: 'ring',
  events: 'events',
  eventsHit: 'events-hit',
  eventsDots: 'events-dots',
  eventsRoom: 'events-room',
  indiaGlow: 'india-glow',
  indiaGlowLine: 'india-glow-line',
  indiaBorder: 'india-border',
  places: 'places',
  placeCore: 'place-core',
  placeLabels: 'place-labels',
  placeMajor: 'place-major',
  cities: 'cities',
  cityDots: 'city-dots',
  cityLabels: 'city-labels',
};

/**
 * World polygon with NCR punched out.
 *
 * A GeoJSON polygon's first ring is the outer boundary and subsequent rings are
 * holes, which must wind the opposite way — hence the reversed copy of NCR_RING.
 */
const veilGeoJSON = () => ({
  type: 'Feature',
  properties: {},
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [-180, -85],
        [180, -85],
        [180, 85],
        [-180, 85],
        [-180, -85],
      ],
      [...NCR_RING].reverse(),
    ],
  },
});

const ringGeoJSON = () => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'LineString', coordinates: NCR_RING },
});

export const emptyFeatureCollection = { type: 'FeatureCollection', features: [] };

export const addOverlays = (map, p, initialData = emptyFeatureCollection) => {
  // A country-shaped wash and a quiet border, visible only at globe scale.
  if (!map.getSource(OVERLAY_IDS.indiaGlow)) {
    map.addSource(OVERLAY_IDS.indiaGlow, { type: 'geojson', data: indiaBoundary });
    map.addLayer({
      id: OVERLAY_IDS.indiaGlow,
      type: 'fill',
      source: OVERLAY_IDS.indiaGlow,
      paint: { 'fill-color': p.ring, 'fill-opacity': 0 },
    });
    map.addLayer({
      id: OVERLAY_IDS.indiaGlowLine,
      type: 'line',
      source: OVERLAY_IDS.indiaGlow,
      paint: { 'line-color': p.ring, 'line-width': 5, 'line-blur': 4, 'line-opacity': 0 },
    });
    map.addLayer({
      id: OVERLAY_IDS.indiaBorder,
      type: 'line',
      source: OVERLAY_IDS.indiaGlow,
      layout: { 'line-join': 'round' },
      paint: { 'line-color': p.ring, 'line-width': 0.9, 'line-opacity': 0 },
    });
  }
  // ── Veil ───────────────────────────────────────────────────────────────
  if (!map.getSource(OVERLAY_IDS.veil)) {
    map.addSource(OVERLAY_IDS.veil, { type: 'geojson', data: veilGeoJSON() });
    // Below buildings, so NCR's own buildings still read at high zoom.
    map.addLayer(
      {
        id: OVERLAY_IDS.veil,
        type: 'fill',
        source: OVERLAY_IDS.veil,
        paint: { 'fill-color': p.veil, 'fill-opacity': p.veilOp },
      },
      map.getLayer(LAYER_IDS.buildings) ? LAYER_IDS.buildings : undefined,
    );
  }
  // The glow belongs above the world veil so it remains perceptible at night.
  map.moveLayer(OVERLAY_IDS.indiaGlow);
  map.moveLayer(OVERLAY_IDS.indiaGlowLine);
  map.moveLayer(OVERLAY_IDS.indiaBorder);

  // ── Dotted NCR edge ────────────────────────────────────────────────────
  if (!map.getSource(OVERLAY_IDS.ring)) {
    map.addSource(OVERLAY_IDS.ring, { type: 'geojson', data: ringGeoJSON() });
    map.addLayer({
      id: OVERLAY_IDS.ring,
      type: 'line',
      source: OVERLAY_IDS.ring,
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': p.ring,
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.5, 11, 4],
        'line-dasharray': [0.1, 2.2],
      },
    });
  }

  // ── Locality names (GPU text; not DOM markers) ─────────────────────────
  if (!map.getSource(OVERLAY_IDS.places)) {
    map.addSource(OVERLAY_IDS.places, { type: 'geojson', data: placesGeoJSON() });
    const label = (id, filter, minzoom, size, paint = {}) => ({
      id,
      type: 'symbol',
      source: OVERLAY_IDS.places,
      filter,
      minzoom,
      maxzoom: ZOOM.placesMax,
      layout: {
        'text-field': ['upcase', ['get', 'name']],
        'text-font': PLACE_FONT,
        'text-size': size,
        'text-letter-spacing': 0.14,
        'text-max-width': 8,
        'text-padding': 6,
        // A sign stands here: the name steps under, over or beside it.
        'text-variable-anchor': ['center', 'top', 'bottom', 'left', 'right'],
        'text-radial-offset': 1.7,
        'text-justify': 'auto',
      },
      paint: {
        'text-color': p.place,
        'text-halo-color': p.labelHalo,
        'text-halo-width': 1.4,
        'text-opacity': 0.9,
        ...paint,
      },
    });
    // Delhi, Gurugram, Noida from the city zoom; other localities once you're over the city.
    map.addLayer(
      label(OVERLAY_IDS.placeCore, ['==', ['get', 'core'], true], ZOOM.citiesMax, [
        'interpolate',
        ['linear'],
        ['zoom'],
        5,
        11,
        11,
        15,
      ]),
    );
    // The busiest places: from the moment the dots show, a size up and fully opaque.
    map.addLayer(
      label(
        OVERLAY_IDS.placeMajor,
        ['all', ['==', ['get', 'core'], false], ['==', ['get', 'major'], true]],
        ZOOM.majorPlacesMin,
        ['interpolate', ['linear'], ['zoom'], 10.5, 12, 14, 16],
        { 'text-opacity': 1, 'text-halo-width': 1.8 },
      ),
    );
    map.addLayer(
      label(
        OVERLAY_IDS.placeLabels,
        ['all', ['==', ['get', 'core'], false], ['==', ['get', 'major'], false]],
        ZOOM.placesMin,
        ['interpolate', ['linear'], ['zoom'], 11, 10, 14, 13],
      ),
    );
  }

  // ── Globe-level city pins ──────────────────────────────────────────────
  if (!map.getSource(OVERLAY_IDS.cities)) {
    map.addSource(OVERLAY_IDS.cities, { type: 'geojson', data: citiesGeoJSON() });
    // Delhi's pin hides once its own labels take over (citiesMax); other cities stay until
    // CITY_MAX_ZOOM. Cities that aren't live are faded; hover or tap shows "coming soon".
    const cityFilter = ['step', ['zoom'], true, ZOOM.citiesMax, ['!', ['get', 'live']]];
    map.addLayer({
      id: OVERLAY_IDS.cityDots,
      type: 'circle',
      source: OVERLAY_IDS.cities,
      maxzoom: CITY_MAX_ZOOM,
      filter: cityFilter,
      paint: {
        'circle-radius': ['case', ['get', 'live'], 6, 3.5],
        'circle-color': ['case', ['get', 'live'], p.ring, '#8a8f9c'],
        'circle-blur': 0.35,
        'circle-stroke-width': ['case', ['get', 'live'], 2, 0],
        'circle-stroke-color': p.ring,
        'circle-stroke-opacity': 0.35,
      },
    });
    map.addLayer({
      id: OVERLAY_IDS.cityLabels,
      type: 'symbol',
      source: OVERLAY_IDS.cities,
      maxzoom: CITY_MAX_ZOOM,
      filter: cityFilter,
      layout: {
        'text-field': ['get', 'name'],
        'text-font': PLACE_FONT,
        'text-size': [
          'interpolate',
          ['linear'],
          ['zoom'],
          3.5,
          ['case', ['get', 'live'], 14, 11],
          CITY_MAX_ZOOM,
          ['case', ['get', 'live'], 14, 16],
        ],
        'text-offset': [0, 1.1],
        'text-anchor': 'top',
        'text-allow-overlap': false,
      },
      paint: {
        'text-color': p.place,
        'text-halo-color': p.labelHalo,
        'text-halo-width': 1.4,
        'text-opacity': ['case', ['get', 'live'], 1, 0.45],
      },
    });
  }

  // ── Events (clustered) ─────────────────────────────────────────────────
  if (!map.getSource(OVERLAY_IDS.events)) {
    map.addSource(OVERLAY_IDS.events, {
      type: 'geojson',
      data: initialData,
      cluster: true,
      clusterRadius: CLUSTER.radius,
      clusterMaxZoom: CLUSTER.maxZoom,
      // Count events per shade within each cluster, so a bubble can show its top
      // 1–3 shade emojis without having to fetch the cluster's leaves.
      clusterProperties: {
        ...Object.fromEntries(
          SHADE_IDS.map((id) => [id, ['+', ['case', ['==', ['get', 'shade'], id], 1, 0]]]),
        ),
        // Plans, not points: one point can be a venue with several plans (Phase 11).
        plans: ['+', ['get', 'venueCount']],
      },
    });

    // Every unclustered event as a small amber GPU dot: the base of its DOM sign, and the
    // fallback when signs are capped (markers/signs.js MAX_DOM_SIGNS).
    map.addLayer({
      id: OVERLAY_IDS.eventsDots,
      type: 'circle',
      source: OVERLAY_IDS.events,
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 2.5, 14, 5],
        'circle-color': '#ffb547',
        'circle-blur': 0.2,
        'circle-stroke-width': 1,
        'circle-stroke-color': '#1a1208',
      },
    });

    // The space each sign takes, drawn as clear text in the layer above the place names, so the names
    // (which avoid each other and this) never sit behind a sign (Phase 56).
    map.addLayer({
      id: OVERLAY_IDS.eventsRoom,
      type: 'symbol',
      source: OVERLAY_IDS.events,
      minzoom: ZOOM.zoomedOut,
      layout: {
        'text-field': [
          'case',
          ['has', 'point_count'],
          '00 on',
          ['concat', ['slice', ['concat', ['get', 'shortLabel'], '000000'], 0, 12], ' 00:00 pm'],
        ],
        'text-font': PLACE_FONT,
        'text-size': 13,
        'text-max-width': 40,
        'text-padding': 10,
        'text-offset': [
          'case',
          ['has', 'point_count'],
          ['literal', [0, 0]],
          ['literal', [0, -1.9]],
        ],
        'text-allow-overlap': true,
      },
      paint: { 'text-opacity': 0 },
    });

    // Invisible, but load-bearing: this is what makes Mapbox fetch tiles for the
    // source. Without a layer referencing it, querySourceFeatures returns nothing
    // and no markers ever appear. The visible stickers are HTML markers.
    map.addLayer({
      id: OVERLAY_IDS.eventsHit,
      type: 'circle',
      source: OVERLAY_IDS.events,
      paint: { 'circle-radius': 1, 'circle-opacity': 0 },
    });
  }
};

/**
 * Events → GeoJSON. Keeps only what a marker or the card needs. Plans at the same place (within
 * 30 m) become ONE point (Phase 11): it carries the first plan's fields (live first, then soonest)
 * plus venueCount and venueIds, so the sign reads "Depot48 · 2 plans" and opens a short list.
 */
export const eventsToGeoJSON = (events = [], effectiveTime = Date.now()) => ({
  type: 'FeatureCollection',
  features: groupByVenue(events, { now: new Date(effectiveTime) }).map(
    ({ coords, events: here }) => {
      const e = here[0];
      return {
        type: 'Feature',
        id: e.id,
        geometry: { type: 'Point', coordinates: coords },
        properties: {
          venueCount: here.length,
          venueIds: here.map((x) => x.id).join(','),
          // Flat scalars only: Mapbox serialises feature properties across a worker
          // boundary, so nested objects come back as JSON strings. `price` is flattened
          // into two fields for that reason.
          id: e.id,
          title: e.title,
          shortLabel: e.shortLabel || String(e.title || '').slice(0, 12),
          effectiveTime,
          shade: e.shade,
          typeName: e.type?.name || e.typeName || 'Event',
          typeEmoji: e.type?.emoji || e.typeEmoji || '✨',
          typeColor: e.type?.color || e.typeColor || '',
          typeSlug: e.type?.slug || e.typeSlug || '',
          description: e.description || '',
          startsAt: e.startsAt,
          endsAt: e.endsAt || '',
          venueName: e.venueName,
          area: e.area || '',
          priceKind: e.price?.kind || 'unknown',
          priceAmount: e.price?.amountInr ?? -1,
          organiserHandle: e.organiserHandle || '',
          sourceUrl: e.sourceUrl || '',
          goingCount: e.goingCount ?? 0,
          interestCount: e.interestCount ?? 0,
          isSaved: Boolean(e.isSaved),
          isInterested: Boolean(e.isInterested),
          lng: e.location?.coordinates?.[0] ?? 0,
          lat: e.location?.coordinates?.[1] ?? 0,
        },
      };
    },
  ),
});

export default addOverlays;
