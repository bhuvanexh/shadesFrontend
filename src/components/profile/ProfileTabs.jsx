import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setProfileTab } from '../../redux/slices/uiSlice';

const TABS = [
  { id: 'shades', label: 'Shades' },
  { id: 'events', label: 'Events' },
];

/**
 * Shades | Events toggle on a profile (Phase 11). A proper tablist (arrow keys, Home/End); the
 * choice is remembered per device, and a link that says `state.tab = 'events'` (the dot preview's
 * count line) opens straight on Events without changing the remembered choice. Only the open
 * panel is mounted, so the events query doesn't run until someone looks.
 */
const ProfileTabs = ({ shades, events }) => {
  const dispatch = useDispatch();
  const { key, state } = useLocation();
  const stored = useSelector((s) => s.ui.profileTab);
  const [tab, setTab] = useState(state?.tab === 'events' ? 'events' : stored || 'shades');
  const buttons = useRef({});

  useEffect(() => {
    if (state?.tab === 'events') setTab('events');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- when navigation brings a tab hint
  }, [key]);

  const choose = (id, focus = false) => {
    setTab(id);
    dispatch(setProfileTab(id));
    if (focus) buttons.current[id]?.focus();
  };
  const onKeyDown = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    choose(TABS[(to + TABS.length) % TABS.length].id, true);
  };

  return (
    <div className="profile-tabs-wrap">
      <div
        className="profile-tabs surf"
        role="tablist"
        aria-label="Profile"
        data-active={tab}
        onKeyDown={onKeyDown}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              buttons.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`ptab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`ppanel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => choose(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div
        key={tab}
        className="profile-tabpanel"
        role="tabpanel"
        id={`ppanel-${tab}`}
        aria-labelledby={`ptab-${tab}`}
      >
        {tab === 'events' ? events : shades}
      </div>
    </div>
  );
};

export default ProfileTabs;
