import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { errorText, useMakeQuiz, useMyQuiz, useRemovePlay, useRemoveQuiz } from '../../api/play';
import { playTick } from '../../audio/player';
import track, { EVENTS } from '../../analytics/track';
import PlayFrame from './PlayFrame';
import ScoreBoard from './ScoreBoard';
import ShareRow from './ShareRow';
import { inviteText } from './quizWords';
import './quiz.css';

const Pairs = ({ pairs, onDone, busy }) => {
  const [answers, setAnswers] = useState({});
  const at = Object.keys(answers).length;
  const pair = pairs[Math.min(at, pairs.length - 1)];
  const pick = (side) => {
    playTick();
    const next = { ...answers, [pair.id]: side };
    setAnswers(next);
    if (at + 1 === pairs.length) onDone(next, () => setAnswers(answers));
  };
  return (
    <section className="qz-pairs" aria-label="Pick one">
      <p className="qz-count">
        {Math.min(at + 1, pairs.length)} of {pairs.length}
      </p>
      <div key={pair.id} className="qz-pair">
        {['a', 'b'].map((side) => (
          <button key={side} type="button" disabled={busy} onClick={() => pick(side)}>
            {pair[side]}
          </button>
        ))}
      </div>
    </section>
  );
};

/** Make a quiz about yourself (/quiz): five either-ors, then a link to send. */
const QuizMake = () => {
  const username = useSelector((s) => s.auth.user?.username);
  const { data, isError, error, refetch } = useMyQuiz();
  const make = useMakeQuiz();
  const remove = useRemoveQuiz();
  const removePlay = useRemovePlay();
  const [again, setAgain] = useState(false);
  const quiz = again ? null : data?.quiz;
  const link = quiz && `${window.location.origin}/q/${quiz.code}`;

  const onDone = (pairs, undo) =>
    make.mutate(pairs, {
      onSuccess: () => {
        setAgain(false);
        track(EVENTS.QUIZ_MADE);
      },
      onError: (err) => {
        toast.error(errorText(err));
        undo();
      },
    });

  return (
    <PlayFrame label="Make a quiz about you">
      {!data && !isError && (
        <p className="pl-wait" role="status">
          Loading…
        </p>
      )}
      {isError && (
        <div className="pl-wait">
          <p>{errorText(error)}</p>
          <button type="button" className="pl-btn" onClick={() => refetch()}>
            Try again
          </button>
        </div>
      )}
      {data && !data.picks && (
        <>
          <h1 className="pl-title">First, some favourites</h1>
          <p className="pl-sub">The quiz asks your friends about your films, music and books.</p>
          <div className="pl-actions">
            <Link to="/onboarding" className="pl-btn is-main">
              Add a favourite
            </Link>
          </div>
        </>
      )}
      {data?.picks > 0 && !quiz && (
        <>
          <h1 className="pl-title">How well do your friends know you?</h1>
          <p className="pl-sub">
            Tap your five answers. We add questions from your lists, so anyone with the link will
            see some of your picks.
          </p>
          <Pairs key={make.failureCount} pairs={data.pairs} onDone={onDone} busy={make.isPending} />
          {again && (
            <button type="button" className="pl-btn" onClick={() => setAgain(false)}>
              Keep my old quiz
            </button>
          )}
        </>
      )}
      {quiz && (
        <>
          <h1 className="pl-title">
            {quiz.board.length ? 'Who knows you best' : 'Your quiz is ready'}
          </h1>
          <p className="pl-sub">
            {quiz.total} questions about @{username}. Your friends don’t need an account.
          </p>
          <ShareRow text={inviteText(quiz.total, link)} label="Send it" />
          {quiz.board.length > 0 && (
            <ScoreBoard
              board={quiz.board}
              total={quiz.total}
              onRemove={(p) => removePlay.mutate(p.id)}
            />
          )}
          <div className="pl-actions qz-manage">
            <Link className="pl-btn" to={`/q/${quiz.code}`}>
              See it
            </Link>
            <button type="button" className="pl-btn" onClick={() => setAgain(true)}>
              Make a new one
            </button>
            <button
              type="button"
              className="pl-btn"
              disabled={remove.isPending}
              onClick={() => {
                if (window.confirm('Delete this quiz and its scores? The link will stop working.'))
                  remove.mutate();
              }}
            >
              Delete
            </button>
          </div>
        </>
      )}
      {again && <p className="pl-sub">A new quiz replaces the old link and its scores.</p>}
    </PlayFrame>
  );
};

export default QuizMake;
