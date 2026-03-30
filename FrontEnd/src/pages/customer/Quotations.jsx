import React, { useState, useEffect } from 'react';
import api from '@/api';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FileText, Plus, Upload, X, AlertTriangle } from 'lucide-react';
import StatusBadge from '@/components/shared/StatusBadge';
import { format } from 'date-fns';
import { useToast } from '@/components/ui/use-toast';

// File upload helper — uses your multer endpoint
const uploadFile = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
  return res.data.file_url; // adjust to match your multer response
};

export default function Quotations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [loaUploading, setLoaUploading] = useState(false);
  const [form, setForm] = useState({ description: '', ocular_required: false, electrician_needed: false, contract_agreed: false });
  const [attachments, setAttachments] = useState([]);
  const [loaFile, setLoaFile] = useState(null);
  const [loaUrl, setLoaUrl] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('new') === 'true') {
      setShowForm(true);
      setForm(prev => ({ ...prev, ocular_required: params.get('ocular') === 'true', description: params.get('service') ? `Service requested: ${params.get('service')}\n\n` : '' }));
    }
  }, []);

  const { data: quotations = [], isLoading } = useQuery({
    queryKey: ['my-quotations'],
    queryFn: () => api.get('/quotations/my').then(r => r.data),
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/quotations', data).then(r => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-quotations'] });
      setShowForm(false);
      resetForm();
      toast({ title: 'Quotation requested', description: 'We will get back to you soon!' });
    },
  });

  const resetForm = () => {
    setForm({ description: '', ocular_required: false, electrician_needed: false, contract_agreed: false });
    setAttachments([]); setLoaFile(null); setLoaUrl('');
  };

  const handleAttachmentAdd = async (e) => {
    const files = Array.from(e.target.files);
    setUploading(true);
    for (const file of files) {
      const url = await uploadFile(file);
      setAttachments(prev => [...prev, { name: file.name, url }]);
    }
    setUploading(false);
  };

  const handleLoaUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoaFile(file); setLoaUploading(true);
    const url = await uploadFile(file);
    setLoaUrl(url); setLoaUploading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.electrician_needed && !loaUrl) { toast({ title: 'LOA Required', variant: 'destructive' }); return; }
    if (!form.contract_agreed) { toast({ title: 'Agreement Required', variant: 'destructive' }); return; }
    createMutation.mutate({
      quote_number: `QT-${Date.now().toString(36).toUpperCase()}`,
      customer_email: user?.email,
      customer_name: user?.full_name,
      description: form.description,
      status: 'requested',
      ocular_required: form.ocular_required,
      electrician_needed: form.electrician_needed,
      loa_url: loaUrl || undefined,
      attachment_urls: attachments.map(a => a.url),
      contract_agreed: true,
      contract_agreed_date: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Quotations</h1><p className="text-muted-foreground text-sm mt-1">Request and manage quotations</p></div>
        <Button onClick={() => setShowForm(true)}><Plus className="w-4 h-4 mr-2" /> Request Quote</Button>
      </div>

      <Dialog open={showForm} onOpenChange={(open) => { setShowForm(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Request a Quotation</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label>Describe what you need *</Label>
              <Textarea placeholder="Please describe the panel board specifications..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="mt-1 h-28" required />
            </div>
            <div className="space-y-3">
              <Label>Service Options</Label>
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <Checkbox id="ocular" checked={form.ocular_required} onCheckedChange={v => setForm({ ...form, ocular_required: v })} className="mt-0.5" />
                <div><Label htmlFor="ocular" className="cursor-pointer font-medium">Ocular Inspection Required</Label><p className="text-xs text-muted-foreground mt-0.5">A technician will visit the site. Charges apply.</p></div>
              </div>
              <div className="flex items-start gap-3 p-3 border rounded-lg">
                <Checkbox id="electrician" checked={form.electrician_needed} onCheckedChange={v => setForm({ ...form, electrician_needed: v })} className="mt-0.5" />
                <div><Label htmlFor="electrician" className="cursor-pointer font-medium">Electrician Needed</Label><p className="text-xs text-muted-foreground mt-0.5">LOA upload is mandatory.</p></div>
              </div>
              {form.electrician_needed && (
                <div className="ml-4 p-3 border border-amber-200 bg-amber-50 rounded-lg space-y-2">
                  <div className="flex items-center gap-2 text-amber-700 text-xs font-medium"><AlertTriangle className="w-4 h-4" /> Letter of Authority (LOA) is required</div>
                  <div className="border-2 border-dashed rounded-lg p-3 text-center cursor-pointer" onClick={() => document.getElementById('loa-upload').click()}>
                    <input id="loa-upload" type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={handleLoaUpload} />
                    {loaUploading ? <p className="text-xs text-muted-foreground">Uploading...</p> : loaFile ? <p className="text-xs text-primary font-medium">{loaFile.name} ✓</p> : <div><Upload className="w-4 h-4 mx-auto text-muted-foreground mb-1" /><p className="text-xs text-muted-foreground">Click to upload LOA</p></div>}
                  </div>
                </div>
              )}
            </div>
            <div>
              <Label>Attachments (optional)</Label>
              <div className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer mt-1" onClick={() => document.getElementById('attachments').click()}>
                <input id="attachments" type="file" className="hidden" multiple onChange={handleAttachmentAdd} />
                {uploading ? <p className="text-sm text-muted-foreground">Uploading...</p> : <div><Upload className="w-5 h-5 mx-auto text-muted-foreground mb-1" /><p className="text-sm text-muted-foreground">Click to attach files</p></div>}
              </div>
              {attachments.map((a, i) => (
                <div key={i} className="flex items-center justify-between text-xs bg-muted/50 rounded-lg px-3 py-1.5 mt-1">
                  <span className="text-primary truncate">{a.name}</span>
                  <button type="button" onClick={() => setAttachments(prev => prev.filter((_, idx) => idx !== i))}><X className="w-3.5 h-3.5" /></button>
                </div>
              ))}
            </div>
            <div className="flex items-start gap-3 p-3 border rounded-lg">
              <Checkbox id="contract" checked={form.contract_agreed} onCheckedChange={v => setForm({ ...form, contract_agreed: v })} className="mt-0.5" />
              <Label htmlFor="contract" className="cursor-pointer text-sm">I agree to the terms and conditions</Label>
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending || uploading || loaUploading}>
              {createMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <Card key={i} className="h-20 animate-pulse bg-muted" />)}</div>
      ) : quotations.length === 0 ? (
        <Card className="p-12 text-center"><FileText className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No quotations yet</p></Card>
      ) : (
        <div className="space-y-3">
          {quotations.map(q => (
            <Card key={q._id} className="p-5 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelected(q)}>
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-sm">{q.quote_number}</p>
                    <StatusBadge status={q.status} />
                    {q.ocular_required && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Ocular</span>}
                    {q.electrician_needed && <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">Electrician</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{q.description}</p>
                </div>
                <div className="text-right">
                  {q.total_amount && <p className="font-bold">₱{q.total_amount?.toLocaleString()}</p>}
                  <p className="text-xs text-muted-foreground">{format(new Date(q.createdAt), 'MMM d, yyyy')}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Quotation {selected?.quote_number}</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4">
              <StatusBadge status={selected.status} />
              <div><p className="text-sm font-medium">Description</p><p className="text-sm text-muted-foreground mt-1">{selected.description}</p></div>
              {selected.ocular_charge > 0 && <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm"><p className="font-medium text-blue-800">Ocular Charge</p><p className="text-blue-700">₱{selected.ocular_charge?.toLocaleString()}</p></div>}
              {selected.items?.length > 0 && (
                <div>
                  <p className="text-sm font-medium">Quoted Items</p>
                  {selected.items.map((item, i) => <div key={i} className="flex justify-between text-sm py-2 border-b last:border-0"><span>{item.description} × {item.quantity}</span><span className="font-medium">₱{item.total?.toLocaleString()}</span></div>)}
                  <div className="flex justify-between font-bold pt-2"><span>Total</span><span>₱{selected.total_amount?.toLocaleString()}</span></div>
                </div>
              )}
              {selected.admin_notes && <div><p className="text-sm font-medium">Admin Notes</p><p className="text-sm text-muted-foreground">{selected.admin_notes}</p></div>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}