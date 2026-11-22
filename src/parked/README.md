# Parked components

Code that still works and still compiles, but is **not linked from navigation** and is
**not being developed**. Kept because v2 may want it back — see `docs/PRODUCT.md` §11.

| File           | Was                                      | Status                                                                                                                                                             |
| -------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ListView.jsx` | The v1 list view at `/world` (list mode) | Parked. `PRODUCT.md` §11 notes it "may return as an events list" — likely rebuilt against `GET /events` rather than the parked `/feed` endpoint it currently calls |

Also parked, but left in place rather than moved here:

- **`src/map2d/`** — the v1 2D map. Self-contained after Phase 2: `geoData.js` and
  `useClusterShuffle.js` moved in from the deleted `src/globe/`, so it no longer
  depends on anything that was removed.
- **`src/pages/matching/`** — AI Match UI. Its route still exists but nothing links to it.

## Why these were not deleted

The Phase 2 prompt asked to delete `src/globe/` and `pages/world/` while explicitly
keeping the 2D map and list view. Those instructions overlapped: `ListView.jsx` lived
inside `pages/world/components/`, and `map2d/` imported two modules from `src/globe/`.
Resolution: move the survivors out first, then delete the two directories. Nothing that
was meant to be kept was lost, and nothing deleted is still imported.

`ProfileBody.jsx` and `ProfileDrawer.jsx` also came out of `pages/world/components/`, but
they are **not parked** — `ProfileBody` is used live by `pages/profile/PublicProfile.jsx`,
and Phase 5 needs a profile drawer for the people layer. Both now live in
`src/components/data-display/`.
