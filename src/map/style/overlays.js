// Our own layers on top of the basemap: the veil over everything outside NCR, the
// dotted NCR edge, and the clustered events source.
//
// Added once, on the map's 'load' event. Never re-added on a theme change.

import { NCR_RING, CLUSTER } from '../config';
import { LAYER_IDS } from './buildStyle';
import { SHADE_IDS } from '../../constants/shadeCatalog';

export const OVERLAY_IDS = {
  veil: 'veil',
  ring: 'ring',
  events: 'events',
  eventsHit: 'events-hit',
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
      [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]],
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
      clusterProperties: Object.fromEntries(
        SHADE_IDS.map((id) => [id, ['+', ['case', ['==', ['get', 'shade'], id], 1, 0]]]),
      ),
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

/** Events → GeoJSON. Keeps only what a marker or the card needs. */
export const eventsToGeoJSON = (events = [], effectiveTime = Date.now()) => ({
  type: 'FeatureCollection',
  features: events.map((e) => ({
    type: 'Feature',
    id: e.id,
    geometry: e.location,
    properties: {
      // Flat scalars only: Mapbox serialises feature properties across a worker
      // boundary, so nested objects come back as JSON strings. `price` is flattened
      // into two fields for that reason.
      id: e.id,
      title: e.title,
      shortLabel: e.shortLabel || String(e.title || '').slice(0, 12),
      effectiveTime,
      shade: e.shade,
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
      lng: e.location?.coordinates?.[0] ?? 0,
      lat: e.location?.coordinates?.[1] ?? 0,
    },
  })),
});

export default addOverlays;
