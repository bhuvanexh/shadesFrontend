import { useEffect, useState } from 'react';
import { audioPlayer } from './player';

/**
 * "Listen on Apple Music" for the song that is playing right now, or nothing. Apple lets its previews
 * be used only to promote the song, beside a link to it (DECISIONS, 2026-12-25), so every screen that
 * plays one shows this. `source` limits it to the screen's own songs ("room:", "rewind:", "radio:").
 */
const AppleMusicLink = ({ source = '', withTitle = false, className = '' }) => {
  const [audio, setAudio] = useState(() => audioPlayer.getState());
  useEffect(() => audioPlayer.subscribe(setAudio), []);
  const { track, status } = audio;
  if (status !== 'playing' || !track?.storeUrl || !String(track.source || '').startsWith(source))
    return null;
  return (
    <a href={track.storeUrl} target="_blank" rel="noopener noreferrer" className={className}>
      {withTitle ? `${track.title}: listen on Apple Music` : 'Listen on Apple Music'}
    </a>
  );
};

export default AppleMusicLink;
