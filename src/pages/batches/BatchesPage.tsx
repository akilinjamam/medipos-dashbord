import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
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

  return (
    <div>
      <PageHeader
        title="Batches & Stock"
        description="Per-batch inventory — stock-in, expiry tracking and FEFO allocation."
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
          />
        )}
        {tab === 'near-expiry' && (
          <NearExpiryTab branches={branches} productName={productName} branchName={branchName} />
        )}
        {tab === 'low-stock' && <LowStockTab branches={branches} branchName={branchName} />}
        {tab === 'fefo' && <FefoTab products={products} branches={branches} />}
      </Card>
    </div>
  );
}
