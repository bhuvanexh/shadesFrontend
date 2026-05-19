import clsx from 'clsx';

const FormSection = ({ title, description, className, children }) => (
  <section className={clsx('space-y-3', className)}>
    {(title || description) && (
      <header className="space-y-1">
        {title && <h3 className="text-base font-semibold text-slate-800">{title}</h3>}
        {description && <p className="text-sm text-slate-600">{description}</p>}
      </header>
    )}
    <div className="space-y-3">{children}</div>
  </section>
);

export default FormSection;
