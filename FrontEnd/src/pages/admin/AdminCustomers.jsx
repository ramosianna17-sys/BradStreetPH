import React, { useState } from 'react';
import api from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Users, Mail, CheckCircle2, Clock, UserCog } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';

const customerTypeLabel = { new_customer: 'New Customer', existing_customer: 'Existing Customer', company_representative: 'Company Rep', independent_agent: 'Independent Agent' };

export default function AdminCustomers() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => api.get('/users').then(r => r.data),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['all-orders-for-customers'],
    queryFn: () => api.get('/orders').then(r => r.data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => api.put(`/users/${id}`, data).then(r => r.data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-customers'] }); toast({ title: 'Customer updated' }); setSelected(null); },
  });

  const customers = users.filter(u => u.role !== 'admin' && u.role !== 'sales_agent');
  const salesAgents = users.filter(u => u.role === 'sales_agent');
  const getCustomerOrders = (email) => orders.filter(o => o.customer_email === email);
  const getCustomerSpent = (email) => getCustomerOrders(email).filter(o => o.payment_status === 'paid').reduce((s, o) => s + (o.total_amount || 0), 0);

  const handleAssignAgent = (agentEmail) => {
    const agent = salesAgents.find(a => a.email === agentEmail);
    updateMutation.mutate({ id: selected._id, data: { assigned_agent_email: agentEmail, assigned_agent_name: agent?.full_name || agentEmail } });
  };

  const handleVerify = () => updateMutation.mutate({ id: selected._id, data: { is_verified: !selected.is_verified } });

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Customers</h1>
        <div className="text-sm text-muted-foreground">{customers.filter(c => !c.is_verified).length} unverified</div>
      </div>
      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <Card key={i} className="h-20 animate-pulse bg-muted" />)}</div>
      ) : customers.length === 0 ? (
        <Card className="p-12 text-center"><Users className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No customers yet</p></Card>
      ) : (
        <div className="space-y-3">
          {customers.map(c => {
            const orderCount = getCustomerOrders(c.email).length;
            const totalSpent = getCustomerSpent(c.email);
            return (
              <Card key={c._id} className="p-5">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0"><span className="text-sm font-bold text-primary">{(c.full_name || c.email)?.[0]?.toUpperCase()}</span></div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{c.full_name || 'No Name'}</p>
                        {c.customer_type && <Badge variant="secondary" className="text-[10px]">{customerTypeLabel[c.customer_type] || c.customer_type}</Badge>}
                        {c.is_verified ? <span className="flex items-center gap-1 text-xs text-emerald-600"><CheckCircle2 className="w-3 h-3" /> Verified</span> : <span className="flex items-center gap-1 text-xs text-amber-600"><Clock className="w-3 h-3" /> Unverified</span>}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                        <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {c.email}</span>
                        {c.assigned_agent_name && <span className="text-primary">Agent: {c.assigned_agent_name}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right"><p className="text-sm font-medium">{orderCount} orders</p><p className="text-xs text-muted-foreground">₱{totalSpent.toLocaleString()} spent</p></div>
                    <Button variant="outline" size="sm" onClick={() => setSelected(c)}><UserCog className="w-4 h-4 mr-1" /> Manage</Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Manage Customer</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center"><span className="font-bold text-primary">{(selected.full_name || selected.email)?.[0]?.toUpperCase()}</span></div>
                <div><p className="font-semibold">{selected.full_name}</p><p className="text-xs text-muted-foreground">{selected.email}</p></div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-muted/40 rounded-lg p-3"><p className="text-xs text-muted-foreground">Customer Type</p><p className="font-medium mt-0.5">{customerTypeLabel[selected.customer_type] || 'Not set'}</p></div>
                <div className="bg-muted/40 rounded-lg p-3"><p className="text-xs text-muted-foreground">Joined</p><p className="font-medium mt-0.5">{format(new Date(selected.createdAt), 'MMM d, yyyy')}</p></div>
              </div>
              <div>
                <Label>Assign Sales Agent</Label>
                {salesAgents.length === 0 ? <p className="text-xs text-muted-foreground mt-1">No sales agents available.</p> : (
                  <Select value={selected.assigned_agent_email || ''} onValueChange={handleAssignAgent}>
                    <SelectTrigger className="mt-1"><SelectValue placeholder="Select a sales agent" /></SelectTrigger>
                    <SelectContent>{salesAgents.map(a => <SelectItem key={a._id} value={a.email}>{a.full_name} ({a.email})</SelectItem>)}</SelectContent>
                  </Select>
                )}
              </div>
              <Button variant={selected.is_verified ? 'outline' : 'default'} className="w-full" onClick={handleVerify} disabled={updateMutation.isPending}>
                {selected.is_verified ? 'Revoke Verification' : 'Mark as Verified'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}