import { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useQueryClient } from '@tanstack/react-query';
import { groupLogoUrl, groupsApi } from '../../api/groups';
import { shrinkLogo } from './shrinkLogo';

/**
 * A group's logo (Phase 39), in the admin form. Pick an image: the browser shrinks it to a 256 px
 * square and it shows here as the preview.
 *   group     an existing group { _id, slug, logoHash, emoji, color }: the change is saved at once
 *   onPicked  without a group yet (Add a group): called with the shrunk image, uploaded after the
 *             group is created; the parent keeps it
 */
const GroupLogoField = ({ group, pending = null, onPicked }) => {
  const qc = useQueryClient();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const url = pending?.preview || groupLogoUrl(group);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['admin', 'groups'] });
    qc.invalidateQueries({ queryKey: ['groups'] });
    qc.invalidateQueries({ queryKey: ['events'] });
  };

  const pick = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const shrunk = await shrinkLogo(file);
      if (group?._id) {
        await groupsApi.setLogo(group._id, shrunk.image);
        toast.success('Logo saved');
        refresh();
      } else onPicked?.(shrunk);
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Couldn’t use that image');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  const remove = async () => {
    if (!group?._id) return onPicked?.(null);
    setBusy(true);
    try {
      await groupsApi.removeLogo(group._id);
      toast.success('Logo removed');
      refresh();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Couldn’t remove the logo');
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  return (
    <div className="admin-logo-field">
      <span className="admin-logo-preview" style={{ background: group?.color }} aria-hidden="true">
        {url ? <img src={url} alt="" /> : group?.emoji || '✨'}
      </span>
      <div>
        <strong>Logo</strong>
        <small>
          PNG, JPEG or WebP, shrunk to 256 px. It replaces the emoji everywhere; without one the
          emoji and colour show.
        </small>
        <div className="admin-actions">
          <button type="button" disabled={busy} onClick={() => input.current?.click()}>
            {url ? 'Change logo' : 'Add a logo'}
          </button>
          {url && (
            <button type="button" className="admin-archive" disabled={busy} onClick={remove}>
              Remove
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(e) => pick(e.target.files?.[0])}
        />
      </div>
    </div>
  );
};

export default GroupLogoField;
