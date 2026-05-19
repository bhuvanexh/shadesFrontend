import clsx from 'clsx';

const SecondaryButton = ({ className, type = 'button', ...rest }) => (
  <button type={type} className={clsx('btn-secondary', className)} {...rest} />
);

export default SecondaryButton;
