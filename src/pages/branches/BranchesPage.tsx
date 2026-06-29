import { useState } from 'react';
import { Plus, Pencil, Building2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { useListBranchesQuery } from '@/services/branchApi';
import { useMySubscriptionQuery } from '@/services/subscriptionApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatNumber } from '@/lib/utils';
import type { Branch } from '@/types/api';
import { BranchFormDialog } from './BranchFormDialog';

export function BranchesPage() {
  const { data: branches = [], isLoading, error } = useListBranchesQuery();
  const { data: sub } = useMySubscriptionQuery();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Branch | null>(null);

  const limit = sub?.branchLimit;
  const atLimit = limit !== undefined && limit < 9999 && branches.length >= limit;

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (branch: Branch) => {
    setEditing(branch);
    setDialogOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Branches"
        description="Your pharmacy locations. Each branch tracks its own stock."
        actions={
          <Button onClick={openCreate} disabled={atLimit}>
            <Plus className="h-4 w-4" />
            New branch
          </Button>
        }
      />

      <Card className="p-4">
        {limit !== undefined && (
          <p className="mb-4 text-sm text-muted-foreground">
            Using <span className="font-medium text-foreground">{formatNumber(branches.length)}</span>{' '}
            of {limit >= 9999 ? 'unlimited' : formatNumber(limit)} branches on your plan.
            {atLimit && ' Upgrade to add more.'}
          </p>
        )}

        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load branches')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : branches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <Building2 className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No branches yet.</p>
                      <Button variant="outline" size="sm" onClick={openCreate}>
                        <Plus className="h-4 w-4" />
                        Add your first branch
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                branches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-medium">
                      {b.name}
                      {b.isActive === false && (
                        <Badge variant="secondary" className="ml-2">
                          Inactive
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">{b.address ?? '—'}</TableCell>
                    <TableCell className="text-muted-foreground">{b.phone ?? '—'}</TableCell>
                    <TableCell>
                      {b.isMainBranch ? <Badge>Main</Badge> : <span className="text-muted-foreground">Branch</span>}
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(b)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <BranchFormDialog open={dialogOpen} onOpenChange={setDialogOpen} branch={editing} />
    </div>
  );
}
