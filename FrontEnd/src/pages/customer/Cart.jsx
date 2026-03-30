import React, { useState } from 'react';
import api from '@/api';
import { useAuth } from '@/lib/AuthContext';
import { useCart } from '@/lib/cartStore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Trash2, Minus, Plus, ShoppingCart, ArrowRight } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useNavigate } from 'react-router-dom';

export default function Cart() {
  const { user } = useAuth();
  const { cart, removeItem, updateQuantity, clearCart, totalAmount } = useCart();
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handlePlaceOrder = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}`;
    await api.post('/orders', {
      order_number: orderNumber,
      customer_email: user?.email,
      customer_name: user?.full_name,
      items: cart,
      total_amount: totalAmount,
      status: 'pending',
      payment_status: 'unpaid',
      delivery_address: address,
      notes,
    });
    clearCart();
    toast({ title: 'Order placed!', description: `Order ${orderNumber} has been submitted.` });
    navigate('/orders');
    setSubmitting(false);
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto text-center py-20">
        <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
        <h2 className="text-xl font-bold mb-2">Your cart is empty</h2>
        <p className="text-muted-foreground text-sm mb-6">Browse our products to add items to your cart</p>
        <Button onClick={() => navigate('/products')}>Browse Products</Button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Shopping Cart</h1>
      <Card className="divide-y">
        {cart.map(item => (
          <div key={item.product_id} className="flex items-center justify-between p-4">
            <div className="flex-1">
              <p className="font-medium text-sm">{item.product_name}</p>
              <p className="text-xs text-muted-foreground">₱{item.unit_price?.toLocaleString()} each</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.product_id, Math.max(1, item.quantity - 1))}><Minus className="w-3 h-3" /></Button>
                <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => updateQuantity(item.product_id, item.quantity + 1)}><Plus className="w-3 h-3" /></Button>
              </div>
              <p className="font-semibold text-sm w-24 text-right">₱{item.total?.toLocaleString()}</p>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => removeItem(item.product_id)}><Trash2 className="w-4 h-4" /></Button>
            </div>
          </div>
        ))}
      </Card>
      <Card className="p-5 space-y-4">
        <h3 className="font-semibold">Delivery Details</h3>
        <div><Label>Delivery Address</Label><Textarea placeholder="Enter your full delivery address" value={address} onChange={e => setAddress(e.target.value)} className="mt-1" /></div>
        <div><Label>Notes (optional)</Label><Input placeholder="Any special instructions..." value={notes} onChange={e => setNotes(e.target.value)} className="mt-1" /></div>
      </Card>
      <Card className="p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">Total Amount</p>
            <p className="text-2xl font-bold text-primary">₱{totalAmount.toLocaleString()}</p>
          </div>
          <Button size="lg" onClick={handlePlaceOrder} disabled={submitting}>
            {submitting ? 'Placing Order...' : 'Place Order'} <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </Card>
    </div>
  );
}