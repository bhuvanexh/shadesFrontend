import { useState } from 'react';
import { groupLogoUrl } from '../../api/groups';

/**
 * A group's mark (Phase 39): its logo when it has one, else its emoji on its colour. The wrapper
 * keeps the class (and size) the emoji badge always had, so every place that showed an emoji shows
 * the logo the same size. A logo that fails to load falls back to the emoji.
 *   inline — a small mark inside a line of text ("🎷 Sur Collective")
 */
const GroupMark = ({ group, className = '', inline = false }) => {
  const [failed, setFailed] = useState(false);
  const url = failed ? null : groupLogoUrl(group);
  if (inline) {
    return url ? (
      <img
        className="group-mark-inline"
        src={url}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    ) : (
      <span aria-hidden="true">{group?.emoji}</span>
    );
  }
  return (
    <span
      className={`${className} group-mark${url ? ' has-logo' : ''}`.trim()}
      style={{ background: url ? 'var(--noir-surface-alt, #181d28)' : group?.color }}
      aria-hidden="true"
    >
      {url ? (
        <img
          className="group-mark-img"
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        group?.emoji
      )}
    </span>
  );
};

export default GroupMark;
