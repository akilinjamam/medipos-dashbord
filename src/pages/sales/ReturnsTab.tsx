import { useMemo, useState } from 'react';
import { Undo2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet } from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useListReturnsQuery, type ListReturnsQuery } from '@/services/saleApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import type { Branch, SaleReturn } from '@/types/api';
import { lineNet } from './saleMeta';

export function ReturnsTab({
  branches,
  productName,
  branchName,
}: {
  branches: Branch[];
  productName: (id: string) => string;
  branchName: (id: string) => string;
}) {
  const [branchId, setBranchId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [open, setOpen] = useState<SaleReturn | null>(null);

  const query = useMemo<ListReturnsQuery>(
    () => ({
      branchId: branchId || undefined,
      from: from || undefined,
      to: to || undefined,
    }),
    [branchId, from, to],
  );

  const { data: returns = [], isLoading, isFetching, error } = useListReturnsQuery(query);

  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div>
          <Label className="mb-1.5 block text-xs">From</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs">To</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs">Branch</Label>
          <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not load returns')}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Return</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Sale</TableHead>
              <TableHead className="text-right">Items</TableHead>
              <TableHead className="text-right">Refund</TableHead>
              <TableHead className="text-right">Cash back</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : returns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                    <Undo2 className="h-8 w-8 opacity-40" />
                    <p className="text-sm">No returns recorded for this period.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              returns.map((r) => (
                <TableRow
                  key={r.id}
                  onClick={() => setOpen(r)}
                  className={`cursor-pointer ${isFetching ? 'opacity-60' : ''}`}
                >
                  <TableCell className="font-medium">#{r.id.slice(-6).toUpperCase()}</TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(r.createdAt)}</TableCell>
                  <TableCell className="text-muted-foreground">{branchName(r.branchId)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    #{r.saleId.slice(-6).toUpperCase()}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(r.items.length)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatBDT(r.refundAmount)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBDT(r.cashRefunded)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      <Sheet
        open={Boolean(open)}
        onOpenChange={(o) => !o && setOpen(null)}
        title={open ? `Return #${open.id.slice(-6).toUpperCase()}` : 'Return'}
        description={open ? formatDate(open.createdAt) : undefined}
      >
        {open && (
          <div className="space-y-5">
            <dl className="grid grid-cols-2 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Original sale</dt>
              <dd className="text-right">#{open.saleId.slice(-6).toUpperCase()}</dd>
              <dt className="text-muted-foreground">Branch</dt>
              <dd className="text-right">{branchName(open.branchId)}</dd>
            </dl>

            <div className="space-y-3">
              {open.items.map((item, i) => (
                <div key={`${item.batchId}-${i}`} className="rounded-md border p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium">{productName(item.productId)}</span>
                    <span className="tabular-nums">
                      {formatBDT(lineNet(item.unitPrice, item.qty, item.discount))}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span>Batch {item.batchNo}</span>
                    <span>
                      {formatNumber(item.qty)} × {formatBDT(item.unitPrice)}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {open.reason && (
              <div className="text-sm">
                <p className="text-muted-foreground">Reason</p>
                <p>{open.reason}</p>
              </div>
            )}

            <dl className="space-y-1 border-t pt-3 text-sm">
              <div className="flex justify-between text-base font-semibold">
                <dt>Refund total</dt>
                <dd className="tabular-nums">{formatBDT(open.refundAmount)}</dd>
              </div>
              {open.dueReversed > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <dt>Applied to due</dt>
                  <dd className="tabular-nums">{formatBDT(open.dueReversed)}</dd>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <dt>Cash refunded</dt>
                <dd className="tabular-nums">{formatBDT(open.cashRefunded)}</dd>
              </div>
            </dl>
          </div>
        )}
      </Sheet>
    </div>
  );
}
