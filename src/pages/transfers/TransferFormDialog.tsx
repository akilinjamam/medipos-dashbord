import { useEffect, useMemo, useState } from 'react';
import { Loader2, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useCreateTransferMutation } from '@/services/transferApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatDate, formatNumber } from '@/lib/utils';
import type { Batch, Branch } from '@/types/api';

export function TransferFormDialog({
  open,
  onOpenChange,
  batches,
  branches,
  productName,
  branchName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** In-stock source batches. */
  batches: Batch[];
  branches: Branch[];
  productName: (id: string) => string;
  branchName: (id: string) => string;
}) {
  const [createTransfer, { isLoading: saving }] = useCreateTransferMutation();
  const [batchId, setBatchId] = useState('');
  const [toBranchId, setToBranchId] = useState('');
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBatchId('');
      setToBranchId('');
      setQty(1);
      setNote('');
      setError(null);
    }
  }, [open]);

  const sourceBatch = useMemo(() => batches.find((b) => b.id === batchId), [batches, batchId]);

  // Destination can't be the source batch's own branch.
  const destBranches = useMemo(
    () => branches.filter((b) => b.id !== sourceBatch?.branchId),
    [branches, sourceBatch],
  );

  const submit = async () => {
    setError(null);
    if (!batchId) return setError('Select a source batch');
    if (!toBranchId) return setError('Select a destination branch');
    if (qty < 1) return setError('Quantity must be at least 1');
    if (sourceBatch && qty > sourceBatch.quantityInStock) {
      return setError(`Only ${formatNumber(sourceBatch.quantityInStock)} in stock`);
    }
    try {
      await createTransfer({ batchId, toBranchId, qty, note: note.trim() || undefined }).unwrap();
      toast.success('Stock transferred');
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not transfer stock'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>Transfer stock</DialogTitle>
        <DialogDescription>
          Move units of a batch from its branch to another. Stock moves immediately.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div>
          <Label className="mb-1.5 block">Source batch</Label>
          <Select
            value={batchId}
            onChange={(e) => {
              setBatchId(e.target.value);
              setToBranchId('');
            }}
          >
            <option value="">Select a batch in stock…</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {productName(b.productId)} · {b.batchNo} · {branchName(b.branchId)} (qty{' '}
                {formatNumber(b.quantityInStock)})
              </option>
            ))}
          </Select>
        </div>

        {sourceBatch && (
          <div className="flex items-center justify-center gap-3 rounded-md bg-muted/50 p-3 text-sm">
            <span>{branchName(sourceBatch.branchId)}</span>
            <ArrowRight className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">
              {toBranchId ? branchName(toBranchId) : 'destination'}
            </span>
            <span className="ml-2 text-xs text-muted-foreground">exp {formatDate(sourceBatch.expiryDate)}</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="mb-1.5 block">Destination branch</Label>
            <Select value={toBranchId} onChange={(e) => setToBranchId(e.target.value)} disabled={!sourceBatch}>
              <option value="">Select branch…</option>
              {destBranches.map((b) => (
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
              max={sourceBatch?.quantityInStock}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
            />
          </div>
        </div>

        <div>
          <Label className="mb-1.5 block">Note (optional)</Label>
          <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Reason / reference" />
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button type="button" onClick={submit} disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Transfer
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
