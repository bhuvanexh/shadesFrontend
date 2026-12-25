import { X } from 'lucide-react';

/** Who scored what on a quiz. `onRemove` (the owner's page) adds a button to take a name off. */
const ScoreBoard = ({ board, total, onRemove }) => (
  <ol className="qz-board" aria-label="Scores">
    {board.map((p, i) => (
      <li key={p.id || i} data-you={p.you || undefined}>
        <span className="qz-place">{i + 1}</span>
        <span className="qz-name">
          {p.name}
          {p.you && ' (you)'}
        </span>
        <span className="qz-score">
          {p.score}/{total}
        </span>
        {onRemove && (
          <button type="button" aria-label={`Take ${p.name} off`} onClick={() => onRemove(p)}>
            <X size={16} aria-hidden="true" />
          </button>
        )}
      </li>
    ))}
  </ol>
);

export default ScoreBoard;
