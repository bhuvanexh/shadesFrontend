import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../modal/Modal';
import PrimaryButton from '../buttons/PrimaryButton';
import SecondaryButton from '../buttons/SecondaryButton';
import Loader from '../feedback/Loader';
import { fetchMyCard, sharePng, shareLink } from '../../api/share';
import track, { EVENTS } from '../../analytics/track';

const LABEL = { all: 'All shades', music: 'Music', film: 'Film', books: 'Books' };

/**
 * Preview your shade card, then share it (spec §11.1): the image itself through the Web Share API
 * where the browser allows files (Android Chrome, iOS Safari), otherwise download it and copy the
 * profile link.
 */
const ShareCardDialog = ({ open, onClose, username, shades = [], initial = 'all' }) => {
  const options = ['all', ...shades].filter((s, i, a) => a.indexOf(s) === i);
  const [shade, setShade] = useState(initial);
  const [blob, setBlob] = useState(null);
  const [url, setUrl] = useState(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const profileUrl = `${window.location.origin}/u/${username}`;

  useEffect(() => setShade(initial), [initial, open]);

  useEffect(() => {
    if (!open) return undefined;
    let alive = true;
    let objectUrl = null;
    setBlob(null);
    setUrl(null);
    setError(false);
    fetchMyCard(shade)
      .then((b) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(b);
        setBlob(b);
        setUrl(objectUrl);
      })
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, shade]);

  const share = async () => {
    if (!blob) return;
    setBusy(true);
    try {
      const how = await sharePng(blob, {
        filename: `shades-${username}-${shade}.png`,
        title: `My ${LABEL[shade]} on Shades`,
        text: `My ${LABEL[shade].toLowerCase()} shade on Shades.`,
        url: profileUrl,
      });
      if (how === 'downloaded') {
        await navigator.clipboard?.writeText(profileUrl).catch(() => {});
        toast.success('Card saved. Go interlink');
      }
      if (how !== 'cancelled')
        track(EVENTS.CARD_SHARED, { card: shade === 'all' ? 'all' : 'shade', shade, via: how });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Share your card">
      <div className="space-y-3">
        {options.length > 1 && (
          <div className="share-tabs" role="tablist" aria-label="Which card">
            {options.map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={shade === s}
                className="share-tab"
                onClick={() => setShade(s)}
              >
                {LABEL[s]}
              </button>
            ))}
          </div>
        )}
        <div className="share-preview">
          {url ? (
            <img src={url} alt={`Your ${LABEL[shade]} card`} />
          ) : error ? (
            <p className="text-sm text-slate-500 p-6 text-center">
              The card couldn’t be made. Try again.
            </p>
          ) : (
            <Loader />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <PrimaryButton onClick={share} disabled={!blob || busy}>
            {navigator.canShare ? 'Share' : 'Download card'}
          </PrimaryButton>
          <SecondaryButton
            onClick={() =>
              shareLink({
                title: `@${username} on Shades`,
                text: 'My taste on Shades',
                url: profileUrl,
              }).then((how) => how === 'copied' && toast.success('Link copied. Go interlink'))
            }
          >
            Copy link
          </SecondaryButton>
        </div>
      </div>
    </Modal>
  );
};

export default ShareCardDialog;
