import { Stethoscope } from 'lucide-react';

/** Full-screen splash shown while the session is being rehydrated on boot. */
export function BootSplash() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
      <span className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-primary text-primary-foreground">
        <Stethoscope className="h-7 w-7" />
      </span>
      <p className="text-sm text-muted-foreground">Loading MediPOS…</p>
    </div>
  );
}
