import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Pill,
  Barcode,
  FileDown,
  Loader2,
  Trash2,
  X,
  Dot,
} from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { SortableHead } from '@/components/common/SortableHead';
import { useDebounce } from '@/hooks/useDebounce';
import { useTableSort } from '@/hooks/useTableSort';
import { useHasRole } from '@/features/auth/hooks';
import {
  useListProductsQuery,
  useExportProductsPdfMutation,
  useBulkDeleteProductsMutation,
  type ProductSortField,
} from '@/services/productApi';
import { getErrorMessage } from '@/lib/apiError';
import { deliverPdfExport } from '@/lib/pdfExport';
import { cn } from '@/lib/utils';
import type { Product, ProductCategory } from '@/types/api';
import { ProductFormDialog } from './ProductFormDialog';
import { BarcodeLabelDialog } from './BarcodeLabelDialog';

const categoryVariant: Record<ProductCategory, 'secondary' | 'default' | 'destructive'> = {
  OTC: 'secondary',
  Rx: 'default',
  Controlled: 'destructive',
};

const LIMIT = 20;
/** Server caps bulk delete at 200 (bulkDeleteProductsSchema) — mirror it here. */
const MAX_SELECTION = 200;

export function ProductsPage() {
  const canManage = useHasRole(['owner', 'manager']);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | ''>('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const debouncedSearch = useDebounce(search);
  const { sortBy, sortDir, toggle } = useTableSort<ProductSortField>();

  const onSort = (col: ProductSortField) => {
    toggle(col);
    setPage(1);
  };

  const query = useMemo(
    () => ({
      page,
      limit: LIMIT,
      search: debouncedSearch || undefined,
      category: category || undefined,
      sortBy,
      sortDir,
    }),
    [page, debouncedSearch, category, sortBy, sortDir],
  );

  const { data, isLoading, isFetching, error } = useListProductsQuery(query);
  const [exportPdf, { isLoading: exporting }] = useExportProductsPdfMutation();
  const [bulkDelete, { isLoading: deleting }] = useBulkDeleteProductsMutation();

  const products = data?.data ?? [];

  // Selection persists across pages and is capped at MAX_SELECTION.
  const pageIds = products.map((p) => p.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const somePageSelected = !allPageSelected && pageIds.some((id) => selectedIds.has(id));

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else if (next.size >= MAX_SELECTION) {
        toast.error(`You can select up to ${MAX_SELECTION} products at once.`);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageIds.forEach((id) => next.delete(id));
        return next;
      }
      let capped = false;
      for (const id of pageIds) {
        if (next.has(id)) continue;
        if (next.size >= MAX_SELECTION) {
          capped = true;
          break;
        }
        next.add(id);
      }
      if (capped) toast.error(`You can select up to ${MAX_SELECTION} products at once.`);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const confirmDelete = async () => {
    try {
      const result = await bulkDelete([...selectedIds]).unwrap();
      const removed = result.deletedIds.length;
      const kept = result.blocked.length;
      if (removed > 0 && kept > 0) {
        toast.success(`Deleted ${removed}. ${kept} kept (in stock or sold).`);
      } else if (removed > 0) {
        toast.success(`Deleted ${removed} product${removed === 1 ? '' : 's'}.`);
      } else {
        toast.error(`Nothing deleted — all ${kept} are in stock or appear in sales.`);
      }
      clearSelection();
      setConfirmOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete products'));
    }
  };

  const onExport = async () => {
    try {
      // Export the current filters/sort, not just the visible page.
      const result = await exportPdf({
        search: debouncedSearch || undefined,
        category: category || undefined,
        sortBy,
        sortDir,
      }).unwrap();
      deliverPdfExport(result);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not export products'));
    }
  };

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (product: Product) => {
    setEditing(product);
    setDialogOpen(true);
  };
  const openBarcode = (product: Product) => {
    setBarcodeProduct(product);
    setBarcodeOpen(true);
  };

  // Column count drives skeleton/empty-state spans; the checkbox column is
  // owner/manager-only, so it's conditional.
  const colCount = 6 + (canManage ? 1 : 0);

  return (
    <div>
      <PageHeader
        title="Products"
        description="Your medicine catalog. Stock levels live under Batches."
        actions={
          <>
            <Button variant="outline" onClick={onExport} disabled={exporting}>
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}
              PDF
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              New product
            </Button>
          </>
        }
      />

      <Card className="p-4">
        {/* Bulk action bar takes over the toolbar while a selection is active. */}
        {canManage && selectedIds.size > 0 ? (
          <div className="mb-4 flex flex-col gap-3 rounded-md border bg-muted/40 p-3 sm:flex-row sm:items-center">
            <span className="text-sm font-medium">{selectedIds.size} selected</span>
            <div className="flex-1" />
            <Button variant="ghost" size="sm" onClick={clearSelection}>
              <X className="h-4 w-4" />
              Clear
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={deleting}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        ) : (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by name, generic, brand or barcode…"
                className="pl-9"
              />
            </div>
            <Select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as ProductCategory | '');
                setPage(1);
              }}
              className="sm:w-44"
            >
              <option value="">All categories</option>
              <option value="OTC">OTC</option>
              <option value="Rx">Rx</option>
              <option value="Controlled">Controlled</option>
            </Select>
          </div>
        )}

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load products')}
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  {canManage && (
                    <TableHead className="w-10">
                      <SelectAllCheckbox
                        checked={allPageSelected}
                        indeterminate={somePageSelected}
                        disabled={pageIds.length === 0}
                        onChange={toggleAllOnPage}
                      />
                    </TableHead>
                  )}
                  <SortableHead
                    column="name"
                    label="Name"
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSort={onSort}
                  />
                  <TableHead>Generic</TableHead>
                  <SortableHead
                    column="category"
                    label="Category"
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSort={onSort}
                  />
                  <TableHead>Strength</TableHead>
                  <SortableHead
                    column="reorderLevel"
                    label="Reorder"
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSort={onSort}
                    className="text-right"
                    align="right"
                  />
                  <TableHead className="w-24" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: colCount }).map((__, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-5 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={colCount}>
                      <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                        <Pill className="h-8 w-8 opacity-40" />
                        <p className="text-sm">No products found.</p>
                        <Button variant="outline" size="sm" onClick={openCreate}>
                          <Plus className="h-4 w-4" />
                          Add your first product
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((p) => {
                    // Flag catalog rows with no batch assigned so they stand out
                    // for follow-up, without shouting red at the whole table.
                    const missingBatch = p.batchId === 'blank';
                    return (
                      <TableRow key={p.id} className={cn(isFetching && 'opacity-60')}>
                        {canManage && (
                          <TableCell>
                            <Checkbox
                              checked={selectedIds.has(p.id)}
                              onChange={() => toggleRow(p.id)}
                              aria-label={`Select ${p.name}`}
                            />
                          </TableCell>
                        )}
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <span>{p.name}</span>
                            {p.brand && (
                              <span className="text-xs font-normal text-muted-foreground">
                                {p.brand}
                              </span>
                            )}
                            {missingBatch && (
                              <span>
                                <Dot className="text-red-700" />
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {p.genericName ?? '—'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={categoryVariant[p.category]}>{p.category}</Badge>
                        </TableCell>
                        <TableCell>{p.strength ?? '—'}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {p.reorderLevel ?? '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Print barcode"
                              onClick={() => openBarcode(p)}
                            >
                              <Barcode className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Edit product"
                              onClick={() => openEdit(p)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>

            {data && data.total > 0 && (
              <DataTablePagination
                page={data.page}
                limit={data.limit}
                total={data.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </Card>

      <ProductFormDialog open={dialogOpen} onOpenChange={setDialogOpen} product={editing} />
      <BarcodeLabelDialog
        open={barcodeOpen}
        onOpenChange={setBarcodeOpen}
        product={barcodeProduct}
      />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={(o) => !o && setConfirmOpen(false)}
        title={`Delete ${selectedIds.size} product${selectedIds.size === 1 ? '' : 's'}?`}
        description="This permanently removes the products. Any that still have stock/batches or appear in past sales are kept and reported — history is never orphaned."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}

/**
 * Header "select all on page" checkbox. `indeterminate` has no HTML attribute, so
 * it's set on the DOM node via a ref.
 */
function SelectAllCheckbox({
  checked,
  indeterminate,
  disabled,
  onChange,
}: {
  checked: boolean;
  indeterminate: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <Checkbox
      ref={ref}
      checked={checked}
      disabled={disabled}
      onChange={onChange}
      aria-label="Select all on this page"
    />
  );
}
