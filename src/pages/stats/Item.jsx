import { useEffect, useMemo } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useByItem } from '../../api/people';
import { usePeopleShell } from '../../shell/people/PeopleContext';
import PeopleList from '../../shell/people/PeopleList';
import Cover from '../../components/shades/Cover';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import { KIND_SHADE } from '../../map/people/data';
import '../../components/shades/shades.css';
import '../onboarding/onboarding.css';
import './stats.css';

/**
 * Who picked one item (Phase 37): the people on the globe who list it, best match first, from the
 * stats panel or an area's picks. Rows open the person's preview on the globe.
 */
const StatsItem = () => {
  const { itemId } = useParams();
  const location = useLocation();
  const selfId = useSelector((s) => s.auth.user?._id || null);
  const { everyone, fetchScores, openPerson } = usePeopleShell();
  const byItem = useByItem(itemId);
  const item = byItem.data?.item;
  const shade = KIND_SHADE[item?.kind] || 'all';

  const ids = useMemo(() => (byItem.data?.people || []).map((p) => p.id), [byItem.data]);
  useEffect(() => {
    if (ids.length) fetchScores(ids);
  }, [ids, fetchScores]);
  const people = useMemo(() => {
    const byId = new Map((everyone || []).map((p) => [p.id, p]));
    return ids
      .filter((id) => id !== selfId)
      .map((id) => byId.get(id))
      .filter(Boolean)
      .sort((a, b) => a.priority - b.priority);
  }, [ids, everyone, selfId]);
  const includesYou = selfId && ids.includes(selfId);

  return (
    <div className={`panel-page onb stats shade-accent--${shade}`}>
      <Link
        className="onb-back"
        to={{ pathname: '/stats', search: location.search }}
        state={location.state}
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Top picks
      </Link>
      {byItem.isPending && <PanelSkeleton />}
      {byItem.isError && <p className="onb-sub">That pick isn&rsquo;t on the globe any more.</p>}
      {item && (
        <>
          <header className="stats-item-head">
            <Cover url={item.thumbUrl} kind={item.kind} size={64} slot={false} />
            <div className="min-w-0">
              <p className="onb-kicker">
                <span>{item.kind}</span>
              </p>
              <h1 className="onb-title stats-item-title">{item.title}</h1>
              {item.subtitle && <p className="stats-sub">{item.subtitle}</p>}
            </div>
          </header>
          <p className="welcome-count">
            <strong>{ids.length}</strong> {ids.length === 1 ? 'person' : 'people'} on the globe
            {ids.length === 1 ? ' lists' : ' list'} it
            {includesYou ? ', you included' : ''}.
          </p>
          <PeopleList
            className="stats-people"
            people={people}
            shade={shade}
            onOpenPerson={openPerson}
            label={`People who picked ${item.title}`}
            empty={includesYou ? 'Just you so far.' : 'Nobody on the globe lists it right now.'}
          />
        </>
      )}
    </div>
  );
};

export default StatsItem;
