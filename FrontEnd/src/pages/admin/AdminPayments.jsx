import React, { useState } from 'react';
import api from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CreditCard, ExternalLink } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';

export default function AdminPayments() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [notes, setNotes] = useState('');
  const { toast } = useToast();

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: () => api.get('/payments').then(r => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/payments/${id}`, data).then(r => r.data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-payments'] }); setSelected(null); toast({ title: 'Payment updated' }); },
  });

  const openPayment = (p) => { setSelected(p); setEditStatus(p.status); setNotes(p.notes || ''); };

  const handleUpdate = () => {
    updateMutation.mutate({ id: selected._id, data: { status: editStatus, notes } });
    if (editStatus === 'verified' && selected.order_id) {
      api.put(`/orders/${selected.order_id}`, { payment_status: 'paid' });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <h1 className="text-2xl font-bold">Manage Payments</h1>
      <div className="space-y-3">
        {payments.map(p => (
          <Card key={p._id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" onClick={() => openPayment(p)}>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2"><p className="font-semibold text-sm">{p.order_number || 'Payment'}</p><StatusBadge status={p.status} /></div>
                <p className="text-xs text-muted-foreground mt-1">{p.customer_email} · {p.method?.replace(/_/g,' ')} · Ref: {p.reference_number || 'N/A'}</p>
              </div>
              <div className="text-right"><p className="text-lg font-bold">₱{p.amount?.toLocaleString()}</p><p className="text-xs text-muted-foreground">{format(new Date(p.createdAt), 'MMM d, yyyy')}</p></div>
            </div>
          </Card>
        ))}
        {!isLoading && payments.length === 0 && <Card className="p-12 text-center"><CreditCard className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No payments</p></Card>}
      </div>
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Verify Payment</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Order:</span> {selected.order_number}</div>
                <div><span className="text-muted-foreground">Amount:</span> ₱{selected.amount?.toLocaleString()}</div>
                <div><span className="text-muted-foreground">Method:</span> {selected.method?.replace(/_/g,' ')}</div>
                <div><span className="text-muted-foreground">Reference:</span> {selected.reference_number || 'N/A'}</div>
              </div>
              {selected.proof_url && <a href__={selected.proof_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-primary text-sm hover:underline"><ExternalLink className="w-4 h-4" /> View Payment Proof</a>}
              <div><Label>Status</Label><Select value={editStatus} onValueChange={setEditStatus}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="pending">Pending</SelectItem><SelectItem value="verified">Verified</SelectItem><SelectItem value="rejected">Rejected</SelectItem></SelectContent></Select></div>
              <div><Label>Notes</Label><Textarea value={notes} onChange={e => setNotes(e.target.value)} className="mt-1" /></div>
              <Button onClick={handleUpdate} className="w-full" disabled={updateMutation.isPending}>{updateMutation.isPending ? 'Updating...' : 'Update Payment'}</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}