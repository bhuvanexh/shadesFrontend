import { geoCentroid } from 'd3-geo';

// ── Country name lookup ───────────────────────────────────────────────────────
// Maps ISO 3166-1 numeric code (zero-padded to 3 chars) to a display name.
// Only countries large / prominent enough to be legible at zoom 0–2 are listed.
const COUNTRY_NAMES = {
  '004': 'Afghanistan', '012': 'Algeria',      '024': 'Angola',
  '032': 'Argentina',   '036': 'Australia',    '050': 'Bangladesh',
  '068': 'Bolivia',     '076': 'Brazil',       '116': 'Cambodia',
  '124': 'Canada',      '144': 'Sri Lanka',    '152': 'Chile',
  '156': 'China',       '170': 'Colombia',     '180': 'DR Congo',
  '818': 'Egypt',       '231': 'Ethiopia',     '246': 'Finland',
  '250': 'France',      '276': 'Germany',      '288': 'Ghana',
  '304': 'Greenland',   '340': 'Honduras',     '356': 'India',
  '360': 'Indonesia',   '364': 'Iran',         '368': 'Iraq',
  '380': 'Italy',       '392': 'Japan',        '404': 'Kenya',
  '410': 'S. Korea',    '398': 'Kazakhstan',   '418': 'Laos',
  '430': 'Liberia',     '434': 'Libya',        '450': 'Madagascar',
  '484': 'Mexico',      '496': 'Mongolia',     '504': 'Morocco',
  '508': 'Mozambique',  '516': 'Namibia',      '524': 'Nepal',
  '566': 'Nigeria',     '586': 'Pakistan',     '604': 'Peru',
  '608': 'Philippines', '616': 'Poland',       '643': 'Russia',
  '682': 'Saudi Arabia','706': 'Somalia',      '710': 'S. Africa',
  '724': 'Spain',       '729': 'Sudan',        '752': 'Sweden',
  '764': 'Thailand',    '792': 'Turkey',       '800': 'Uganda',
  '804': 'Ukraine',     '784': 'UAE',          '826': 'UK',
  '840': 'USA',         '858': 'Uruguay',      '704': 'Vietnam',
  '887': 'Yemen',       '894': 'Zambia',       '716': 'Zimbabwe',
  '040': 'Austria',     '100': 'Bulgaria',     '192': 'Cuba',
  '218': 'Ecuador',     '320': 'Guatemala',    '324': 'Guinea',
  '332': 'Haiti',       '466': 'Mali',         '478': 'Mauritania',
  '558': 'Nicaragua',   '591': 'Panama',       '600': 'Paraguay',
  '703': 'Slovakia',    '760': 'Syria',        '834': 'Tanzania',
  '862': 'Venezuela',   '894': 'Zambia',
};

// ── Centroid overrides ────────────────────────────────────────────────────────
// d3.geoCentroid returns the geometric centroid of the feature polygon.
// For countries that span the antimeridian or have disconnected territories,
// the geometric centroid lands in the ocean or a distant territory — override it.
const CENTROID_OVERRIDES = {
  '124': { lat: 56,  lng: -96  },  // Canada — centroid falls in Quebec otherwise
  '840': { lat: 39,  lng: -97  },  // USA — centroid near Kansas
  '643': { lat: 62,  lng: 96   },  // Russia — spans antimeridian
  '036': { lat: -26, lng: 134  },  // Australia
  '360': { lat: -2,  lng: 118  },  // Indonesia — centroid in ocean
  '076': { lat: -13, lng: -52  },  // Brazil
  '156': { lat: 36,  lng: 104  },  // China
  '356': { lat: 23,  lng: 79   },  // India
  '826': { lat: 54,  lng: -2   },  // UK
  '250': { lat: 46,  lng: 2    },  // France — without overseas territories
};

// ── Zoom visibility thresholds ────────────────────────────────────────────────
// At globe zoom (0) only the biggest / most recognisable countries are shown.
// At continent zoom (1) all listed countries are shown.
// At higher zoom levels we suppress country labels to avoid overlap with
// cluster labels that are the primary data layer.
const HIDE_ABOVE_ZOOM = 2;

/**
 * Build the label data array for react-globe.gl's native `labelsData` layer.
 * Returns [] when zoom is too high (labels would clutter the cluster view).
 *
 * @param {GeoJSON.Feature[]} features - country polygon features
 * @param {number} zoom - current zoom level (0–5)
 * @returns {{ lat: number, lng: number, name: string }[]}
 */
export const buildCountryLabels = (features, zoom = 0) => {
  if (zoom > HIDE_ABOVE_ZOOM) return [];

  const result = [];
  for (const f of features) {
    // The world-atlas TopoJSON stores country IDs as numbers; coerce to
    // zero-padded string for the lookup.
    const raw = f.id ?? f.properties?.iso_n3 ?? '';
    const id  = String(raw).padStart(3, '0');
    const name = COUNTRY_NAMES[id];
    if (!name) continue;

    const override = CENTROID_OVERRIDES[id];
    if (override) {
      result.push({ lat: override.lat, lng: override.lng, name });
      continue;
    }

    try {
      const [lng, lat] = geoCentroid(f);
      if (Number.isFinite(lng) && Number.isFinite(lat)) {
        result.push({ lat, lng, name });
      }
    } catch {
      // Skip features whose centroid cannot be computed (degenerate polygons).
    }
  }

  return result;
};
