import { Banknote, TrendingUp, Receipt, Wallet, FileDown, Loader2, Printer } from 'lucide-react';
import { KpiCard } from '@/components/dashboard/KpiCard';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useSalesReportQuery,
  useSalesReportPdfMutation,
  type DateRangeQuery,
} from '@/services/reportApi';
import { getErrorMessage } from '@/lib/apiError';
import { deliverPdfExport, printPdfExport } from '@/lib/pdfExport';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';

export function SalesReportTab({ range }: { range: DateRangeQuery }) {
  const { data, isLoading, isFetching, error } = useSalesReportQuery(range);
  const [exportPdf, { isLoading: exporting }] = useSalesReportPdfMutation();
  const [printPdf, { isLoading: printing }] = useSalesReportPdfMutation();

  const onExport = async () => {
    try {
      const result = await exportPdf(range).unwrap();
      deliverPdfExport(result);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not export report'));
    }
  };

  const onPrint = async () => {
    try {
      const result = await printPdf(range).unwrap();
      await printPdfExport(result);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not print report'));
    }
  };

  if (error) {
    return (
      <div className="py-12 text-center text-sm text-destructive">
        {getErrorMessage(error, 'Could not load sales report')}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Revenue"
          value={formatBDT(data?.totalRevenue)}
          icon={Banknote}
          loading={isLoading}
        />
        <KpiCard
          label="Gross profit"
          value={formatBDT(data?.grossProfit)}
          icon={TrendingUp}
          loading={isLoading}
          accent="text-emerald-500"
        />
        <KpiCard
          label="Transactions"
          value={formatNumber(data?.transactionCount)}
          icon={Receipt}
          loading={isLoading}
          accent="text-sky-500"
        />
        <KpiCard
          label="Outstanding due"
          value={formatBDT(data?.totalDue)}
          icon={Wallet}
          loading={isLoading}
          accent="text-amber-500"
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onPrint} disabled={printing || isLoading}>
          {printing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Printer className="h-4 w-4" />
          )}
          Print
        </Button>
        <Button variant="outline" size="sm" onClick={onExport} disabled={exporting || isLoading}>
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FileDown className="h-4 w-4" />
          )}
          Export PDF
        </Button>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead className="text-right">Revenue</TableHead>
            <TableHead className="text-right">Cost</TableHead>
            <TableHead className="text-right">Profit</TableHead>
            <TableHead className="text-right">Due</TableHead>
            <TableHead className="text-right">Txns</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i}>
                {Array.from({ length: 6 }).map((__, j) => (
                  <TableCell key={j}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : !data || data.days.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6}>
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No sales summarised in this range. Records appear after the nightly rollup (or a
                  manual rebuild).
                </p>
              </TableCell>
            </TableRow>
          ) : (
            <>
              {data.days.map((d) => (
                <TableRow key={d.id} className={isFetching ? 'opacity-60' : undefined}>
                  <TableCell>{formatDate(d.date)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBDT(d.totalRevenue)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatBDT(d.totalCost)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-emerald-600">
                    {formatBDT(d.grossProfit)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatBDT(d.totalDue)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumber(d.transactionCount)}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow className="border-t-2 font-semibold">
                <TableCell>Total</TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBDT(data.totalRevenue)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBDT(data.totalCost)}
                </TableCell>
                <TableCell className="text-right tabular-nums text-emerald-600">
                  {formatBDT(data.grossProfit)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatBDT(data.totalDue)}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {formatNumber(data.transactionCount)}
                </TableCell>
              </TableRow>
            </>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
