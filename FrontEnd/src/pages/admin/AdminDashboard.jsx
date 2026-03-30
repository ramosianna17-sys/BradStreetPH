import React, { useMemo } from 'react';
import api from '@/api';
import { useQuery } from '@tanstack/react-query';
import { ShoppingCart, FileText, TrendingUp, Users, Package } from 'lucide-react';
import { Card } from '@/components/ui/card';
import StatCard from '@/components/shared/StatCard';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function AdminDashboard() {
  const { data: orders = [] } = useQuery({ queryKey: ['all-orders'], queryFn: () => api.get('/orders').then(r => r.data) });
  const { data: quotations = [] } = useQuery({ queryKey: ['all-quotations'], queryFn: () => api.get('/quotations').then(r => r.data) });
  const { data: payments = [] } = useQuery({ queryKey: ['all-payments'], queryFn: () => api.get('/payments').then(r => r.data) });
  const { data: users = [] } = useQuery({ queryKey: ['all-users'], queryFn: () => api.get('/users').then(r => r.data) });

  const revenue = payments.filter(p => p.status === 'verified').reduce((s, p) => s + (p.amount || 0), 0);
  const pendingOrders = orders.filter(o => o.status === 'pending').length;

  const monthlyData = useMemo(() => {
    const months = {};
    payments.filter(p => p.status === 'verified').forEach(p => {
      const month = format(new Date(p.createdAt), 'MMM');
      months[month] = (months[month] || 0) + (p.amount || 0);
    });
    return Object.entries(months).map(([month, amount]) => ({ month, amount }));
  }, [payments]);

  return (
    <div className="space-y-6 max-w-7xl">
      <div><h1 className="text-2xl font-bold">Admin Dashboard</h1><p className="text-muted-foreground text-sm mt-1">Business overview and analytics</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Revenue" value={`₱${revenue.toLocaleString()}`} icon={TrendingUp} />
        <StatCard title="Total Orders" value={orders.length} icon={ShoppingCart} />
        <StatCard title="Pending Orders" value={pendingOrders} icon={Package} />
        <StatCard title="Customers" value={users.filter(u => u.role !== 'admin').length} icon={Users} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="font-semibold mb-4">Revenue Overview</h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" fontSize={12} /><YAxis fontSize={12} />
                <Tooltip formatter={(v) => `₱${v.toLocaleString()}`} />
                <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : <div className="h-[250px] flex items-center justify-center text-muted-foreground text-sm">No data yet</div>}
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold mb-4">Recent Orders</h3>
          <div className="space-y-3">
            {orders.slice(0, 8).map(order => (
              <div key={order._id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div><p className="text-sm font-medium">{order.order_number}</p><p className="text-xs text-muted-foreground">{order.customer_name}</p></div>
                <div className="flex items-center gap-2"><StatusBadge status={order.status} /><span className="text-sm font-semibold">₱{order.total_amount?.toLocaleString()}</span></div>
              </div>
            ))}
            {orders.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No orders yet</p>}
          </div>
        </Card>
      </div>
      <Card className="p-5">
        <h3 className="font-semibold mb-4">Pending Quotations</h3>
        <div className="space-y-3">
          {quotations.filter(q => q.status === 'requested').slice(0, 5).map(q => (
            <div key={q._id} className="flex items-center justify-between py-2 border-b last:border-0">
              <div><p className="text-sm font-medium">{q.quote_number}</p><p className="text-xs text-muted-foreground line-clamp-1">{q.description}</p></div>
              <div className="text-right"><p className="text-xs text-muted-foreground">{q.customer_name}</p><StatusBadge status={q.status} /></div>
            </div>
          ))}
          {quotations.filter(q => q.status === 'requested').length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No pending quotations</p>}
        </div>
      </Card>
    </div>
  );
}