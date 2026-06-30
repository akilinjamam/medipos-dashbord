import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import { Printer } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { Product } from '@/types/api';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Our internal codes are 13 numeric digits (EAN-13, see server utils/barcode.ts),
 * but a manufacturer barcode entered by hand may be any symbology. Render EAN-13
 * when the value qualifies, otherwise fall back to CODE128 (which encodes any
 * ASCII), so every product is still printable.
 */
function barcodeFormat(value: string): 'EAN13' | 'CODE128' {
  return /^\d{13}$/.test(value) ? 'EAN13' : 'CODE128';
}

/** Render `value` into a detached <svg> and return its serialized markup. */
function renderBarcodeSvg(value: string): string {
  const svg = document.createElementNS(SVG_NS, 'svg');
  JsBarcode(svg, value, {
    format: barcodeFormat(value),
    width: 2,
    height: 50,
    fontSize: 14,
    margin: 6,
    displayValue: true,
  });
  return new XMLSerializer().serializeToString(svg);
}

export function BarcodeLabelDialog({
  open,
  onOpenChange,
  product,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
}) {
  const previewRef = useRef<SVGSVGElement>(null);
  const [quantity, setQuantity] = useState(12);

  const barcode = product?.barcode;

  // Live preview — redraw whenever the dialog opens for a new product.
  useEffect(() => {
    if (!open || !barcode || !previewRef.current) return;
    try {
      JsBarcode(previewRef.current, barcode, {
        format: barcodeFormat(barcode),
        width: 2,
        height: 60,
        fontSize: 16,
        margin: 8,
        displayValue: true,
      });
    } catch {
      // Invalid value for the chosen symbology — handled by the empty-state below.
    }
  }, [open, barcode]);

  useEffect(() => {
    if (open) setQuantity(12);
  }, [open]);

  const handlePrint = () => {
    if (!product || !barcode) return;
    const count = Math.min(Math.max(quantity, 1), 200);

    let svgMarkup: string;
    try {
      svgMarkup = renderBarcodeSvg(barcode);
    } catch {
      toast.error('This barcode value cannot be rendered');
      return;
    }

    const win = window.open('', '_blank', 'width=800,height=600');
    if (!win) {
      toast.error('Could not open the print window — allow pop-ups for this site');
      return;
    }

    const title = [product.name, product.strength].filter(Boolean).join(' ');
    const label = `
      <div class="label">
        <div class="name">${escapeHtml(title)}</div>
        ${svgMarkup}
      </div>`;

    win.document.write(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Barcodes — ${escapeHtml(product.name)}</title>
    <style>
      * { box-sizing: border-box; }
      body { margin: 0; padding: 8px; font-family: system-ui, sans-serif; }
      .sheet { display: flex; flex-wrap: wrap; gap: 4px; }
      .label {
        width: 180px; padding: 4px 6px; border: 1px dashed #ccc;
        text-align: center; page-break-inside: avoid;
      }
      .label .name {
        font-size: 11px; font-weight: 600; margin-bottom: 2px;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .label svg { width: 100%; height: auto; }
      @media print {
        body { padding: 0; }
        .label { border: none; }
      }
    </style>
  </head>
  <body>
    <div class="sheet">${label.repeat(count)}</div>
    <script>
      window.onload = function () {
        window.focus();
        window.print();
        window.onafterprint = function () { window.close(); };
        // Safari/Firefox fallback if onafterprint never fires.
        setTimeout(function () { window.close(); }, 1000);
      };
    </script>
  </body>
</html>`);
    win.document.close();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogHeader>
        <DialogTitle>Print barcode</DialogTitle>
        <DialogDescription>
          {product
            ? `${product.name}${product.strength ? ` · ${product.strength}` : ''}`
            : 'Product barcode label'}
        </DialogDescription>
      </DialogHeader>

      {!barcode ? (
        <div className="py-8 text-center text-sm text-muted-foreground">
          This product has no barcode yet. Re-save it (leave the barcode field blank) to
          auto-generate one.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-center rounded-md border bg-white p-4">
            <svg ref={previewRef} />
          </div>

          <div className="flex items-end gap-3">
            <div className="w-32">
              <Label htmlFor="barcode-qty" className="mb-1.5 block">
                Label count
              </Label>
              <Input
                id="barcode-qty"
                type="number"
                min={1}
                max={200}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
              />
            </div>
            <p className="pb-2 text-xs text-muted-foreground">
              Prints this many identical labels on one sheet (max 200).
            </p>
          </div>
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          Close
        </Button>
        <Button type="button" onClick={handlePrint} disabled={!barcode}>
          <Printer className="h-4 w-4" />
          Print labels
        </Button>
      </DialogFooter>
    </Dialog>
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
