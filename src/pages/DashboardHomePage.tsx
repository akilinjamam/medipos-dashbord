import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Banknote,
  TrendingUp,
  ReceiptText,
  PackageX,
  CalendarClock,
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { ChartReveal } from '@/components/common/ChartReveal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RequireRole } from '@/components/auth/RequireRole';
import { useDashboardQuery, useSalesReportQuery } from '@/services/reportApi';
import { useAuth, useHasRole } from '@/features/auth/hooks';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import { RebuildSummaryDialog } from './reports/RebuildSummaryDialog';
import { Button } from '@/components/ui/button';

function last30(): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - 29);
  return { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) };
}

export function DashboardHomePage() {
  const isOwner = useHasRole(['owner']);
  const [rebuildOpen, setRebuildOpen] = useState<boolean>(false);
  const { user } = useAuth();
  const { data, isLoading } = useDashboardQuery();
  const range = useMemo(last30, []);
  const { data: sales, isLoading: salesLoading } = useSalesReportQuery(range);

  const totals = data?.totals;

  const trend = useMemo(
    () =>
      (sales?.days ?? []).map((d) => ({
        date: formatDate(d.date),
        sales: d.totalRevenue,
        profit: d.grossProfit,
      })),
    [sales],
  );

  const moverChart = useMemo(
    () => (data?.topMovers ?? []).map((m) => ({ name: m.name ?? '—', units: m.unitsSold })),
    [data],
  );

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] ?? ''}`}
        description="Your pharmacy at a glance — last 30 days."
        actions={
          isOwner && (
            <Button variant="outline" onClick={() => setRebuildOpen(true)}>
              <RefreshCw className="h-4 w-4" />
              Rebuild summary
            </Button>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Revenue (30d)"
          value={formatBDT(totals?.revenue)}
          icon={Banknote}
          hint={`${formatNumber(totals?.transactions)} transactions`}
          loading={isLoading}
        />
        <RequireRole
          roles={['owner']}
          fallback={
            <KpiCard
              label="Transactions"
              value={formatNumber(totals?.transactions)}
              icon={ReceiptText}
              loading={isLoading}
              accent="text-sky-500"
            />
          }
        >
          <KpiCard
            label="Gross profit (30d)"
            value={formatBDT(totals?.grossProfit)}
            icon={TrendingUp}
            loading={isLoading}
            accent="text-emerald-500"
          />
        </RequireRole>
        <KpiCard
          label="Low Stock"
          value={formatNumber(data?.lowStockCount)}
          icon={PackageX}
          hint="below reorder level"
          loading={isLoading}
          accent="text-amber-500"
        />
        <KpiCard
          label="Near Expiry"
          value={formatNumber(data?.nearExpiryCount)}
          icon={CalendarClock}
          hint="within 90 days"
          loading={isLoading}
          accent="text-rose-500"
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Sales &amp; profit — last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            {salesLoading ? (
              <Skeleton className="h-[280px] w-full" />
            ) : trend.length === 0 ? (
              <EmptyChart />
            ) : (
              <ChartReveal className="w-full">
                <ResponsiveContainer width="100%" height={280}>
                  <AreaChart data={trend} margin={{ left: -16, right: 8, top: 8 }}>
                    <defs>
                      <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="profitFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 12 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <YAxis tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                    <Tooltip
                      formatter={(v: number) => formatBDT(v)}
                      contentStyle={{
                        background: 'hsl(var(--popover))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="sales"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      fill="url(#salesFill)"
                    />
                    <Area
                      type="monotone"
                      dataKey="profit"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#profitFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </ChartReveal>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top movers</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[280px] w-full" />
            ) : moverChart.length === 0 ? (
              <p className="py-20 text-center text-sm text-muted-foreground">No sales data yet.</p>
            ) : (
              <ChartReveal className="w-full" delay={0.1}>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={moverChart} layout="vertical" margin={{ left: 8, right: 8 }}>
                    <XAxis type="number" hide />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={90}
                      tick={{ fontSize: 11 }}
                      stroke="hsl(var(--muted-foreground))"
                    />
                    <Tooltip
                      formatter={(v: number) => [`${formatNumber(v)} units`, 'Sold']}
                      contentStyle={{
                        background: 'hsl(var(--popover))',
                        border: '1px solid hsl(var(--border))',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="units" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartReveal>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <KpiCard
          label="Receivable (customer due)"
          value={formatBDT(data?.outstandingReceivable)}
          icon={ArrowDownToLine}
          loading={isLoading}
          accent="text-emerald-500"
        />
        <KpiCard
          label="Payable (supplier due)"
          value={formatBDT(data?.outstandingPayable)}
          icon={ArrowUpFromLine}
          loading={isLoading}
          accent="text-rose-500"
        />
      </div>
      {isOwner && <RebuildSummaryDialog open={rebuildOpen} onOpenChange={setRebuildOpen} />}
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-[280px] flex-col items-center justify-center gap-2 text-muted-foreground">
      <TrendingUp className="h-8 w-8 opacity-40" />
      <p className="text-sm">No sales recorded in this period.</p>
    </div>
  );
}
