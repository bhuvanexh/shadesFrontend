// One-time TopoJSON → GeoJSON conversion at module load. Imported by both the
// 3D globe and the 2D map; the parsed feature collection is shared.
import { feature } from 'topojson-client';
import topology from '../assets/geo/countries-110m.json';

const collection = feature(topology, topology.objects.countries);

export const countriesGeo = collection;
export const countriesFeatures = collection.features;
