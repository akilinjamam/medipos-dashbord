import { useMemo, useState } from 'react';
import { CalendarClock } from 'lucide-react';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useNearExpiryBatchesQuery } from '@/services/batchApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import type { Branch } from '@/types/api';
import { expiryBadgeVariant, expiryLabel, expiryStatus } from './expiry';

const WINDOWS = [30, 60, 90] as const;

export function NearExpiryTab({
  branches,
  productName,
  branchName,
}: {
  branches: Branch[];
  productName: (id: string) => string;
  branchName: (id: string) => string;
}) {
  const [withinDays, setWithinDays] = useState<number>(30);
  const [branchId, setBranchId] = useState('');

  const query = useMemo(
    () => ({ withinDays, branchId: branchId || undefined }),
    [withinDays, branchId],
  );

  const { data: batches = [], isLoading, isFetching, error } = useNearExpiryBatchesQuery(query);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="inline-flex rounded-md border p-0.5">
          {WINDOWS.map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWithinDays(w)}
              className={
                'rounded px-3 py-1.5 text-sm font-medium transition-colors ' +
                (withinDays === w
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground')
              }
            >
              {w} days
            </button>
          ))}
        </div>
        <Select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="sm:w-48">
          <option value="">All branches</option>
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </Select>
        <div className="flex-1" />
        {!isLoading && (
          <span className="text-sm text-muted-foreground">
            {formatNumber(batches.length)} batch{batches.length === 1 ? '' : 'es'} expiring within{' '}
            {withinDays} days
          </span>
        )}
      </div>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not load near-expiry batches')}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Batch #</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Value at risk</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : batches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                    <CalendarClock className="h-8 w-8 opacity-40" />
                    <p className="text-sm">Nothing expiring within {withinDays} days. 🎉</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              batches.map((b) => (
                <TableRow key={b.id} className={isFetching ? 'opacity-60' : undefined}>
                  <TableCell className="font-medium">{productName(b.productId)}</TableCell>
                  <TableCell className="text-muted-foreground">{b.batchNo}</TableCell>
                  <TableCell className="text-muted-foreground">{branchName(b.branchId)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span>{formatDate(b.expiryDate)}</span>
                      <Badge variant={expiryBadgeVariant[expiryStatus(b.expiryDate)]}>
                        {expiryLabel(b.expiryDate)}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(b.quantityInStock)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBDT(b.quantityInStock * b.costPrice)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
