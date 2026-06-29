import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { TableHead } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import type { SortDir } from '@/hooks/useTableSort';

/**
 * A sortable table-header cell. Renders the column label with a sort indicator
 * (neutral / asc / desc) and cycles the sort on click via `onSort`. Pair with
 * `useTableSort`; only allow-listed (server-sortable) columns should use this.
 */
export function SortableHead<C extends string>({
  column,
  label,
  sortBy,
  sortDir,
  onSort,
  className,
  align = 'left',
}: {
  column: C;
  label: string;
  sortBy?: C;
  sortDir?: SortDir;
  onSort: (column: C) => void;
  className?: string;
  align?: 'left' | 'right';
}) {
  const active = sortBy === column;
  const Icon = !active ? ChevronsUpDown : sortDir === 'desc' ? ArrowDown : ArrowUp;

  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort(column)}
        aria-sort={active ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'}
        className={cn(
          'inline-flex items-center gap-1 transition-colors hover:text-foreground',
          align === 'right' && 'flex-row-reverse',
          active && 'text-foreground',
        )}
      >
        {label}
        <Icon className={cn('h-3.5 w-3.5', active ? 'opacity-100' : 'opacity-40')} />
      </button>
    </TableHead>
  );
}
