import * as React from 'react';
import { cn } from '@/lib/utils';

/**
 * Dependency-free checkbox — a styled native `<input type="checkbox">`. Used for
 * bulk row selection. `forwardRef` so callers (e.g. a header "select all") can
 * set the `.indeterminate` DOM property, which has no HTML attribute.
 */
const Checkbox = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentProps<'input'>, 'type'>
>(({ className, ...props }, ref) => {
  return (
    <input
      type="checkbox"
      ref={ref}
      className={cn(
        'h-4 w-4 shrink-0 cursor-pointer rounded border-input text-primary accent-primary ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
});
Checkbox.displayName = 'Checkbox';

export { Checkbox };
