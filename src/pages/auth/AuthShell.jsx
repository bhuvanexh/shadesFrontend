// Layout for the sign-in panels. They open over the shared map (spec §7.1) — on desktop as the
// centred box (Phase 36) — so this is just a heading and the content, in the onboarding voice: a
// mono kicker with katakana, a display-font title.
import '../onboarding/onboarding.css';

const AuthShell = ({ title, subtitle, kicker, kana = 'サインイン', children, footer }) => (
  <div className="panel-page onb">
    <header className="grid gap-3">
      {kicker && (
        <p className="onb-kicker">
          <span>{kana}</span>
          {kicker}
        </p>
      )}
      <h1 className="onb-title">{title}</h1>
      {subtitle && <p className="onb-sub">{subtitle}</p>}
    </header>
    {children}
    {footer && <div className="text-center text-sm text-slate-600">{footer}</div>}
  </div>
);

export default AuthShell;
