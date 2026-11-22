// Layout for the sign-in and onboarding panels. They open over the shared map (spec §7.1), so
// this is just a heading and the content; the panel provides the sheet or side panel.

const AuthShell = ({ title, subtitle, children, footer }) => (
  <div className="panel-page space-y-6 pt-2">
    <header className="space-y-1">
      <h1 className="text-3xl font-semibold text-slate-800">{title}</h1>
      {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
    </header>
    {children}
    {footer && <div className="text-center text-sm text-slate-600">{footer}</div>}
  </div>
);

export default AuthShell;
