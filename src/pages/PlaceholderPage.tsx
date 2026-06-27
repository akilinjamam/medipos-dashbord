import { Construction } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Stub for sections scaffolded in routing/nav but not yet built out. Keeps the
 * shell navigable while the remaining TASKS.md phases are implemented.
 */
export function PlaceholderPage({ title, phase }: { title: string; phase?: string }) {
  return (
    <div>
      <PageHeader title={title} description={phase ? `Planned for ${phase}.` : undefined} />
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
          <Construction className="h-10 w-10 opacity-40" />
          <p className="max-w-sm text-sm">
            This section is wired into the app shell and API layer, ready to be built out next.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
