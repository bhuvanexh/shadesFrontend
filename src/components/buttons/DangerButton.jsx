import clsx from 'clsx';

/** Red button for anything that deletes. `solid` is the final confirm; the default is the quiet tint. */
const DangerButton = ({ className, solid = false, type = 'button', ...rest }) => (
  <button
    type={type}
    className={clsx(solid ? 'btn-danger-solid' : 'btn-danger', className)}
    {...rest}
  />
);

export default DangerButton;
