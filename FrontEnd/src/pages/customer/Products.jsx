import React, { useState } from 'react';
import api from '@/api';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, ShoppingCart, Package } from 'lucide-react';
import { useCart } from '@/lib/cartStore';
import { useToast } from '@/components/ui/use-toast';

const categoryLabels = {
  panel_boards: 'Panel Boards', switchgear: 'Switchgear',
  distribution_boards: 'Distribution Boards', control_panels: 'Control Panels', custom_fabrication: 'Custom Fabrication',
};

export default function Products() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const { addItem } = useCart();
  const { toast } = useToast();

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['products'],
    queryFn: () => api.get('/products').then(r => r.data),
  });

  const filtered = products.filter(p => {
    const matchSearch = p.name?.toLowerCase().includes(search.toLowerCase()) || p.description?.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === 'all' || p.category === category;
    return matchSearch && matchCategory;
  });

  const handleAdd = (product) => {
    addItem({ ...product, id: product._id }); // normalize _id to id for cartStore
    toast({ title: 'Added to cart', description: `${product.name} added to your cart` });
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div><h1 className="text-2xl font-bold">Products</h1><p className="text-muted-foreground text-sm mt-1">Browse our panel board catalog</p></div>
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search products..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {Object.entries(categoryLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">{[1,2,3].map(i => <Card key={i} className="h-72 animate-pulse bg-muted" />)}</div>
      ) : filtered.length === 0 ? (
        <Card className="p-12 text-center"><Package className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No products found</p></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(product => (
            <Card key={product._id} className="overflow-hidden group hover:shadow-lg transition-all">
              <div className="h-44 bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center relative">
                {product.image_url ? <img src={product.image_url} alt={product.name} className="h-full w-full object-cover" /> : <Package className="w-16 h-16 text-primary/20" />}
                <Badge className="absolute top-3 left-3 text-[10px]" variant="secondary">{categoryLabels[product.category]}</Badge>
              </div>
              <div className="p-4">
                <h3 className="font-semibold text-sm">{product.name}</h3>
                {product.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{product.description}</p>}
                <div className="flex items-center justify-between mt-4">
                  <p className="text-lg font-bold text-primary">₱{product.price?.toLocaleString()}</p>
                  <Button size="sm" onClick={() => handleAdd(product)}><ShoppingCart className="w-4 h-4 mr-1" /> Add</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}