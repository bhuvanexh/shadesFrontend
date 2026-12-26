import './diorama.css';

/** The full-screen page a 3D room stands on: the light behind it, the canvas, and what floats over it. */
const Stage = ({ host, mood, ready, flat, sheet, label, className = '', children }) => (
  <section
    className={`dio ${className}`.trim()}
    data-mood={mood}
    data-ready={ready || flat || undefined}
    data-sheet={sheet || undefined}
    aria-label={label}
  >
    <div className="dio-sky" aria-hidden="true">
      {['night', 'gold', 'rain'].map((id) => (
        <i key={id} data-on={mood === id} className={`is-${id}`} />
      ))}
    </div>
    <div className="dio-host" ref={host} />
    {!ready && !flat && (
      <p className="dio-wait" role="status">
        Opening the door
      </p>
    )}
    {children}
  </section>
);

export default Stage;
