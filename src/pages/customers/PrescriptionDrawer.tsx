import { useState } from 'react';
import { Loader2, Plus, Download, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Sheet } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  usePrescriptionHistoryQuery,
  useAddPrescriptionMutation,
} from '@/services/customerApi';
import { getErrorMessage } from '@/lib/apiError';
import { formatDate } from '@/lib/utils';
import type { Customer } from '@/types/api';

export function PrescriptionDrawer({
  customer,
  onOpenChange,
}: {
  customer: Customer | null;
  onOpenChange: (open: boolean) => void;
}) {
  const open = Boolean(customer);
  const { data, isFetching, error } = usePrescriptionHistoryQuery(customer?.id ?? '', {
    skip: !customer,
  });
  const [addPrescription, { isLoading: adding }] = useAddPrescriptionMutation();

  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [doctorName, setDoctorName] = useState('');
  const [notes, setNotes] = useState('');

  const prescriptions = data?.prescriptions ?? [];

  const resetForm = () => {
    setDate(new Date().toISOString().slice(0, 10));
    setDoctorName('');
    setNotes('');
    setShowForm(false);
  };

  const submit = async () => {
    if (!customer) return;
    try {
      await addPrescription({
        id: customer.id,
        body: {
          date,
          ...(doctorName.trim() ? { doctorName: doctorName.trim() } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        },
      }).unwrap();
      toast.success('Prescription added');
      resetForm();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add prescription'));
    }
  };

  const exportCsv = () => {
    if (!data) return;
    const header = ['Date', 'Doctor', 'Notes', 'File'];
    const rows = prescriptions.map((p) => [
      p.date ? formatDate(p.date) : '',
      p.doctorName ?? '',
      (p.notes ?? '').replace(/"/g, '""'),
      p.fileKey ?? '',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prescriptions-${data.name.replace(/\s+/g, '-').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={customer ? `${customer.name} — prescriptions` : 'Prescriptions'}
      description={data?.phone}
      footer={
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={exportCsv}
            disabled={prescriptions.length === 0}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          {!showForm && (
            <Button className="flex-1" onClick={() => setShowForm(true)}>
              <Plus className="h-4 w-4" />
              Add
            </Button>
          )}
        </div>
      }
    >
      {error ? (
        <p className="text-sm text-destructive">
          {getErrorMessage(error, 'Could not load prescriptions')}
        </p>
      ) : (
        <div className="space-y-4">
          {showForm && (
            <div className="space-y-3 rounded-md border p-3">
              <div>
                <Label className="mb-1.5 block">Date</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div>
                <Label className="mb-1.5 block">Doctor (optional)</Label>
                <Input value={doctorName} onChange={(e) => setDoctorName(e.target.value)} placeholder="Dr. Karim" />
              </div>
              <div>
                <Label className="mb-1.5 block">Notes (optional)</Label>
                <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Diagnosis / meds" />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={resetForm} disabled={adding}>
                  Cancel
                </Button>
                <Button size="sm" onClick={submit} disabled={adding}>
                  {adding && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save
                </Button>
              </div>
            </div>
          )}

          {isFetching && !data ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : prescriptions.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
              <FileText className="h-8 w-8 opacity-40" />
              <p className="text-sm">No prescriptions recorded.</p>
            </div>
          ) : (
            <ol className="space-y-3">
              {prescriptions.map((p, i) => (
                <li key={i} className="rounded-md border p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{p.date ? formatDate(p.date) : '—'}</span>
                    {p.doctorName && <span className="text-xs text-muted-foreground">{p.doctorName}</span>}
                  </div>
                  {p.notes && <p className="mt-1 text-muted-foreground">{p.notes}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </Sheet>
  );
}
