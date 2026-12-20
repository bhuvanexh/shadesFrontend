import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { MapPin, Share2, Sparkles } from 'lucide-react';
import { useWelcome } from '../../api/shades';
import { shadeRegistry } from '../../shades/registry';
import Avatar from '../../components/data-display/Avatar';
import Cover from '../../components/shades/Cover';
import { Reason } from '../../components/profile/MatchBlock';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import ShareCardDialog from '../../components/share/ShareCardDialog';
import InterlinkedInviteButton from '../../components/share/InterlinkedInviteButton';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import track, { EVENTS } from '../../analytics/track';
import '../../components/shades/shades.css';
import './onboarding.css';

const safeNext = (raw) => (raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/');

// "12 others in Delhi have Drake in their top 5" — the item's kind decides the last words.
const IN_THEIR = {
  artist: 'in their top artists',
  album: 'in their top albums',
  song: 'in their top songs',
  film: 'in their top films',
  director: 'in their top directors',
  book: 'in their top books',
  author: 'in their top authors',
};

/**
 * The welcome box after the first shade (Phase 36): the pick you share with the most people, your
 * taste (archetype and the share card's line), your best matches, and ways to share. "Start
 * exploring" goes to the globe, which flies to your dot and lights it up.
 */
const Welcome = () => {
  const { shade: shadeId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const me = useSelector((s) => s.auth.user);
  const definition = shadeRegistry[shadeId];
  const welcome = useWelcome(shadeId, { enabled: Boolean(definition) });
  const [sharing, setSharing] = useState(false);
  const next = safeNext(params.get('next'));
  useEffect(() => {
    track(EVENTS.WELCOME_SHOWN, { kind: 'people' });
  }, []);

  const explore = () => navigate(next, { replace: true, state: { lightDot: true } });
  const openPerson = (id) => {
    track(EVENTS.PROFILE_OPENED, { from: 'welcome' });
    navigate({ pathname: '/', search: `?person=${encodeURIComponent(id)}` }, { replace: true });
  };

  if (!definition) return null;
  if (welcome.isPending) return <PanelSkeleton />;
  const data = welcome.data;
  const common = data?.common;
  const taste = data?.taste;
  const matches = data?.matches || [];

  return (
    <div className={`panel-page onb shade-accent--${shadeId}`}>
      <p className="onb-kicker">
        <span>ようこそ</span>
        {definition.name} shade · interlinked
      </p>
      <h1 className="onb-title">
        welcome in, <em>@{me?.username}</em>
      </h1>

      {common ? (
        <section className="welcome-hero" aria-label="Your most shared pick">
          <Cover url={common.item.thumbUrl} kind={common.item.kind} size={72} slot={false} />
          <p className="welcome-count">
            <strong>{common.others}</strong> {common.others === 1 ? 'other' : 'others'} in Delhi{' '}
            {common.others === 1 ? 'has' : 'have'} <b>{common.item.title}</b>{' '}
            {IN_THEIR[common.item.kind] || 'in their shade'}.
          </p>
        </section>
      ) : (
        <p className="onb-sub">
          Nobody here has your picks yet. You’re early. <b>Start exploring.</b>
        </p>
      )}

      {taste?.archetype && (
        <section className="welcome-taste" aria-label="Your taste">
          <p className="welcome-taste-name">{taste.archetype.name}</p>
          <p className="welcome-taste-line">{taste.archetype.line}</p>
          {taste.line && <p className="welcome-taste-rare">{taste.line}</p>}
        </section>
      )}

      {matches.length > 0 && (
        <>
          <p className="welcome-label">your best matches</p>
          <ul className="welcome-matches">
            {matches.map((m) => (
              <li key={m.id}>
                <button type="button" className="welcome-match" onClick={() => openPerson(m.id)}>
                  <Avatar avatarId={m.avatarId} username={m.username} size="sm" />
                  <span className="welcome-match-text">
                    <span className="welcome-match-name">@{m.username}</span>
                    <span className="welcome-match-why">
                      {m.reason ? <Reason text={m.reason} /> : m.locality}
                    </span>
                  </span>
                  <span className="welcome-match-pct">{m.percent}%</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {data && !data.hasDot && (
        <Link className="acct-note flex items-center gap-2" data-tone="warn" to="/room/settings">
          <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            <strong>Add your area to light your dot.</strong> Without one you’re not on the globe
            yet.
          </span>
        </Link>
      )}

      <div className="welcome-actions">
        <PrimaryButton className="btn-sm w-full" onClick={explore}>
          <Sparkles className="w-4 h-4" aria-hidden="true" /> Start exploring
        </PrimaryButton>
        <div className="welcome-share">
          <SecondaryButton className="btn-sm" onClick={() => setSharing(true)}>
            <Share2 className="w-4 h-4" aria-hidden="true" /> Share my card
          </SecondaryButton>
          <InterlinkedInviteButton username={me?.username} />
        </div>
      </div>

      <ShareCardDialog
        open={sharing}
        onClose={() => setSharing(false)}
        username={me?.username}
        shades={[shadeId]}
        initial={shadeId}
      />
    </div>
  );
};

export default Welcome;
