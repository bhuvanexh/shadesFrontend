import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { countriesGeo } from '../globe/geoData';

export const buildProjection = (width, height) =>
  geoNaturalEarth1().fitSize([width, height], countriesGeo);

export const buildPath = (projection) => geoPath().projection(projection);
