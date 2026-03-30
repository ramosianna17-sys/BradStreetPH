import React, { useState } from 'react';
import api from '@/api';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ShoppingCart, Eye, Package } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const statusSteps = ['pending', 'confirmed', 'in_production', 'quality_check', 'ready_for_delivery', 'shipped', 'delivered'];

function OrderTimeline({ currentStatus }) {
  const currentIndex = statusSteps.indexOf(currentStatus);
  if (currentStatus === 'cancelled') return <p className="text-sm text-destructive font-medium">Order Cancelled</p>;
  return (
    <div className="flex items-center gap-1 mt-4">
      {statusSteps.map((step, i) => (
        <React.Fragment key={step}>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${i <= currentIndex ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>{i + 1}</div>
          {i < statusSteps.length - 1 && <div className={`h-0.5 flex-1 ${i < currentIndex ? 'bg-primary' : 'bg-muted'}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

export default function Orders() {
  const { user } = useAuth();
  const [selected, setSelected] = useState(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/orders/my').then(r => r.data),
    enabled: !!user,
  });

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Orders</h1>
          <p className="text-muted-foreground text-sm mt-1">Track and manage your orders</p>
        </div>
        <Link to="/products"><Button><ShoppingCart className="w-4 h-4 mr-2" /> New Order</Button></Link>
      </div>

      {isLoading ? (
        <div className="space-y-4">{[1,2,3].map(i => <Card key={i} className="h-24 animate-pulse bg-muted" />)}</div>
      ) : orders.length === 0 ? (
        <Card className="p-12 text-center"><Package className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No orders yet</p></Card>
      ) : (
        <div className="space-y-3">
          {orders.map(order => (
            <Card key={order._id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelected(order)}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm">{order.order_number}</p>
                    <StatusBadge status={order.status} />
                    <StatusBadge status={order.payment_status} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{format(new Date(order.createdAt), 'MMM d, yyyy')} · {order.items?.length || 0} items</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold">₱{order.total_amount?.toLocaleString()}</p>
                  <Button variant="ghost" size="sm" className="mt-1"><Eye className="w-3 h-3 mr-1" /> Details</Button>
                </div>
              </div>
              <OrderTimeline currentStatus={order.status} />
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Order {selected?.order_number}</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="flex gap-2"><StatusBadge status={selected.status} /><StatusBadge status={selected.payment_status} /></div>
              <OrderTimeline currentStatus={selected.status} />
              <div className="space-y-2 mt-4">
                <p className="text-sm font-medium">Items</p>
                {selected.items?.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm py-2 border-b last:border-0">
                    <span>{item.product_name} × {item.quantity}</span>
                    <span className="font-medium">₱{item.total?.toLocaleString()}</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold pt-2"><span>Total</span><span>₱{selected.total_amount?.toLocaleString()}</span></div>
              </div>
              {selected.delivery_address && <div><p className="text-sm font-medium">Delivery Address</p><p className="text-sm text-muted-foreground">{selected.delivery_address}</p></div>}
              {selected.payment_status === 'unpaid' && (
                <Link to={`/payments?order=${selected._id}`}><Button className="w-full">Make Payment</Button></Link>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}