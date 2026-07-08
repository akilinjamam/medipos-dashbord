import { useEffect, useMemo, useState } from 'react';
import { Receipt } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { SortableHead } from '@/components/common/SortableHead';
import { useTableSort } from '@/hooks/useTableSort';
import { useListSalesQuery, type ListSalesQuery, type SaleSortField } from '@/services/saleApi';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import type { PaymentMethod } from '@/types/api';
import {
  paymentLabel,
  paymentVariant,
  returnStatusLabel,
  returnStatusVariant,
} from './saleMeta';
import { SaleDetailDrawer } from './SaleDetailDrawer';

const LIMIT = 20;
const PAYMENTS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'card', 'due'];

export function SalesHistoryTab({
  productName,
  branchName,
  onFiltersChange,
}: {
  productName: (id: string) => string;
  branchName: (id: string) => string;
  /** Reports the active filters up so the page-level PDF export can honour them. */
  onFiltersChange?: (filters: Pick<ListSalesQuery, 'paymentMethod' | 'from' | 'to' | 'sortBy' | 'sortDir'>) => void;
}) {
  const { branchParam } = useSelectedBranch();
  const [payment, setPayment] = useState<PaymentMethod | ''>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [openSaleId, setOpenSaleId] = useState<string | null>(null);
  const { sortBy, sortDir, toggle } = useTableSort<SaleSortField>();

  // Reset to the first page when the global branch scope changes.
  useEffect(() => setPage(1), [branchParam]);

  const onSort = (col: SaleSortField) => {
    toggle(col);
    setPage(1);
  };

  const query = useMemo<ListSalesQuery>(
    () => ({
      page,
      limit: LIMIT,
      branchId: branchParam,
      from: from || undefined,
      to: to || undefined,
      sortBy,
      sortDir,
    }),
    [page, branchParam, from, to, sortBy, sortDir],
  );

  // Keep the page-level PDF export in sync with the on-screen filters. Payment
  // is filtered client-side on screen but the server export supports it too.
  useEffect(() => {
    onFiltersChange?.({
      paymentMethod: payment || undefined,
      from: from || undefined,
      to: to || undefined,
      sortBy,
      sortDir,
    });
  }, [payment, from, to, sortBy, sortDir, onFiltersChange]);

  const { data: sales = [], isLoading, isFetching, error } = useListSalesQuery(query);

  // Server has no payment-method filter, so narrow the current page client-side.
  const rows = useMemo(
    () => (payment ? sales.filter((s) => s.paymentMethod === payment) : sales),
    [sales, payment],
  );

  const resetTo1 = () => setPage(1);

  return (
    <div>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label className="mb-1.5 block text-xs">From</Label>
          <Input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              resetTo1();
            }}
          />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs">To</Label>
          <Input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              resetTo1();
            }}
          />
        </div>
        <div>
          <Label className="mb-1.5 block text-xs">Payment</Label>
          <Select value={payment} onChange={(e) => setPayment(e.target.value as PaymentMethod | '')}>
            <option value="">All methods</option>
            {PAYMENTS.map((p) => (
              <option key={p} value={p}>
                {paymentLabel[p]}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex items-end">
          <span className="text-sm text-muted-foreground">Page {page}</span>
        </div>
      </div>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not load sales')}
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <SortableHead column="createdAt" label="Date" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
                <TableHead>Branch</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <SortableHead
                  column="totalAmount"
                  label="Total"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={onSort}
                  className="text-right"
                  align="right"
                />
                <SortableHead
                  column="dueAmount"
                  label="Due"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={onSort}
                  className="text-right"
                  align="right"
                />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <Receipt className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No sales match these filters.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((s) => (
                  <TableRow
                    key={s.id}
                    onClick={() => setOpenSaleId(s.id)}
                    className={`cursor-pointer ${isFetching ? 'opacity-60' : ''}`}
                  >
                    <TableCell className="font-medium">
                      {s.invoiceNo ?? `#${s.id.slice(-6).toUpperCase()}`}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(s.createdAt)}</TableCell>
                    <TableCell className="text-muted-foreground">{branchName(s.branchId)}</TableCell>
                    <TableCell>
                      <Badge variant={paymentVariant[s.paymentMethod]}>
                        {paymentLabel[s.paymentMethod]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {s.returnStatus === 'none' ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <Badge variant={returnStatusVariant[s.returnStatus]}>
                          {returnStatusLabel[s.returnStatus]}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(s.items.length)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBDT(s.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {s.dueAmount > 0 ? (
                        <span className="text-amber-600">{formatBDT(s.dueAmount)}</span>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Server returns a flat array with no total — paginate cursor-style. */}
          <div className="mt-4 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={sales.length < LIMIT || isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </>
      )}

      <SaleDetailDrawer
        saleId={openSaleId}
        onOpenChange={(o) => !o && setOpenSaleId(null)}
        productName={productName}
        branchName={branchName}
      />
    </div>
  );
}
