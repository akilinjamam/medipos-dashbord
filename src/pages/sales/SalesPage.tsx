import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useLookups } from '@/pages/batches/useLookups';
import { SalesHistoryTab } from './SalesHistoryTab';
import { ReturnsTab } from './ReturnsTab';

type TabKey = 'history' | 'returns';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'history', label: 'Sales history' },
  { key: 'returns', label: 'Returns' },
];

export function SalesPage() {
  const [tab, setTab] = useState<TabKey>('history');
  const { branches, productName, branchName } = useLookups();

  return (
    <div>
      <PageHeader
        title="Sales"
        description="Transaction history, invoices and returns across your branches."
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
          <SalesHistoryTab branches={branches} productName={productName} branchName={branchName} />
        )}
        {tab === 'returns' && (
          <ReturnsTab branches={branches} productName={productName} branchName={branchName} />
        )}
      </Card>
    </div>
  );
}
