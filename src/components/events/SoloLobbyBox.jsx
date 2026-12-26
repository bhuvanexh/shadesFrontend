import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Sparkles, Users } from 'lucide-react';
import Avatar from '../data-display/Avatar';
import { eventsApi } from '../../api/events';
import { playTick } from '../../audio/player';
import './soloLobby.css';

/**
 * Going alone? Find company (Phase 52). Never prints "0 going alone": a quiet button until someone
 * joins, and the names open once you and at least one other person are in.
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
            ? 'You’re not the only one. Tap to see who.'
            : 'Noted, quietly. You’ll see each other when one more joins.',
        );
      }
    } catch (err) {
      toast.error(err?.response?.data?.message || 'That didn’t work. Try again.');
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
      toast.error(err?.response?.data?.message || 'It opens when one more joins.');
    }
  };

  const people = `${solo.count} ${solo.count === 1 ? 'person' : 'people'}`;
  const label = !signedIn
    ? 'Going alone? Find company'
    : solo.unlocked
      ? `${people} going alone, you included`
      : solo.mine
        ? 'You’re in. It opens when one more joins'
        : solo.count >= 1
          ? `${people} going alone. Join them`
          : 'Going alone? Find company';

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
            {crew ? 'Hide' : 'See who'}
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
                <span className="solo-room-tag">See their room</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default SoloLobbyBox;
