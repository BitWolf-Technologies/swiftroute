'use client';
import { statusLabel } from '@swiftroute/contracts';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
const colors = [
  'var(--primary)',
  '#fdba74',
  '#22a878',
  '#f4b75e',
  '#d66c6c',
  '#b0b8c8',
  '#431407',
  '#b45309',
];
export function VolumeChart({ trend = [] }: { trend: any[] }) {
  return (
    <div className="volume-chart" role="img" aria-label="Delivery volume by date">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={trend} margin={{ top: 15, right: 10, left: -23, bottom: 0 }}>
          <defs>
            <linearGradient id="volumeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.17} />
              <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4" />
          <XAxis
            dataKey="_id"
            tickFormatter={(s) =>
              new Date(s + 'T12:00:00').toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
              })
            }
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 10 }}
            minTickGap={28}
          />
          <YAxis
            allowDecimals={false}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--muted)', fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 8,
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              color: 'var(--text)',
              fontSize: 12,
            }}
          />
          <Area
            isAnimationActive={false}
            type="monotone"
            dataKey="deliveries"
            name="Deliveries"
            stroke="var(--primary)"
            strokeWidth={2.5}
            fill="url(#volumeFill)"
          />
          <Area
            isAnimationActive={false}
            type="monotone"
            dataKey="completed"
            name="Completed"
            stroke="var(--brand-ink)"
            strokeWidth={1.5}
            fill="transparent"
            strokeDasharray="4 4"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function StatusChart({ counts }: { counts: Record<string, number> }) {
  const data = Object.entries(counts).map(([name, value]) => ({ name: statusLabel(name), value }));
  return (
    <div className="status-chart">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            isAnimationActive={false}
            data={data}
            dataKey="value"
            innerRadius={65}
            outerRadius={92}
            paddingAngle={3}
          >
            {data.map((d, i) => (
              <Cell key={d.name} fill={colors[i % colors.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
              borderRadius: 8,
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="chart-key">
        {data.map((d, i) => (
          <span key={d.name}>
            <i style={{ background: colors[i % colors.length] }} />
            {d.name}
            <b>{d.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}
export function RevenueChart({ trend }: { trend: any[] }) {
  return (
    <div className="volume-chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={trend}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="_id"
            tickFormatter={(s) => s.slice(5)}
            tick={{ fontSize: 10, fill: 'var(--muted)' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => `$${v / 100}`}
            tick={{ fontSize: 10, fill: 'var(--muted)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(v) => `$${Number(v) / 100}`}
            contentStyle={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          />
          <Bar
            isAnimationActive={false}
            name="Delivered fees"
            dataKey="revenue"
            fill="var(--primary)"
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
