import { useEffect, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Boxes } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useHasRole } from '@/features/auth/hooks';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import {
  useListBatchesQuery,
  useDeleteBatchMutation,
  type ListBatchesQuery,
} from '@/services/batchApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import type { Batch, Branch, Product } from '@/types/api';
import { expiryBadgeVariant, expiryLabel, expiryStatus } from './expiry';
import { BatchFormDialog } from './BatchFormDialog';

export function StockTab({
  products,
  branches,
  productName,
  branchName,
  onFiltersChange,
}: {
  products: Product[];
  branches: Branch[];
  productName: (id: string) => string;
  branchName: (id: string) => string;
  /** Reports the active filters up so the page-level PDF export can honour them. */
  onFiltersChange?: (filters: { productId: string; inStock: 'all' | 'true' | 'false' }) => void;
}) {
  const canMutate = useHasRole(['owner', 'manager']);
  const { branchId } = useSelectedBranch();
  const [productId, setProductId] = useState('');
  const [inStock, setInStock] = useState<'all' | 'true' | 'false'>('all');

  // Keep the page-level PDF export in sync with the on-screen filters.
  useEffect(() => {
    onFiltersChange?.({ productId, inStock });
  }, [productId, inStock, onFiltersChange]);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Batch | null>(null);
  const [deleting, setDeleting] = useState<Batch | null>(null);

  const query = useMemo<ListBatchesQuery>(
    () => ({
      productId: productId || undefined,
      branchId: branchId || undefined,
      inStock: inStock === 'all' ? undefined : inStock === 'true',
    }),
    [productId, branchId, inStock],
  );

  const { data: batches = [], isLoading, isFetching, error } = useListBatchesQuery(query);
  const [deleteBatch, { isLoading: deletingBusy }] = useDeleteBatchMutation();

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (batch: Batch) => {
    setEditing(batch);
    setDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteBatch(deleting.id).unwrap();
      toast.success('Batch deleted');
      setDeleting(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete batch'));
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="sm:w-56"
        >
          <option value="">All products</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
        <Select
          value={inStock}
          onChange={(e) => setInStock(e.target.value as 'all' | 'true' | 'false')}
          className="sm:w-40"
        >
          <option value="all">All stock</option>
          <option value="true">In stock</option>
          <option value="false">Depleted</option>
        </Select>
        <div className="flex-1" />
        {canMutate && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Stock in
          </Button>
        )}
      </div>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not load batches')}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead>Batch #</TableHead>
              <TableHead>Branch</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead className="text-right">Cost</TableHead>
              <TableHead className="text-right">Sell</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              {canMutate && <TableHead className="w-20" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: canMutate ? 8 : 7 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : batches.length === 0 ? (
              <TableRow>
                <TableCell colSpan={canMutate ? 8 : 7}>
                  <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                    <Boxes className="h-8 w-8 opacity-40" />
                    <p className="text-sm">No batches match these filters.</p>
                    {canMutate && (
                      <Button variant="outline" size="sm" onClick={openCreate}>
                        <Plus className="h-4 w-4" />
                        Add stock
                      </Button>
                    )}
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
                  <TableCell className="text-right tabular-nums">{formatBDT(b.costPrice)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatBDT(b.sellPrice)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(b.quantityInStock)}
                  </TableCell>
                  {canMutate && (
                    <TableCell>
                      <div className="flex justify-end">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(b)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleting(b)}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      <BatchFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        batch={editing}
        products={products}
        branches={branches}
        defaultBranchId={branchId || undefined}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete batch?"
        description={
          deleting
            ? `Batch ${deleting.batchNo} of ${productName(deleting.productId)} will be permanently removed. Batches with remaining stock cannot be deleted.`
            : undefined
        }
        confirmLabel="Delete batch"
        loading={deletingBusy}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
