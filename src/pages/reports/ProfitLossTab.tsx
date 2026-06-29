import { Banknote, Receipt, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { ChartReveal } from '@/components/common/ChartReveal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useProfitLossQuery, type DateRangeQuery } from '@/services/reportApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatBDT, formatDate } from '@/lib/utils';

export function ProfitLossTab({ range }: { range: DateRangeQuery }) {
  const { data, isLoading, error } = useProfitLossQuery(range);

  if (error) {
    return (
      <div className="py-12 text-center text-sm text-destructive">
        {getErrorMessage(error, 'Could not load profit/loss')}
      </div>
    );
  }

  const chartData =
    data?.days.map((d) => ({
      date: formatDate(d.date),
      revenue: d.totalRevenue,
      cost: d.totalCost,
      profit: d.grossProfit,
    })) ?? [];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Revenue" value={formatBDT(data?.totalRevenue)} icon={Banknote} loading={isLoading} />
        <KpiCard
          label="Cost of goods"
          value={formatBDT(data?.totalCost)}
          icon={Receipt}
          loading={isLoading}
          accent="text-rose-500"
        />
        <KpiCard
          label="Gross profit"
          value={formatBDT(data?.grossProfit)}
          icon={TrendingUp}
          loading={isLoading}
          accent="text-emerald-500"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue vs cost</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : chartData.length === 0 ? (
            <p className="py-20 text-center text-sm text-muted-foreground">
              No summarised data in this range yet.
            </p>
          ) : (
            <ChartReveal className="w-full">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData} margin={{ left: -16, right: 8, top: 8 }}>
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
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            </ChartReveal>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
