import React, { useState, useEffect } from 'react';
import api from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { CreditCard, Plus } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';

const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data.file_url;
};

export default function Payments() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ order_id: '', amount: '', method: 'bank_transfer', reference_number: '' });
  const [uploading, setUploading] = useState(false);
  const [proofUrl, setProofUrl] = useState('');
  const { toast } = useToast();
  const preselectedOrder = new URLSearchParams(window.location.search).get('order');

  const { data: payments = [], isLoading } = useQuery({
    queryKey: ['my-payments'],
    queryFn: () => api.get('/payments/my').then(r => r.data),
    enabled: !!user,
  });

  const { data: unpaidOrders = [] } = useQuery({
    queryKey: ['unpaid-orders'],
    queryFn: () => api.get('/orders/my').then(r => r.data.filter(o => o.payment_status !== 'paid' && o.status !== 'cancelled')),
    enabled: !!user,
  });

  useEffect(() => { if (preselectedOrder) { setForm(f => ({ ...f, order_id: preselectedOrder })); setShowForm(true); } }, [preselectedOrder]);
  useEffect(() => {
    if (form.order_id) {
      const order = unpaidOrders.find(o => o._id === form.order_id);
      if (order) setForm(f => ({ ...f, amount: order.total_amount }));
    }
  }, [form.order_id, unpaidOrders]);

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    setUploading(true); const url = await uploadFile(file); setProofUrl(url); setUploading(false);
  };

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/payments', data).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-payments'] });
      queryClient.invalidateQueries({ queryKey: ['unpaid-orders'] });
      setShowForm(false);
      setForm({ order_id: '', amount: '', method: 'bank_transfer', reference_number: '' });
      setProofUrl('');
      toast({ title: 'Payment submitted', description: 'Your payment is being verified.' });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const order = unpaidOrders.find(o => o._id === form.order_id);
    createMutation.mutate({ order_id: form.order_id, order_number: order?.order_number || '', customer_email: user?.email, amount: Number(form.amount), method: form.method, reference_number: form.reference_number, proof_url: proofUrl, status: 'pending' });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Payments</h1><p className="text-muted-foreground text-sm mt-1">Manage your payment history</p></div>
        <Button onClick={() => setShowForm(true)} disabled={unpaidOrders.length === 0}><Plus className="w-4 h-4 mr-2" /> Make Payment</Button>
      </div>

      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>Submit Payment</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Select Order</Label>
              <Select value={form.order_id} onValueChange={v => setForm({ ...form, order_id: v })}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select an order" /></SelectTrigger>
                <SelectContent>{unpaidOrders.map(o => <SelectItem key={o._id} value={o._id}>{o.order_number} — ₱{o.total_amount?.toLocaleString()}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Amount</Label><Input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} className="mt-1" required /></div>
            <div>
              <Label>Payment Method</Label>
              <Select value={form.method} onValueChange={v => setForm({ ...form, method: v })}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="gcash">GCash</SelectItem>
                  <SelectItem value="maya">Maya</SelectItem>
                  <SelectItem value="credit_card">Credit Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Reference Number</Label><Input value={form.reference_number} onChange={e => setForm({ ...form, reference_number: e.target.value })} className="mt-1" placeholder="Transaction reference" /></div>
            <div>
              <Label>Payment Proof (optional)</Label>
              <Input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="mt-1" />
              {uploading && <p className="text-xs text-muted-foreground mt-1">Uploading...</p>}
              {proofUrl && <p className="text-xs text-emerald-600 mt-1">File uploaded ✓</p>}
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending || !form.order_id}>
              {createMutation.isPending ? 'Submitting...' : 'Submit Payment'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <Card key={i} className="h-20 animate-pulse bg-muted" />)}</div>
      ) : payments.length === 0 ? (
        <Card className="p-12 text-center"><CreditCard className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No payments yet</p></Card>
      ) : (
        <div className="space-y-3">
          {payments.map(p => (
            <Card key={p._id} className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2"><p className="font-semibold text-sm">{p.order_number || 'Payment'}</p><StatusBadge status={p.status} /></div>
                  <p className="text-xs text-muted-foreground mt-1">{p.method?.replace(/_/g, ' ')} · Ref: {p.reference_number || 'N/A'} · {format(new Date(p.createdAt), 'MMM d, yyyy')}</p>
                </div>
                <p className="text-lg font-bold">₱{p.amount?.toLocaleString()}</p>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}