import { useMemo, useState } from 'react';
import { Plus, Pencil, UserX, Users } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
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
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useListBranchesQuery } from '@/services/branchApi';
import { useListUsersQuery, useDeactivateUserMutation } from '@/services/userApi';
import { useMySubscriptionQuery } from '@/services/subscriptionApi';
import { useHasRole, useAuth } from '@/features/auth/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import type { BadgeProps } from '@/components/ui/badge';
import type { Role, Staff } from '@/types/api';
import { UserFormDialog } from './UserFormDialog';

const roleVariant: Record<Role, NonNullable<BadgeProps['variant']>> = {
  owner: 'default',
  manager: 'secondary',
  cashier: 'outline',
};

export function UsersPage() {
  const isOwner = useHasRole(['owner']);
  const { user: currentUser } = useAuth();
  const { data: branches = [] } = useListBranchesQuery();
  const { data: sub } = useMySubscriptionQuery();

  const [role, setRole] = useState<Role | ''>('');
  const [active, setActive] = useState<'all' | 'true' | 'false'>('true');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Staff | null>(null);
  const [deactivating, setDeactivating] = useState<Staff | null>(null);

  const query = useMemo(
    () => ({
      role: role || undefined,
      isActive: active === 'all' ? undefined : active === 'true',
    }),
    [role, active],
  );

  const { data: users = [], isLoading, isFetching, error } = useListUsersQuery(query);
  const { data: userCount = [] } = useListUsersQuery();
  const [deactivateUser, { isLoading: deactivatingBusy }] = useDeactivateUserMutation();

  const branchName = (id?: string) => branches.find((b) => b.id === id)?.name ?? '—';

  const limit = sub?.userLimit;
  // const activeCount = users.filter((u) => u.isActive).length;
  const atLimit = limit !== undefined && userCount.length >= limit;
  console.log(limit);
  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (u: Staff) => {
    setEditing(u);
    setDialogOpen(true);
  };

  const confirmDeactivate = async () => {
    if (!deactivating) return;
    try {
      await deactivateUser(deactivating.id).unwrap();
      toast.success('Staff member deactivated');
      setDeactivating(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not deactivate'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Staff"
        description="Manage who can sign in and what they can do."
        actions={
          <Button onClick={openCreate} disabled={atLimit}>
            <Plus className="h-4 w-4" />
            Add staff
          </Button>
        }
      />

      <Card className="p-4">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select
            value={role}
            onChange={(e) => setRole(e.target.value as Role | '')}
            className="sm:w-44"
          >
            <option value="">All roles</option>
            <option value="owner">Owner</option>
            <option value="manager">Manager</option>
            <option value="cashier">Cashier</option>
          </Select>
          <Select
            value={active}
            onChange={(e) => setActive(e.target.value as 'all' | 'true' | 'false')}
            className="sm:w-40"
          >
            <option value="true">Active</option>
            <option value="false">Inactive</option>
            <option value="all">All</option>
          </Select>
          <div className="flex-1" />
          {limit !== undefined && (
            <span className="text-sm text-muted-foreground">
              {formatNumber(userCount.length)} / {formatNumber(limit)} seats used
            </span>
          )}
        </div>

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load staff')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24" />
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
              ) : users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <Users className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No staff match these filters.</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  return (
                    <TableRow key={u.id} className={isFetching ? 'opacity-60' : undefined}>
                      <TableCell className="font-medium">
                        {u.name}
                        {isSelf && (
                          <span className="ml-2 text-xs text-muted-foreground">(you)</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">{u.phone}</TableCell>
                      <TableCell>
                        <Badge variant={roleVariant[u.role]}>{u.role}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {branchName(u.branchId)}
                      </TableCell>
                      <TableCell>
                        {u.isActive ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(u)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {isOwner && u.isActive && !isSelf && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeactivating(u)}
                              className="text-destructive hover:text-destructive"
                            >
                              <UserX className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <UserFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        user={editing}
        branches={branches}
      />

      <ConfirmDialog
        open={Boolean(deactivating)}
        onOpenChange={(o) => !o && setDeactivating(null)}
        title="Deactivate staff member?"
        description={
          deactivating
            ? `${deactivating.name} will no longer be able to sign in. Their sales history is kept. You can reactivate them later by editing.`
            : undefined
        }
        confirmLabel="Deactivate"
        loading={deactivatingBusy}
        onConfirm={confirmDeactivate}
      />
    </div>
  );
}
