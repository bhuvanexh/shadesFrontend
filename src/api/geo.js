import axiosClient from '../redux/axiosClient';

// Place search for picking a location. Sends TEXT ONLY: no proximity hint and no coordinates,
// because the user's own position must never reach the server (spec §4.5). The results carry
// place coordinates, which the client snaps to a ~1 km cell on the device (utils/personCell.js).
// There is deliberately no reverse-geocode call here: naming a location happens server-side,
// from the cell centre.
export const geoApi = {
  search: (q) => axiosClient.get('/geo/search', { params: { q } }).then((r) => r.data),
};
