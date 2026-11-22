import { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Inbox, MessageCircle, User as UserIcon, LogOut } from 'lucide-react';
import Avatar from '../data-display/Avatar';
import IconButton from '../buttons/IconButton';
import ShadeSwitcher from './ShadeSwitcher';
import { useLogout } from '../../api/auth';
import ThemeDial from '../map-ui/ThemeDial';
import useTimeTheme from '../../theme/useTimeTheme';

const TopBar = ({ showWorldControls = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector((s) => s.auth.user);
  const logout = useLogout();
  const { mode, setMode } = useTimeTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 inset-x-0 z-30 px-4 py-3 flex items-center gap-3 bg-white/70 backdrop-blur-soft shadow-soft">
      <Link to="/" className="flex items-center gap-2 shrink-0">
        <div className="w-7 h-7 rounded-soft-xs bg-periwinkle-400 shadow-soft" />
        <span className="font-semibold tracking-wide text-slate-800 hidden sm:inline">
          Shades
        </span>
      </Link>

      {showWorldControls && (
        <div className="flex-1 flex justify-center">
          <ShadeSwitcher />
        </div>
      )}

      <div className="ml-auto flex items-center gap-2">
        <ThemeDial inline mode={mode} onChange={setMode} />

        <IconButton
          label="Connections"
          onClick={() => navigate('/connections')}
          className={location.pathname.startsWith('/connections') ? 'bg-cream-100' : ''}
        >
          <Inbox className="w-4 h-4" />
        </IconButton>
        <IconButton
          label="Conversations"
          onClick={() => navigate('/conversations')}
          className={location.pathname.startsWith('/conversations') ? 'bg-cream-100' : ''}
        >
          <MessageCircle className="w-4 h-4" />
        </IconButton>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="rounded-pill hover:ring-2 hover:ring-periwinkle-200 transition-shadow"
            aria-label="Account menu"
          >
            <Avatar username={user?.username} src={user?.avatar?.url} size="md" />
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-48 card-soft-sm p-1 z-40"
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm rounded-soft-xs hover:bg-cream-100 inline-flex items-center gap-2"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/me');
                }}
              >
                <UserIcon className="w-4 h-4" /> Profile
              </button>
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm rounded-soft-xs hover:bg-cream-100 inline-flex items-center gap-2"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/me/settings');
                }}
              >
                Settings
              </button>
              <div className="border-t border-cream-100 my-1" />
              <button
                type="button"
                className="w-full text-left px-3 py-2 text-sm rounded-soft-xs hover:bg-cream-100 text-slate-600 inline-flex items-center gap-2"
                onClick={async () => {
                  setMenuOpen(false);
                  await logout.mutateAsync().catch(() => {});
                  navigate('/login', { replace: true });
                }}
              >
                <LogOut className="w-4 h-4" /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopBar;
