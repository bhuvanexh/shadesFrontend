import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTopPicks } from '../../api/people';
import { useMyItemIds } from './myItems';
import { SHADE_IDS, shadeRegistry } from '../../shades/registry';
import Cover from '../../components/shades/Cover';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import { nextSearch } from '../../shell/useMapUrlState';
import track, { EVENTS } from '../../analytics/track';
import '../../components/shades/shades.css';
import '../onboarding/onboarding.css';
import './stats.css';

const PERIODS = [
  ['all', 'All time'],
  ['week', 'This week'],
];

/**
 * Delhi's top picks (Phase 37): for one shade, each list's five most-listed picks among people on
 * the globe (2+ people only), all time or this week. A row opens who picked it.
 */
const Stats = () => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const chip = params.get('shade');
  const [shade, setShade] = useState(SHADE_IDS.includes(chip) ? chip : 'music');
  const period = params.get('period') === 'week' ? 'week' : 'all';
  const top = useTopPicks(shade, period);
  const mine = useMyItemIds();
  const definition = shadeRegistry[shade];
  useEffect(() => {
    track(EVENTS.STATS_OPENED, { shade });
  }, [shade]);

  const setPeriod = (next) =>
    setParams((p) => {
      const q = new URLSearchParams(p);
      if (next === 'all') q.delete('period');
      else q.set('period', next);
      return q;
    });
  const itemLink = (id) => ({
    pathname: `/stats/item/${id}`,
    search: nextSearch(new URLSearchParams(location.search), { period: null }),
  });
  const lists = top.data?.lists || [];
  const empty = top.isSuccess && lists.every((l) => !l.items.length);

  return (
    <div className={`panel-page onb stats shade-accent--${shade}`}>
      <p className="onb-kicker">
        <span>センサス</span>
        delhi&rsquo;s top picks
      </p>
      <h1 className="onb-title">what delhi loves</h1>

      <div className="stats-controls">
        <div className="stats-tabs" role="tablist" aria-label="Shade">
          {SHADE_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={shade === id}
              className={`stats-tab shade-accent--${id}`}
              onClick={() => setShade(id)}
            >
              {shadeRegistry[id].name}
            </button>
          ))}
        </div>
        <div className="stats-period" role="group" aria-label="Period">
          {PERIODS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={period === id}
              onClick={() => setPeriod(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {top.isPending && <PanelSkeleton />}
      {top.isError && (
        <p className="onb-sub">The stats couldn&rsquo;t load. Try again in a moment.</p>
      )}
      {empty && (
        <div className="stats-empty">
          <p>
            {period === 'week'
              ? 'Nothing new this week yet.'
              : `No ${definition.name.toLowerCase()} pick has two people yet.`}
          </p>
          {period === 'week' && (
            <button type="button" className="onb-more-chip" onClick={() => setPeriod('all')}>
              See all time
            </button>
          )}
        </div>
      )}

      {!empty &&
        lists.map((list) => {
          const label = definition.lists.find((l) => l.id === list.id)?.label || list.id;
          if (!list.items.length) return null;
          return (
            <section key={list.id} className="stats-list" aria-label={`Top ${label}`}>
              <p className="welcome-label">top {label.toLowerCase()}</p>
              <ol>
                {list.items.map((item, i) => (
                  <li key={item.id}>
                    <Link className="stats-row" to={itemLink(item.id)}>
                      <span className="stats-rank">{i + 1}</span>
                      <Cover url={item.thumbUrl} kind={item.kind} size={40} />
                      <span className="stats-text">
                        <span className="stats-title">
                          {item.title}
                          {mine.has(item.id) && <span className="stats-you">you</span>}
                        </span>
                        {item.subtitle && <span className="stats-sub">{item.subtitle}</span>}
                      </span>
                      <span className="stats-count" aria-label={`${item.count} people`}>
                        {item.count}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      <p className="stats-foot">
        People on the globe only. A pick shows once two or more people list it.
      </p>
    </div>
  );
};

export default Stats;
