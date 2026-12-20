import { useEffect, useMemo, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { useSendStar } from '../../api/stars';
import { LIMITS, exampleFor, sendBody, sendError } from './skyLogic';

// Send a star (Phase 43): two fields and a launch button, nothing else. The placeholders explain
// it by example. The server's light filter decides; its refusal shows as one line.

const Composer = ({ onClose, onLaunched }) => {
  const send = useSendStar();
  const [example] = useState(() => exampleFor());
  const [title, setTitle] = useState('');
  const [line, setLine] = useState('');
  const [error, setError] = useState('');
  const titleRef = useRef(null);
  const formRef = useRef(null);
  const body = useMemo(() => sendBody({ title, line }), [title, line]);

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (!body.title || send.isPending) return;
    setError('');
    try {
      const star = await send.mutateAsync(body);
      onLaunched(star, titleRef.current?.getBoundingClientRect());
    } catch (err) {
      setError(sendError(err));
    }
  };

  const left = (value, max) => max - value.length;
  return (
    <div className="sky-compose-wrap">
      <button type="button" className="sky-compose-dim" aria-label="Close" onClick={onClose} />
      <form
        ref={formRef}
        className="sky-compose"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sky-compose-head"
        onSubmit={submit}
      >
        <p id="sky-compose-head" className="sky-compose-head">
          Recommend something, or say something to Delhi.
        </p>
        <label className="sr-only" htmlFor="sky-title">
          Title
        </label>
        <input
          id="sky-title"
          ref={titleRef}
          className="sky-input is-title"
          value={title}
          maxLength={LIMITS.title}
          placeholder={example[0]}
          autoComplete="off"
          enterKeyHint="next"
          onChange={(e) => setTitle(e.target.value)}
        />
        <label className="sr-only" htmlFor="sky-line">
          One line about it (optional)
        </label>
        <input
          id="sky-line"
          className="sky-input is-line"
          value={line}
          maxLength={LIMITS.line}
          placeholder={example[1]}
          autoComplete="off"
          enterKeyHint="send"
          onChange={(e) => setLine(e.target.value)}
        />
        <div className="sky-compose-foot">
          <span className="sky-count" aria-live="polite">
            {title.length > LIMITS.title - 15 && `${left(title, LIMITS.title)} left`}
            {line.length > LIMITS.line - 25 && `${left(line, LIMITS.line)} left`}
          </span>
          <button type="button" className="sky-link" onClick={onClose}>
            Not now
          </button>
          <button
            type="submit"
            className="sky-btn is-primary"
            disabled={!body.title || send.isPending}
          >
            <Send size={15} aria-hidden="true" /> {send.isPending ? 'Launching…' : 'Launch'}
          </button>
        </div>
        {error && (
          <p className="sky-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </div>
  );
};

export default Composer;
