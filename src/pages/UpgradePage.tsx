import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function UpgradePage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <Sparkles className="h-12 w-12 text-primary" />
      <h1 className="text-xl font-semibold">Feature not in your plan</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        This feature is available on a higher plan. Upgrade to unlock multi-branch, SMS alerts,
        API access and more.
      </p>
      <Button asChild>
        <Link to="/subscription">View plans</Link>
      </Button>
    </div>
  );
}
