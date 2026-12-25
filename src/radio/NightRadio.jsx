import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DoorOpen, MapPin, Pause, Play, Radio, SkipForward, X } from 'lucide-react';
import { useNightRadio } from '../api/people';
import AppleMusicLink from '../audio/AppleMusicLink';
import { audioPlayer, playStaticSweep, trackKeyOf } from '../audio/player';
import { RADIO_STATIONS, playlistForStation, stationMeta } from './stations';
import './nightRadio.css';

/**
 * Phase 51: Delhi Night Radio — collapsible Pirate-FM car-stereo tuner over the globe.
 * Compact pill when closed (fits 360px phones below the top bar); expands into a 3-frequency
 * analog LED deck with FM static sweeps, auto-advance, globe fly-to, and 1-tap room peek.
 * Off by default since Phase 55 (flag `nightRadio`): Apple allows its previews only to promote a song.
 */
const NightRadio = ({ onFlyTo, low = false }) => {
  const [open, setOpen] = useState(false);
  const [freq, setFreq] = useState('98.3');
  const [cursor, setCursor] = useState(0);
  const [audio, setAudio] = useState(() => audioPlayer.getState());
  const radioQuery = useNightRadio({ enabled: open || freq === '106.8' });

  useEffect(() => audioPlayer.subscribe(setAudio), []);

  const station = stationMeta(freq);
  const playlist = useMemo(
    () => playlistForStation(freq, radioQuery.data),
    [freq, radioQuery.data],
  );
  const currentTrack = playlist[cursor % Math.max(1, playlist.length)] || null;
  const isRadioTrackActive =
    Boolean(currentTrack) && trackKeyOf(audio.track) === trackKeyOf(currentTrack);
  const isPlaying = isRadioTrackActive && audio.status === 'playing';

  const spinIndex = useCallback(
    (nextIndex, nextList = playlist, { withStatic = false, tries = 1 } = {}) => {
      if (!nextList.length) return;
      const safe = ((nextIndex % nextList.length) + nextList.length) % nextList.length;
      const target = nextList[safe];
      setCursor(safe);
      if (withStatic) playStaticSweep();
      audioPlayer
        .play(
          { ...target, source: `radio:${freq}` },
          { onEnded: () => spinIndex(safe + 1, nextList) },
        )
        .then((ok) => {
          // No preview for this one: move on instead of going silent (at most once round the list).
          if (!ok && tries < nextList.length && audioPlayer.getState().status === 'unavailable')
            spinIndex(safe + 1, nextList, { tries: tries + 1 });
        });
    },
    [freq, playlist],
  );

  const tuneFrequency = (nextFreq) => {
    setFreq(nextFreq);
    const nextList = playlistForStation(nextFreq, radioQuery.data);
    spinIndex(0, nextList, { withStatic: true });
  };

  const togglePlay = () => {
    if (!currentTrack) return;
    if (isPlaying) {
      audioPlayer.pause();
    } else if (isRadioTrackActive && audio.status === 'paused') {
      audioPlayer.play({ ...currentTrack, source: `radio:${freq}` });
    } else {
      spinIndex(cursor, playlist, { withStatic: true });
    }
  };

  const nextTrack = () => {
    spinIndex(cursor + 1, playlist, { withStatic: true });
  };

  if (!open) {
    return (
      <div className={`nr-anchor${low ? ' is-low' : ''}`} style={{ '--nr-accent': station.accent }}>
        <button
          type="button"
          className={`nr-pill surf${isPlaying ? ' is-live' : ''}`}
          onClick={() => setOpen(true)}
          aria-label="Open Delhi Night Radio"
        >
          <Radio size={15} className="nr-pill-icon" aria-hidden="true" />
          <span className="nr-pill-freq">{freq} FM</span>
          {isPlaying ? (
            <span className="nr-mini-eq" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          ) : (
            <span className="nr-pill-tag">Radio</span>
          )}
        </button>
      </div>
    );
  }

  const liveBroadcasts = radioQuery.data?.roomBroadcasts || 0;

  return (
    <aside
      className={`nr-deck surf${isPlaying ? ' is-live' : ''}${low ? ' is-low' : ''}`}
      style={{ '--nr-accent': station.accent }}
      aria-label="Delhi Night Radio tuner"
    >
      <div className="nr-deck-top">
        <div className="nr-led">
          <span className="nr-led-freq">{freq}</span>
          <span className="nr-led-mhz">MHz · {station.short}</span>
        </div>
        <div className="nr-eq" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
        <button
          type="button"
          className="nr-close"
          aria-label="Collapse Night Radio"
          onClick={() => setOpen(false)}
        >
          <X size={16} />
        </button>
      </div>

      <div className="nr-presets" role="radiogroup" aria-label="FM Frequencies">
        {RADIO_STATIONS.map((s) => (
          <button
            key={s.freq}
            type="button"
            role="radio"
            aria-checked={freq === s.freq}
            className={`nr-preset${freq === s.freq ? ' is-on' : ''}`}
            style={{ '--st-color': s.accent }}
            onClick={() => tuneFrequency(s.freq)}
          >
            <strong>{s.freq}</strong>
            <small>{s.short}</small>
          </button>
        ))}
      </div>

      {currentTrack && (
        <div className="nr-now">
          <div className="nr-art">
            {audio.track?.thumbUrl && isRadioTrackActive ? (
              <img
                src={audio.track.thumbUrl}
                alt=""
                decoding="async"
                referrerPolicy="no-referrer"
              />
            ) : currentTrack.thumbUrl ? (
              <img
                src={currentTrack.thumbUrl}
                alt=""
                decoding="async"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span>FM</span>
            )}
          </div>
          <div className="nr-meta">
            <strong>{currentTrack.title}</strong>
            <span>{currentTrack.subtitle}</span>
            <small>
              {currentTrack.isLiveRoom
                ? `Live from @${currentTrack.username}’s room · ${currentTrack.locality}`
                : `From our crate, picked for ${currentTrack.locality || 'Delhi NCR'}`}
            </small>
            <AppleMusicLink source="radio:" />
          </div>
        </div>
      )}

      <div className="nr-controls">
        <button
          type="button"
          className="nr-btn is-main"
          onClick={togglePlay}
          aria-label={isPlaying ? 'Pause radio' : 'Play radio'}
        >
          {isPlaying ? <Pause size={15} /> : <Play size={15} />}
          {isPlaying ? 'On Air' : 'Tune In'}
        </button>
        <button
          type="button"
          className="nr-btn"
          onClick={nextTrack}
          aria-label="Tune next track"
          title="Next signal"
        >
          <SkipForward size={15} />
        </button>
        {currentTrack?.pos && onFlyTo && (
          <button
            type="button"
            className="nr-btn"
            onClick={() => onFlyTo(currentTrack.pos)}
            title={`Fly to ${currentTrack.locality || 'signal'}`}
          >
            <MapPin size={14} /> Fly
          </button>
        )}
        {currentTrack?.isLiveRoom && currentTrack.username && (
          <Link to={`/u/${currentTrack.username}`} className="nr-btn">
            <DoorOpen size={14} /> Room
          </Link>
        )}
      </div>

      {freq === '106.8' && !radioQuery.data?.authed && (
        <p className="nr-foot-note">
          {liveBroadcasts > 0
            ? `${liveBroadcasts} Delhi rooms broadcasting · `
            : 'Pirate crate spinning · '}
          <Link to="/build">Build a room to broadcast your #1 track →</Link>
        </p>
      )}
    </aside>
  );
};

export default NightRadio;
