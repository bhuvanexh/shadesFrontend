import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import Modal from '../modal/Modal';
import PrimaryButton from '../buttons/PrimaryButton';
import SecondaryButton from '../buttons/SecondaryButton';
import SocialsEditor from '../account/SocialsEditor';
import SaveDotWithGoogle from '../account/SaveDotWithGoogle';
import FistMoment from './FistMoment';
import { useUpdateMe } from '../../api/users';
import {
  bumpError,
  bumpErrorCode,
  useAcceptBump,
  useSendBump,
  useWithdrawBump,
} from '../../api/fistbumps';
import Soon from '../feedback/Soon';

const NOTE_MAX = 140;
const hasSocial = (user) => Object.values(user?.socials || {}).some(Boolean);
const day = (d) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
  }).format(new Date(d));

/**
 * The fist-bump control on a profile (spec §9). States:
 *   visitor / guest viewer  → "Sign in with Google to fist-bump" (→ sign-in or the upgrade flow)
 *   guest profile           → "Guest dot · can't receive fist bumps yet" (the attempt is counted)
 *   none                    → Fist bump (optional note; the first bump asks for a social)
 *   sent                    → waiting · Withdraw
 *   received                → Fist my bump
 *   connected               → Connected (socials show on the profile) · Chat coming soon
 */
const FistBumpButton = ({ profile }) => {
  const me = useSelector((s) => s.auth.user);
  const location = useLocation();
  const send = useSendBump();
  const accept = useAcceptBump();
  const withdraw = useWithdrawBump();
  const updateMe = useUpdateMe();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [upgrading, setUpgrading] = useState(false);
  const [moment, setMoment] = useState(false);

  if (profile.isSelf) return null;
  const bump = profile.fistBump || {
    state: 'none',
    viewerCanBump: false,
    targetCanReceive: !profile.isGuest,
  };

  if (!me) {
    return (
      <Link
        className="bump-btn bump-btn--quiet"
        to={{ pathname: '/login', search: location.search }}
      >
        Sign in with Google to fist-bump
      </Link>
    );
  }
  if (!bump.viewerCanBump) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          className="bump-btn bump-btn--quiet"
          onClick={() => setUpgrading((v) => !v)}
        >
          Sign in with Google to fist-bump
        </button>
        {upgrading && <SaveDotWithGoogle guestUsername={me.username} />}
      </div>
    );
  }

  const doSend = async () => {
    try {
      const result = await send.mutateAsync({ toUserId: profile._id, note: note.trim() });
      setOpen(false);
      setNote('');
      if (result.status === 'accepted') setMoment(true);
      else toast.success('Bump sent. Interlink pending');
    } catch (err) {
      if (bumpErrorCode(err) === 'GUEST_CANNOT_RECEIVE') toast(bumpError(err), { icon: '🫥' });
      else toast.error(bumpError(err));
    }
  };

  if (!bump.targetCanReceive) {
    return (
      <button
        type="button"
        className="bump-btn bump-btn--guest"
        onClick={doSend}
        disabled={send.isPending}
      >
        Guest dot · can’t receive fist bumps yet
      </button>
    );
  }

  if (bump.state === 'connected') {
    return (
      <div className="bump-row">
        <span className="bump-btn bump-btn--done">✊ Connected</span>
        <Soon className="bump-chat-soon" aria-label="Chat, coming soon">
          Chat
        </Soon>
      </div>
    );
  }

  if (bump.state === 'received') {
    return (
      <>
        <PrimaryButton
          className="bump-btn"
          disabled={accept.isPending}
          onClick={async () => {
            try {
              await accept.mutateAsync(bump.bumpId);
              setMoment(true);
            } catch (err) {
              toast.error(bumpError(err, 'Couldn’t accept. Try again.'));
            }
          }}
        >
          🤛 Fist my bump
        </PrimaryButton>
        {moment && <FistMoment username={profile.username} onDone={() => setMoment(false)} />}
      </>
    );
  }

  if (bump.state === 'sent') {
    return (
      <div className="bump-row">
        <span className="bump-btn bump-btn--waiting">✊ Bump sent · waiting</span>
        <SecondaryButton
          disabled={withdraw.isPending}
          onClick={() =>
            withdraw
              .mutateAsync(bump.bumpId)
              .then(() => toast('Fist bump withdrawn'))
              .catch((err) => toast.error(bumpError(err)))
          }
        >
          Withdraw
        </SecondaryButton>
      </div>
    );
  }

  if (bump.cooldownUntil) {
    return (
      <span className="bump-btn bump-btn--quiet" aria-disabled="true">
        You can fist-bump @{profile.username} again on {day(bump.cooldownUntil)}
      </span>
    );
  }

  const needsSocial = !hasSocial(me);
  return (
    <>
      <PrimaryButton className="bump-btn" onClick={() => setOpen(true)}>
        ✊ Fist bump
      </PrimaryButton>
      <Modal open={open} onClose={() => setOpen(false)} title={`Fist-bump @${profile.username}`}>
        {needsSocial ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">
              Add a social first. @{profile.username} sees it only if they bump back.
            </p>
            <SocialsEditor
              initial={me.socials}
              saving={updateMe.isPending}
              onSave={(socials) =>
                updateMe.mutateAsync({ socials }).catch(() => toast.error('Couldn’t save socials.'))
              }
            />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <label className="text-sm text-slate-600" htmlFor="bump-note">
                Add a note (optional)
              </label>
              <span className="text-xs text-slate-500" aria-hidden="true">
                {note.length}/{NOTE_MAX}
              </span>
            </div>
            <textarea
              id="bump-note"
              className="bump-note"
              rows={2}
              maxLength={NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Loved your film picks…"
            />
            <PrimaryButton className="w-full" disabled={send.isPending} onClick={doSend}>
              {send.isPending ? 'Sending…' : 'Send fist bump'}
            </PrimaryButton>
            <p className="text-xs text-slate-500">
              If they fist it back, you both see each other’s socials. If not, nothing happens.
            </p>
          </div>
        )}
      </Modal>
      {moment && <FistMoment username={profile.username} onDone={() => setMoment(false)} />}
    </>
  );
};

export default FistBumpButton;
