import { useEffect } from 'react';
import { Building2, ChevronDown, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useListBranchesQuery } from '@/services/branchApi';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import { cn } from '@/lib/utils';

/**
 * Topbar branch scope. Hidden for single-branch tenants (nothing to switch).
 * Sets the app-wide `useSelectedBranch` value that the inventory / sales /
 * reports / purchasing lists scope to.
 */
export function BranchSwitcher() {
  const { data: branches = [] } = useListBranchesQuery();
  const { branchId, setBranchId } = useSelectedBranch();

  const current = branches.find((b) => b.id === branchId);

  // If the persisted selection no longer exists (e.g. after switching tenants
  // or a branch was removed), fall back to "all branches".
  useEffect(() => {
    if (branchId && branches.length > 0 && !current) setBranchId('');
  }, [branchId, branches, current, setBranchId]);

  // Nothing to switch between for a single-branch tenant.
  if (branches.length < 2) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Building2 className="h-4 w-4" />
          <span className="max-w-[140px] truncate">{current ? current.name : 'All branches'}</span>
          <ChevronDown className="h-4 w-4 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Scope to branch</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setBranchId('')}>
          <span className="flex-1">All branches</span>
          {!branchId && <Check className="h-4 w-4" />}
        </DropdownMenuItem>
        {branches.map((b) => (
          <DropdownMenuItem key={b.id} onSelect={() => setBranchId(b.id)}>
            <span className={cn('flex-1 truncate', b.isMainBranch && 'font-medium')}>{b.name}</span>
            {branchId === b.id && <Check className="h-4 w-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
