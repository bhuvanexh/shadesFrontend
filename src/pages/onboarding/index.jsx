import { useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { ArrowLeft, Check, ChevronRight, Loader2, Plus } from 'lucide-react';
import {
  LIST_MAX,
  OTHER_SHADE,
  PROVIDER_FOR_SHADE,
  SHADE_IDS,
  shadeRegistry,
} from '../../shades/registry';
import {
  addEntry,
  createInterlinkedNotifier,
  moveEntry,
  removeEntry,
  toPayload,
  totalCount,
} from '../../shades/listEditor';
import { useSaveShade } from '../../api/shades';
import ItemPicker from '../../components/shades/ItemPicker';
import SortableList from '../../components/shades/SortableList';
import Credits from '../../components/shades/Credits';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import Soon from '../../components/feedback/Soon';
import '../../components/account/account.css';
import '../../components/shades/shades.css';
import './onboarding.css';

const safeNext = (raw) => (raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : '/');

const showInterlinked = () =>
  toast('Interlinked.', {
    icon: '✦',
    className: 'interlinked-toast',
    duration: 1600,
    id: 'interlinked',
  });

const emptyLists = (definition) => Object.fromEntries(definition.lists.map((l) => [l.id, []]));

const Kicker = ({ kana, children }) => (
  <p className="onb-kicker">
    <span>{kana}</span>
    {children}
  </p>
);

/**
 * Fill your first shade, one decision at a time (Phase 36): pick a shade (Music, Film, Books) →
 * pick what to add (artists, albums, songs…) → add up to five → Done. Then the welcome box.
 * Editing later uses the full shade editor (/shades/:id/edit).
 */
const Onboarding = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const user = useSelector((s) => s.auth.user);
  // Someone who already has a shade doesn't onboard. Read once: saving here fills a shade, and the
  // welcome box (not the map) comes next.
  const hadShade = useRef((user?.unlockedShades?.length || 0) > 0).current;

  const [shadeId, setShadeId] = useState(null);
  const [listId, setListId] = useState(null);
  const [lists, setLists] = useState(null);
  const save = useSaveShade();
  const notify = useMemo(() => createInterlinkedNotifier(showInterlinked), []);

  if (hadShade) return <Navigate to={next} replace />;

  const definition = shadeId ? shadeRegistry[shadeId] : null;
  const list = definition?.lists.find((l) => l.id === listId) || null;
  const step = !definition ? 1 : !list ? 2 : 3;

  const chooseShade = (id) => {
    setShadeId(id);
    setLists(emptyLists(shadeRegistry[id]));
    // A shade with one kind of list would skip step 2; all three have two or more.
    setListId(null);
  };
  const back = () => {
    if (step === 3) setListId(null);
    else {
      setShadeId(null);
      setLists(null);
    }
  };

  const onDone = async () => {
    try {
      await save.mutateAsync({ shadeId, lists: toPayload(definition, lists) });
      const query = next !== '/' ? `?next=${encodeURIComponent(next)}` : '';
      navigate(`/welcome/${shadeId}${query}`, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t save your shade. Try again.');
    }
  };

  if (step === 1) {
    return (
      <div className="panel-page onb">
        <Kicker kana="シェード">your first shade</Kicker>
        <h1 className="onb-title">pick your first shade</h1>
        <p className="onb-sub">One favourite is enough to see who in Delhi shares it.</p>
        <Link
          to="/build"
          className="btn-secondary btn-sm mb-3 inline-flex items-center gap-1.5"
        >
          ⚡ Or crate-dig your 3D room in 15 seconds →
        </Link>
        <div className="onb-shades">
          {SHADE_IDS.map((id) => {
            const shade = shadeRegistry[id];
            return (
              <button
                key={id}
                type="button"
                className={`onb-shade shade-accent--${id}`}
                onClick={() => chooseShade(id)}
              >
                <shade.icon className="onb-shade-icon" aria-hidden="true" />
                <strong>{shade.name}</strong>
                <span>{shade.lists.map((l) => l.label).join(' · ')}</span>
              </button>
            );
          })}
          <Soon
            as="div"
            className="onb-shade is-soon"
            aria-label={`${OTHER_SHADE.name}, coming soon`}
          >
            <OTHER_SHADE.icon className="onb-shade-icon" aria-hidden="true" />
            <strong>{OTHER_SHADE.name}</strong>
          </Soon>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className={`panel-page onb shade-accent--${shadeId}`}>
        <button type="button" className="onb-back" onClick={back}>
          <ArrowLeft className="w-4 h-4" aria-hidden="true" /> Shades
        </button>
        <Kicker kana="シェード">{definition.name}</Kicker>
        <h1 className="onb-title">what do you wanna add?</h1>
        <p className="onb-sub">Start with one. You can add the others now or later.</p>
        <div className="onb-lists">
          {definition.lists.map((l) => (
            <button key={l.id} type="button" className="onb-list" onClick={() => setListId(l.id)}>
              <definition.icon className="w-5 h-5" aria-hidden="true" />
              <span className="flex-1">
                <strong>{l.label}</strong>
                <span>
                  Your top {LIST_MAX} {l.label.toLowerCase()}
                </span>
              </span>
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    );
  }

  const entries = lists[listId] || [];
  const total = totalCount(lists);
  const others = definition.lists.filter((l) => l.id !== listId);
  return (
    <div className={`panel-page onb shade-accent--${shadeId}`}>
      <button type="button" className="onb-back" onClick={back}>
        <ArrowLeft className="w-4 h-4" aria-hidden="true" /> {definition.name}
      </button>
      <Kicker kana="シェード">
        {definition.name} · {list.label}
      </Kicker>
      <h1 className="onb-title">your top {list.label.toLowerCase()}</h1>
      <p className="onb-sub">
        Favourite first, up to {LIST_MAX}. {list.hint || ''}
      </p>
      <ItemPicker
        key={listId}
        list={list}
        autoFocus
        disabled={entries.length >= LIST_MAX}
        onPick={(item) => {
          const result = addEntry(entries, item);
          if (result.added) {
            setLists((s) => ({ ...s, [listId]: result.list }));
            notify();
          } else if (result.reason === 'duplicate') {
            toast(`${item.title} is already in your ${list.label.toLowerCase()}`);
          }
        }}
      />
      <SortableList
        label={`Your ${list.label.toLowerCase()}, in order`}
        entries={entries}
        onMove={(from, to) => setLists((s) => ({ ...s, [listId]: moveEntry(entries, from, to) }))}
        onRemove={(key) => setLists((s) => ({ ...s, [listId]: removeEntry(entries, key) }))}
      />
      <div className="onb-more" role="group" aria-label="Add another list">
        {others.map((l) => (
          <button
            key={l.id}
            type="button"
            className="onb-more-chip"
            onClick={() => setListId(l.id)}
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            {l.label}
            {lists[l.id]?.length ? <span>{lists[l.id].length}</span> : null}
          </button>
        ))}
      </div>
      <PrimaryButton
        className="btn-sm w-full"
        onClick={onDone}
        disabled={total < 1 || save.isPending}
      >
        {save.isPending ? (
          <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          <Check className="w-4 h-4" aria-hidden="true" />
        )}
        {save.isPending ? 'Saving…' : total < 1 ? 'Add one to continue' : 'Done'}
      </PrimaryButton>
      <Credits provider={PROVIDER_FOR_SHADE[shadeId]} />
    </div>
  );
};

export default Onboarding;
