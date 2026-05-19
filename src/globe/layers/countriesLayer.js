import { GLOBE_TOKENS } from '../theme/globeTokens';

export const buildCountriesProps = (features) => ({
  polygonsData: features,
  polygonCapColor: () => GLOBE_TOKENS.continentColor,
  polygonSideColor: () => GLOBE_TOKENS.continentSideColor,
  polygonStrokeColor: () => GLOBE_TOKENS.countryBorderColor,
  polygonAltitude: GLOBE_TOKENS.continentAltitude,
});
