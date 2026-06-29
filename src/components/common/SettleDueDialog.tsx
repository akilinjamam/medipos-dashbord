import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import { formatBDT } from '@/lib/utils';

/**
 * Record a payment against an outstanding due (supplier payable or customer
 * receivable). The amount must be > 0 and ≤ the current balance.
 */
export function SettleDueDialog({
  open,
  onOpenChange,
  title,
  partyName,
  currentDue,
  loading = false,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  partyName: string;
  currentDue: number;
  loading?: boolean;
  onSubmit: (amount: number) => void;
}) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAmount(currentDue > 0 ? String(currentDue) : '');
      setError(null);
    }
  }, [open, currentDue]);

  const submit = () => {
    const value = Number(amount);
    if (!value || value <= 0) return setError('Enter an amount greater than 0');
    if (value > currentDue) return setError(`Cannot exceed the outstanding ${formatBDT(currentDue)}`);
    onSubmit(value);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          {partyName} — outstanding {formatBDT(currentDue)}.
        </DialogDescription>
      </DialogHeader>

      <div>
        <Label className="mb-1.5 block">Payment amount (৳)</Label>
        <Input
          type="number"
          step="0.01"
          min={0}
          max={currentDue}
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError(null);
          }}
          autoFocus
        />
        {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
          Cancel
        </Button>
        <Button type="button" onClick={submit} disabled={loading || currentDue <= 0}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Record payment
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
