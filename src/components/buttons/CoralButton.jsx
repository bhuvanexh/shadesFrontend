import clsx from 'clsx';

const CoralButton = ({ className, type = 'button', ...rest }) => (
  <button type={type} className={clsx('btn-coral', className)} {...rest} />
);

export default CoralButton;
