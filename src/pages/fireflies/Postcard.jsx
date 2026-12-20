import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Flag, Plus, Send } from 'lucide-react';
import PanelHead from '../../components/layout/PanelHead';
import PanelSkeleton from '../../components/feedback/PanelSkeleton';
import ErrorState from '../../components/feedback/ErrorState';
import { avatarSrc } from '../../constants/profile';
import VOICE from '../../theme/voice';
import { firefliesApi, useFirefly, useFireflyAction } from '../../api/fireflies';
import { useAddToShade } from '../rewind/useRewindActions';
import { ago, journey, kindLabel, noteParts } from './fireflyLogic';
import './fireflies.css';

// A caught firefly (Phase 41, spec §7.6): the postcard flips over. Front: what it carries. Back: the
// line, who sent it, where it has been. Opening it counts as a catch (once per phone, not your own).

const Signature = ({ signature }) => {
  if (signature.kind === 'user')
    return (
      <Link className="ff-sig" to={`/u/${signature.username}`}>
        <img src={avatarSrc(signature.avatarId)} alt="" width={24} height={24} />@
        {signature.username}
      </Link>
    );
  if (signature.kind === 'nickname') return <span className="ff-sig">— {signature.nickname}</span>;
  return <span className="ff-sig is-anon">— someone in Delhi</span>;
};

const Postcard = () => {
  const { id } = useParams();
  const { data: card, isPending, isError, error, refetch } = useFirefly(id);
  const catchIt = useFireflyAction(() => firefliesApi.catch(id));
  const flyOn = useFireflyAction(() => firefliesApi.flyOn(id));
  const report = useFireflyAction(() => firefliesApi.report(id));
  const { add, busy: adding } = useAddToShade();
  const [flipped, setFlipped] = useState(false);
  const counted = useRef(false);

  // Count the catch once per opened card.
  useEffect(() => {
    if (!card || counted.current) return;
    counted.current = true;
    if (!card.mine && !card.you.caught) catchIt.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opened card
  }, [card]);
  // Then turn it over. Keyed on the id, so the catch refreshing the card doesn't cancel the turn.
  const cardId = card?.id;
  useEffect(() => {
    if (!cardId) return undefined;
    setFlipped(false);
    const t = window.setTimeout(() => setFlipped(true), 700);
    return () => window.clearTimeout(t);
  }, [cardId]);

  if (isPending) return <PanelSkeleton rows={4} label="Catching the firefly" />;
  if (isError)
    return (
      <div className="panel-page pt-2">
        <ErrorState
          title={
            error?.response?.status === 404 ? 'This firefly has flown off' : 'Couldn’t open it'
          }
          onRetry={error?.response?.status === 404 ? undefined : refetch}
        />
      </div>
    );

  const item = card.item;
  const route = journey(card.originLabel, card.postmarks);
  return (
    <div className="panel-page ff-page space-y-4 pt-2">
      <PanelHead
        kana={VOICE.postcard.kana}
        kicker={VOICE.postcard.kicker}
        title={card.mine ? 'one of yours' : VOICE.postcard.title}
        accent={card.mine ? 'yours' : VOICE.postcard.accent}
        accentColor="#d9ff6b"
      />

      <button
        type="button"
        className={`ff-card ${flipped ? 'is-flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? 'Show the front of the postcard' : 'Turn the postcard over'}
      >
        <span className="ff-card-inner">
          <span className="ff-face ff-front">
            {item.thumbUrl ? (
              <img src={item.thumbUrl} alt="" referrerPolicy="no-referrer" />
            ) : (
              <span className="ff-type-cover">{item.title}</span>
            )}
            <span className="ff-front-cap">
              <small>{kindLabel(item.kind)}</small>
              {/* Without a cover the title is already the big type above. */}
              {item.thumbUrl ? <strong>{item.title}</strong> : null}
              {item.subtitle ? <small>{item.subtitle}</small> : null}
            </span>
          </span>
          <span className="ff-face ff-back">
            <span className="ff-stamp" aria-hidden="true">
              ✦
            </span>
            <span className="ff-back-item">
              {kindLabel(item.kind)}: <strong>{item.title}</strong>
            </span>
            {card.note ? (
              <span className="ff-note">
                {noteParts(card.note).map((p, i) =>
                  p.href ? (
                    // eslint-disable-next-line react/no-array-index-key
                    <a
                      key={i}
                      href={p.href}
                      target="_blank"
                      rel="noopener noreferrer nofollow"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {p.text}
                    </a>
                  ) : (
                    // eslint-disable-next-line react/no-array-index-key
                    <span key={i}>{p.text}</span>
                  ),
                )}
              </span>
            ) : (
              <span className="ff-note is-empty">No note. Just this.</span>
            )}
            <Signature signature={card.signature} />
            <span className="ff-postmark">
              {route ? `${route} · ` : ''}
              {card.km} km · released {ago(card.createdAt)}
            </span>
          </span>
        </span>
      </button>

      <p className="ff-stats">
        Caught {card.catches} time{card.catches === 1 ? '' : 's'}
        {card.postmarks.length
          ? ` · ${card.postmarks.length} postmark${card.postmarks.length === 1 ? '' : 's'}`
          : ''}
      </p>

      <div className="ff-actions">
        {item.catalog && (
          <button
            type="button"
            className="btn-primary"
            disabled={adding}
            onClick={() => add(item.catalog)}
          >
            <Plus size={16} aria-hidden="true" /> Add to my shade
          </button>
        )}
        {!card.mine && (
          <button
            type="button"
            className="btn-secondary"
            disabled={card.you.flewOn || flyOn.isPending}
            onClick={async () => {
              try {
                await flyOn.mutateAsync();
                toast.success('Stamped. It flies on.');
              } catch {
                toast.error('Couldn’t stamp it. Try again.');
              }
            }}
          >
            <Send size={16} aria-hidden="true" />{' '}
            {card.you.flewOn ? 'You stamped it' : 'Let it fly on'}
          </button>
        )}
        <Link className="btn-secondary" to="/fireflies">
          Send your own
        </Link>
      </div>
      {!card.mine && (
        <button
          type="button"
          className="ff-report"
          disabled={card.you.reported || report.isPending}
          onClick={async () => {
            try {
              await report.mutateAsync();
              toast('Reported. Thanks.');
            } catch {
              toast.error('Couldn’t report it. Try again.');
            }
          }}
        >
          <Flag size={14} aria-hidden="true" />{' '}
          {card.you.reported ? 'Reported' : 'Report this firefly'}
        </button>
      )}
    </div>
  );
};

export default Postcard;
