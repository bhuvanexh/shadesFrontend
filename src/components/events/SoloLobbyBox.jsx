import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Sparkles, Users } from 'lucide-react';
import Avatar from '../data-display/Avatar';
import { eventsApi } from '../../api/events';
import { playTick } from '../../audio/player';

/**
 * Phase 52: Discrete "Don't Go Solo" soft lobby widget.
 * Zero-user safe: never prints "0 going solo". Shows a quiet opt-in pill when empty; glows once
 * >= 1 person opts in; unlocks the shared solo table once you + at least 1 other person join.
 */
const SoloLobbyBox = ({ event, signedIn, onSignIn, search = '', compact = false }) => {
  const qc = useQueryClient();
  const [localSolo, setLocalSolo] = useState(null);
  const [crew, setCrew] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!event) return null;
  const eventKey = String(event.id || event._id);
  const solo = localSolo || event.solo || { mine: false, count: 0, unlocked: false };

  const toggle = async (e) => {
    e?.stopPropagation?.();
    if (!signedIn) {
      onSignIn?.();
      return;
    }
    setBusy(true);
    try {
      playTick();
      const next = await eventsApi.toggleSolo(eventKey);
      setLocalSolo(next);
      if (!next.mine) setCrew(null);
      qc.invalidateQueries({ queryKey: ['event', eventKey] });
      qc.invalidateQueries({ queryKey: ['events'] });
      if (next.mine) {
        toast.success(
          next.unlocked
            ? 'Solo table unlocked! Tap to see who else is going solo.'
            : 'Discrete flag set — we’ll unlock the table once 1+ more person joins.',
        );
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t update solo status.');
    } finally {
      setBusy(false);
    }
  };

  const loadCrew = async (e) => {
    e?.stopPropagation?.();
    if (crew) {
      setCrew(null);
      return;
    }
    try {
      const list = await eventsApi.soloCrew(eventKey);
      setCrew(list);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Waiting for one more solo person to join.');
    }
  };

  const label = !signedIn
    ? 'Going solo? Get matched if 2+ join'
    : solo.unlocked
      ? `✦ Solo table ready (${solo.count} going solo)`
      : solo.mine
        ? '✦ You’re on the solo list (waiting for 1+ more)'
        : solo.count >= 1
          ? `✦ ${solo.count} ${solo.count === 1 ? 'person' : 'people'} open to company — join solo`
          : 'Going solo? Ping me if 2+ join';

  return (
    <div className={`solo-lobby${compact ? ' is-compact' : ''}${solo.mine ? ' is-mine' : ''}`}>
      <div className="solo-lobby-row">
        <button
          type="button"
          className={`solo-lobby-btn${solo.mine ? ' is-on' : ''}${solo.count >= 1 ? ' has-pulse' : ''}`}
          disabled={busy}
          aria-pressed={solo.mine}
          onClick={toggle}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>{label}</span>
        </button>
        {solo.unlocked && (
          <button type="button" className="solo-lobby-peek" onClick={loadCrew}>
            <Users size={13} aria-hidden="true" />
            {crew ? 'Hide' : 'Meet table'}
          </button>
        )}
      </div>

      {crew && crew.length > 0 && (
        <ul className="solo-lobby-crew">
          {crew.map((p) => (
            <li key={p._id}>
              <Link to={{ pathname: `/u/${p.username}`, search }}>
                <Avatar avatarId={p.avatarId} username={p.username} size="xs" />
                <strong>@{p.username}</strong>
                {p.location?.localityName && <small>· {p.location.localityName}</small>}
                <span className="solo-room-tag">Visit 3D room →</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SoloLobbyBox;
