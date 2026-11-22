# Map boundary data

`indiaBoundary.json` contains the India feature from Natural Earth's 1:10m
Admin 0 Countries **India point-of-view** dataset, including islands. It is used
for the decorative globe highlight and fades out before street-level views.

Source: https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_10m_admin_0_countries_ind.geojson

Natural Earth data is public domain: https://www.naturalearthdata.com/about/terms-of-use/
The highlight intentionally follows India's boundary representation, including
the claimed Kashmir region (including Pakistan-administered Kashmir), as requested
for this project. The continuous country polygon prevents a glowing internal
seam along the Line of Control. This choice applies to the decorative overlay;
underlying Mapbox basemap data is supplied separately.

Dataset point-of-view documentation:
https://www.naturalearthdata.com/blog/admin-0-countries-point-of-views/
