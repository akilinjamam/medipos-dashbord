import {
  Area,
  AreaChart,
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
} from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { RequireRole } from '@/components/auth/RequireRole';
import { useDashboardQuery } from '@/services/reportApi';
import { useAuth } from '@/features/auth/hooks';
import { formatBDT, formatNumber } from '@/lib/utils';

export function DashboardHomePage() {
  const { user } = useAuth();
  const { data, isLoading } = useDashboardQuery();

  const trend = data?.salesTrend ?? [];
  const movers = data?.topMovers ?? [];

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user?.name?.split(' ')[0] ?? ''}`}
        description="Here's what's happening across your pharmacy today."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Today's Sales"
          value={formatBDT(data?.todaySales)}
          icon={Banknote}
          hint={`${formatNumber(data?.todayTransactions)} transactions`}
          loading={isLoading}
        />
        <RequireRole
          roles={['owner']}
          fallback={
            <KpiCard
              label="Transactions"
              value={formatNumber(data?.todayTransactions)}
              icon={ReceiptText}
              loading={isLoading}
              accent="text-sky-500"
            />
          }
        >
          <KpiCard
            label="Today's Profit"
            value={formatBDT(data?.todayProfit)}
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
            <CardTitle>Sales — last 14 days</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[280px] w-full" />
            ) : trend.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={trend} margin={{ left: -16, right: 8, top: 8 }}>
                  <defs>
                    <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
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
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top movers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)
            ) : movers.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No sales data yet.</p>
            ) : (
              movers.slice(0, 6).map((m, i) => (
                <div key={m.productId} className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                      {i + 1}
                    </span>
                    <span className="truncate text-sm font-medium">{m.name}</span>
                  </div>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {formatNumber(m.quantity)} sold
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <KpiCard
          label="Receivable (customer due)"
          value={formatBDT(data?.receivable)}
          icon={ArrowDownToLine}
          loading={isLoading}
          accent="text-emerald-500"
        />
        <KpiCard
          label="Payable (supplier due)"
          value={formatBDT(data?.payable)}
          icon={ArrowUpFromLine}
          loading={isLoading}
          accent="text-rose-500"
        />
      </div>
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
