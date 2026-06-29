import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { branchSelected } from './uiSlice';

/**
 * The app-wide branch scope set from the topbar `BranchSwitcher`. `branchId` is
 * `''` for "all branches"; pass it straight into list queries' `branchId` param
 * (omit when empty). The selection is persisted across reloads.
 */
export function useSelectedBranch() {
  const dispatch = useAppDispatch();
  const branchId = useAppSelector((s) => s.ui.selectedBranchId);
  const setBranchId = useCallback((id: string) => dispatch(branchSelected(id)), [dispatch]);
  return { branchId, setBranchId, branchParam: branchId || undefined };
}
