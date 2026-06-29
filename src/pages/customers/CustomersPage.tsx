import { useMemo, useState } from 'react';
import { Plus, Pencil, HandCoins, UserRound, Search, FileText } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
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
import { useDebounce } from '@/hooks/useDebounce';
import { useTableSort } from '@/hooks/useTableSort';
import {
  useListCustomersQuery,
  useSettleCustomerDueMutation,
  type CustomerSortField,
} from '@/services/customerApi';
import { useHasRole, useFeature } from '@/features/auth/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT } from '@/lib/utils';
import { toast } from 'sonner';
import type { Customer } from '@/types/api';
import { CustomerFormDialog } from './CustomerFormDialog';
import { PrescriptionDrawer } from './PrescriptionDrawer';

export function CustomersPage() {
  const canSettle = useHasRole(['owner', 'manager']);
  const canViewRx = useFeature('prescriptionHistory');
  const [rxTarget, setRxTarget] = useState<Customer | null>(null);
  const [search, setSearch] = useState('');
  const [hasDue, setHasDue] = useState(false);
  const debouncedSearch = useDebounce(search);
  const { sortBy, sortDir, toggle } = useTableSort<CustomerSortField>();

  const query = useMemo(
    () => ({ search: debouncedSearch || undefined, hasDue: hasDue || undefined, sortBy, sortDir }),
    [debouncedSearch, hasDue, sortBy, sortDir],
  );

  const { data: customers = [], isLoading, isFetching, error } = useListCustomersQuery(query);
  const [settleDue, { isLoading: settling }] = useSettleCustomerDueMutation();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [settleTarget, setSettleTarget] = useState<Customer | null>(null);

  const totalReceivable = useMemo(
    () => customers.reduce((sum, c) => sum + (c.dueBalance || 0), 0),
    [customers],
  );

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (c: Customer) => {
    setEditing(c);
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
        title="Customers"
        description="Your regulars and their outstanding dues."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New customer
          </Button>
        }
      />

      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or phone…"
              className="pl-9"
            />
          </div>
          <Select
            value={hasDue ? 'due' : 'all'}
            onChange={(e) => setHasDue(e.target.value === 'due')}
            className="sm:w-44"
          >
            <option value="all">All customers</option>
            <option value="due">With due only</option>
          </Select>
          <div className="flex-1" />
          <span className="text-sm text-muted-foreground">
            Total receivable:{' '}
            <span className="font-semibold text-foreground">{formatBDT(totalReceivable)}</span>
          </span>
        </div>

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load customers')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHead column="name" label="Name" sortBy={sortBy} sortDir={sortDir} onSort={toggle} />
                <TableHead>Phone</TableHead>
                <SortableHead
                  column="dueBalance"
                  label="Due"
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
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 4 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : customers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <UserRound className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No customers found.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                customers.map((c) => (
                  <TableRow key={c.id} className={isFetching ? 'opacity-60' : undefined}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell className="text-muted-foreground">{c.phone ?? '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {c.dueBalance > 0 ? (
                        <span className="text-amber-600">{formatBDT(c.dueBalance)}</span>
                      ) : (
                        formatBDT(0)
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end">
                        {canViewRx && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Prescription history"
                            onClick={() => setRxTarget(c)}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                        )}
                        {canSettle && c.dueBalance > 0 && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Settle due"
                            onClick={() => setSettleTarget(c)}
                          >
                            <HandCoins className="h-4 w-4" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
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

      <CustomerFormDialog open={dialogOpen} onOpenChange={setDialogOpen} customer={editing} />

      <SettleDueDialog
        open={Boolean(settleTarget)}
        onOpenChange={(o) => !o && setSettleTarget(null)}
        title="Settle customer due"
        partyName={settleTarget?.name ?? ''}
        currentDue={settleTarget?.dueBalance ?? 0}
        loading={settling}
        onSubmit={onSettle}
      />

      {canViewRx && (
        <PrescriptionDrawer customer={rxTarget} onOpenChange={(o) => !o && setRxTarget(null)} />
      )}
    </div>
  );
}
