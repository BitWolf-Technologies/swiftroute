'use client';
import { api, patch } from '@/lib/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from './ui/button';

import { Empty, ErrorState, Pagination, Skeleton } from './shared';
export function Directory({ type }: { type: 'drivers' | 'customers' }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: [type, page, search, filter],
    queryFn: () =>
      api(`/${type}?page=${page}&search=${encodeURIComponent(search)}&status=${filter}`),
  });
  const availability = useMutation({
    mutationFn: (driver: any) =>
      patch(`/drivers/${driver._id}/availability`, { online: !driver.online }),
    onSuccess: () => {
      void qc.invalidateQueries();
      toast.success('Driver availability updated');
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <section className="panel">
      <div className="table-toolbar">
        <label className="search-input">
          <Search size={16} />
          <input
            aria-label={`Search ${type}`}
            placeholder={`Search ${type}…`}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {type === 'drivers' && (
          <select
            aria-label="Filter drivers"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All drivers</option>
            <option value="available">Available now</option>
          </select>
        )}
        <span className="muted">
          {q.data?.total || 0} {type} in your workspace
        </span>
      </div>
      {q.isPending ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message={q.error.message} retry={() => void q.refetch()} />
      ) : q.data.items.length ? (
        <>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{type === 'drivers' ? 'Driver' : 'Customer'}</th>
                  <th>{type === 'drivers' ? 'Vehicle' : 'Company'}</th>
                  <th>{type === 'drivers' ? 'District' : 'Contact'}</th>
                  <th>{type === 'drivers' ? 'Availability' : 'Account'}</th>
                  {type === 'drivers' && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {q.data.items.map((item: any, i: number) => (
                  <tr key={item._id}>
                    <td>
                      <div className="person-cell">
                        <span className={`avatar tint-${i % 4}`}>
                          {item.initials ||
                            item.name
                              .split(' ')
                              .map((s: string) => s[0])
                              .join('')}
                        </span>
                        <div>
                          <b>{item.name}</b>
                          <small>{item.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      {type === 'drivers' ? (
                        <>
                          <b className="cell-name">{item.vehicle?.type}</b>
                          <small>{item.vehicle?.registration}</small>
                        </>
                      ) : (
                        item.company
                      )}
                    </td>
                    <td>{type === 'drivers' ? item.zone : item.phone}</td>
                    <td>
                      {type === 'drivers' ? (
                        <span
                          className={`badge ${item.online ? (item.activeDelivery ? 'status-assigned' : 'status-delivered') : 'status-cancelled'}`}
                        >
                          <i />
                          {item.online
                            ? item.activeDelivery
                              ? 'On delivery'
                              : 'Available'
                            : 'Offline'}
                        </span>
                      ) : (
                        <span className="badge status-delivered">
                          <i />
                          Demo account
                        </span>
                      )}
                    </td>
                    {type === 'drivers' && (
                      <td>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={availability.isPending || !!item.activeDelivery}
                          onClick={() => availability.mutate(item)}
                        >
                          {item.online ? 'Go offline' : 'Bring online'}
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={q.data.pages} total={q.data.total} onPage={setPage} />
        </>
      ) : (
        <Empty />
      )}
    </section>
  );
}
