import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Globe, Instagram, MessageCircle, Share2 } from 'lucide-react';
import EventRow from '../../components/events/EventRow';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import { useGroup } from '../../api/groups';
import { shareLink } from '../../api/share';
import { useEventsShell } from '../../shell/events/EventsContext';
import VOICE from '../../theme/voice';

/**
 * An organising group's page (Phase 11): who they are, how to reach them (Instagram, WhatsApp,
 * website), what's coming up and what they've held.
 */
const GroupPage = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const ctx = useEventsShell();
  const query = useGroup(slug);
  const [tab, setTab] = useState('upcoming');

  if (query.isPending) return <PanelSkeleton rows={5} label="Loading the group" />;
  if (!query.data)
    return (
      <div className="panel-page group-page">
        <h1 className="group-name">This group isn’t here</h1>
        <p className="group-about">It may have been renamed or taken down.</p>
        <Link className="ec-btn ec-btn--primary" to={{ pathname: '/plans', search: ctx.search }}>
          See what’s on
        </Link>
      </div>
    );

  const { group, upcoming, past, stats } = query.data;
  const list = tab === 'upcoming' ? upcoming : past;
  const links = group.links || {};
  const open = (e) =>
    navigate(
      { pathname: `/e/${encodeURIComponent(e._id)}`, search: ctx.search },
      { state: { backTo: 'group' } },
    );
  const share = async () => {
    const how = await shareLink({
      title: group.name,
      text: `${group.name} on Shades`,
      url: `${window.location.origin}/g/${group.slug}`,
    });
    if (how === 'copied') toast.success('Link copied. Go interlink');
  };

  return (
    <div className="panel-page group-page">
      <header className="group-head">
        <span className="group-emoji" style={{ background: group.color }} aria-hidden="true">
          {group.emoji}
        </span>
        <div>
          <p className="ph-kicker" style={{ '--ph-accent': 'var(--noir-events)' }}>
            <span className="ph-kana">{VOICE.group.kana}</span>
            <span>{VOICE.group.kicker}</span>
          </p>
          <h1 className="group-name">{group.name}</h1>
        </div>
        <button
          type="button"
          className="ec-tool group-share"
          aria-label="Share this group"
          onClick={share}
        >
          <Share2 size={16} aria-hidden="true" />
        </button>
      </header>

      {group.description && <p className="group-about">{group.description}</p>}

      <p className="group-stats">
        <span>
          <strong>{stats.upcoming}</strong> upcoming
        </span>
        <span>
          <strong>{stats.held}</strong> held lately
        </span>
        {stats.went > 0 && (
          <span>
            <strong>{stats.went}</strong> went
          </span>
        )}
      </p>

      {(links.instagram || links.whatsapp || links.website) && (
        <div className="group-links">
          {links.instagram && (
            <a
              className="event-pill"
              href={`https://instagram.com/${links.instagram}`}
              target="_blank"
              rel="noreferrer noopener"
            >
              <Instagram size={15} aria-hidden="true" /> @{links.instagram}
            </a>
          )}
          {links.whatsapp && (
            <a
              className="event-pill"
              href={links.whatsapp}
              target="_blank"
              rel="noreferrer noopener"
            >
              <MessageCircle size={15} aria-hidden="true" />
              Join them
            </a>
          )}
          {links.website && (
            <a
              className="event-pill"
              href={links.website}
              target="_blank"
              rel="noreferrer noopener"
            >
              <Globe size={15} aria-hidden="true" /> Website
            </a>
          )}
        </div>
      )}

      <div className="list-tabs" role="tablist" aria-label="Events">
        {[
          ['upcoming', `Upcoming (${stats.upcoming})`],
          ['past', `Past (${past.length})`],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className="list-tab"
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="group-list">
        {list.length ? (
          list.map((e) => (
            <EventRow
              key={e._id}
              event={e}
              now={ctx.now}
              onOpen={open}
              showGroup={false}
              past={tab === 'past'}
            />
          ))
        ) : (
          <p className="plans-empty">
            {tab === 'upcoming'
              ? 'Nothing scheduled right now. Check back soon.'
              : 'No past events yet.'}
          </p>
        )}
      </div>
    </div>
  );
};

export default GroupPage;
