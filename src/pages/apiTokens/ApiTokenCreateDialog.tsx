import { useEffect, useState } from 'react';
import { Loader2, Copy, Check, KeyRound, TriangleAlert } from 'lucide-react';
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
import { useCreateApiTokenMutation } from '@/services/apiTokenApi';
import { getErrorMessage } from '@/lib/apiError';
import type { Role } from '@/types/api';

export function ApiTokenCreateDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [createToken, { isLoading }] = useCreateApiTokenMutation();
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('manager');
  const [expiresInDays, setExpiresInDays] = useState('');
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setName('');
      setRole('manager');
      setExpiresInDays('');
      setSecret(null);
      setCopied(false);
    }
  }, [open]);

  const submit = async () => {
    if (name.trim().length < 1) {
      toast.error('Give the token a name');
      return;
    }
    try {
      const res = await createToken({
        name: name.trim(),
        role,
        ...(expiresInDays ? { expiresInDays: Number(expiresInDays) } : {}),
      }).unwrap();
      setSecret(res.token);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not create token'));
    }
  };

  const copy = async () => {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      toast.success('Token copied');
    } catch {
      toast.error('Copy failed — select and copy manually');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>{secret ? 'Token created' : 'New API token'}</DialogTitle>
        <DialogDescription>
          {secret
            ? 'Copy it now — it cannot be shown again.'
            : 'Issue a programmatic key. It authenticates via the X-API-Key header.'}
        </DialogDescription>
      </DialogHeader>

      {secret ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Store this secret securely. For your protection it won’t be shown again.</span>
          </div>
          <div className="flex items-center gap-2">
            <code className="flex-1 overflow-x-auto rounded-md bg-muted px-3 py-2 font-mono text-sm">
              {secret}
            </code>
            <Button type="button" variant="outline" size="icon" onClick={copy}>
              {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </DialogFooter>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <Label className="mb-1.5 block">Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Reporting integration" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block">Acts as role</Label>
              <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="cashier">Cashier</option>
                <option value="manager">Manager</option>
                <option value="owner">Owner</option>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block">Expires in (days)</Label>
              <Input
                type="number"
                min={1}
                value={expiresInDays}
                onChange={(e) => setExpiresInDays(e.target.value)}
                placeholder="Never"
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={submit} disabled={isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              Create token
            </Button>
          </DialogFooter>
        </div>
      )}
    </Dialog>
  );
}
