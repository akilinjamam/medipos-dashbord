import { useMemo } from 'react';
import { useListProductsQuery } from '@/services/productApi';
import { useListBranchesQuery } from '@/services/branchApi';
import type { Branch, Product } from '@/types/api';

/**
 * Product & branch lookups for batch/stock screens. Batch rows carry only
 * `productId`/`branchId`, so we resolve display names here. Products are capped
 * at the server's max page size (100); unresolved ids fall back to the raw id.
 */
export function useLookups() {
  const { data: productsPage, isLoading: productsLoading } = useListProductsQuery({ limit: 100 });
  const { data: branches, isLoading: branchesLoading } = useListBranchesQuery();

  const products = useMemo<Product[]>(() => productsPage?.data ?? [], [productsPage]);

  const productMap = useMemo(() => {
    const map = new Map<string, Product>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  const branchMap = useMemo(() => {
    const map = new Map<string, Branch>();
    (branches ?? []).forEach((b) => map.set(b.id, b));
    return map;
  }, [branches]);

  return {
    products,
    branches: branches ?? [],
    productMap,
    branchMap,
    productName: (id: string) => productMap.get(id)?.name ?? id,
    branchName: (id: string) => branchMap.get(id)?.name ?? id,
    isLoading: productsLoading || branchesLoading,
  };
}
