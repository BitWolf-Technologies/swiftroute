'use client';
import { api, post } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useSession } from './providers';
import { Button } from './ui/button';

import { Empty, ErrorState, Skeleton } from './shared';
export function Notifications() {
  const { user } = useSession();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => api('/notifications'),
  });
  const read = useMutation({
    mutationFn: () => post('/notifications/read'),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Notifications marked as read');
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <h2>
            In-app updates <span className="count-chip">{q.data?.unread || 0} unread</span>
          </h2>
          <p>All notifications are simulated. No emails or push messages are sent.</p>
        </div>
        <Button
          size="sm"
          variant="outline"
          disabled={read.isPending || !q.data?.unread}
          onClick={() => read.mutate()}
        >
          <Check size={15} />
          Mark all as read
        </Button>
      </div>
      {q.isPending ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message={q.error.message} retry={() => void q.refetch()} />
      ) : q.data.items.length ? (
        <div className="notification-list">
          {q.data.items.map((item: any) => (
            <div className={item.readAt ? 'read' : ''} key={item._id}>
              <span className="icon-tile blue">
                <Bell size={18} />
              </span>
              <div>
                <b>{item.title}</b>
                <p>{item.body}</p>
                <small>{new Date(item.createdAt).toLocaleString()} · Simulated notification</small>
              </div>
              {!item.readAt && <i className="unread-dot" />}
            </div>
          ))}
        </div>
      ) : (
        <Empty title="You’re all caught up" body="Delivery updates will appear here." />
      )}
    </section>
  );
}
