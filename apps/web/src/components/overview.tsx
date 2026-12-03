'use client';
import { api } from '@/lib/api';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  MoreHorizontal,
  Package,
  Radio,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { VolumeChart } from './charts';
import { CityMap } from './city-map';

import { DeliveryTable, Empty, ErrorState, Kpi, Skeleton } from './shared';
export function Overview({ onSelect }: { onSelect: (id: string) => void }) {
  const [period, setPeriod] = useState(7);
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api('/dashboard') });
  const recent = useQuery({
    queryKey: ['overview-deliveries'],
    queryFn: () => api('/deliveries?limit=5'),
  });
  const active = useQuery({
    queryKey: ['map-deliveries'],
    queryFn: () => api('/deliveries?status=active&limit=100'),
  });
  const drivers = useQuery({
    queryKey: ['overview-drivers'],
    queryFn: () => api('/drivers?status=available&limit=4'),
  });
  if (q.isPending) return <Skeleton />;
  if (q.isError) return <ErrorState message={q.error.message} retry={() => void q.refetch()} />;
  const d = q.data;
  const series = d.trend.filter(
    (p: any) => new Date(p._id).getTime() > Date.now() - period * 86400000,
  );
  return (
    <>
      <div className="overview-context">
        <span>
          <i className="live-dot" /> All operations · Live workspace data
        </span>
        <span className="period-label">
          <Clock size={13} />
          All-time totals
        </span>
      </div>
      <div className="kpi-grid">
        <Kpi
          title="Active deliveries"
          value={d.active}
          icon={Package}
          color="blue"
          sub={`${d.pending} awaiting assignment`}
          link="/deliveries?status=active"
        />
        <Kpi
          title="Completed deliveries"
          value={d.completed}
          icon={CheckCircle2}
          color="green"
          sub={`${d.total} total delivery requests`}
          link="/deliveries?status=delivered"
        />
        <Kpi
          title="Available drivers"
          value={`${d.available}`}
          suffix={` / ${d.totalDrivers}`}
          icon={Truck}
          color="purple"
          sub="Online and ready to accept"
          link="/drivers"
        />
        <Kpi
          title="On-time delivery rate"
          value={`${d.onTimeRate}%`}
          icon={Clock}
          color="orange"
          sub={`${d.averageMinutes} min average delivery`}
          link="/reports"
        />
      </div>
      <div className="dashboard-top-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Delivery activity</h2>
              <p>Your delivery volume, day by day</p>
            </div>
            <select
              aria-label="Chart time range"
              value={period}
              onChange={(e) => setPeriod(Number(e.target.value))}
            >
              <option value={7}>Last 7 days</option>
              <option value={14}>Last 14 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>
          <div className="chart-summary">
            <strong>{series.reduce((n: number, p: any) => n + p.deliveries, 0)}</strong>
            <span>delivery requests in this period</span>
            <div className="legend">
              <span>
                <i />
                Requested
              </span>
              <span>
                <i className="green" />
                Completed
              </span>
            </div>
          </div>
          <VolumeChart trend={series} />
        </section>
        <section className="panel fleet-panel">
          <div className="panel-heading">
            <div>
              <h2>
                Live fleet overview <span className="live-tag">LIVE</span>
              </h2>
              <p>{d.active} deliveries moving through the city</p>
            </div>
            <Link href="/tracking" aria-label="Open live tracking">
              <ArrowUpRight size={19} />
            </Link>
          </div>
          <CityMap deliveries={active.data?.items || []} onSelect={(v) => onSelect(v._id)} />
          <div className="fleet-footer">
            <span>
              <i className="live-dot" />
              {d.available} drivers available
            </span>
            <Link href="/tracking">
              Open live map
              <ArrowRight size={13} />
            </Link>
          </div>
        </section>
      </div>
      <div className="dashboard-bottom-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>
                Recent deliveries <span className="count-chip">{d.total}</span>
              </h2>
              <p>A closer look at your latest requests</p>
            </div>
            <Link className="text-link" href="/deliveries">
              View all deliveries
              <ArrowRight size={14} />
            </Link>
          </div>
          <DeliveryTable deliveries={recent.data?.items || []} onSelect={onSelect} compact />
          <div className="table-footer">
            <span>
              <span className="live-dot" /> Updated as your team delivers
            </span>
            <span>Showing 5 of {d.total} deliveries</span>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Ready for the road</h2>
              <p>Available drivers in your network</p>
            </div>
            <Link href="/drivers" aria-label="View all drivers">
              <MoreHorizontal size={19} />
            </Link>
          </div>
          <div className="available-drivers">
            {drivers.data?.items.map((driver: any, i: number) => (
              <div key={driver._id} className="available-driver">
                <span className={`avatar tint-${i}`}>{driver.initials}</span>
                <div>
                  <b>{driver.name}</b>
                  <small>
                    {driver.vehicle?.type} <span>·</span> {driver.zone}
                  </small>
                </div>
                <span className="driver-status-dot" />
              </div>
            ))}
            {drivers.data?.items.length === 0 && (
              <Empty title="Fleet is on the move" body="No available drivers at the moment." />
            )}
          </div>
          <Link className="driver-panel-footer" href="/drivers">
            Manage driver network
            <ArrowRight size={14} />
          </Link>
        </section>
      </div>
      <div className="operations-strip">
        <span className="icon-tile blue">
          <ShieldCheck size={21} />
        </span>
        <div>
          <b>Every step, connected.</b>
          <span>
            Your customers, drivers and operations stay in sync. Explore the complete delivery
            journey.
          </span>
        </div>
        <Link href="/deliveries?status=failed" className="strip-badge">
          <Radio size={14} />
          {d.failed} failed deliveries · Review exceptions
        </Link>
      </div>
    </>
  );
}
