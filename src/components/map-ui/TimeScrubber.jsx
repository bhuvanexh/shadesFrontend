const TIME_MARKS = [0, 12, 24, 36, 48];
const formatTime = (date) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(date)
    .replace(/\s/g, '')
    .replace(':00', '')
    .toLowerCase();
const labelFor = (date, index) => {
  if (Math.abs(date.getTime() - Date.now()) < 15 * 60 * 1000) return 'Right now';
  const nowDay = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
  }).format(new Date());
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', day: '2-digit' }).format(
    date,
  );
  const lead =
    day === nowDay
      ? Number(
          new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            hour12: false,
          }).format(date),
        ) >= 17
        ? 'Tonight'
        : 'Today'
      : 'Tomorrow';
  return `${lead}, ${formatTime(date)}`;
};
const TimeScrubber = ({ value, onChange, time, count }) => (
  <div className="map-panel surf">
    <div className="map-scrub">
      <div className="map-scrub-top">
        <span className="map-scrub-when">{labelFor(time, value)}</span>
        <span className="map-scrub-count">
          {count ? `${count} things on` : 'nothing on, try later'}
        </span>
      </div>
      <input
        type="range"
        min="0"
        max="48"
        step="1"
        value={value}
        aria-label="Slide through time"
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="map-scrub-ticks">
        {TIME_MARKS.map((step) => (
          <span key={step}>
            {step === 0 ? 'now' : formatTime(new Date(time.getTime() + (step - value) * 1800000))}
          </span>
        ))}
      </div>
    </div>
  </div>
);
export default TimeScrubber;
