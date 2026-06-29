import { useMemo, useState } from 'react';
import { Plus, ArrowLeftRight, ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useListTransfersQuery, type ListTransfersQuery } from '@/services/transferApi';
import { useListBatchesQuery } from '@/services/batchApi';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import { useLookups } from '@/pages/batches/useLookups';
import { useHasRole } from '@/features/auth/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { formatDate, formatNumber } from '@/lib/utils';
import { TransferFormDialog } from './TransferFormDialog';

export function TransfersPage() {
  const canTransfer = useHasRole(['owner', 'manager']);
  const { branches, productName, branchName } = useLookups();
  const { branchParam } = useSelectedBranch();
  const [dialogOpen, setDialogOpen] = useState(false);

  const query = useMemo<ListTransfersQuery>(() => ({ branchId: branchParam }), [branchParam]);
  const { data: transfers = [], isLoading, isFetching, error } = useListTransfersQuery(query);

  // Source batches for the transfer form (only those with stock).
  const { data: inStockBatches = [] } = useListBatchesQuery({ inStock: true });

  return (
    <div>
      <PageHeader
        title="Stock transfers"
        description="Move stock between your branches. Movements are logged here."
        actions={
          canTransfer && (
            <Button onClick={() => setDialogOpen(true)} disabled={branches.length < 2}>
              <Plus className="h-4 w-4" />
              New transfer
            </Button>
          )
        }
      />

      <Card className="p-4">
        {branches.length < 2 && (
          <div className="mb-4 text-sm text-muted-foreground">
            Add a second branch to enable transfers. Use the branch switcher in the top bar to scope
            this list.
          </div>
        )}

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load transfers')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Batch #</TableHead>
                <TableHead>Route</TableHead>
                <TableHead className="text-right">Qty</TableHead>
                <TableHead>Note</TableHead>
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
              ) : transfers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <ArrowLeftRight className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No transfers recorded yet.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                transfers.map((t) => (
                  <TableRow key={t.id} className={isFetching ? 'opacity-60' : undefined}>
                    <TableCell className="text-muted-foreground">{formatDate(t.createdAt)}</TableCell>
                    <TableCell className="font-medium">{productName(t.productId)}</TableCell>
                    <TableCell className="text-muted-foreground">{t.batchNo}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1.5 text-sm">
                        {branchName(t.fromBranchId)}
                        <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                        {branchName(t.toBranchId)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(t.qty)}</TableCell>
                    <TableCell className="text-muted-foreground">{t.note ?? '—'}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <TransferFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        batches={inStockBatches}
        branches={branches}
        productName={productName}
        branchName={branchName}
      />
    </div>
  );
}
