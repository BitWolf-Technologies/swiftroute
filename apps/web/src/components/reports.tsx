'use client';
import { api } from '@/lib/api';
import { money } from '@swiftroute/contracts';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowDownToLine, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { RevenueChart, StatusChart, VolumeChart } from './charts';
import { Button } from './ui/button';

import { downloadReport } from '@/lib/report';
import { ErrorState, Kpi, Skeleton } from './shared';
export function Reports() {
  const q = useQuery({ queryKey: ['dashboard'], queryFn: () => api('/dashboard') });
  if (q.isPending) return <Skeleton />;
  if (q.isError) return <ErrorState message={q.error.message} retry={() => void q.refetch()} />;
  const d = q.data;
  return (
    <>
      <div className="kpi-grid">
        <Kpi
          title="Completed delivery fees"
          value={money(d.revenueCents)}
          icon={ArrowDownLeft}
          color="green"
          sub="Simulated fees · integer USD cents"
          link="/deliveries?status=delivered"
        />
        <Kpi
          title="Average completion"
          value={`${d.averageMinutes} min`}
          icon={Clock}
          color="blue"
          sub="From request to proof of delivery"
          link="/deliveries?status=delivered"
        />
        <Kpi
          title="On-time rate"
          value={`${d.onTimeRate}%`}
          icon={CheckCircle2}
          color="purple"
          sub="Completed within the service target"
          link="/deliveries?status=delivered"
        />
        <Kpi
          title="Failed deliveries"
          value={d.failed}
          icon={XCircle}
          color="orange"
          sub="Review and reassign from deliveries"
          link="/deliveries?status=failed"
        />
      </div>
      <div className="reports-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Delivery outcomes</h2>
              <p>All-time status distribution · {d.total} deliveries</p>
            </div>
          </div>
          <StatusChart counts={d.counts} />
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Delivered fees</h2>
              <p>Fees for completed deliveries, grouped by request date · last 30 days</p>
            </div>
          </div>
          <RevenueChart trend={d.trend} />
        </section>
      </div>
      <section className="panel">
        <div className="panel-heading">
          <div>
            <h2>Delivery volume</h2>
            <p>Last 30 days · source: workspace MongoDB aggregation</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => void downloadReport()}>
            <ArrowDownToLine size={15} />
            Download CSV
          </Button>
        </div>
        <VolumeChart trend={d.trend} />
      </section>
      <div className="info-strip">
        Historical records are seeded fictional data. New requests and completed deliveries update
        these reports automatically. No payments are collected.
      </div>
    </>
  );
}
