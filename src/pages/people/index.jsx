import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useClusters, globeApi } from '../../api/globe';
import { DELHI } from '../../map/config';
import buildStyle from '../../map/style/buildStyle';
import paint from '../../map/style/paint';
import addTrafficLights from '../../map/trafficLights';
import ThemeDial from '../../components/map-ui/ThemeDial';
import toast from 'react-hot-toast';
import PALETTES from '../../theme/palettes';
import useTimeTheme from '../../theme/useTimeTheme';
import './people.css';

const PEOPLE_SHADES = [
  { id: 'music', name: 'Music', emoji: '🎸', color: '#b9a8ff' },
  { id: 'cinema', name: 'Cinema', emoji: '🎬', color: '#ff9ccb' },
  { id: 'books', name: 'Books', emoji: '📚', color: '#9fe0d6' },
  { id: 'hobbies', name: 'Hobbies', emoji: '🧭', color: '#8ee8b0' },
  { id: 'mood', name: 'Current mood', emoji: '☁️', color: '#ff9ccb' },
];

export const PeopleGlobe = () => {
  const token = import.meta.env.VITE_MAPBOX_TOKEN;
  const user = useSelector((state) => state.auth.user);
  const { theme, mode, setMode } = useTimeTheme();
  const [shade, setShade] = useState('mood');
  const [view, setView] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const container = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]);
  const trafficRef = useRef(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const profileRequestRef = useRef(0);
  const closeProfile = () => {
    profileRequestRef.current += 1;
    setProfile(null);
    setLoadingProfile(false);
  };
  const query = useClusters({ shade, zoom: view?.zoom, bbox: view?.bbox });

  useEffect(() => {
    if (!token || !container.current) return undefined;
    mapboxgl.accessToken = token;
    const map = new mapboxgl.Map({
      container: container.current,
      style: buildStyle(PALETTES[theme]),
      projection: 'globe',
      ...DELHI,
      antialias: true,
      attributionControl: true,
    });
    mapRef.current = map;
    const update = () => {
      const bounds = map.getBounds();
      const zoom = Math.max(0, Math.min(5, Math.floor((map.getZoom() - 1) / 2.2)));
      setView({
        bbox: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
        zoom,
      });
    };
    map.on('load', () => {
      paint(map, PALETTES[themeRef.current], themeRef.current);
      trafficRef.current = addTrafficLights(map, container.current, themeRef.current);
      update();
    });
    map.on('moveend', update);
    return () => {
      profileRequestRef.current += 1;
      trafficRef.current?.destroy();
      trafficRef.current = null;
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, [token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !trafficRef.current) return;
    paint(map, PALETTES[theme], theme);
    trafficRef.current?.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = (query.data || []).map((cluster) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'people-dot';
      button.setAttribute('role', 'button');
      button.textContent = cluster.userId ? '✦' : String(cluster.count);
      button.setAttribute(
        'aria-label',
        cluster.userId ? 'Open person shade' : `${cluster.count} people, zoom in`,
      );
      button.title = cluster.labels?.slice(0, 3).join(' · ') || 'Explore this shade';
      button.addEventListener('click', async (event) => {
        event.stopPropagation();
        if (!cluster.userId) {
          map.easeTo({
            center: cluster.centroid,
            zoom: Math.min(16, map.getZoom() + 2),
            duration: 900,
          });
          return;
        }
        const request = ++profileRequestRef.current;
        setProfile(null);
        setLoadingProfile(true);
        try {
          const result = await globeApi.getUserShade({ userId: cluster.userId, shade });
          if (profileRequestRef.current === request) setProfile(result);
        } catch {
          if (profileRequestRef.current === request)
            toast.error('Could not open this shade. Please try again.');
        } finally {
          if (profileRequestRef.current === request) setLoadingProfile(false);
        }
      });
      return new mapboxgl.Marker({ element: button, anchor: 'center' })
        .setLngLat(cluster.centroid)
        .addTo(map);
    });
  }, [query.data, shade]);

  if (!token)
    return (
      <div className="people-globe-page">
        <p>Set VITE_MAPBOX_TOKEN to view the people globe.</p>
      </div>
    );
  return (
    <main className="people-globe-page" data-theme={theme}>
      <div ref={container} className="people-map" />
      <header className="people-head surf">
        <Link to="/">← Events</Link>
        <div>
          <strong>People shade</strong>
          <span>Find your kind of people, gently.</span>
        </div>
        <span className="people-you">@{user?.username}</span>
        <ThemeDial inline mode={mode} onChange={setMode} />
      </header>
      <nav className="people-shades surf" aria-label="Filter people by shade">
        {PEOPLE_SHADES.map((item) => (
          <button
            type="button"
            key={item.id}
            aria-pressed={shade === item.id}
            onClick={() => {
              closeProfile();
              setShade(item.id);
            }}
            style={{ '--shade-color': item.color }}
          >
            {item.emoji} {item.name}
          </button>
        ))}
      </nav>
      <div className="people-status surf" role="status">
        {query.isPending ? (
          'Finding your people…'
        ) : query.isError ? (
          <>
            People couldn’t load.{' '}
            <button type="button" onClick={() => query.refetch()}>
              Try again
            </button>
          </>
        ) : query.data?.length ? (
          `${query.data.reduce((count, cluster) => count + cluster.count, 0)} people in view · tap a light to explore`
        ) : (
          'No people here yet · zoom out or try another shade'
        )}
      </div>
      {(profile || loadingProfile) && (
        <aside className="people-profile surf">
          <button type="button" onClick={closeProfile} aria-label="Close person shade">
            ×
          </button>
          {loadingProfile ? (
            'Opening shade…'
          ) : (
            <>
              <span>{profile?.shade?.labelPool?.slice(0, 4).join(' · ')}</span>
              <h2>@{profile?.user?.username}</h2>
              <p>{profile?.user?.locationPlaceName}</p>
              <Link to={`/u/${profile?.user?.username}`}>Open profile →</Link>
            </>
          )}
        </aside>
      )}
    </main>
  );
};
export default PeopleGlobe;
