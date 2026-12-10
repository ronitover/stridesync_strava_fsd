import { cn } from '../utils/cn';

const sizes = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-14 w-14 text-lg' };

interface AvatarProps {
  name: string;
  color: string;
  size?: keyof typeof sizes;
}

export default function Avatar({ name, color, size = 'md' }: AvatarProps) {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold', sizes[size])}
      // Muted tint of the user's colour so avatars don't compete with the brand accent.
      style={{ backgroundColor: `color-mix(in srgb, ${color} 14%, white)`, color: `color-mix(in srgb, ${color} 55%, #242428)` }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
