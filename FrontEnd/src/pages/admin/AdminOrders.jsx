import React, { useState } from 'react';
import api from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Search } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';

const statuses = ['pending','confirmed','in_production','quality_check','ready_for_delivery','shipped','delivered','cancelled'];
const paymentStatuses = ['unpaid','partial','paid'];

export default function AdminOrders() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('');
  const [editPaymentStatus, setEditPaymentStatus] = useState('');
  const [editDelivery, setEditDelivery] = useState('');
  const { toast } = useToast();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => api.get('/orders').then(r => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/orders/${id}`, data).then(r => r.data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-orders'] }); toast({ title: 'Order updated' }); },
  });

  const openOrder = (order) => { setSelected(order); setEditStatus(order.status); setEditPaymentStatus(order.payment_status); setEditDelivery(order.estimated_delivery || ''); };
  const handleUpdate = () => { updateMutation.mutate({ id: selected._id, data: { status: editStatus, payment_status: editPaymentStatus, estimated_delivery: editDelivery } }); setSelected(null); };

  const filtered = orders.filter(o => {
    const matchSearch = (o.order_number || '').toLowerCase().includes(search.toLowerCase()) || (o.customer_name || '').toLowerCase().includes(search.toLowerCase());
    return matchSearch && (statusFilter === 'all' || o.status === statusFilter);
  });

  return (
    <div className="space-y-6 max-w-7xl">
      <h1 className="text-2xl font-bold">Manage Orders</h1>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" /><Input placeholder="Search orders..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" /></div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent><SelectItem value="all">All Status</SelectItem>{statuses.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g,' ')}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-3">
        {filtered.map(order => (
          <Card key={order._id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" onClick={() => openOrder(order)}>
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold text-sm">{order.order_number}</p><StatusBadge status={order.status} /><StatusBadge status={order.payment_status} /></div>
                <p className="text-xs text-muted-foreground mt-1">{order.customer_name} · {format(new Date(order.createdAt), 'MMM d, yyyy')}</p>
              </div>
              <p className="text-lg font-bold">₱{order.total_amount?.toLocaleString()}</p>
            </div>
          </Card>
        ))}
        {!isLoading && filtered.length === 0 && <Card className="p-12 text-center text-muted-foreground">No orders found</Card>}
      </div>
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Order {selected?.order_number}</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Customer:</span> {selected.customer_name}</div>
                <div><span className="text-muted-foreground">Email:</span> {selected.customer_email}</div>
              </div>
              <div className="space-y-2">
                {selected.items?.map((item, i) => <div key={i} className="flex justify-between text-sm py-1 border-b last:border-0"><span>{item.product_name} × {item.quantity}</span><span className="font-medium">₱{item.total?.toLocaleString()}</span></div>)}
                <div className="flex justify-between font-bold"><span>Total</span><span>₱{selected.total_amount?.toLocaleString()}</span></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Order Status</Label><Select value={editStatus} onValueChange={setEditStatus}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{statuses.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g,' ')}</SelectItem>)}</SelectContent></Select></div>
                <div><Label>Payment Status</Label><Select value={editPaymentStatus} onValueChange={setEditPaymentStatus}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{paymentStatuses.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select></div>
              </div>
              <div><Label>Estimated Delivery</Label><Input type="date" value={editDelivery} onChange={e => setEditDelivery(e.target.value)} className="mt-1" /></div>
              <Button onClick={handleUpdate} className="w-full" disabled={updateMutation.isPending}>{updateMutation.isPending ? 'Updating...' : 'Update Order'}</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}