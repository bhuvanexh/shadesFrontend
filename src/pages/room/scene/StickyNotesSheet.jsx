import { useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Sparkles, StickyNote, Trash2, X } from 'lucide-react';
import { useApproveRoomNote, useCreateRoomNote, useDeleteRoomNote } from '../../../api/users';
import { playTapeSlap } from '../../../audio/player';
import { NOTE_SWATCHES } from './roomSkins';

/**
 * Phase 50: Visitor & owner corkboard sticky-note sheet inside Room3D.
 * Visitors (no login required) pick a Post-it swatch, scribble <= 90 chars and slap it on the
 * owner's desk; once the owner pins/approves it, it renders in 3D on `.r3-board`.
 */
const StickyNotesSheet = ({ username, isSelf, notesData, onClose }) => {
  const [text, setText] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [color, setColor] = useState('yellow');
  const createNote = useCreateRoomNote(username);
  const approveNote = useApproveRoomNote(username);
  const deleteNote = useDeleteRoomNote(username);

  const approved = notesData?.approved || [];
  const pending = notesData?.pending || [];

  const submit = async (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    try {
      await createNote.mutateAsync({
        text: clean,
        authorName: authorName.trim(),
        color,
      });
      playTapeSlap();
      setText('');
      toast.success(
        isSelf
          ? 'Pinned straight onto your corkboard!'
          : `Slapped onto @${username}’s desk — shows once they pin it.`,
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t drop that sticky note.');
    }
  };

  return (
    <div
      className="r3-sheet is-about r3-notes-sheet"
      role="dialog"
      aria-label="Corkboard sticky notes"
    >
      <button
        type="button"
        className="r3-sheet-close r3-icon"
        aria-label="Close sticky notes"
        onClick={onClose}
      >
        <X size={18} />
      </button>

      <header className="r3-notes-head">
        <p className="r3-notes-kicker">
          <StickyNote size={14} aria-hidden="true" /> CORKBOARD WALL
        </p>
        <h2>{isSelf ? 'Notes on your corkboard' : `Slap a note in @${username}’s room`}</h2>
        <p className="r3-notes-sub">
          {isSelf
            ? 'Friends visiting your room link can leave anonymous sticky notes. Only the ones you pin go public.'
            : 'No login needed. Roast their film wall, drop a song rec, or say hi — sticks publicly once they pin it.'}
        </p>
      </header>

      <form className="r3-note-composer" onSubmit={submit}>
        <div className="r3-note-swatches" role="radiogroup" aria-label="Sticky note colour">
          {NOTE_SWATCHES.map((s) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={color === s.id}
              aria-label={s.label}
              className={`r3-note-swatch${color === s.id ? ' is-picked' : ''}`}
              style={{ '--note-bg': s.bg }}
              onClick={() => setColor(s.id)}
            />
          ))}
          <span className="r3-note-counter">{text.length}/90</span>
        </div>

        <div className={`r3-note-pad is-${color}`}>
          <textarea
            rows={2}
            maxLength={90}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              isSelf
                ? 'Pin a note to your visitors (e.g. "drop me horror recs")…'
                : 'elite film wall ngl / listen to Lifafa at 2am…'
            }
            aria-label="Sticky note message"
          />
          <div className="r3-note-sign">
            <span>—</span>
            <input
              type="text"
              maxLength={24}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={isSelf ? `@${username}` : 'anon / from IG'}
              aria-label="Optional nickname"
            />
          </div>
        </div>

        <button
          type="submit"
          className="r3-note-submit"
          disabled={!text.trim() || createNote.isPending}
        >
          <Sparkles size={15} aria-hidden="true" />
          {createNote.isPending
            ? 'Slapping…'
            : isSelf
              ? 'Pin onto my board'
              : 'Slap note onto corkboard'}
        </button>
      </form>

      {isSelf && pending.length > 0 && (
        <section className="r3-notes-block" aria-label="Waiting for approval">
          <h3>Waiting on your desk ({pending.length})</h3>
          <ul className="r3-notes-grid">
            {pending.map((n) => (
              <li key={n.id} className={`r3-note-card is-${n.color}`}>
                <p>{n.text}</p>
                <footer>
                  <small>— {n.authorName}</small>
                  <div className="r3-note-card-actions">
                    <button
                      type="button"
                      title="Pin to public corkboard"
                      onClick={async () => {
                        await approveNote.mutateAsync(n.id);
                        playTapeSlap();
                        toast.success('Pinned to your corkboard');
                      }}
                    >
                      <Check size={14} /> Pin
                    </button>
                    <button
                      type="button"
                      title="Discard note"
                      onClick={() => deleteNote.mutateAsync(n.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </footer>
              </li>
            ))}
          </ul>
        </section>
      )}

      {approved.length > 0 && (
        <section className="r3-notes-block" aria-label="Pinned on the corkboard">
          <h3>Pinned on the board ({approved.length})</h3>
          <ul className="r3-notes-grid">
            {approved.map((n) => (
              <li key={n.id} className={`r3-note-card is-${n.color}`}>
                <p>{n.text}</p>
                <footer>
                  <small>— {n.authorName}</small>
                  {isSelf && (
                    <button
                      type="button"
                      className="r3-note-peel"
                      title="Peel off board"
                      onClick={() => deleteNote.mutateAsync(n.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </footer>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default StickyNotesSheet;
