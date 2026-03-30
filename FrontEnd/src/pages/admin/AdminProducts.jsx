import React, { useState } from 'react';
import api from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

const categories = ['panel_boards','switchgear','distribution_boards','control_panels','custom_fabrication'];
const catLabels = { panel_boards: 'Panel Boards', switchgear: 'Switchgear', distribution_boards: 'Distribution Boards', control_panels: 'Control Panels', custom_fabrication: 'Custom Fabrication' };
const emptyForm = { name: '', description: '', category: 'panel_boards', price: '', specifications: '', is_active: true, image_url: '' };

export default function AdminProducts() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const { toast } = useToast();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => api.get('/products/all').then(r => r.data), // /products/all returns all incl. inactive
  });

  const createMutation = useMutation({ mutationFn: (data) => api.post('/products', data).then(r => r.data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-products'] }); closeForm(); toast({ title: 'Product created' }); } });
  const updateMutation = useMutation({ mutationFn: ({ id, data }) => api.put(`/products/${id}`, data).then(r => r.data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-products'] }); closeForm(); toast({ title: 'Product updated' }); } });
  const deleteMutation = useMutation({ mutationFn: (id) => api.delete(`/products/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-products'] }); toast({ title: 'Product deleted' }); } });

  const closeForm = () => { setShowForm(false); setEditing(null); setForm(emptyForm); };
  const openEdit = (p) => { setEditing(p); setForm({ name: p.name, description: p.description || '', category: p.category, price: p.price, specifications: p.specifications || '', is_active: p.is_active !== false, image_url: p.image_url || '' }); setShowForm(true); };
  const handleSubmit = (e) => { e.preventDefault(); const data = { ...form, price: Number(form.price) }; if (editing) updateMutation.mutate({ id: editing._id, data }); else createMutation.mutate(data); };

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Manage Products</h1><Button onClick={() => { setForm(emptyForm); setEditing(null); setShowForm(true); }}><Plus className="w-4 h-4 mr-2" /> Add Product</Button></div>
      <Dialog open={showForm} onOpenChange={closeForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Product' : 'Add Product'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div><Label>Name</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="mt-1" required /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Category</Label><Select value={form.category} onValueChange={v => setForm({...form, category: v})}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{catLabels[c]}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Price (₱)</Label><Input type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} className="mt-1" required /></div>
            </div>
            <div><Label>Specifications</Label><Textarea value={form.specifications} onChange={e => setForm({...form, specifications: e.target.value})} className="mt-1" /></div>
            <div><Label>Image URL</Label><Input value={form.image_url} onChange={e => setForm({...form, image_url: e.target.value})} className="mt-1" /></div>
            <div className="flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={v => setForm({...form, is_active: v})} /><Label>Active</Label></div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending || updateMutation.isPending}>{editing ? 'Update' : 'Create'} Product</Button>
          </form>
        </DialogContent>
      </Dialog>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {products.map(p => (
          <Card key={p._id} className="p-4">
            <div className="flex items-start justify-between mb-2"><div><h3 className="font-semibold text-sm">{p.name}</h3><Badge variant="secondary" className="text-[10px] mt-1">{catLabels[p.category]}</Badge></div>{!p.is_active && <Badge variant="outline" className="text-[10px] text-destructive">Inactive</Badge>}</div>
            <p className="text-lg font-bold text-primary mt-2">₱{p.price?.toLocaleString()}</p>
            <div className="flex gap-2 mt-3">
              <Button variant="outline" size="sm" onClick={() => openEdit(p)}><Pencil className="w-3 h-3 mr-1" /> Edit</Button>
              <Button variant="outline" size="sm" className="text-destructive" onClick={() => deleteMutation.mutate(p._id)}><Trash2 className="w-3 h-3 mr-1" /> Delete</Button>
            </div>
          </Card>
        ))}
        {!isLoading && products.length === 0 && <Card className="col-span-full p-12 text-center"><Package className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No products yet</p></Card>}
      </div>
    </div>
  );
}