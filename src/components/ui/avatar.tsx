import { cn } from '@/lib/utils';

/** Simple initials avatar — no image loading needed for staff accounts. */
export function Avatar({
  name,
  className,
}: {
  name: string | undefined;
  className?: string;
}) {
  const initials = (name ?? '?')
    .split(' ')
    .map((p) => p[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <span
      className={cn(
        'inline-flex h-9 w-9 select-none items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary',
        className,
      )}
    >
      {initials}
    </span>
  );
}
