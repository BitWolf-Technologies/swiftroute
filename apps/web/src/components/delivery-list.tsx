'use client';
import { api } from '@/lib/api';
import { statusLabel, statuses } from '@swiftroute/contracts';
import { useQuery } from '@tanstack/react-query';
import { Filter, Search } from 'lucide-react';
import { useEffect, useState } from 'react';

import { DeliveryTable, ErrorState, Pagination, Skeleton } from './shared';
export function DeliveryList({
  onSelect,
  search,
  onSearch,
}: {
  onSelect: (id: string) => void;
  search: string;
  onSearch: (v: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('newest');
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('status');
    if (s) setStatus(s);
  }, []);
  const q = useQuery({
    queryKey: ['deliveries', page, status, search, sort],
    queryFn: () =>
      api(
        `/deliveries?page=${page}&status=${status}&search=${encodeURIComponent(search)}&sort=${sort}`,
      ),
  });
  return (
    <section className="panel">
      <div className="tabs">
        {[
          ['all', 'All deliveries'],
          ['active', 'Active'],
          ['requested', 'Unassigned'],
          ['delivered', 'Completed'],
          ['failed', 'Failed'],
        ].map(([value, label]) => (
          <button
            key={value}
            onClick={() => {
              setStatus(value);
              setPage(1);
            }}
            className={status === value ? 'selected' : ''}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="table-toolbar">
        <label className="search-input">
          <Search size={16} />
          <input
            placeholder="Search ID, recipient or pickup…"
            aria-label="Search deliveries"
            value={search}
            onChange={(e) => {
              onSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <div>
          <Filter size={15} />
          <select
            aria-label="Delivery status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">All active</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {statusLabel(s)}
              </option>
            ))}
          </select>
          <select
            aria-label="Sort deliveries"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="fee">Highest fee</option>
          </select>
        </div>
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
  );
}
