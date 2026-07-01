import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import { useExportBatchesPdfMutation } from '@/services/batchApi';
import { getErrorMessage } from '@/lib/apiError';
import { deliverPdfExport } from '@/lib/pdfExport';
import { useLookups } from './useLookups';
import { StockTab } from './StockTab';
import { NearExpiryTab } from './NearExpiryTab';
import { LowStockTab } from './LowStockTab';
import { FefoTab } from './FefoTab';

type TabKey = 'stock' | 'near-expiry' | 'low-stock' | 'fefo';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'stock', label: 'Stock' },
  { key: 'near-expiry', label: 'Near expiry' },
  { key: 'low-stock', label: 'Low stock' },
  { key: 'fefo', label: 'FEFO inspector' },
];

export function BatchesPage() {
  const [tab, setTab] = useState<TabKey>('stock');
  const { products, branches, productName, branchName } = useLookups();
  const { branchId } = useSelectedBranch();
  const [exportPdf, { isLoading: exporting }] = useExportBatchesPdfMutation();
  const [stockFilters, setStockFilters] = useState<{
    productId: string;
    inStock: 'all' | 'true' | 'false';
  }>({ productId: '', inStock: 'all' });

  const onExport = async () => {
    try {
      const result = await exportPdf({
        branchId: branchId || undefined,
        productId: stockFilters.productId || undefined,
        inStock: stockFilters.inStock === 'all' ? undefined : stockFilters.inStock === 'true',
      }).unwrap();
      deliverPdfExport(result);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not export batches'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Batches & Stock"
        description="Per-batch inventory — stock-in, expiry tracking and FEFO allocation."
        actions={
          <Button variant="outline" onClick={onExport} disabled={exporting}>
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <FileDown className="h-4 w-4" />
            )}
            PDF
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-1 border-b">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
              tab === t.key
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="p-4">
        {tab === 'stock' && (
          <StockTab
            products={products}
            branches={branches}
            productName={productName}
            branchName={branchName}
            onFiltersChange={setStockFilters}
          />
        )}
        {tab === 'near-expiry' && (
          <NearExpiryTab productName={productName} branchName={branchName} />
        )}
        {tab === 'low-stock' && <LowStockTab branchName={branchName} />}
        {tab === 'fefo' && <FefoTab products={products} branches={branches} />}
      </Card>
    </div>
  );
}
