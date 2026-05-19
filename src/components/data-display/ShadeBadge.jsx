import clsx from 'clsx';
import { shadeRegistry } from '../../shades/registry';

const ShadeBadge = ({ shadeId, active = false, locked = false, onClick, className }) => {
  const shade = shadeRegistry[shadeId];
  if (!shade) return null;
  const Icon = shade.icon;

  const Wrapper = onClick ? 'button' : 'span';

  return (
    <Wrapper
      onClick={onClick}
      type={onClick ? 'button' : undefined}
      className={clsx(
        'pill capitalize',
        active && 'bg-periwinkle-400 text-white',
        locked && 'opacity-50',
        onClick && 'hover:bg-cream-200 transition-colors',
        className,
      )}
    >
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {shade.name}
    </Wrapper>
  );
};

export default ShadeBadge;
