import { useState } from 'react';
import toast from 'react-hot-toast';
import { Check, Sparkles, Trash2 } from 'lucide-react';
import { useApproveRoomNote, useCreateRoomNote, useDeleteRoomNote } from '../../../api/users';
import { playTapeSlap } from '../../../audio/player';
import './notes.css';

const NOTE_SWATCHES = [
  { id: 'yellow', label: 'Yellow', bg: '#ffe37a' },
  { id: 'pink', label: 'Pink', bg: '#ff9fc6' },
  { id: 'cyan', label: 'Blue', bg: '#9fe8ff' },
  { id: 'lime', label: 'Green', bg: '#c9f58a' },
];

/**
 * Notes on someone's corkboard (Phase 50): anyone can leave one, no account needed; it shows in the
 * room once the owner pins it.
 */
const StickyNotesSheet = ({ username, isSelf, notesData }) => {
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
        isSelf ? 'Pinned to your corkboard.' : `Left for @${username}. It shows once they pin it.`,
      );
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t drop that sticky note.');
    }
  };

  return (
    <div className="r3-notes-sheet">
      <header className="r3-notes-head">
        <h2>{isSelf ? 'Notes on your corkboard' : `Leave a note for @${username}`}</h2>
        <p className="r3-notes-sub">
          {isSelf
            ? 'Anyone with your room’s link can leave one. Only the ones you pin show up.'
            : 'No account needed. It goes up on the board once they pin it.'}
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
            placeholder={isSelf ? 'drop me your horror recs' : 'your film wall is unreal'}
            aria-label="Sticky note message"
          />
          <div className="r3-note-sign">
            <span>—</span>
            <input
              type="text"
              maxLength={24}
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder={isSelf ? `@${username}` : 'your name, if you like'}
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
          {createNote.isPending ? 'Sending…' : isSelf ? 'Pin it to my board' : 'Leave this note'}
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
