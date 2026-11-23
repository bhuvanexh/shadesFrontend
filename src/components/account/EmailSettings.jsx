import toast from 'react-hot-toast';
import { useUpdateMe } from '../../api/users';

// Email types (spec §10). Interlinked and submission emails start in Phases 6 and 8.
export const EMAIL_TYPES = [
  { id: 'bump_received', label: 'Someone fist-bumped you' },
  { id: 'bump_accepted', label: 'Your fist bump was accepted' },
  { id: 'interlinked_result', label: 'Someone took your Interlinked test' },
  { id: 'submission_decision', label: 'Your event submission was reviewed' },
  { id: 'submission_new', label: 'New event submissions to review', adminOnly: true },
];

/** Per-type email switches. Unsubscribe links in emails turn these off; this turns them back on. */
const EmailSettings = ({ me }) => {
  const update = useUpdateMe();
  const off = new Set(me.emailOptOut || []);
  if (me.role === 'guest') {
    return <p className="text-sm text-slate-600">Emails are for dots saved with Google.</p>;
  }
  const toggle = (id) => {
    const next = new Set(off);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    update.mutateAsync({ emailOptOut: [...next] }).catch(() => toast.error('Couldn’t save.'));
  };
  return (
    <ul className="space-y-2">
      {EMAIL_TYPES.filter((t) => !t.adminOnly || me.role === 'admin').map((t) => (
        <li key={t.id}>
          <label className="email-toggle">
            <input
              type="checkbox"
              checked={!off.has(t.id)}
              disabled={update.isPending}
              onChange={() => toggle(t.id)}
            />
            <span>{t.label}</span>
          </label>
        </li>
      ))}
      <li className="text-xs text-slate-500">
        At most 5 emails a day. In-app notifications always arrive.
      </li>
    </ul>
  );
};

export default EmailSettings;
