'use client';
import { money, statusLabel, type Delivery } from '@swiftroute/contracts';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Navigation,
  Package,
  XCircle,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from './delivery-detail';
import { Button } from './ui/button';

export function Skeleton() {
  return (
    <div className="loading-grid" aria-label="Loading data">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="skeleton" />
      ))}
      <div className="skeleton wide-skeleton" />
    </div>
  );
}

export function Empty({
  title = 'Nothing here yet',
  body = 'New activity will appear here.',
}: {
  title?: string;
  body?: string;
}) {
  return (
    <div className="empty-state">
      <Package size={30} />
      <h3>{title}</h3>
      <p>{body}</p>
    </div>
  );
}

export function ErrorState({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="error-state" role="alert">
      <XCircle size={22} />
      <b>We couldn’t load this view</b>
      <p>{message}</p>
      <Button variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

export function Brand() {
  return (
    <div className="brand">
      <span className="brand-mark">
        <Navigation size={22} fill="currentColor" />
      </span>
      <b>
        swift<span>route</span>
        <em>®</em>
      </b>
    </div>
  );
}

export function Kpi({
  title,
  value,
  suffix,
  icon: Icon,
  color,
  sub,
  link,
}: {
  title: string;
  value: string | number;
  suffix?: string;
  icon: any;
  color: string;
  sub: string;
  link: string;
}) {
  return (
    <Link href={link} className="kpi panel">
      <div>
        <span>{title}</span>
        <span className={`icon-tile ${color}`}>
          <Icon size={18} />
        </span>
      </div>
      <strong>
        {value}
        <small>{suffix}</small>
      </strong>
      <p>
        {sub}
        <ArrowUpRight size={13} />
      </p>
    </Link>
  );
}

export function DeliveryTable({
  deliveries,
  onSelect,
  compact = false,
}: {
  deliveries: Delivery[];
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  if (!deliveries.length)
    return (
      <Empty title="No deliveries found" body="Try another search or create a new delivery." />
    );
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Delivery ID</th>
            <th>Customer / route</th>
            {!compact && <th>Driver</th>}
            <th>Status</th>
            <th>{compact ? 'Service' : 'Fee'}</th>
            <th>
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {deliveries.map((d) => (
            <tr key={d._id}>
              <td>
                <button className="tracking-link" onClick={() => onSelect(d._id)}>
                  {d.trackingNumber}
                </button>
                <small>
                  {new Date(d.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}{' '}
                  ·{' '}
                  {new Date(d.createdAt).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </small>
              </td>
              <td>
                <b className="cell-name">{d.customer?.company || d.destination.contact}</b>
                <small>
                  {d.pickup.zone}
                  <ArrowRight size={10} />
                  {d.destination.zone}
                </small>
              </td>
              {!compact && (
                <td>
                  {d.driver ? (
                    <span className="driver-cell">
                      <span className="avatar tiny">{d.driver.initials}</span>
                      {d.driver.name}
                    </span>
                  ) : (
                    <span className="muted">Unassigned</span>
                  )}
                </td>
              )}
              <td>
                <Badge status={d.status} />
              </td>
              <td>
                {compact ? (
                  <span className={`service-label ${d.priority === 'express' ? 'express' : ''}`}>
                    {d.priority === 'express' && <Zap size={11} />} {statusLabel(d.priority)}
                  </span>
                ) : (
                  <span>{money(d.feeCents)}</span>
                )}
              </td>
              <td>
                <button
                  aria-label={`Open ${d.trackingNumber}`}
                  className="row-open"
                  onClick={() => onSelect(d._id)}
                >
                  <ChevronRight size={17} />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({
  page,
  pages,
  total,
  onPage,
}: {
  page: number;
  pages: number;
  total: number;
  onPage: (p: number) => void;
}) {
  return (
    <div className="pagination">
      <span>
        {total} records · Page {page} of {Math.max(1, pages)}
      </span>
      <div>
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={15} />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
        >
          Next
          <ChevronRight size={15} />
        </Button>
      </div>
    </div>
  );
}
