import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import Avatar from '../../components/data-display/Avatar';
import Loader from '../../components/feedback/Loader';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import FistBumpButton from '../../components/profile/FistBumpButton';
import { Reason } from '../../components/profile/MatchBlock';
import { usePublicProfile } from '../../api/users';
import {
  fetchPublicPng,
  resultCardUrl,
  sharePng,
  shareLink,
  useInterlinkedResult,
  useInterlinkedTest,
  useTakeTest,
} from '../../api/share';
import track, { EVENTS } from '../../analytics/track';
import VOICE from '../../theme/voice';

const SHADE_LABEL = { music: 'Music', film: 'Film', books: 'Books' };
const VERDICT_CLASS = {
  Interlinked: 'verdict--in',
  'Within baseline': 'verdict--mid',
  'Off baseline': 'verdict--off',
};

/** The result screen: percent, verdict, top reason, shared items, card + share, fist bump. */
const Result = ({ result, code }) => {
  const me = useSelector((s) => s.auth.user);
  const other = me && result.owner?._id === me._id ? result.taker : result.owner;
  const { data: otherProfile } = usePublicProfile(other?.username);
  const [busy, setBusy] = useState(false);

  const share = async () => {
    setBusy(true);
    try {
      const blob = await fetchPublicPng(resultCardUrl(result.id));
      const how = await sharePng(blob, {
        filename: `interlinked-${result.percent}.png`,
        title: 'The Interlinked test',
        text: `${result.percent}% · ${result.verdict}. How interlinked are you with @${result.owner.username}?`,
        url: `${window.location.origin}/i/${code}`,
      });
      if (how === 'downloaded') {
        await navigator.clipboard?.writeText(`${window.location.origin}/i/${code}`).catch(() => {});
        toast.success('Card saved. Go interlink');
      }
      if (how !== 'cancelled') track(EVENTS.CARD_SHARED, { card: 'interlinked', via: how });
    } catch {
      toast.error('Couldn’t get the card. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="il-result space-y-4" aria-label="Your result">
      <div className="il-pair">
        <Avatar avatarId={result.taker.avatarId} username={result.taker.username} size="lg" />
        <span aria-hidden="true">×</span>
        <Avatar avatarId={result.owner.avatarId} username={result.owner.username} size="lg" />
      </div>
      <p className="il-percent">{result.percent}%</p>
      <p className={`il-verdict ${VERDICT_CLASS[result.verdict]}`}>{result.verdict}</p>
      {result.reason && (
        <p className="il-reason">
          <Reason text={result.reason} />
        </p>
      )}
      {result.shared.length > 0 && (
        <ul className="match-shared justify-center" aria-label="Shared items">
          {result.shared.slice(0, 6).map((s) => (
            <li key={`${s.shade}-${s.title}`}>{s.title}</li>
          ))}
        </ul>
      )}
      <img className="il-card" src={resultCardUrl(result.id)} alt="Your Interlinked result card" />
      <div className="flex flex-wrap gap-2 justify-center">
        <PrimaryButton onClick={share} disabled={busy}>
          Share result
        </PrimaryButton>
      </div>
      {otherProfile && !otherProfile.isSelf && (
        <div className="il-bump">
          <FistBumpButton profile={otherProfile} />
        </div>
      )}
    </section>
  );
};

/**
 * /i/:code — "How interlinked are you with @kabir?" (spec §11.2). Visitors sign in (guest or
 * Google), fill a shade (the ones @kabir filled are suggested), then see the result.
 */
const Interlinked = () => {
  const { code } = useParams();
  const [params] = useSearchParams();
  const location = useLocation();
  const me = useSelector((s) => s.auth.user);
  const test = useInterlinkedTest(code); // the server answers 404 while the flag is off
  const shared = useInterlinkedResult(params.get('r'));
  const take = useTakeTest(code);
  const [result, setResult] = useState(null);
  const here = `${location.pathname}`;

  useEffect(() => {
    if (test.data && !test.data.isOwner) track(EVENTS.TEST_OPENED);
  }, [test.data]);

  if (test.isLoading) return <Loader />;
  if (test.isError) {
    return (
      <div className="panel-page space-y-3 pt-2">
        <h1 className="font-display text-2xl">This test isn’t here</h1>
        <p className="text-sm text-slate-500">The link may be wrong, or the test is gone.</p>
        <Link className="person-preview-cta" to="/">
          Open the map
        </Link>
      </div>
    );
  }
  const t = test.data;
  const owner = t.owner;
  const shown = result || shared.data || t.lastResult;

  const doTake = async () => {
    try {
      const r = await take.mutateAsync();
      setResult(r);
      track(EVENTS.TEST_COMPLETED, { verdict: r.verdict });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t compute the result. Try again.');
    }
  };

  return (
    <div className="panel-page space-y-5 pt-2 il-page">
      <header className="text-center space-y-3">
        <p className="ph-kicker il-kicker">
          <span className="ph-kana">{VOICE.interlinked.kana}</span>
          <span>{VOICE.interlinked.kicker}</span>
        </p>
        <Avatar avatarId={owner.avatarId} username={owner.username} size="xl" className="mx-auto" />
        <h1 className="font-display text-3xl leading-tight">
          {t.isOwner ? 'Your Interlinked test' : `How interlinked are you with @${owner.username}?`}
        </h1>
        {owner.shades.length > 0 && (
          <p className="text-sm text-slate-500">
            @{owner.username} filled {owner.shades.map((s) => SHADE_LABEL[s]).join(', ')}
          </p>
        )}
      </header>

      {shown ? (
        <>
          <Result result={shown} code={t.code} />
          {!t.isOwner && t.canTake && (
            <div className="text-center">
              <SecondaryButton onClick={doTake} disabled={take.isPending}>
                {take.isPending ? 'Comparing…' : 'Take it again'}
              </SecondaryButton>
            </div>
          )}
        </>
      ) : t.isOwner ? (
        <div className="space-y-3 text-center">
          <p className="text-sm text-slate-500">
            Send this link to friends. When someone takes it, you’ll get a notification.
          </p>
          <PrimaryButton
            onClick={() =>
              shareLink({
                title: 'The Interlinked test',
                text: `How interlinked are you with @${owner.username}?`,
                url: window.location.href,
              }).then((how) => how === 'copied' && toast.success('Test link copied. Go interlink'))
            }
          >
            Share your test
          </PrimaryButton>
        </div>
      ) : !me ? (
        <div className="space-y-3 text-center">
          <p className="text-sm text-slate-500">
            Sign in (a guest dot is fine), fill one shade, and see your match.
          </p>
          <Link className="person-preview-cta" to={`/login?next=${encodeURIComponent(here)}`}>
            Start the test
          </Link>
        </div>
      ) : !t.canTake ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-500 text-center">
            Fill any shade to compare. @{owner.username} filled these:
          </p>
          <div className="il-shades">
            {['music', 'film', 'books'].map((s) => (
              <Link
                key={s}
                className={owner.shades.includes(s) ? 'il-shade il-shade--suggested' : 'il-shade'}
                to={`/shades/${s}/edit?next=${encodeURIComponent(here)}`}
              >
                {SHADE_LABEL[s]}
                {owner.shades.includes(s) && <small>suggested</small>}
              </Link>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center">
          <PrimaryButton onClick={doTake} disabled={take.isPending}>
            {take.isPending ? 'Comparing…' : 'See how interlinked we are'}
          </PrimaryButton>
        </div>
      )}
    </div>
  );
};

export default Interlinked;
