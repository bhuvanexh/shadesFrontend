import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Copy, Download, Share2 } from 'lucide-react';
import { shareLink, sharePng } from '../../../api/share';
import track, { EVENTS } from '../../../analytics/track';
import { cardLines, drawRoomCard } from './roomCard';

/** Your room as a story picture (Phase 55): made here on the device, then handed to the share sheet. */
const RoomShare = ({ profile, room, mood, shoot }) => {
  const [picture, setPicture] = useState(null); // { blob, url }
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const { username } = profile;
  const link = `${window.location.origin}/u/${username}`;

  useEffect(() => {
    let alive = true;
    let url = null;
    setFailed(false);
    // A moment later, so the sheet slides in first.
    const t = window.setTimeout(() => {
      const card = drawRoomCard({
        shoot,
        username,
        mood,
        lines: cardLines(room),
        host: window.location.host,
      });
      if (!card) {
        setFailed(true);
        return;
      }
      card.toBlob((blob) => {
        if (!alive) return;
        if (!blob) {
          setFailed(true);
          return;
        }
        url = URL.createObjectURL(blob);
        setPicture({ blob, url });
      }, 'image/png');
    }, 350);
    return () => {
      alive = false;
      window.clearTimeout(t);
      if (url) URL.revokeObjectURL(url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `shoot` is new on every render
  }, [username, mood, room]);

  const share = async () => {
    setBusy(true);
    try {
      const how = await sharePng(picture.blob, {
        filename: `${username}-room.png`,
        title: `@${username}’s room`,
        text: 'My taste, as a room. Make yours:',
        url: link,
      });
      if (how === 'downloaded') toast.success('Picture saved');
      if (how !== 'cancelled') track(EVENTS.CARD_SHARED, { card: 'room', via: how });
    } finally {
      setBusy(false);
    }
  };
  const canSend = Boolean(navigator.canShare);

  return (
    <section className="dio-share" aria-label="Share your room">
      {!failed && (
        <div className="dio-share-picture">
          {picture ? (
            <img src={picture.url} alt="Your room, ready to share" />
          ) : (
            <p role="status">Taking the picture…</p>
          )}
        </div>
      )}
      <div className="dio-share-side">
        <h2>Show off your room</h2>
        <p>
          A picture for your story, or a link anyone can walk in with. Settings can close the room
          to visitors.
        </p>
        {!failed && (
          <button type="button" className="btn-primary" disabled={!picture || busy} onClick={share}>
            {canSend ? (
              <Share2 size={16} aria-hidden="true" />
            ) : (
              <Download size={16} aria-hidden="true" />
            )}
            {canSend ? 'Share picture' : 'Save picture'}
          </button>
        )}
        <button
          type="button"
          className="btn-secondary"
          onClick={async () => {
            const how = await shareLink({
              title: `@${username}’s room`,
              text: 'My taste, as a room',
              url: link,
            }).catch(() => 'failed');
            if (how === 'copied') toast.success('Link copied');
            if (how === 'failed') toast(link);
          }}
        >
          <Copy size={15} aria-hidden="true" /> Send link
        </button>
      </div>
    </section>
  );
};

export default RoomShare;
