import { useState } from 'react';
import { Layers, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useLazyFefoPlanQuery } from '@/services/batchApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import type { Branch, Product } from '@/types/api';
import { expiryBadgeVariant, expiryLabel, expiryStatus } from './expiry';

export function FefoTab({ products, branches }: { products: Product[]; branches: Branch[] }) {
  const [productId, setProductId] = useState(products[0]?.id ?? '');
  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [quantity, setQuantity] = useState(1);

  const [runFefo, { data, isFetching, error }] = useLazyFefoPlanQuery();

  const canRun = productId && branchId && quantity > 0;

  const preview = () => {
    if (!canRun) return;
    runFefo({ productId, branchId, quantity });
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <p className="mb-3 text-sm text-muted-foreground">
          Preview how a sale of N units would be drawn from stock — first-expiry-first-out. This is
          read-only; nothing is reserved or deducted.
        </p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label className="mb-1.5 block">Product</Label>
            <Select value={productId} onChange={(e) => setProductId(e.target.value)}>
              <option value="">Select…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block">Branch</Label>
            <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">Select…</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label className="mb-1.5 block">Quantity</Label>
            <Input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
            />
          </div>
          <div className="flex items-end">
            <Button onClick={preview} disabled={!canRun || isFetching} className="w-full">
              <Search className="h-4 w-4" />
              Preview allocation
            </Button>
          </div>
        </div>
      </Card>

      {error ? (
        <div className="py-12 text-center text-sm text-destructive">
          {getErrorMessage(error, 'Could not plan allocation')}
        </div>
      ) : data ? (
        <Card className="p-4">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span className="text-sm">
              Requested <strong>{formatNumber(data.requested)}</strong> · Allocated{' '}
              <strong>{formatNumber(data.allocated)}</strong>
            </span>
            <Badge variant={data.fulfillable ? 'success' : 'destructive'}>
              {data.fulfillable
                ? 'Fully fulfillable'
                : `Short by ${formatNumber(data.requested - data.allocated)}`}
            </Badge>
          </div>

          {data.lines.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
              <Layers className="h-8 w-8 opacity-40" />
              <p className="text-sm">No stock available for this product at this branch.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Batch #</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead className="text-right">Take qty</TableHead>
                  <TableHead className="text-right">Sell price</TableHead>
                  <TableHead className="text-right">Line total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.lines.map((line, i) => (
                  <TableRow key={line.batchId}>
                    <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                    <TableCell className="font-medium">{line.batchNo}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{formatDate(line.expiryDate)}</span>
                        <Badge variant={expiryBadgeVariant[expiryStatus(line.expiryDate)]}>
                          {expiryLabel(line.expiryDate)}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatNumber(line.quantity)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBDT(line.sellPrice)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatBDT(line.sellPrice * line.quantity)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      ) : (
        <div className="py-12 text-center text-sm text-muted-foreground">
          Choose a product, branch and quantity, then preview the FEFO allocation.
        </div>
      )}
    </div>
  );
}
