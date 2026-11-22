import { reasonParts, useMatch } from '../../api/match';

const SHADE_LABEL = { music: 'Music', film: 'Film', books: 'Books' };

export const Reason = ({ text }) => (
  <>
    {reasonParts(text).map((p, i) =>
      p.em ? (
        <em key={i} className="match-em">
          {p.text}
        </em>
      ) : (
        <span key={i}>{p.text}</span>
      ),
    )}
  </>
);

/**
 * The match block on a profile (spec §6.2, §8): percent, per-shade percents, reason sentences and
 * shared items. Only rendered for viewers who can open full profiles; the server enforces it too.
 */
const MatchBlock = ({ userId }) => {
  const { data: match, isLoading, isError } = useMatch(userId);
  if (isLoading) return <div className="match-block match-block--loading" aria-busy="true" />;
  if (isError || !match) return null;
  const shades = Object.entries(match.perShade || {});

  return (
    <section className="match-block" aria-label="Your match">
      <div className="match-head">
        <span className="match-percent">{match.percent}%</span>
        <span className="match-label">match</span>
        {shades.length > 1 && (
          <span className="match-shades">
            {shades.map(([s, p]) => `${SHADE_LABEL[s]} ${p}%`).join(' · ')}
          </span>
        )}
      </div>
      {match.reasons.length ? (
        <ul className="match-reasons">
          {match.reasons.slice(0, 3).map((r) => (
            <li key={r}>
              <Reason text={r} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="match-none">
          {shades.length
            ? 'No overlap yet. Different corners can be the best conversations.'
            : 'You haven’t filled the same shades yet.'}
        </p>
      )}
      {match.shared.length > 0 && (
        <ul className="match-shared" aria-label="Shared items">
          {match.shared.slice(0, 8).map((s) => (
            <li key={s.itemId}>{s.title}</li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default MatchBlock;
