import { VIBE_BY_ID } from '../constants/vibes';

export const visible = (events, time, vibe) => {
  const allowed = vibe ? VIBE_BY_ID[vibe]?.shades : null;
  const t = time instanceof Date ? time.getTime() : Number(time);
  return events.filter((event) => {
    const start = new Date(event.startsAt).getTime();
    const end = event.endsAt ? new Date(event.endsAt).getTime() : start + 3 * 60 * 60 * 1000;
    return (
      start <= t + 2 * 60 * 60 * 1000 && end >= t && (!allowed || allowed.includes(event.shade))
    );
  });
};
export default visible;
