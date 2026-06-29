import { useMemo, useState } from 'react';
import { Plus, Pencil, HandCoins, Truck } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SettleDueDialog } from '@/components/common/SettleDueDialog';
import { SortableHead } from '@/components/common/SortableHead';
import { useTableSort } from '@/hooks/useTableSort';
import {
  useListSuppliersQuery,
  useSettleSupplierDueMutation,
  type SupplierSortField,
} from '@/services/supplierApi';
import { useHasRole } from '@/features/auth/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT } from '@/lib/utils';
import { toast } from 'sonner';
import type { Supplier } from '@/types/api';
import { SupplierFormDialog } from './SupplierFormDialog';

export function SuppliersPage() {
  const canSettle = useHasRole(['owner', 'manager']);
  const { sortBy, sortDir, toggle } = useTableSort<SupplierSortField>();
  const { data: suppliers = [], isLoading, error } = useListSuppliersQuery({ sortBy, sortDir });
  const [settleDue, { isLoading: settling }] = useSettleSupplierDueMutation();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [settleTarget, setSettleTarget] = useState<Supplier | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const active = suppliers.filter((s) => s.isActive);
    if (!q) return active;
    return active.filter(
      (s) => s.name.toLowerCase().includes(q) || s.phone?.toLowerCase().includes(q),
    );
  }, [suppliers, search]);

  const totalPayable = useMemo(
    () => suppliers.reduce((sum, s) => sum + (s.dueBalance || 0), 0),
    [suppliers],
  );

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (s: Supplier) => {
    setEditing(s);
    setDialogOpen(true);
  };

  const onSettle = async (amount: number) => {
    if (!settleTarget) return;
    try {
      await settleDue({ id: settleTarget.id, amount }).unwrap();
      toast.success('Payment recorded');
      setSettleTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not record payment'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Suppliers"
        description="Your stock vendors and what you owe them."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New supplier
          </Button>
        }
      />

      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers…"
            className="sm:max-w-xs"
          />
          <div className="flex-1" />
          <span className="text-sm text-muted-foreground">
            Total payable: <span className="font-semibold text-foreground">{formatBDT(totalPayable)}</span>
          </span>
        </div>

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load suppliers')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHead column="name" label="Name" sortBy={sortBy} sortDir={sortDir} onSort={toggle} />
                <TableHead>Phone</TableHead>
                <TableHead>Address</TableHead>
                <SortableHead
                  column="dueBalance"
                  label="Payable"
                  sortBy={sortBy}
                  sortDir={sortDir}
                  onSort={toggle}
                  className="text-right"
                  align="right"
                />
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <Truck className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No suppliers found.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-muted-foreground">{s.phone ?? '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{s.address ?? '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {s.dueBalance > 0 ? (
                        <span className="text-rose-600">{formatBDT(s.dueBalance)}</span>
                      ) : (
                        formatBDT(0)
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        {canSettle && s.dueBalance > 0 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Settle due"
                            onClick={() => setSettleTarget(s)}
                          >
                            <HandCoins className="h-4 w-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => openEdit(s)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <SupplierFormDialog open={dialogOpen} onOpenChange={setDialogOpen} supplier={editing} />

      <SettleDueDialog
        open={Boolean(settleTarget)}
        onOpenChange={(o) => !o && setSettleTarget(null)}
        title="Settle supplier due"
        partyName={settleTarget?.name ?? ''}
        currentDue={settleTarget?.dueBalance ?? 0}
        loading={settling}
        onSubmit={onSettle}
      />
    </div>
  );
}
