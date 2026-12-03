'use client';
import { post } from '@/lib/api';
import { zodResolver } from '@hookform/resolvers/zod';
import { deliverySchema, money, quoteFee, type DeliveryInput } from '@swiftroute/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, MapPin, Package } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { Button } from './ui/button';
const zones = ['Northbank', 'Old Town', 'Westhaven', 'Riverside', 'Midtown', 'Eastwood'];
export function DeliveryForm({ onCreated }: { onCreated: (id: string) => void }) {
  const queryClient = useQueryClient();
  const form = useForm<DeliveryInput>({
    resolver: zodResolver(deliverySchema) as any,
    defaultValues: {
      pickup: {
        label: '18 Foundry Lane',
        contact: 'Paper & Pine Studio',
        zone: 'Westhaven',
        instructions: 'Collect from reception.',
      },
      destination: {
        label: '42 Harbour Road',
        contact: 'Jamie Taylor',
        zone: 'Riverside',
        instructions: 'Use the main entrance.',
      },
      package: { description: 'Architectural sample kit', size: 'small', weightKg: 2 },
      priority: 'standard',
      notes: '',
    },
  });
  const mutation = useMutation({
    mutationFn: (data: DeliveryInput) => post('/deliveries', data),
    onSuccess: (d) => {
      void queryClient.invalidateQueries();
      toast.success(`Delivery ${d.trackingNumber} created`);
      onCreated(d._id);
    },
    onError: (e) => toast.error(e.message),
  });
  const data = form.watch();
  return (
    <form className="delivery-form" onSubmit={form.handleSubmit((d) => mutation.mutate(d))}>
      <div className="info-strip">
        <MapPin size={16} /> Sample addresses are fictional. No personal information is needed.
      </div>
      <div className="form-grid">
        {(['pickup', 'destination'] as const).map((kind, index) => (
          <fieldset key={kind}>
            <legend>
              <span className={`step-dot ${index ? 'green' : ''}`}>{index + 1}</span>
              {index ? 'Delivery address' : 'Pickup address'}
            </legend>
            <label>
              Address
              <input {...form.register(`${kind}.label`)} />
            </label>
            <label>
              Contact / business
              <input {...form.register(`${kind}.contact`)} />
            </label>
            <label>
              District
              <select {...form.register(`${kind}.zone`)}>
                {zones.map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </label>
            <label>
              Instructions
              <input {...form.register(`${kind}.instructions`)} />
            </label>
          </fieldset>
        ))}
      </div>
      <fieldset>
        <legend>
          <Package size={17} /> Package details
        </legend>
        <label>
          What are you sending?
          <input {...form.register('package.description')} />
        </label>
        <div className="form-grid three">
          <label>
            Package size
            <select {...form.register('package.size')}>
              <option value="small">Small parcel</option>
              <option value="medium">Medium box</option>
              <option value="large">Large package</option>
            </select>
          </label>
          <label>
            Weight (kg)
            <input
              type="number"
              min="0.1"
              step="0.1"
              max="30"
              {...form.register('package.weightKg', { valueAsNumber: true })}
            />
          </label>
          <label>
            Service
            <select {...form.register('priority')}>
              <option value="standard">Standard · 45 min</option>
              <option value="express">Express · 25 min</option>
            </select>
          </label>
        </div>
        <label>
          Additional notes
          <textarea rows={2} {...form.register('notes')} />
        </label>
      </fieldset>
      {Object.keys(form.formState.errors).length > 0 && (
        <p role="alert" className="form-error">
          Check the address, contacts, package description and weight (up to 30 kg).
        </p>
      )}
      <div className="form-footer">
        <div>
          <span className="muted">Estimated delivery fee</span>
          <strong>{money(quoteFee(data.package.size, data.priority))}</strong>
          <small>Simulated fee · no payment required</small>
        </div>
        <Button disabled={mutation.isPending} type="submit">
          {mutation.isPending ? 'Creating request…' : 'Confirm delivery'}
          <ArrowRight size={16} />
        </Button>
      </div>
    </form>
  );
}
