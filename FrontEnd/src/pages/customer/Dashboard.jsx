import React from 'react';
import api from '@/api';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { ShoppingCart, FileText, CreditCard, Package, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import StatCard from '@/components/shared/StatCard';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';

export default function Dashboard() {
  const { user } = useAuth();

  const { data: orders = [] } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/orders/my').then(r => r.data),
    enabled: !!user,
  });

  const { data: quotations = [] } = useQuery({
    queryKey: ['my-quotations'],
    queryFn: () => api.get('/quotations/my').then(r => r.data),
    enabled: !!user,
  });

  const activeOrders = orders.filter(o => !['delivered', 'cancelled'].includes(o.status));
  const totalSpent = orders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + (o.total_amount || 0), 0);

  return (
    <div className="space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of your account activity</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Active Orders" value={activeOrders.length} icon={ShoppingCart} />
        <StatCard title="Total Orders" value={orders.length} icon={Package} />
        <StatCard title="Quotations" value={quotations.length} icon={FileText} />
        <StatCard title="Total Spent" value={`₱${totalSpent.toLocaleString()}`} icon={CreditCard} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/products">
          <Card className="p-5 hover:shadow-lg transition-all group cursor-pointer border-dashed border-2 hover:border-primary">
            <Package className="w-8 h-8 text-primary mb-3" />
            <h3 className="font-semibold">Browse Products</h3>
            <p className="text-sm text-muted-foreground mt-1">Explore our panel board catalog</p>
            <ArrowRight className="w-4 h-4 text-primary mt-3 group-hover:translate-x-1 transition-transform" />
          </Card>
        </Link>
        <Link to="/quotations?new=true">
          <Card className="p-5 hover:shadow-lg transition-all group cursor-pointer border-dashed border-2 hover:border-primary">
            <FileText className="w-8 h-8 text-primary mb-3" />
            <h3 className="font-semibold">Request Quotation</h3>
            <p className="text-sm text-muted-foreground mt-1">Get a custom quote for your project</p>
            <ArrowRight className="w-4 h-4 text-primary mt-3 group-hover:translate-x-1 transition-transform" />
          </Card>
        </Link>
        <Link to="/orders">
          <Card className="p-5 hover:shadow-lg transition-all group cursor-pointer border-dashed border-2 hover:border-primary">
            <ShoppingCart className="w-8 h-8 text-primary mb-3" />
            <h3 className="font-semibold">Track Orders</h3>
            <p className="text-sm text-muted-foreground mt-1">Monitor your order status</p>
            <ArrowRight className="w-4 h-4 text-primary mt-3 group-hover:translate-x-1 transition-transform" />
          </Card>
        </Link>
      </div>

      {orders.length > 0 && (
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recent Orders</h3>
            <Link to="/orders"><Button variant="ghost" size="sm">View All <ArrowRight className="w-4 h-4 ml-1" /></Button></Link>
          </div>
          <div className="space-y-3">
            {orders.slice(0, 5).map(order => (
              <div key={order._id} className="flex items-center justify-between py-3 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium">{order.order_number}</p>
                  <p className="text-xs text-muted-foreground">{format(new Date(order.createdAt), 'MMM d, yyyy')}</p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={order.status} />
                  <p className="text-sm font-semibold">₱{order.total_amount?.toLocaleString()}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}