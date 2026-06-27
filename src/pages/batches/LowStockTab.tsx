import { useMemo, useState } from 'react';
import { PackageX } from 'lucide-react';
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
import { useLowStockBatchesQuery } from '@/services/batchApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatNumber } from '@/lib/utils';
import type { Branch } from '@/types/api';

export function LowStockTab({
  branches,
  branchName,
}: {
  branches: Branch[];
  branchName: (id: string) => string;
}) {
  const [branchId, setBranchId] = useState('');
  const query = useMemo(() => ({ branchId: branchId || undefined }), [branchId]);

  const { data: rows = [], isLoading, isFetching, error } = useLowStockBatchesQuery(query);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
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
            {formatNumber(rows.length)} item{rows.length === 1 ? '' : 's'} at or below reorder level
          </span>
        )}
      </div>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not load low-stock items')}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead className="text-right">On hand</TableHead>
              <TableHead className="text-right">Reorder level</TableHead>
              <TableHead className="text-right">Shortfall</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 5 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5}>
                  <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                    <PackageX className="h-8 w-8 opacity-40" />
                    <p className="text-sm">Everything is above its reorder level. 👍</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              rows.map((r) => (
                <TableRow
                  key={`${r.productId}-${r.branchId}`}
                  className={isFetching ? 'opacity-60' : undefined}
                >
                  <TableCell className="font-medium">{r.name}</TableCell>
                  <TableCell className="text-muted-foreground">{branchName(r.branchId)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(r.totalStock)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(r.reorderLevel)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant={r.totalStock <= 0 ? 'destructive' : 'warning'}>
                      {r.totalStock <= 0 ? 'Out of stock' : `-${formatNumber(r.shortfall)}`}
                    </Badge>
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
