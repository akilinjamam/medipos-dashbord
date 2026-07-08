import { FileText, Loader2 } from 'lucide-react';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useGetSaleQuery, useGenerateInvoiceMutation } from '@/services/saleApi';
import { getErrorMessage } from '@/lib/apiError';
import { deliverPdfExport } from '@/lib/pdfExport';
import { formatBDT, formatDate, formatNumber } from '@/lib/utils';
import { toast } from 'sonner';
import {
  lineNet,
  paymentLabel,
  paymentVariant,
  returnStatusLabel,
  returnStatusVariant,
} from './saleMeta';

export function SaleDetailDrawer({
  saleId,
  onOpenChange,
  productName,
  branchName,
}: {
  saleId: string | null;
  onOpenChange: (open: boolean) => void;
  productName: (id: string) => string;
  branchName: (id: string) => string;
}) {
  const open = Boolean(saleId);
  const { data: sale, isFetching, error } = useGetSaleQuery(saleId ?? '', { skip: !saleId });
  const [generateInvoice, { isLoading: generating }] = useGenerateInvoiceMutation();

  const onInvoice = async () => {
    if (!saleId) return;
    try {
      const result = await generateInvoice(saleId).unwrap();
      deliverPdfExport(result);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not generate invoice'));
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={sale ? `Invoice ${sale.invoiceNo ?? `#${sale.id.slice(-6).toUpperCase()}`}` : 'Sale'}
      description={sale ? formatDate(sale.createdAt) : undefined}
      footer={
        sale && (
          <Button onClick={onInvoice} disabled={generating} className="w-full">
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            Invoice PDF
          </Button>
        )
      }
    >
      {error ? (
        <p className="text-sm text-destructive">{getErrorMessage(error, 'Could not load sale')}</p>
      ) : !sale || isFetching ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            <Badge variant={paymentVariant[sale.paymentMethod]}>
              {paymentLabel[sale.paymentMethod]}
            </Badge>
            <Badge variant={returnStatusVariant[sale.returnStatus]}>
              {returnStatusLabel[sale.returnStatus]}
            </Badge>
            {sale.syncedFromOffline && <Badge variant="outline">Offline sync</Badge>}
          </div>

          <dl className="grid grid-cols-2 gap-y-1 text-sm">
            <dt className="text-muted-foreground">Branch</dt>
            <dd className="text-right">{branchName(sale.branchId)}</dd>
            <dt className="text-muted-foreground">Items</dt>
            <dd className="text-right">{formatNumber(sale.items.length)}</dd>
          </dl>

          <div className="space-y-3">
            {sale.items.map((item, i) => (
              <div key={`${item.batchId}-${i}`} className="rounded-md border p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-medium">{productName(item.productId)}</span>
                  <span className="tabular-nums">{formatBDT(lineNet(item.unitPrice, item.qty, item.discount))}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                  <span>Batch {item.batchNo}</span>
                  <span>
                    {formatNumber(item.qty)} × {formatBDT(item.unitPrice)}
                  </span>
                  {item.discount > 0 && <span>− {formatBDT(item.discount)} disc.</span>}
                  {item.returnedQty > 0 && (
                    <span className="text-amber-600">{formatNumber(item.returnedQty)} returned</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <dl className="space-y-1 border-t pt-3 text-sm">
            <Row label="Total" value={formatBDT(sale.totalAmount)} strong />
            <Row label="Paid" value={formatBDT(sale.paidAmount)} />
            {sale.dueAmount > 0 && (
              <Row label="Due" value={formatBDT(sale.dueAmount)} className="text-amber-600" />
            )}
            {sale.refundedAmount > 0 && (
              <Row
                label="Refunded"
                value={formatBDT(sale.refundedAmount)}
                className="text-rose-600"
              />
            )}
          </dl>
        </div>
      )}
    </Sheet>
  );
}

function Row({
  label,
  value,
  strong,
  className,
}: {
  label: string;
  value: string;
  strong?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex justify-between ${strong ? 'text-base font-semibold' : ''} ${className ?? ''}`}>
      <dt className={strong ? '' : 'text-muted-foreground'}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
