import { toast } from 'sonner';
import type { StoredObject } from '@/types/api';

/**
 * Open a stored PDF (invoice/report). In production the server returns an https
 * S3 URL we can open in a new tab. In local dev (no S3) it returns a `file://`
 * path the browser refuses to navigate to from a web page — there we surface the
 * path via a toast so the developer can find it on disk.
 */
export function openStoredObject(stored: StoredObject): void {
  if (/^https?:\/\//i.test(stored.url)) {
    window.open(stored.url, '_blank', 'noopener,noreferrer');
    return;
  }
  toast.info('PDF generated on the server', {
    description: stored.url.replace(/^file:\/\//, ''),
    duration: 8000,
  });
}
