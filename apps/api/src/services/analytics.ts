import { Delivery, Driver } from '../models/index.js';
export async function dashboard(workspaceId: any) {
  const [groups, trend, durations, available, totalDrivers] = await Promise.all([
    Delivery.aggregate([
      { $match: { workspaceId } },
      { $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$feeCents' } } },
    ]),
    Delivery.aggregate([
      { $match: { workspaceId, createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          deliveries: { $sum: 1 },
          completed: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] } },
          revenue: { $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, '$feeCents', 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Delivery.aggregate([
      { $match: { workspaceId, status: 'delivered' } },
      {
        $group: {
          _id: null,
          average: { $avg: { $divide: [{ $subtract: ['$completedAt', '$createdAt'] }, 60000] } },
          onTime: { $sum: { $cond: ['$onTime', 1, 0] } },
          count: { $sum: 1 },
        },
      },
    ]),
    Driver.countDocuments({ workspaceId, online: true, activeDelivery: null }),
    Driver.countDocuments({ workspaceId }),
  ]);
  const counts = Object.fromEntries(groups.map((g: any) => [g._id, g.count]));
  const delivered = durations[0];
  return {
    counts,
    total: groups.reduce((s: number, g: any) => s + g.count, 0),
    active: ['assigned', 'accepted', 'picked_up', 'in_transit'].reduce(
      (n, s) => n + (counts[s] || 0),
      0,
    ),
    pending: counts.requested || 0,
    completed: counts.delivered || 0,
    failed: counts.failed || 0,
    available,
    totalDrivers,
    averageMinutes: Math.round(delivered?.average || 0),
    onTimeRate: delivered ? Math.round((delivered.onTime / delivered.count) * 1000) / 10 : 0,
    revenueCents: groups.find((g: any) => g._id === 'delivered')?.revenue || 0,
    trend,
  };
}
