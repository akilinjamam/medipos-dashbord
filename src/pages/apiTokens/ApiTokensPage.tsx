import { useState } from 'react';
import { Plus, Trash2, KeyRound } from 'lucide-react';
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
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import {
  useListApiTokensQuery,
  useRevokeApiTokenMutation,
} from '@/services/apiTokenApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatDate } from '@/lib/utils';
import { toast } from 'sonner';
import type { ApiToken } from '@/types/api';
import { ApiTokenCreateDialog } from './ApiTokenCreateDialog';

export function ApiTokensPage() {
  const { data: tokens = [], isLoading, error } = useListApiTokensQuery();
  const [revokeToken, { isLoading: revoking }] = useRevokeApiTokenMutation();
  const [createOpen, setCreateOpen] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ApiToken | null>(null);

  const confirmRevoke = async () => {
    if (!revokeTarget) return;
    try {
      await revokeToken(revokeTarget.id).unwrap();
      toast.success('Token revoked');
      setRevokeTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not revoke token'));
    }
  };

  const isExpired = (t: ApiToken) => Boolean(t.expiresAt && new Date(t.expiresAt) < new Date());

  return (
    <div>
      <PageHeader
        title="API tokens"
        description="Programmatic keys for integrating with the MediPOS API."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New token
          </Button>
        }
      />

      <Card className="p-4">
        {error ? (
          <div className="py-12 text-center text-sm text-destructive">
            {getErrorMessage(error, 'Could not load tokens')}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Prefix</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Last used</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : tokens.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <div className="flex flex-col items-center gap-2 py-12 text-muted-foreground">
                      <KeyRound className="h-8 w-8 opacity-40" />
                      <p className="text-sm">No API tokens yet.</p>
                      <Button variant="outline" size="sm" onClick={() => setCreateOpen(true)}>
                        <Plus className="h-4 w-4" />
                        Issue your first token
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                tokens.map((t) => {
                  const active = t.isActive && !t.revokedAt && !isExpired(t);
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.name}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {t.prefix}…
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{t.role}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(t.createdAt)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {t.lastUsedAt ? formatDate(t.lastUsedAt) : 'Never'}
                      </TableCell>
                      <TableCell>
                        {t.revokedAt ? (
                          <Badge variant="destructive">Revoked</Badge>
                        ) : isExpired(t) ? (
                          <Badge variant="secondary">Expired</Badge>
                        ) : (
                          <Badge variant="success">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {active && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setRevokeTarget(t)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </Card>

      <ApiTokenCreateDialog open={createOpen} onOpenChange={setCreateOpen} />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(o) => !o && setRevokeTarget(null)}
        title="Revoke this token?"
        description={
          revokeTarget
            ? `“${revokeTarget.name}” will stop working immediately. Any integration using it will start failing.`
            : undefined
        }
        confirmLabel="Revoke token"
        loading={revoking}
        onConfirm={confirmRevoke}
      />
    </div>
  );
}
