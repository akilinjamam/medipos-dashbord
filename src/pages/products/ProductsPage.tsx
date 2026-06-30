import { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Pill, Barcode } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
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
import { DataTablePagination } from '@/components/common/DataTablePagination';
import { SortableHead } from '@/components/common/SortableHead';
import { useDebounce } from '@/hooks/useDebounce';
import { useTableSort } from '@/hooks/useTableSort';
import { useListProductsQuery, type ProductSortField } from '@/services/productApi';
import { getErrorMessage } from '@/lib/apiError';
import type { Product, ProductCategory } from '@/types/api';
import { ProductFormDialog } from './ProductFormDialog';
import { BarcodeLabelDialog } from './BarcodeLabelDialog';

const categoryVariant: Record<ProductCategory, 'secondary' | 'default' | 'destructive'> = {
  OTC: 'secondary',
  Rx: 'default',
  Controlled: 'destructive',
};

const LIMIT = 20;

export function ProductsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProductCategory | ''>('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [barcodeProduct, setBarcodeProduct] = useState<Product | null>(null);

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

  const products = data?.data ?? [];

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

  return (
    <div>
      <PageHeader
        title="Products"
        description="Your medicine catalog. Stock levels live under Batches."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New product
          </Button>
        }
      />

      <Card className="p-4">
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

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load products')}
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableHead column="name" label="Name" sortBy={sortBy} sortDir={sortDir} onSort={onSort} />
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
                    label="Reorder lvl"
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
                      {Array.from({ length: 6 }).map((__, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-5 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6}>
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
                  products.map((p) => (
                    <TableRow key={p.id} className={isFetching ? 'opacity-60' : undefined}>
                      <TableCell className="font-medium">
                        {p.name}
                        {p.brand && (
                          <span className="ml-2 text-xs text-muted-foreground">{p.brand}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{p.genericName ?? '—'}</TableCell>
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
                  ))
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
    </div>
  );
}
