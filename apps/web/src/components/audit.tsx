'use client';
import { api } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import { Search, ShieldCheck } from 'lucide-react';
import { useState } from 'react';

import { ErrorState, Pagination, Skeleton } from './shared';
export function Audit() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useQuery({
    queryKey: ['audit', page, search],
    queryFn: () => api(`/audit?page=${page}&search=${encodeURIComponent(search)}`),
  });
  return (
    <section className="panel">
      <div className="table-toolbar">
        <label className="search-input">
          <Search size={16} />
          <input
            aria-label="Search audit history"
            placeholder="Search activity, actor or delivery…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </label>
        <span className="muted">Immutable events · retained until workspace reset or expiry</span>
      </div>
      {q.isPending ? (
        <Skeleton />
      ) : q.isError ? (
        <ErrorState message={q.error.message} retry={() => void q.refetch()} />
      ) : (
        <>
          <div className="audit-list">
            {q.data.items.map((entry: any) => (
              <div key={entry._id}>
                <span className="icon-tile blue">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <b>{entry.action}</b>
                  <p>{entry.detail}</p>
                  <small>
                    {entry.actorName} · {new Date(entry.createdAt).toLocaleString()}
                  </small>
                </div>
              </div>
            ))}
          </div>
          <Pagination page={page} pages={q.data.pages} total={q.data.total} onPage={setPage} />
        </>
      )}
    </section>
  );
}
