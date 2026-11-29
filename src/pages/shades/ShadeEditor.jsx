import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowRight, Check, Loader2, Share2, Trash2, X } from 'lucide-react';
import { useDeleteShade, useMyShades, useSaveShade } from '../../api/shades';
import { LIST_MAX, OTHER_SHADE, PROVIDER_FOR_SHADE, shadeRegistry } from '../../shades/registry';
import {
  addEntry,
  createInterlinkedNotifier,
  fromSaved,
  moveEntry,
  removeEntry,
  toPayload,
  totalCount,
} from '../../shades/listEditor';
import ItemPicker from '../../components/shades/ItemPicker';
import SortableList from '../../components/shades/SortableList';
import Credits from '../../components/shades/Credits';
import PrimaryButton from '../../components/buttons/PrimaryButton';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import DangerButton from '../../components/buttons/DangerButton';
import ConfirmDialog from '../../components/feedback/ConfirmDialog';
import Loader from '../../components/feedback/Loader';
import '../../components/shades/shades.css';
import ShareCardDialog from '../../components/share/ShareCardDialog';
import { useSelector } from 'react-redux';

const safeNext = (raw) => (raw && raw.startsWith('/') && !raw.startsWith('//') ? raw : null);

const showInterlinked = () =>
  toast('Interlinked.', {
    icon: '✦',
    className: 'interlinked-toast',
    duration: 1600,
    id: 'interlinked',
  });

const ComingSoon = () => (
  <div className="panel-page max-w-xl mx-auto pt-24 pb-12 px-4">
    <section className="card-soft space-y-2 text-center">
      <OTHER_SHADE.icon className="w-6 h-6 mx-auto" aria-hidden="true" />
      <h1 className="text-xl font-semibold text-slate-800">Other shades are coming soon</h1>
      <p className="text-sm text-slate-600">Music, Film and Books are open now.</p>
    </section>
  </div>
);

/** Fill or edit one shade (spec §5): up to five ranked items per list, at least one in total. */
const ShadeEditor = () => {
  const { shadeId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const onboarding = params.get('onboarding') === '1';
  const next = safeNext(params.get('next'));
  const definition = shadeRegistry[shadeId];

  const mine = useMyShades({ enabled: Boolean(definition) });
  const save = useSaveShade();
  const remove = useDeleteShade();
  const saved = useMemo(() => mine.data?.find((s) => s.shade === shadeId), [mine.data, shadeId]);
  const [state, setState] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sharing, setSharing] = useState(false);
  const me = useSelector((s) => s.auth.user);
  const notify = useMemo(() => createInterlinkedNotifier(showInterlinked), []);

  useEffect(() => {
    // Initialise once the saved shade is known; later refetches don't overwrite edits.
    if (definition && mine.isSuccess && state === null) setState(fromSaved(definition, saved));
  }, [definition, mine.isSuccess, saved, state]);

  if (shadeId === OTHER_SHADE.id) return <ComingSoon />;
  if (!definition) return <Navigate to="/me" replace />;
  if (!state) {
    return (
      <div className="panel-page pt-24 flex justify-center">
        <Loader />
      </div>
    );
  }

  const total = totalCount(state);
  const update = (listId, list) => setState((s) => ({ ...s, [listId]: list }));

  const onSave = async () => {
    try {
      await save.mutateAsync({ shadeId, lists: toPayload(definition, state) });
      toast.success(`${definition.name} interlinked`);
      // Back to where the person came from (onboarding, or the Interlinked test), else the account.
      navigate(next || (onboarding ? '/' : '/me'), { replace: onboarding || Boolean(next) });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t save your shade. Try again.');
    }
  };

  return (
    <div className="panel-page max-w-2xl mx-auto pt-24 pb-16 px-4 space-y-5">
      <header className="space-y-1">
        {onboarding && (
          <p className="text-xs uppercase tracking-wider text-slate-400">Almost there</p>
        )}
        <h1 className="text-2xl font-semibold text-slate-800 inline-flex items-center gap-2">
          <definition.icon className="w-5 h-5" aria-hidden="true" /> Your {definition.name} shade
        </h1>
        <p className="text-sm text-slate-600">
          Up to {LIST_MAX} in each list, favourite first. Add at least one thing to save.
        </p>
      </header>

      {definition.lists.map((list) => {
        const entries = state[list.id] || [];
        return (
          <section
            key={list.id}
            className="card-soft space-y-3"
            aria-labelledby={`list-${list.id}`}
          >
            <header className="flex items-baseline justify-between">
              <h2 id={`list-${list.id}`} className="font-semibold text-slate-800">
                {list.label}
              </h2>
              <span className="text-xs text-slate-400">
                {entries.length}/{LIST_MAX}
              </span>
            </header>
            <SortableList
              label={`Your ${list.label.toLowerCase()}, in order`}
              entries={entries}
              onMove={(from, to) => update(list.id, moveEntry(entries, from, to))}
              onRemove={(key) => update(list.id, removeEntry(entries, key))}
            />
            <ItemPicker
              list={list}
              disabled={entries.length >= LIST_MAX}
              onPick={(item) => {
                const result = addEntry(entries, item);
                if (result.added) {
                  update(list.id, result.list);
                  notify();
                } else if (result.reason === 'duplicate') {
                  toast(`${item.title} is already in your ${list.label.toLowerCase()}`);
                }
              }}
            />
          </section>
        );
      })}

      <Credits provider={PROVIDER_FOR_SHADE[shadeId]} />

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <PrimaryButton className="btn-sm" onClick={onSave} disabled={total < 1 || save.isPending}>
            {save.isPending ? (
              <Loader2
                className="w-4 h-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Check className="w-4 h-4" aria-hidden="true" />
            )}
            {save.isPending ? 'Saving…' : 'Save'}
          </PrimaryButton>
          {saved && !onboarding && (
            <SecondaryButton className="btn-sm" onClick={() => setSharing(true)}>
              <Share2 className="w-4 h-4" aria-hidden="true" /> Share
            </SecondaryButton>
          )}
          {onboarding ? (
            <SecondaryButton
              className="btn-sm"
              onClick={() => navigate(next || '/', { replace: true })}
            >
              Later <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </SecondaryButton>
          ) : (
            <SecondaryButton className="btn-sm" onClick={() => navigate('/me')}>
              <X className="w-4 h-4" aria-hidden="true" /> Cancel
            </SecondaryButton>
          )}
          {saved && !onboarding && (
            <DangerButton
              className="btn-sm ml-auto !px-3 sm:!px-4"
              aria-label="Remove this shade"
              title="Remove this shade"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Remove</span>
            </DangerButton>
          )}
        </div>
        {total < 1 && <p className="text-xs text-slate-500">Add at least one item to save.</p>}
        <ShareCardDialog
          open={sharing}
          onClose={() => setSharing(false)}
          username={me?.username}
          shades={[shadeId]}
          initial={shadeId}
        />
      </div>

      <ConfirmDialog
        open={confirmDelete}
        destructive
        title={`Remove your ${definition.name} shade?`}
        description="Your lists for this shade will be deleted. You can fill it again any time."
        confirmLabel="Remove"
        loading={remove.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(shadeId);
            toast.success(`${definition.name} shade removed`);
            navigate('/me');
          } catch (err) {
            toast.error(err?.response?.data?.message || 'Couldn’t remove the shade.');
          }
        }}
      />
    </div>
  );
};

export default ShadeEditor;
