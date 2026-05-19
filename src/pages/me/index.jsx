import { Link } from 'react-router-dom';
import { Settings as SettingsIcon, PenLine, Lock } from 'lucide-react';
import { useMe, useUpdateMe, useUploadAvatar } from '../../api/users';
import { useMyShades } from '../../api/shades';
import { shadeRegistry, SHADE_IDS } from '../../shades/registry';
import Avatar from '../../components/data-display/Avatar';
import LocationLabel from '../../components/data-display/LocationLabel';
import FileInput from '../../components/inputs/FileInput';
import SecondaryButton from '../../components/buttons/SecondaryButton';
import Loader from '../../components/feedback/Loader';
import ErrorState from '../../components/feedback/ErrorState';
import SocialLinksEditor from './components/SocialLinksEditor';

const Me = () => {
  const { data: me, isLoading, isError, refetch } = useMe();
  const { data: myShades = [] } = useMyShades();
  const updateMe = useUpdateMe();
  const uploadAvatar = useUploadAvatar();

  if (isLoading) {
    return (
      <div className="pt-24 flex justify-center">
        <Loader />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="pt-24 max-w-xl mx-auto">
        <ErrorState onRetry={refetch} />
      </div>
    );
  }

  const unlockedIds = new Set(myShades.map((s) => s.shade));

  return (
    <div className="max-w-2xl mx-auto pt-24 pb-12 px-4 space-y-6">
      <section className="card-soft flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar src={me?.avatar?.url} username={me?.username} size="xl" />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-slate-800 truncate">{me?.username}</h1>
            <LocationLabel
              locationLabel={me?.locationLabel}
              granularity={me?.locationGranularity}
              location={me?.location}
            />
            {me?.email && <p className="text-xs text-slate-400 truncate">{me.email}</p>}
          </div>
        </div>
        <Link to="/me/settings" className="btn-ghost inline-flex items-center gap-1 text-sm">
          <SettingsIcon className="w-4 h-4" /> Settings
        </Link>
      </section>

      <section className="card-soft space-y-3">
        <header>
          <h2 className="text-base font-semibold text-slate-800">Avatar</h2>
          <p className="text-sm text-slate-600">JPEG, PNG, or WebP up to 2 MB.</p>
        </header>
        <FileInput
          onChange={(file) => file && uploadAvatar.mutate(file)}
        />
      </section>

      <section className="space-y-3">
        <header className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-800">Your shades</h2>
          <span className="text-xs text-slate-400">{myShades.length} of {SHADE_IDS.length} unlocked</span>
        </header>

        <div className="space-y-3">
          {myShades.map((s) => {
            const def = shadeRegistry[s.shade];
            if (!def) return null;
            const Card = def.Card;
            return (
              <div key={s.shade} className="relative">
                <Card data={s.data} />
                <Link
                  to={`/shades/${s.shade}/edit`}
                  className="absolute top-3 right-3 btn-ghost text-xs inline-flex items-center gap-1"
                >
                  <PenLine className="w-3 h-3" /> Edit
                </Link>
              </div>
            );
          })}

          {SHADE_IDS.filter((id) => !unlockedIds.has(id)).map((id) => {
            const def = shadeRegistry[id];
            const Icon = def.icon;
            return (
              <Link
                key={id}
                to={`/shades/${id}/unlock`}
                className="card-soft-sm flex items-center gap-3 hover:shadow-soft-md transition-shadow opacity-80"
              >
                <span className="w-10 h-10 rounded-soft-sm bg-cream-100 flex items-center justify-center text-slate-400">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800">{def.name}</h3>
                  <p className="text-xs text-slate-400 inline-flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Tap to unlock
                  </p>
                </div>
                <SecondaryButton className="text-xs py-2 px-4">Unlock</SecondaryButton>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="card-soft space-y-3">
        <header>
          <h2 className="text-base font-semibold text-slate-800">Social links</h2>
          <p className="text-sm text-slate-600">
            Only visible to accepted connections.
          </p>
        </header>
        <SocialLinksEditor
          defaultLinks={me?.socialLinks}
          onSave={(payload) => updateMe.mutate(payload)}
          loading={updateMe.isPending}
        />
      </section>
    </div>
  );
};

export default Me;
