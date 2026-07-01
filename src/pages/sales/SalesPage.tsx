import { useState } from 'react';
import { FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useLookups } from '@/pages/batches/useLookups';
import { useSelectedBranch } from '@/features/ui/useSelectedBranch';
import { useExportSalesPdfMutation, type ListSalesQuery } from '@/services/saleApi';
import { getErrorMessage } from '@/lib/apiError';
import { deliverPdfExport } from '@/lib/pdfExport';
import { SalesHistoryTab } from './SalesHistoryTab';
import { ReturnsTab } from './ReturnsTab';

type SalesExportFilters = Pick<ListSalesQuery, 'paymentMethod' | 'from' | 'to' | 'sortBy' | 'sortDir'>;

type TabKey = 'history' | 'returns';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'history', label: 'Sales history' },
  { key: 'returns', label: 'Returns' },
];

export function SalesPage() {
  const [tab, setTab] = useState<TabKey>('history');
  const { productName, branchName } = useLookups();
  const { branchParam } = useSelectedBranch();
  const [exportPdf, { isLoading: exporting }] = useExportSalesPdfMutation();
  const [filters, setFilters] = useState<SalesExportFilters>({});

  const onExport = async () => {
    try {
      const result = await exportPdf({ ...filters, branchId: branchParam }).unwrap();
      deliverPdfExport(result);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not export sales history'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Sales"
        description="Transaction history, invoices and returns across your branches."
        actions={
          tab === 'history' && (
            <Button variant="outline" onClick={onExport} disabled={exporting}>
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <FileDown className="h-4 w-4" />
              )}
              PDF
            </Button>
          )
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
        {tab === 'history' && (
          <SalesHistoryTab
            productName={productName}
            branchName={branchName}
            onFiltersChange={setFilters}
          />
        )}
        {tab === 'returns' && <ReturnsTab productName={productName} branchName={branchName} />}
      </Card>
    </div>
  );
}
