import React, { useState } from 'react';
import api from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FileText, Plus, Trash2 } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';

const qStatuses = ['requested','preparing','sent','accepted','rejected','expired'];

export default function AdminQuotations() {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [items, setItems] = useState([]);
  const [ocularCharge, setOcularCharge] = useState('');
  const { toast } = useToast();

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ['admin-quotations'],
    queryFn: () => api.get('/quotations').then(r => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/quotations/${id}`, data).then(r => r.data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-quotations'] }); setSelected(null); toast({ title: 'Quotation updated' }); },
  });

  const openQuote = (q) => { setSelected(q); setEditStatus(q.status); setAdminNotes(q.admin_notes || ''); setValidUntil(q.valid_until || ''); setTotalAmount(q.total_amount || ''); setItems(q.items || []); setOcularCharge(q.ocular_charge || ''); };
  const addItem = () => setItems([...items, { description: '', quantity: 1, unit_price: 0, total: 0 }]);
  const removeItem = (i) => setItems(items.filter((_, idx) => idx !== i));
  const updateItem = (i, field, value) => {
    const updated = [...items];
    updated[i] = { ...updated[i], [field]: value };
    if (field === 'quantity' || field === 'unit_price') updated[i].total = (updated[i].quantity || 0) * (updated[i].unit_price || 0);
    setItems(updated);
    setTotalAmount(updated.reduce((s, item) => s + (item.total || 0), 0));
  };
  const handleUpdate = () => updateMutation.mutate({ id: selected._id, data: { status: editStatus, admin_notes: adminNotes, valid_until: validUntil, total_amount: Number(totalAmount), items, ocular_charge: ocularCharge ? Number(ocularCharge) : undefined } });

  return (
    <div className="space-y-6 max-w-7xl">
      <h1 className="text-2xl font-bold">Manage Quotations</h1>
      <div className="space-y-3">
        {quotations.map(q => (
          <Card key={q._id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" onClick={() => openQuote(q)}>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold text-sm">{q.quote_number}</p><StatusBadge status={q.status} />{q.ocular_required && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Ocular</span>}</div>
                <p className="text-xs text-muted-foreground mt-1">{q.customer_name} · {q.description?.slice(0, 80)}</p>
              </div>
              <div className="text-right">{q.total_amount && <p className="font-bold">₱{q.total_amount?.toLocaleString()}</p>}<p className="text-xs text-muted-foreground">{format(new Date(q.createdAt), 'MMM d, yyyy')}</p></div>
            </div>
          </Card>
        ))}
        {!isLoading && quotations.length === 0 && <Card className="p-12 text-center"><FileText className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No quotations</p></Card>}
      </div>
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Quotation {selected?.quote_number}</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm"><div><span className="text-muted-foreground">Customer:</span> {selected.customer_name}</div><div><span className="text-muted-foreground">Email:</span> {selected.customer_email}</div></div>
              <div><p className="text-sm font-medium">Request</p><p className="text-sm text-muted-foreground">{selected.description}</p></div>
              {selected.loa_url && <div className="bg-purple-50 border border-purple-200 rounded-lg p-2 text-xs"><span className="font-medium text-purple-800">LOA: </span><a href__={selected.loa_url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">View LOA</a></div>}
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Status</Label><Select value={editStatus} onValueChange={setEditStatus}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{qStatuses.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g,' ')}</SelectItem>)}</SelectContent></Select></div>
                <div><Label>Valid Until</Label><Input type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)} className="mt-1" /></div>
              </div>
              {selected.ocular_required && <div><Label>Ocular Charge (₱)</Label><Input type="number" value={ocularCharge} onChange={e => setOcularCharge(e.target.value)} className="mt-1" /></div>}
              <div>
                <div className="flex items-center justify-between mb-2"><Label>Quote Items</Label><Button variant="outline" size="sm" onClick={addItem}><Plus className="w-3 h-3 mr-1" /> Add Item</Button></div>
                {items.map((item, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 mb-2 items-end">
                    <div className="col-span-5"><Input placeholder="Description" value={item.description} onChange={e => updateItem(i, 'description', e.target.value)} /></div>
                    <div className="col-span-2"><Input type="number" placeholder="Qty" value={item.quantity} onChange={e => updateItem(i, 'quantity', Number(e.target.value))} /></div>
                    <div className="col-span-2"><Input type="number" placeholder="Price" value={item.unit_price} onChange={e => updateItem(i, 'unit_price', Number(e.target.value))} /></div>
                    <div className="col-span-2 text-sm font-medium pt-2">₱{(item.total || 0).toLocaleString()}</div>
                    <Button variant="ghost" size="icon" className="col-span-1 h-9 text-destructive" onClick={() => removeItem(i)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                ))}
                <div className="text-right font-bold mt-2">Total: ₱{Number(totalAmount || 0).toLocaleString()}</div>
              </div>
              <div><Label>Admin Notes</Label><Textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} className="mt-1" /></div>
              <Button onClick={handleUpdate} className="w-full" disabled={updateMutation.isPending}>Update Quotation</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}