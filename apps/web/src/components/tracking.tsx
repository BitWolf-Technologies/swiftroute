'use client';
import { api } from '@/lib/api';
import { type Delivery } from '@swiftroute/contracts';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, MapPin, Navigation, Truck } from 'lucide-react';
import { useState } from 'react';
import { CityMap } from './city-map';
import { Badge } from './delivery-detail';
import { Button } from './ui/button';

import { Empty, ErrorState, Skeleton } from './shared';
export function Tracking({ onSelect }: { onSelect: (id: string) => void }) {
  const [selected, setSelected] = useState<Delivery | null>(null);
  const q = useQuery({
    queryKey: ['tracking-deliveries'],
    queryFn: () => api('/deliveries?status=active&limit=100'),
    refetchInterval: 10000,
  });
  const current = q.data?.items.find((d: Delivery) => d._id === selected?._id) || selected;
  return (
    <div className="tracking-layout">
      <section className="panel tracking-list">
        <div className="panel-heading">
          <div>
            <h2>Active deliveries</h2>
            <p>Select a delivery to follow its route</p>
          </div>
          <span className="count-chip">{q.data?.total || 0}</span>
        </div>
        {q.isPending ? (
          <Skeleton />
        ) : q.isError ? (
          <ErrorState message={q.error.message} retry={() => void q.refetch()} />
        ) : q.data.items.length ? (
          q.data.items.map((d: Delivery) => (
            <button
              className={`tracking-card ${selected?._id === d._id ? 'selected' : ''}`}
              key={d._id}
              onClick={() => setSelected(d)}
            >
              <span>
                <b>{d.trackingNumber}</b>
                <Badge status={d.status} />
              </span>
              <p>
                {d.pickup.zone}
                <ArrowRight size={13} />
                {d.destination.zone}
              </p>
              <small>
                <Truck size={13} />
                {d.driver?.name || 'Awaiting driver'}
              </small>
            </button>
          ))
        ) : (
          <Empty title="No active deliveries" body="Create a new delivery to begin." />
        )}
      </section>
      <section className="panel tracking-map">
        <CityMap large deliveries={q.data?.items || []} selected={current} onSelect={setSelected} />
        {current ? (
          <div className="tracking-selected">
            <span className="icon-tile blue">
              <Navigation size={21} />
            </span>
            <div>
              <b>
                {current.trackingNumber} · {current.driver?.name || 'Unassigned'}
              </b>
              <p>
                {current.location?.running
                  ? 'Driver movement simulation is active'
                  : 'GPS simulation is paused'}{' '}
                · {current.etaMinutes} min service target
              </p>
            </div>
            <Button size="sm" onClick={() => onSelect(current._id)}>
              View details
              <ArrowRight size={14} />
            </Button>
          </div>
        ) : (
          <div className="tracking-selected">
            <MapPin size={20} />
            <p>Fictional Westhaven · No real device location is collected.</p>
          </div>
        )}
      </section>
    </div>
  );
}
