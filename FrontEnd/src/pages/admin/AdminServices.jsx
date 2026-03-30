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
import { Plus, Pencil, Trash2, Wrench } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';

const categories = ['installation','maintenance','repair','consultation','custom_design'];
const catLabels = { installation: 'Installation', maintenance: 'Maintenance', repair: 'Repair', consultation: 'Consultation', custom_design: 'Custom Design' };
const emptyForm = { name: '', description: '', category: 'installation', base_price: '', is_active: true };

export default function AdminServices() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const { toast } = useToast();

  const { data: services = [], isLoading } = useQuery({
    queryKey: ['admin-services'],
    queryFn: () => api.get('/services/all').then(r => r.data),
  });

  const createMutation = useMutation({ mutationFn: (data) => api.post('/services', data).then(r => r.data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-services'] }); closeForm(); toast({ title: 'Service created' }); } });
  const updateMutation = useMutation({ mutationFn: ({ id, data }) => api.put(`/services/${id}`, data).then(r => r.data), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-services'] }); closeForm(); toast({ title: 'Service updated' }); } });
  const deleteMutation = useMutation({ mutationFn: (id) => api.delete(`/services/${id}`), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin-services'] }); toast({ title: 'Service deleted' }); } });

  const closeForm = () => { setShowForm(false); setEditing(null); setForm(emptyForm); };
  const openEdit = (s) => { setEditing(s); setForm({ name: s.name, description: s.description || '', category: s.category, base_price: s.base_price || '', is_active: s.is_active !== false }); setShowForm(true); };
  const handleSubmit = (e) => { e.preventDefault(); const data = { ...form, base_price: form.base_price ? Number(form.base_price) : undefined }; if (editing) updateMutation.mutate({ id: editing._id, data }); else createMutation.mutate(data); };

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Manage Services</h1><Button onClick={() => { setForm(emptyForm); setEditing(null); setShowForm(true); }}><Plus className="w-4 h-4 mr-2" /> Add Service</Button></div>
      <Dialog open={showForm} onOpenChange={closeForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? 'Edit Service' : 'Add Service'}</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div><Label>Name</Label><Input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="mt-1" required /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="mt-1" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Category</Label><Select value={form.category} onValueChange={v => setForm({...form, category: v})}><SelectTrigger className="mt-1"><SelectValue /></SelectTrigger><SelectContent>{categories.map(c => <SelectItem key={c} value={c}>{catLabels[c]}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Base Price (₱)</Label><Input type="number" value={form.base_price} onChange={e => setForm({...form, base_price: e.target.value})} className="mt-1" /></div>
            </div>
            <div className="flex items-center gap-2"><Switch checked={form.is_active} onCheckedChange={v => setForm({...form, is_active: v})} /><Label>Active</Label></div>
            <Button type="submit" className="w-full">{editing ? 'Update' : 'Create'} Service</Button>
          </form>
        </DialogContent>
      </Dialog>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map(s => (
          <Card key={s._id} className="p-4">
            <div className="flex items-start justify-between"><div><h3 className="font-semibold text-sm">{s.name}</h3><Badge variant="secondary" className="text-[10px] mt-1">{catLabels[s.category]}</Badge>{s.description && <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{s.description}</p>}</div>{!s.is_active && <Badge variant="outline" className="text-[10px] text-destructive">Inactive</Badge>}</div>
            {s.base_price && <p className="text-sm font-medium text-primary mt-2">From ₱{s.base_price?.toLocaleString()}</p>}
            <div className="flex gap-2 mt-3">
              <Button variant="outline" size="sm" onClick={() => openEdit(s)}><Pencil className="w-3 h-3 mr-1" /> Edit</Button>
              <Button variant="outline" size="sm" className="text-destructive" onClick={() => deleteMutation.mutate(s._id)}><Trash2 className="w-3 h-3 mr-1" /> Delete</Button>
            </div>
          </Card>
        ))}
        {!isLoading && services.length === 0 && <Card className="col-span-full p-12 text-center"><Wrench className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No services yet</p></Card>}
      </div>
    </div>
  );
}