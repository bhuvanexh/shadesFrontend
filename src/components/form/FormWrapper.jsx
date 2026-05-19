import clsx from 'clsx';

const FormWrapper = ({ onSubmit, className, children }) => (
  <form onSubmit={onSubmit} className={clsx('space-y-4', className)} noValidate>
    {children}
  </form>
);

export default FormWrapper;
