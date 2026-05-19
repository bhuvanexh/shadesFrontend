import clsx from 'clsx';

const PrimaryButton = ({ className, type = 'button', ...rest }) => (
  <button type={type} className={clsx('btn-primary', className)} {...rest} />
);

export default PrimaryButton;
