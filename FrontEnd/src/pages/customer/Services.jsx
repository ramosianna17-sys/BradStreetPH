import React from 'react';
import api from '@/api';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Wrench, ArrowRight, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const categoryLabels = { installation: 'Installation', maintenance: 'Maintenance', repair: 'Repair', consultation: 'Consultation', custom_design: 'Custom Design' };

export default function Services() {
  const navigate = useNavigate();

  const { data: services = [], isLoading } = useQuery({
    queryKey: ['services'],
    queryFn: () => api.get('/services').then(r => r.data),
  });

  const handleGetQuote = (service, withOcular = false) => {
    const params = new URLSearchParams({ new: 'true' });
    if (withOcular) params.set('ocular', 'true');
    if (service?.name) params.set('service', service.name);
    navigate(`/quotations?${params.toString()}`);
  };

  return (
    <div className="space-y-6 max-w-7xl">
      <div><h1 className="text-2xl font-bold">Services</h1><p className="text-muted-foreground text-sm mt-1">Professional panel board services</p></div>
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">{[1,2,3,4].map(i => <Card key={i} className="h-48 animate-pulse bg-muted" />)}</div>
      ) : services.length === 0 ? (
        <Card className="p-12 text-center"><Wrench className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" /><p className="text-muted-foreground">No services available yet</p></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {services.map(service => (
            <Card key={service._id} className="p-6 hover:shadow-lg transition-all">
              <div className="flex gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><Wrench className="w-6 h-6 text-primary" /></div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold">{service.name}</h3>
                    <Badge variant="secondary" className="text-[10px]">{categoryLabels[service.category]}</Badge>
                  </div>
                  {service.description && <p className="text-sm text-muted-foreground line-clamp-3">{service.description}</p>}
                  <div className="mt-4 space-y-2">
                    {service.base_price ? <p className="text-sm font-medium text-primary">Starting at ₱{service.base_price?.toLocaleString()}</p> : <p className="text-sm text-muted-foreground">Contact for pricing</p>}
                    <div className="flex gap-2 flex-wrap">
                      <Button variant="outline" size="sm" onClick={() => handleGetQuote(service)}>Get Quote <ArrowRight className="w-3 h-3 ml-1" /></Button>
                      <Button variant="secondary" size="sm" onClick={() => handleGetQuote(service, true)}><Eye className="w-3 h-3 mr-1" /> Request Ocular</Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}