import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  MessageCircle,
  Search,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import StarIcon from './StarIcon';
import { useSendStar, useStarSearch } from '../../api/stars';
import { LIMITS, sendError } from './skyLogic';
import { coverFor } from '../../utils/coverSize';

const prompts = {
  film: 'The film I keep thinking about',
  song: 'For the metro ride home',
  album: 'Put this on when the city slows down',
  book: 'Read it on the metro in two days, couldn’t stop',
};

const Composer = ({ onClose, onLaunched }) => {
  const send = useSendStar();
  const [kind, setKind] = useState('');
  const [type, setType] = useState('film');
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [item, setItem] = useState(null);
  const [title, setTitle] = useState('');
  const [line, setLine] = useState('');
  const [error, setError] = useState('');
  const dialog = useRef(null);
  const [launching, setLaunching] = useState(false);
  const launchTimer = useRef(null);
  const search = useStarSearch(type, debounced);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), 400);
    return () => window.clearTimeout(t);
  }, [query]);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.querySelector('button')?.focus({ preventScroll: true });
    const key = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Tab') {
        const nodes = [...dialog.current.querySelectorAll('button:not(:disabled),input,textarea')];
        const first = nodes[0],
          last = nodes.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('keydown', key);
      previous?.focus({ preventScroll: true });
    };
  }, [onClose]);
  useEffect(() => () => window.clearTimeout(launchTimer.current), []);
  useEffect(() => {
    if (kind) dialog.current?.querySelector(kind === 'say' ? '#sky-title' : '#sky-search')?.focus();
  }, [kind]);
  const submit = async (e) => {
    e.preventDefault();
    if (send.isPending || launching || (kind === 'say' ? !title.trim() : !item)) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setError('');
    try {
      const body =
        kind === 'say'
          ? { kind, title: title.trim(), line: line.trim() }
          : item.id
            ? { kind, catalogItemId: item.id, line: line.trim() }
            : {
                kind,
                itemKind: item.kind,
                provider: item.provider,
                providerId: item.providerId,
                line: line.trim(),
              };
      const star = await send.mutateAsync(body);
      setLaunching(true);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onLaunched(star, rect);
      else launchTimer.current = window.setTimeout(() => onLaunched(star, rect), 420);
    } catch (err) {
      setError(sendError(err));
    }
  };
  return (
    <div className="sky-compose-wrap">
      <button type="button" className="sky-compose-dim" aria-label="Close" onClick={onClose} />
      <form
        ref={dialog}
        className={`sky-compose${launching ? ' is-launching' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sky-compose-head"
        onSubmit={submit}
      >
        <div className="sky-compose-top">
          {kind ? (
            <button
              type="button"
              className="sky-reveal-icon"
              aria-label="Choose again"
              onClick={() => {
                setKind('');
                setItem(null);
                setError('');
              }}
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <Sparkles size={23} aria-hidden="true" />
          )}
          <span className="sky-step">{kind ? '02 / MAKE IT YOURS' : '01 / A LITTLE LIGHT'}</span>
          <button
            type="button"
            className="sky-reveal-icon"
            aria-label="Close composer"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="sky-compose-head" className="sky-compose-head">
          {!kind
            ? 'Shoot a star.'
            : kind === 'say'
              ? 'What’s on your mind?'
              : 'Pass a favourite on.'}
        </h2>
        <p className="sky-compose-intro">
          {!kind
            ? 'A small light. Someone else’s good night.'
            : kind === 'say'
              ? 'Somewhere in Delhi, someone is looking up.'
              : 'The things that stay with you deserve company.'}
        </p>
        {!kind ? (
          <div className="sky-kind-choices">
            <button type="button" className="sky-choice" onClick={() => setKind('recommend')}>
              <span className="sky-choice-icon">
                <Sparkles size={24} />
              </span>
              <span>
                <strong>Recommend something</strong>
                <small>A film, a song, a book that stayed.</small>
              </span>
              <ArrowUpRight size={18} />
            </button>
            <button type="button" className="sky-choice" onClick={() => setKind('say')}>
              <span className="sky-choice-icon">
                <MessageCircle size={24} />
              </span>
              <span>
                <strong>Say something</strong>
                <small>A thought, a little hope, a hello.</small>
              </span>
              <ArrowUpRight size={18} />
            </button>
          </div>
        ) : (
          <>
            {kind === 'say' ? (
              <>
                <label className="sky-field-label" htmlFor="sky-title">
                  Your message{' '}
                  {title.length >= 45 && (
                    <span>
                      {title.length}/{LIMITS.title}
                    </span>
                  )}
                </label>
                <input
                  id="sky-title"
                  className="sky-input is-title"
                  value={title}
                  maxLength={LIMITS.title}
                  placeholder="Delhi, look at the moon tonight"
                  onChange={(e) => setTitle(e.target.value)}
                />
              </>
            ) : (
              <>
                <fieldset className="sky-types">
                  <legend>What are you recommending?</legend>
                  {Object.keys(prompts).map((k) => (
                    <label key={k}>
                      <input
                        type="radio"
                        name="type"
                        value={k}
                        checked={type === k}
                        onChange={() => {
                          setType(k);
                          setItem(null);
                          setQuery('');
                          setDebounced('');
                        }}
                      />{' '}
                      <StarIcon kind={k} size={16} /> {k}
                    </label>
                  ))}
                </fieldset>
                {item ? (
                  <div className="sky-picked">
                    {item.thumbUrl ? (
                      <img src={coverFor(item.thumbUrl, 96)} alt="" />
                    ) : (
                      <StarIcon kind={type} size={30} />
                    )}
                    <span>
                      <strong>{item.title}</strong>
                      <br />
                      <small>{item.subtitle}</small>
                      <small className="sky-picked-check">
                        <Check size={12} /> Ready to recommend
                      </small>
                    </span>
                    <button type="button" className="sky-link" onClick={() => setItem(null)}>
                      Change
                    </button>
                  </div>
                ) : (
                  <>
                    <label className="sky-field-label" htmlFor="sky-search">
                      Find your {type}
                    </label>
                    <div className="sky-search-field">
                      <Search size={18} aria-hidden="true" />
                      <input
                        id="sky-search"
                        className="sky-input"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        autoComplete="off"
                        placeholder={`Search ${type === 'film' ? 'films' : type === 'book' ? 'books' : `${type}s`}…`}
                      />
                    </div>
                    {query.trim().length >= 2 && debounced === query && (
                      <div className="sky-results">
                        {search.isFetching ? (
                          <p>Searching…</p>
                        ) : search.isError ? (
                          <p role="status">
                            Search is taking a break.{' '}
                            <button
                              type="button"
                              className="sky-link"
                              onClick={() => search.refetch()}
                            >
                              Try again
                            </button>
                          </p>
                        ) : !search.data?.length ? (
                          <p role="status">Nothing found. Try a title or another spelling.</p>
                        ) : (
                          search.data.map((result) => (
                            <button
                              type="button"
                              key={result.id || `${result.provider}:${result.providerId}`}
                              onClick={() => setItem(result)}
                            >
                              {result.thumbUrl ? (
                                <img src={coverFor(result.thumbUrl, 64)} alt="" />
                              ) : (
                                <StarIcon kind={type} />
                              )}
                              <span>
                                <strong>{result.title}</strong>
                                <br />
                                <small>{result.subtitle}</small>
                              </span>
                            </button>
                          ))
                        )}
                      </div>
                    )}
                  </>
                )}
              </>
            )}
            <label className="sky-field-label" htmlFor="sky-line">
              {kind === 'recommend'
                ? 'Why it stayed with you (optional)'
                : 'A little more (optional)'}
              {line.length >= 110 && (
                <span>
                  {line.length}/{LIMITS.line}
                </span>
              )}
            </label>
            <textarea
              id="sky-line"
              className="sky-input is-line"
              rows={2}
              value={line}
              maxLength={LIMITS.line}
              placeholder={kind === 'say' ? 'It’s huge over Lodhi Garden right now' : prompts[type]}
              onChange={(e) => setLine(e.target.value)}
            />
            <div className="sky-compose-foot">
              <span className="sky-count">
                No name.
                <br />
                Just your little light.
              </span>
              <button
                type="submit"
                className="sky-btn is-primary"
                disabled={send.isPending || launching || (kind === 'say' ? !title.trim() : !item)}
              >
                <Send size={15} aria-hidden="true" />{' '}
                {send.isPending ? 'Shooting…' : 'Shoot a star'}
              </button>
            </div>
          </>
        )}
        {error && (
          <p className="sky-error" role="alert">
            {error}
          </p>
        )}
        {!kind && <p className="sky-compose-privacy">Anonymous. A small light in a big city.</p>}
      </form>
    </div>
  );
};
export default Composer;
