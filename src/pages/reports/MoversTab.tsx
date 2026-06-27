import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useMoversQuery, type DateRangeQuery } from '@/services/reportApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatNumber } from '@/lib/utils';
import { cn } from '@/lib/utils';

export function MoversTab({ range }: { range: DateRangeQuery }) {
  const [order, setOrder] = useState<'fast' | 'slow'>('fast');
  const { data: rows = [], isLoading, isFetching, error } = useMoversQuery({
    ...range,
    order,
    limit: 20,
  });

  return (
    <div>
      <div className="mb-4 inline-flex rounded-md border p-0.5">
        {(['fast', 'slow'] as const).map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => setOrder(o)}
            className={cn(
              'rounded px-3 py-1.5 text-sm font-medium transition-colors',
              order === o
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {o === 'fast' ? 'Fast movers' : 'Slow movers'}
          </button>
        ))}
      </div>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not load movers')}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Product</TableHead>
              <TableHead className="text-right">Units sold</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 4 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>
                  <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                    <TrendingUp className="h-8 w-8 opacity-40" />
                    <p className="text-sm">No sales in this range.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r, i) => (
                <TableRow key={r.productId} className={isFetching ? 'opacity-60' : undefined}>
                  <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium">{r.name ?? r.productId}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(r.unitsSold)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatBDT(r.revenue)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
