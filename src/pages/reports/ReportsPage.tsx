import { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useHasRole } from '@/features/auth/hooks';
import { useLookups } from '@/pages/batches/useLookups';
import type { DateRangeQuery } from '@/services/reportApi';
import { SalesReportTab } from './SalesReportTab';
import { ProfitLossTab } from './ProfitLossTab';
import { MoversTab } from './MoversTab';
import { ExpiryReportTab } from './ExpiryReportTab';
import { RebuildSummaryDialog } from './RebuildSummaryDialog';

type TabKey = 'sales' | 'profit-loss' | 'movers' | 'expiry';

function defaultRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function ReportsPage() {
  const isOwner = useHasRole(['owner']);
  const { branches, productName, branchName } = useLookups();

  const [tab, setTab] = useState<TabKey>('sales');
  const init = useMemo(defaultRange, []);
  const [from, setFrom] = useState(init.from);
  const [to, setTo] = useState(init.to);
  const [branchId, setBranchId] = useState('');
  const [rebuildOpen, setRebuildOpen] = useState(false);

  const range: DateRangeQuery = useMemo(
    () => ({ from, to, branchId: branchId || undefined }),
    [from, to, branchId],
  );

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'sales', label: 'Sales' },
    ...(isOwner ? [{ key: 'profit-loss' as const, label: 'Profit / Loss' }] : []),
    { key: 'movers', label: 'Movers' },
    { key: 'expiry', label: 'Expiry' },
  ];

  // The expiry report is range-independent; the others share the date range.
  const showRange = tab !== 'expiry';

  return (
    <div>
      <PageHeader
        title="Reports"
        description="Sales, profit and inventory analytics from the nightly rollup."
        actions={
          isOwner && (
            <Button variant="outline" onClick={() => setRebuildOpen(true)}>
              <RefreshCw className="h-4 w-4" />
              Rebuild summary
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap gap-1 border-b">
        {tabs.map((t) => (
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
        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          {showRange && (
            <>
              <div>
                <Label className="mb-1.5 block text-xs">From</Label>
                <Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block text-xs">To</Label>
                <Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
              </div>
            </>
          )}
          <div className={showRange ? '' : 'sm:col-span-1'}>
            <Label className="mb-1.5 block text-xs">Branch</Label>
            <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
              <option value="">All branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        {tab === 'sales' && <SalesReportTab range={range} />}
        {tab === 'profit-loss' && isOwner && <ProfitLossTab range={range} />}
        {tab === 'movers' && <MoversTab range={range} />}
        {tab === 'expiry' && (
          <ExpiryReportTab
            branchId={branchId || undefined}
            productName={productName}
            branchName={branchName}
          />
        )}
      </Card>

      {isOwner && <RebuildSummaryDialog open={rebuildOpen} onOpenChange={setRebuildOpen} />}
    </div>
  );
}
