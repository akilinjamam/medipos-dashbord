import { useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import { useRebuildSummaryMutation } from '@/services/reportApi';
import { getErrorMessage } from '@/lib/apiError';

/**
 * Owner-only manual rebuild of a single day's pre-aggregated summary (normally a
 * nightly cron). Useful right after backfilling/correcting sales so reports
 * reflect the change without waiting for the next run.
 */
export function RebuildSummaryDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rebuild, { isLoading }] = useRebuildSummaryMutation();

  const onConfirm = async () => {
    try {
      const res = await rebuild({ date: date || undefined }).unwrap();
      toast.success(`Rebuilt ${res.rebuiltBranches} branch summary(ies) for ${date}`);
      onOpenChange(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not rebuild summary'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>Rebuild daily summary</DialogTitle>
        <DialogDescription>
          Recompute the pre-aggregated totals for a single day. Reports read from these summaries.
        </DialogDescription>
      </DialogHeader>

      <div>
        <Label className="mb-1.5 block">Date</Label>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
          Cancel
        </Button>
        <Button type="button" onClick={onConfirm} disabled={isLoading || !date}>
          {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
          Rebuild
        </Button>
      </DialogFooter>
    </Dialog>
  );
}
