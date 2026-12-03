'use client';
import { api, post } from '@/lib/api';
import { money, statusLabel, type Delivery, type Status } from '@swiftroute/contracts';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Package,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CityMap } from './city-map';
import { useSession } from './providers';
import { Button } from './ui/button';
export function Badge({ status }: { status: string }) {
  return (
    <span className={`badge status-${status}`}>
      <i />
      {statusLabel(status)}
    </span>
  );
}
export function DeliveryDetail({ id }: { id: string }) {
  const { user, switchRole } = useSession();
  const qc = useQueryClient();
  const [driverId, setDriverId] = useState('');
  const [recipient, setRecipient] = useState('Jamie Taylor');
  const [code, setCode] = useState('');
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState<Status | null>(null);
  const q = useQuery<Delivery>({
    queryKey: ['delivery', id, user?.id],
    queryFn: () => api(`/deliveries/${id}`),
    refetchInterval: 10000,
  });
  const drivers = useQuery({
    queryKey: ['available-drivers'],
    queryFn: () => api('/drivers?status=available&limit=100'),
    enabled: user?.role === 'admin',
  });
  const mutation = useMutation({
    mutationFn: ({ path, body }: { path: string; body: any }) =>
      post(`/deliveries/${id}/${path}`, body),
    onSuccess: () => {
      void qc.invalidateQueries();
      setConfirm(null);
      toast.success('Delivery updated');
    },
    onError: (e) => toast.error(e.message),
  });
  if (q.isPending) return <div className="skeleton detail-skeleton" />;
  if (q.isError)
    return (
      <div className="error-state" role="alert">
        {q.error.message}
        <Button onClick={() => q.refetch()}>Retry</Button>
      </div>
    );
  const d = q.data;
  const transition = (status: Status) =>
    mutation.mutate({
      path: 'transition',
      body: {
        status,
        reason: reason || undefined,
        ...(status === 'delivered' ? { proof: { recipient, code } } : {}),
      },
    });
  return (
    <div className="delivery-detail">
      <div className="detail-top">
        <strong>{d.trackingNumber}</strong>
        <Badge status={d.status} />
        <span className="muted">
          {d.priority === 'express' ? 'Express service' : 'Standard service'} · {money(d.feeCents)}
        </span>
      </div>
      <CityMap deliveries={[d]} selected={d} />
      <div className="route-addresses">
        <div>
          <span className="route-dot" />
          <small>Pickup</small>
          <b>{d.pickup.label}</b>
          <p>
            {d.pickup.contact} · {d.pickup.zone}
          </p>
          <small>{d.pickup.instructions}</small>
        </div>
        <div>
          <MapPin size={15} className="green-text" />
          <small>Destination</small>
          <b>{d.destination.label}</b>
          <p>
            {d.destination.contact} · {d.destination.zone}
          </p>
          <small>{d.destination.instructions}</small>
        </div>
      </div>
      <div className="detail-meta">
        <span>
          <Package size={17} />
          <b>{d.package.description}</b>
          <small>
            {d.package.size} · {d.package.weightKg} kg
          </small>
        </span>
        <span>
          <UserRound size={17} />
          <b>{d.driver?.name || 'Awaiting assignment'}</b>
          <small>{d.driver?.vehicle?.type || 'No driver assigned'}</small>
        </span>
        <span>
          <Clock size={17} />
          <b>{d.etaMinutes} min</b>
          <small>Service target from request</small>
        </span>
      </div>
      {user?.role === 'admin' && ['requested', 'failed', 'assigned'].includes(d.status) && (
        <div className="action-box">
          <h3>{d.status === 'assigned' ? 'Reassign delivery' : 'Assign an available driver'}</h3>
          <div className="inline-form">
            <select
              aria-label="Available driver"
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
            >
              <option value="">Select a driver</option>
              {drivers.data?.items.map((driver: any) => (
                <option key={driver._id} value={driver._id}>
                  {driver.name} · {driver.vehicle?.type}
                </option>
              ))}
            </select>
            <Button
              disabled={!driverId || mutation.isPending}
              onClick={() => mutation.mutate({ path: 'assign', body: { driverId } })}
            >
              Assign driver
              <ArrowRight size={15} />
            </Button>
          </div>
          {drivers.data?.items.length === 0 && (
            <p className="muted">
              No drivers are available. Free an active driver or bring an offline driver online.
            </p>
          )}
        </div>
      )}
      {user?.role === 'admin' &&
        d.driver &&
        ['assigned', 'accepted', 'picked_up', 'in_transit'].includes(d.status) && (
          <Button
            variant="outline"
            className="full-width"
            onClick={async () => {
              await switchRole('driver', d.driver._id);
              toast.success(`Switched to ${d.driver.name}. Open Driver workspace.`);
            }}
          >
            Continue as assigned driver
            <ArrowRight size={15} />
          </Button>
        )}
      {user?.role === 'driver' && (
        <div className="action-box">
          <h3>Delivery actions</h3>
          <p className="muted">Follow the sequence below. Navigation and proof are simulated.</p>
          <div className="action-buttons">
            {d.status === 'assigned' && (
              <>
                <Button disabled={mutation.isPending} onClick={() => transition('accepted')}>
                  Accept assignment
                </Button>
                <Button variant="outline" onClick={() => setConfirm('requested')}>
                  Reject assignment
                </Button>
              </>
            )}
            {d.status === 'accepted' && (
              <Button disabled={mutation.isPending} onClick={() => transition('picked_up')}>
                Confirm pickup
              </Button>
            )}
            {d.status === 'picked_up' && (
              <Button disabled={mutation.isPending} onClick={() => transition('in_transit')}>
                Start delivery
              </Button>
            )}
            {d.status === 'in_transit' && (
              <>
                <Button
                  variant="outline"
                  disabled={mutation.isPending || d.location?.running}
                  onClick={() => mutation.mutate({ path: 'tracking', body: {} })}
                >
                  <Navigation size={15} />
                  {d.location?.running ? 'GPS simulation running' : 'Start simulated tracking'}
                </Button>
                <Button onClick={() => setConfirm('delivered')}>Complete delivery</Button>
              </>
            )}
            {['accepted', 'picked_up', 'in_transit'].includes(d.status) && (
              <Button variant="ghost" onClick={() => setConfirm('failed')}>
                Report delivery issue
              </Button>
            )}
            {!['delivered', 'cancelled', 'failed'].includes(d.status) && (
              <Button
                variant="ghost"
                onClick={() =>
                  toast.info(
                    `Simulated navigation: ${d.pickup.label} → ${d.destination.label}. Follow the blue route; no device location is collected.`,
                  )
                }
              >
                <MapPin size={15} />
                Navigation instructions
              </Button>
            )}
          </div>
        </div>
      )}
      {['admin', 'customer'].includes(user?.role || '') &&
        ['requested', 'assigned'].includes(d.status) && (
          <Button variant="ghost" onClick={() => setConfirm('cancelled')}>
            Cancel delivery
          </Button>
        )}
      {confirm && (
        <div className="action-box">
          <h3>
            {confirm === 'delivered'
              ? 'Simulated proof of delivery'
              : statusLabel(confirm) + ' · confirmation'}
          </h3>
          {confirm === 'delivered' ? (
            <>
              <p className="muted">
                Use the fictional recipient and demo confirmation code <b>4826</b>.
              </p>
              <div className="form-grid">
                <label>
                  Recipient name
                  <input value={recipient} onChange={(e) => setRecipient(e.target.value)} />
                </label>
                <label>
                  Confirmation code
                  <input value={code} maxLength={4} onChange={(e) => setCode(e.target.value)} />
                </label>
              </div>
            </>
          ) : (
            <label>
              Reason (required)
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tell us what happened"
              />
            </label>
          )}
          <div className="action-buttons">
            <Button disabled={mutation.isPending} onClick={() => transition(confirm)}>
              Confirm {confirm === 'delivered' ? 'delivery' : 'action'}
            </Button>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Go back
            </Button>
          </div>
        </div>
      )}
      {d.proof && (
        <div className="success-box">
          <ShieldCheck size={22} />
          <div>
            <b>Delivery confirmed</b>
            <p>Received by {d.proof.recipient} · Simulated confirmation proof</p>
          </div>
        </div>
      )}
      <h3 className="timeline-title">Delivery timeline</h3>
      <ol className="timeline">
        {d.history?.map((h: any) => (
          <li key={h._id}>
            <CheckCircle2 size={17} />
            <div>
              <b>{statusLabel(h.status)}</b>
              <p>{h.note}</p>
              <small>{new Date(h.createdAt).toLocaleString()}</small>
            </div>
          </li>
        ))}
      </ol>
      {d.notes && <p className="muted detail-notes">{d.notes}</p>}
    </div>
  );
}
