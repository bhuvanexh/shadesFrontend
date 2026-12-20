import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { useSendStar, useStarSearch } from '../../api/stars';
import { LIMITS, sendError } from './skyLogic';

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
  const search = useStarSearch(type, debounced);
  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), 400);
    return () => window.clearTimeout(t);
  }, [query]);
  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  const submit = async (e) => {
    e.preventDefault();
    if (send.isPending || (kind === 'say' ? !title.trim() : !item)) return;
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
      onLaunched(await send.mutateAsync(body), rect);
    } catch (err) {
      setError(sendError(err));
    }
  };
  return (
    <div className="sky-compose-wrap">
      <button type="button" className="sky-compose-dim" aria-label="Close" onClick={onClose} />
      <form
        className="sky-compose"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sky-compose-head"
        onSubmit={submit}
      >
        <p id="sky-compose-head" className="sky-compose-head">
          Shoot a star
        </p>
        {!kind ? (
          <div className="sky-kind-choices">
            <button type="button" className="sky-btn" onClick={() => setKind('recommend')}>
              Recommend something
            </button>
            <button type="button" className="sky-btn" onClick={() => setKind('say')}>
              Say something
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="sky-link"
              onClick={() => {
                setKind('');
                setItem(null);
              }}
            >
              ← Choose again
            </button>
            {kind === 'say' ? (
              <>
                <label htmlFor="sky-title">Title</label>
                <input
                  id="sky-title"
                  className="sky-input is-title"
                  value={title}
                  maxLength={LIMITS.title}
                  placeholder="Delhi, look at the moon tonight"
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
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
                      {k}
                    </label>
                  ))}
                </fieldset>
                {item ? (
                  <div className="sky-picked">
                    {item.thumbUrl && <img src={item.thumbUrl} alt="" />}
                    <span>
                      <strong>{item.title}</strong>
                      <br />
                      {item.subtitle}
                    </span>
                    <button type="button" className="sky-link" onClick={() => setItem(null)}>
                      Change
                    </button>
                  </div>
                ) : (
                  <>
                    <label htmlFor="sky-search">Search the catalogue</label>
                    <input
                      id="sky-search"
                      className="sky-input"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      autoComplete="off"
                    />
                    {query.trim().length >= 2 && debounced === query && (
                      <div className="sky-results">
                        {search.isFetching ? (
                          <p>Searching…</p>
                        ) : search.isError ? (
                          <p>Search unavailable. Try again.</p>
                        ) : !search.data?.length ? (
                          <p>No results yet.</p>
                        ) : (
                          search.data.map((result) => (
                            <button
                              type="button"
                              key={result.id || `${result.provider}:${result.providerId}`}
                              onClick={() => setItem(result)}
                            >
                              {result.thumbUrl && <img src={result.thumbUrl} alt="" />}
                              <span>
                                <strong>{result.title}</strong>
                                <br />
                                {result.subtitle}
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
            <label htmlFor="sky-line">
              {kind === 'recommend' ? 'Why?' : 'One line (optional)'}
            </label>
            <input
              id="sky-line"
              className="sky-input is-line"
              value={line}
              maxLength={LIMITS.line}
              placeholder={kind === 'say' ? 'It’s huge over Lodhi Garden right now' : prompts[type]}
              onChange={(e) => setLine(e.target.value)}
            />
            <div className="sky-compose-foot">
              <span className="sky-count">
                {line.length}/{LIMITS.line}
              </span>
              <button type="button" className="sky-link" onClick={onClose}>
                Not now
              </button>
              <button
                type="submit"
                className="sky-btn is-primary"
                disabled={send.isPending || (kind === 'say' ? !title.trim() : !item)}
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
      </form>
    </div>
  );
};
export default Composer;
