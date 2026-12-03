'use client';
import { api, patch } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bike, Package, Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { useSession } from './providers';
import { Button } from './ui/button';

import { DeliveryTable, ErrorState, Pagination, Skeleton } from './shared';
export function RoleHome({
  kind,
  onSelect,
  onCreate,
}: {
  kind: 'customer' | 'driver';
  onSelect: (id: string) => void;
  onCreate?: () => void;
}) {
  const { user } = useSession();
  const [tab, setTab] = useState('active');
  const [page, setPage] = useState(1);
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['role-deliveries', user?.id, tab, page],
    queryFn: () => api(`/deliveries?status=${tab === 'active' ? 'active' : 'all'}&page=${page}`),
  });
  const own = useQuery({
    queryKey: ['own-driver', user?.id],
    queryFn: () => api('/drivers?limit=1'),
    enabled: kind === 'driver',
  });
  const all = useQuery({
    queryKey: ['role-completed', user?.id],
    queryFn: () => api('/deliveries?status=delivered&limit=1'),
  });
  const driver = own.data?.items[0];
  const availability = useMutation({
    mutationFn: () => patch(`/drivers/${driver._id}/availability`, { online: !driver.online }),
    onSuccess: () => {
      void qc.invalidateQueries();
      toast.success('Availability updated');
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <>
      <div className={`role-banner ${kind}`}>
        <span className="role-banner-icon">
          {kind === 'customer' ? <Package size={31} /> : <Bike size={34} />}
        </span>
        <div>
          <span>
            {kind === 'customer' ? 'YOUR CITY. YOUR SCHEDULE.' : 'LET’S KEEP WESTHAVEN MOVING.'}
          </span>
          <h2>
            {kind === 'customer'
              ? `Hello, ${user?.name.split(' ')[0]}. Where to today?`
              : `Ready when you are, ${user?.name.split(' ')[0]}.`}
          </h2>
          <p>
            {kind === 'customer'
              ? 'Create a request, follow your delivery, and leave the last mile to us.'
              : `${all.data?.total || 0} completed deliveries · Your assigned work appears below.`}
          </p>
        </div>
        {kind === 'customer' ? (
          <Button onClick={onCreate}>
            <Plus size={17} />
            Send a package
          </Button>
        ) : (
          <Button
            disabled={!driver || availability.isPending || !!driver?.activeDelivery}
            variant="outline"
            onClick={() => availability.mutate()}
          >
            <span className={driver?.online ? 'live-dot' : 'offline-dot'} />
            {driver?.online ? 'Online · Go offline' : 'Offline · Go online'}
          </Button>
        )}
      </div>
      <div className="role-note">
        <ShieldCheck size={16} />
        {kind === 'driver'
          ? 'You only see deliveries assigned to your driver account. Use Administrator → delivery details → Continue as assigned driver to try another assignment.'
          : 'All addresses and recipients are fictional. View delivery details to follow live status and simulated GPS updates.'}
      </div>
      <section className="panel">
        <div className="tabs">
          <button
            className={tab === 'active' ? 'selected' : ''}
            onClick={() => {
              setTab('active');
              setPage(1);
            }}
          >
            Active {kind === 'customer' ? 'deliveries' : 'assignments'}
          </button>
          <button
            className={tab === 'history' ? 'selected' : ''}
            onClick={() => {
              setTab('history');
              setPage(1);
            }}
          >
            Delivery history
          </button>
        </div>
        {q.isPending ? (
          <Skeleton />
        ) : q.isError ? (
          <ErrorState message={q.error.message} retry={() => void q.refetch()} />
        ) : (
          <>
            <DeliveryTable deliveries={q.data.items} onSelect={onSelect} />
            <Pagination page={page} pages={q.data.pages} total={q.data.total} onPage={setPage} />
          </>
        )}
      </section>
    </>
  );
}
