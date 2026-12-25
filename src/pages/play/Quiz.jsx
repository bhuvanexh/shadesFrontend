import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import Avatar from '../../components/data-display/Avatar';
import { errorText, playApi, useQuiz } from '../../api/play';
import { playTapeSlap, playTick } from '../../audio/player';
import track, { EVENTS } from '../../analytics/track';
import PlayFrame from './PlayFrame';
import ScoreBoard from './ScoreBoard';
import ShareRow from './ShareRow';
import { NICKNAME_MAX, rememberNickname, savedNickname } from './nickname';
import { scoreText, verdictFor } from './quizWords';
import './quiz.css';

const Start = ({ quiz, onStart }) => {
  const [name, setName] = useState(savedNickname);
  return (
    <form
      className="qz-start"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onStart(name.trim());
      }}
    >
      <Avatar avatarId={quiz.owner.avatarId} username={quiz.owner.username} size="xl" />
      <h1 className="pl-title">How well do you know @{quiz.owner.username}?</h1>
      <p className="pl-sub">
        {quiz.questions.length} questions, no sign-up.
        {quiz.plays > 0 &&
          ` ${quiz.plays} ${quiz.plays === 1 ? 'person has' : 'people have'} tried.`}
      </p>
      <label className="pl-field">
        Your name, so @{quiz.owner.username} knows who’s talking
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={NICKNAME_MAX}
          autoComplete="given-name"
          enterKeyHint="go"
          required
        />
      </label>
      <button type="submit" className="pl-btn is-main" disabled={!name.trim()}>
        Start
      </button>
    </form>
  );
};

const Questions = ({ quiz, onDone, busy, error }) => {
  const [answers, setAnswers] = useState([]);
  const total = quiz.questions.length;
  const at = Math.min(answers.length, total - 1);
  const q = quiz.questions[at];
  const pick = (i) => {
    playTick();
    const next = [...answers.slice(0, at), i];
    setAnswers(next);
    if (next.length === total) onDone(next);
  };
  return (
    <section className="qz-ask" aria-label={`Question ${at + 1} of ${total}`}>
      <progress max={total} value={answers.length} aria-label="Progress" />
      <h1 key={q.id} className="pl-title" aria-live="polite">
        {q.prompt}
      </h1>
      <div
        key={`${q.id}-options`}
        className={`qz-options${q.options.length === 2 ? ' is-two' : ''}`}
      >
        {q.options.map((option, i) => (
          <button
            key={option}
            type="button"
            disabled={busy}
            aria-pressed={answers[at] === i}
            onClick={() => pick(i)}
          >
            {option}
          </button>
        ))}
      </div>
      {error && (
        <p className="pl-error" role="alert">
          {error}
        </p>
      )}
      {answers.length > 0 && !busy && (
        <button
          type="button"
          className="pl-btn qz-back"
          onClick={() => setAnswers((a) => a.slice(0, a.length === total ? total - 1 : -1))}
        >
          Back
        </button>
      )}
    </section>
  );
};

const Result = ({ quiz }) => {
  const { you, board, questions, owner } = quiz;
  const total = questions.length;
  const url = `${window.location.origin}/q/${quiz.code}`;
  return (
    <>
      <section className="qz-result">
        <p className="qz-big">
          {you.score}
          <span>/{total}</span>
        </p>
        <h1 className="pl-title">{verdictFor(you.score, total)}</h1>
      </section>
      <ShareRow
        text={scoreText({ username: owner.username, score: you.score, total, url })}
        label="Share my score"
      />
      <ScoreBoard board={board} total={total} />
      <details className="qz-review">
        <summary>What @{owner.username} said</summary>
        <ul>
          {questions.map((q, i) => {
            const ok = you.answers[i] === you.right[i];
            return (
              <li key={q.id}>
                {ok ? <Check size={18} aria-label="Right" /> : <X size={18} aria-label="Wrong" />}
                <p>
                  <span>{q.prompt}</span>
                  <strong>{q.options[you.right[i]]}</strong>
                  {!ok && <em>You said {q.options[you.answers[i]]}</em>}
                </p>
              </li>
            );
          })}
        </ul>
      </details>
    </>
  );
};

/** A friend's quiz (/q/:code): a name, a few taps and a score. No account. */
const Quiz = () => {
  const { code } = useParams();
  const qc = useQueryClient();
  const { data: quiz, isError, error } = useQuiz(code);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const send = async (answers) => {
    setBusy(true);
    setProblem('');
    try {
      const done = await playApi.playQuiz(code, { name, answers });
      playTapeSlap();
      rememberNickname(name);
      track(EVENTS.QUIZ_PLAYED);
      qc.setQueryData(['quiz', code], (q) => ({ ...q, ...done }));
    } catch (err) {
      if (err?.response?.data?.code === 'QUIZ_PLAYED')
        qc.invalidateQueries({ queryKey: ['quiz', code] });
      // A refused name goes back to the first page to be changed.
      if (/^NAME_/.test(err?.response?.data?.code || '')) setName('');
      setProblem(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  let body;
  if (isError)
    body = (
      <div className="pl-wait">
        <h1 className="pl-title">{errorText(error, 'This quiz is gone')}</h1>
        <p>Ask for a new link, or make one about yourself.</p>
      </div>
    );
  else if (!quiz)
    body = (
      <p className="pl-wait" role="status">
        Loading…
      </p>
    );
  else if (quiz.you) body = <Result quiz={quiz} />;
  else if (quiz.isOwner)
    body = (
      <>
        <h1 className="pl-title">This one’s about you</h1>
        <p className="pl-sub">Send the link to a friend and see how they do.</p>
        <div className="pl-actions">
          <Link to="/quiz" className="pl-btn is-main">
            See my quiz
          </Link>
        </div>
      </>
    );
  else if (!name)
    body = (
      <>
        <Start quiz={quiz} onStart={setName} />
        {problem && (
          <p className="pl-error" role="alert">
            {problem}
          </p>
        )}
      </>
    );
  else body = <Questions quiz={quiz} onDone={send} busy={busy} error={problem} />;

  return (
    <PlayFrame label={quiz ? `How well do you know @${quiz.owner.username}?` : 'Quiz'}>
      {body}
      {(isError || quiz?.you) && (
        <aside className="pl-next">
          <div>
            <h2>Now make them guess yours</h2>
            <p>Pick a film, a song and a book. It becomes your room, and then your quiz.</p>
          </div>
          <Link to="/build" className="pl-btn">
            Make mine
          </Link>
        </aside>
      )}
    </PlayFrame>
  );
};

export default Quiz;
