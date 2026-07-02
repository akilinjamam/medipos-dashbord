import type { StoredObject } from '@/types/api';
import { openStoredObject } from './storedObject';

/**
 * Result of a PDF-export mutation. The server returns one of two shapes:
 *  - JSON `{ data: StoredObject }` when S3 is configured (a retrievable URL), or
 *  - the raw PDF bytes (attachment) when S3 is not configured.
 * `pdfResponseHandler` normalises both into this union.
 */
export type PdfExportResult =
  | { kind: 'stored'; stored: StoredObject }
  | { kind: 'download'; objectUrl: string; filename: string };

/** Pull `filename="…"` out of a Content-Disposition header, if present. */
function filenameFromDisposition(header: string | null): string | undefined {
  if (!header) return undefined;
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header);
  return match ? decodeURIComponent(match[1]) : undefined;
}

/**
 * RTK Query `responseHandler` for PDF-export endpoints. Detects whether the
 * response is the stored-URL JSON or streamed PDF bytes. For a download it
 * creates an object-URL **string** (not a Blob) so nothing non-serialisable
 * lands in the Redux store.
 */
export async function pdfResponseHandler(response: Response): Promise<unknown> {
  // Let RTK Query's error path parse the normal error body.
  if (!response.ok) return response.json();

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/pdf')) {
    const blob = await response.blob();
    return {
      kind: 'download',
      objectUrl: URL.createObjectURL(blob),
      filename:
        filenameFromDisposition(response.headers.get('content-disposition')) ?? 'export.pdf',
    } satisfies PdfExportResult;
  }

  const body = (await response.json()) as { data: StoredObject };
  return { kind: 'stored', stored: body.data } satisfies PdfExportResult;
}

/**
 * Consume a `PdfExportResult`: open the stored URL (S3) or trigger a browser
 * download of the streamed bytes (no S3).
 */
export function deliverPdfExport(result: PdfExportResult): void {
  if (result.kind === 'download') {
    const a = document.createElement('a');
    a.href = result.objectUrl;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(result.objectUrl);
    return;
  }
  openStoredObject(result.stored);
}

/**
 * Consume a `PdfExportResult` by opening the browser print dialog instead of
 * downloading. Streamed bytes print directly from a hidden iframe; a stored S3
 * URL is fetched into a blob first (cross-origin iframes can't be printed) and
 * falls back to opening the URL in a new tab if the fetch is blocked.
 */
export async function printPdfExport(result: PdfExportResult): Promise<void> {
  if (result.kind === 'download') {
    printObjectUrl(result.objectUrl);
    return;
  }
  if (/^https?:\/\//i.test(result.stored.url)) {
    try {
      const response = await fetch(result.stored.url);
      if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
      printObjectUrl(URL.createObjectURL(await response.blob()));
    } catch {
      window.open(result.stored.url, '_blank', 'noopener,noreferrer');
    }
    return;
  }
  // Local-dev file:// path — same toast as opening.
  openStoredObject(result.stored);
}

/** Load a same-origin PDF object URL into a hidden iframe and print it. */
function printObjectUrl(objectUrl: string): void {
  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  iframe.src = objectUrl;
  iframe.onload = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  };
  document.body.appendChild(iframe);
  // The frame (and its object URL) must outlive the print dialog; print() does
  // not block in all browsers, so clean up on a generous timer instead.
  setTimeout(() => {
    iframe.remove();
    URL.revokeObjectURL(objectUrl);
  }, 60_000);
}
