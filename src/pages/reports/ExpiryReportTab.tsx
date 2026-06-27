import { useState } from 'react';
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
import { useExpiryReportQuery } from '@/services/reportApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import { expiryBadgeVariant, expiryLabel, expiryStatus } from '@/pages/batches/expiry';

const WINDOWS = [30, 60, 90, 180, 365] as const;

export function ExpiryReportTab({
  branchId,
  productName,
  branchName,
}: {
  branchId?: string;
  productName: (id: string) => string;
  branchName: (id: string) => string;
}) {
  const [withinDays, setWithinDays] = useState(90);
  const { data: batches = [], isLoading, isFetching, error } = useExpiryReportQuery({
    branchId,
    withinDays,
  });

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Select
          value={withinDays}
          onChange={(e) => setWithinDays(Number(e.target.value))}
          className="w-44"
        >
          {WINDOWS.map((w) => (
            <option key={w} value={w}>
              Within {w} days
            </option>
          ))}
        </Select>
        {!isLoading && (
          <span className="text-sm text-muted-foreground">
            {formatNumber(batches.length)} batch{batches.length === 1 ? '' : 'es'}
          </span>
        )}
      </div>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not load expiry report')}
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
                    <p className="text-sm">Nothing expiring within {withinDays} days.</p>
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
