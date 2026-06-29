import { useState } from 'react';
import { CalendarClock, Wallet, Loader2, Send } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import {
  useTriggerExpiryAlertsMutation,
  useTriggerDueRemindersMutation,
} from '@/services/notificationApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatNumber } from '@/lib/utils';
import { toast } from 'sonner';

export function NotificationsPage() {
  const [managerPhone, setManagerPhone] = useState('');
  const [withinDays, setWithinDays] = useState(30);
  const [triggerExpiry, { isLoading: sendingExpiry }] = useTriggerExpiryAlertsMutation();
  const [triggerDue, { isLoading: sendingDue }] = useTriggerDueRemindersMutation();

  const sendExpiry = async () => {
    if (managerPhone.trim().length < 3) {
      toast.error('Enter a valid manager phone number');
      return;
    }
    try {
      const res = await triggerExpiry({ managerPhone: managerPhone.trim(), withinDays }).unwrap();
      toast.success(
        `Queued ${formatNumber(res.queued)} alert(s) covering ${formatNumber(res.batches)} batch(es).`,
      );
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send expiry alerts'));
    }
  };

  const sendDue = async () => {
    try {
      const res = await triggerDue().unwrap();
      toast.success(`Queued ${formatNumber(res.queued)} due reminder(s).`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send due reminders'));
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Manual SMS sends. Scheduled alerts also run automatically in the background."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-5 w-5 text-rose-500" />
              Near-expiry alert
            </CardTitle>
            <CardDescription>
              SMS a manager the list of batches expiring within the chosen window.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="mb-1.5 block">Manager phone</Label>
              <Input
                value={managerPhone}
                onChange={(e) => setManagerPhone(e.target.value)}
                placeholder="01700000000"
              />
            </div>
            <div>
              <Label className="mb-1.5 block">Window</Label>
              <Select value={withinDays} onChange={(e) => setWithinDays(Number(e.target.value))}>
                <option value={30}>Within 30 days</option>
                <option value={60}>Within 60 days</option>
                <option value={90}>Within 90 days</option>
              </Select>
            </div>
            <Button onClick={sendExpiry} disabled={sendingExpiry}>
              {sendingExpiry ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send expiry alert
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-amber-500" />
              Due reminders
            </CardTitle>
            <CardDescription>
              SMS customers with an outstanding balance a gentle payment reminder.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Sends to every customer who currently has a due balance and a phone number on file.
            </p>
            <Button onClick={sendDue} disabled={sendingDue}>
              {sendingDue ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send due reminders
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
