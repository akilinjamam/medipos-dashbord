import { useMemo, useState } from 'react';
import { Plus, ClipboardList } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import {
  useListPurchasesQuery,
  type ListPurchasesQuery,
  type PurchaseSortField,
} from '@/services/purchaseApi';
import { useListSuppliersQuery } from '@/services/supplierApi';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import { useLookups } from '@/pages/batches/useLookups';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import type { Purchase, PurchaseStatus } from '@/types/api';
import {
  paymentStatusLabel,
  paymentStatusVariant,
  statusLabel,
  statusVariant,
} from './purchaseMeta';
import { PurchaseFormDialog } from './PurchaseFormDialog';
import { PurchaseDetailDrawer } from './PurchaseDetailDrawer';
import { PurchaseReturnDialog } from './PurchaseReturnDialog';

export function PurchasesPage() {
  const { products, branches, productName, branchName } = useLookups();
  const { data: suppliers = [] } = useListSuppliersQuery();
  const { branchParam } = useSelectedBranch();

  const [supplierId, setSupplierId] = useState('');
  const [status, setStatus] = useState<PurchaseStatus | ''>('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [returningPurchase, setReturningPurchase] = useState<Purchase | null>(null);
  const [openPurchase, setOpenPurchase] = useState<Purchase | null>(null);
  const { sortBy, sortDir, toggle } = useTableSort<PurchaseSortField>();

  const query = useMemo<ListPurchasesQuery>(
    () => ({
      branchId: branchParam,
      supplierId: supplierId || undefined,
      status: status || undefined,
      sortBy,
      sortDir,
    }),
    [branchParam, supplierId, status, sortBy, sortDir],
  );

  const { data: purchases = [], isLoading, isFetching, error } = useListPurchasesQuery(query);

  const supplierName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? id;

  return (
    <div>
      <PageHeader
        title="Purchase orders"
        description="Buy stock from suppliers, then receive it into a branch."
        actions={
          <Button onClick={() => setDialogOpen(true)} disabled={branches.length === 0 || suppliers.length === 0}>
            <Plus className="h-4 w-4" />
            New order
          </Button>
        }
      />

      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="sm:w-48">
            <option value="">All suppliers</option>
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as PurchaseStatus | '')}
            className="sm:w-40"
          >
            <option value="">All statuses</option>
            <option value="pending">Pending</option>
            <option value="received">Received</option>
            <option value="cancelled">Cancelled</option>
          </Select>
        </div>

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load purchase orders')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO</TableHead>
                <SortableHead column="createdAt" label="Date" sortBy={sortBy} sortDir={sortDir} onSort={toggle} />
                <TableHead>Supplier</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <SortableHead
                  column="totalAmount"
                  label="Total"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={toggle}
                  className="text-right"
                  align="right"
                />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : purchases.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <ClipboardList className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No purchase orders match these filters.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                purchases.map((p) => (
                  <TableRow
                    key={p.id}
                    onClick={() => setOpenPurchase(p)}
                    className={`cursor-pointer ${isFetching ? 'opacity-60' : ''}`}
                  >
                    <TableCell className="font-medium">#{p.id.slice(-6).toUpperCase()}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(p.createdAt)}</TableCell>
                    <TableCell className="text-muted-foreground">{supplierName(p.supplierId)}</TableCell>
                    <TableCell className="text-muted-foreground">{branchName(p.branchId)}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant[p.status]}>{statusLabel[p.status]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={paymentStatusVariant[p.paymentStatus]}>
                        {paymentStatusLabel[p.paymentStatus]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(p.items.length)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatBDT(p.totalAmount)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <PurchaseFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        products={products}
        branches={branches}
        suppliers={suppliers.filter((s) => s.isActive)}
      />

      <PurchaseFormDialog
        open={Boolean(editingPurchase)}
        onOpenChange={(o) => !o && setEditingPurchase(null)}
        products={products}
        branches={branches}
        suppliers={suppliers.filter((s) => s.isActive)}
        purchase={editingPurchase}
      />

      <PurchaseReturnDialog
        purchase={returningPurchase}
        onOpenChange={(o) => !o && setReturningPurchase(null)}
        productName={productName}
      />

      <PurchaseDetailDrawer
        purchase={openPurchase}
        onOpenChange={(o) => !o && setOpenPurchase(null)}
        onEdit={(p) => {
          setOpenPurchase(null);
          setEditingPurchase(p);
        }}
        onReturn={(p) => {
          setOpenPurchase(null);
          setReturningPurchase(p);
        }}
        productName={productName}
        supplierName={supplierName}
        branchName={branchName}
      />
    </div>
  );
}
