import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:fl_chart/fl_chart.dart';

import '../core/providers.dart';
import '../core/api.dart';
import '../core/domain.dart';
import '../widgets/common.dart';

class DeliveryCard extends StatelessWidget {
  const DeliveryCard(this.delivery, {super.key});
  final Map<String, dynamic> delivery;
  @override
  Widget build(BuildContext context) => Card(
    margin: const EdgeInsets.only(bottom: 12),
    child: InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () => context.push('/delivery/${delivery['_id']}'),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(
                  delivery['trackingNumber'] as String,
                  style: const TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 12,
                  ),
                ),
                const Spacer(),
                StatusBadge(delivery['status'] as String),
              ],
            ),
            const SizedBox(height: 17),
            Row(
              children: [
                const Icon(
                  Icons.circle_outlined,
                  size: 12,
                  color: Color(0xffea580c),
                ),
                const SizedBox(width: 9),
                Expanded(
                  child: Text(
                    delivery['pickup']['label'] as String,
                    style: const TextStyle(fontSize: 13),
                  ),
                ),
              ],
            ),
            const Padding(
              padding: EdgeInsets.only(left: 4),
              child: Text('⋮', style: TextStyle(color: Color(0xffa5b3c6))),
            ),
            Row(
              children: [
                const Icon(
                  Icons.location_on_outlined,
                  size: 15,
                  color: Color(0xff16a36c),
                ),
                const SizedBox(width: 7),
                Expanded(
                  child: Text(
                    delivery['destination']['label'] as String,
                    style: const TextStyle(fontSize: 13),
                  ),
                ),
              ],
            ),
            const Divider(height: 30),
            Row(
              children: [
                const Icon(
                  Icons.inventory_2_outlined,
                  size: 15,
                  color: Color(0xff806b60),
                ),
                const SizedBox(width: 7),
                Expanded(
                  child: Text(
                    delivery['package']['description'] as String,
                    style: const TextStyle(
                      fontSize: 11,
                      color: Color(0xff806b60),
                    ),
                  ),
                ),
                Text(
                  money(delivery['feeCents'] as num),
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
                const SizedBox(width: 10),
                const Icon(
                  Icons.chevron_right,
                  size: 18,
                  color: Color(0xff806b60),
                ),
              ],
            ),
          ],
        ),
      ),
    ),
  );
}

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(sessionProvider).valueOrNull!;
    final driver = user['role'] == 'driver';
    final data = ref.watch(deliveriesProvider('status=active&limit=100'));
    final completed = ref.watch(deliveriesProvider('status=delivered&limit=1'));
    final own = driver ? ref.watch(ownDriverProvider).valueOrNull : null;
    return RefreshIndicator(
      onRefresh: () async {
        ref.read(revisionProvider.notifier).state++;
      },
      child: ListView(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 30),
        children: [
          Text(
            'Hello, ${user['name'].toString().split(' ').first}.',
            style: const TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.w600,
              letterSpacing: -.8,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            driver
                ? 'Your next delivery starts here.'
                : 'Something to send? We’ll take it from here.',
            style: const TextStyle(color: Color(0xff806b60), fontSize: 12),
          ),
          const SizedBox(height: 23),
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: const Color(0xff431407),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  driver
                      ? 'LET’S KEEP THE CITY MOVING'
                      : 'YOUR CITY. YOUR SCHEDULE.',
                  style: const TextStyle(
                    color: Color(0xfffdba74),
                    fontSize: 9,
                    letterSpacing: 1.4,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  driver ? 'Ready for the road?' : 'Good things, delivered.',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                const SizedBox(height: 17),
                driver
                    ? FilledButton.tonalIcon(
                        onPressed: own == null || own['activeDelivery'] != null
                            ? null
                            : () async {
                                try {
                                  await ref.read(apiProvider).patch(
                                    '/drivers/${own['_id']}/availability',
                                    {'online': own['online'] != true},
                                  );
                                  ref.read(revisionProvider.notifier).state++;
                                } catch (e) {
                                  if (context.mounted) {
                                    showMessage(context, apiMessage(e));
                                  }
                                }
                              },
                        icon: Icon(
                          Icons.circle,
                          size: 10,
                          color: own?['online'] == true
                              ? Colors.green
                              : Colors.grey,
                        ),
                        label: Text(
                          own?['online'] == true
                              ? 'Online · Go offline'
                              : 'Offline · Go online',
                        ),
                      )
                    : FilledButton.icon(
                        onPressed: () => context.push('/create'),
                        icon: const Icon(Icons.add, size: 18),
                        label: const Text('Send a package'),
                      ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: _Metric(
                  'Active deliveries',
                  data.valueOrNull?['total']?.toString() ?? '—',
                  Icons.local_shipping_outlined,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _Metric(
                  'Completed',
                  completed.valueOrNull?['total']?.toString() ?? '—',
                  Icons.task_alt,
                ),
              ),
            ],
          ),
          const SizedBox(height: 25),
          const Text(
            'Active deliveries',
            style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 14),
          data.when(
            loading: () => const Center(
              child: Padding(
                padding: EdgeInsets.all(30),
                child: CircularProgressIndicator(),
              ),
            ),
            error: (e, s) =>
                ErrorPanel(e, () => ref.invalidate(deliveriesProvider)),
            data: (result) {
              final items = result['items'] as List;
              return items.isEmpty
                  ? EmptyPanel(
                      driver ? 'No assignments yet' : 'You’re all set',
                      driver
                          ? 'Ask an administrator to assign a delivery to this driver.'
                          : 'Create a delivery request to start the journey.',
                    )
                  : Column(
                      children: items
                          .map(
                            (d) => DeliveryCard(
                              Map<String, dynamic>.from(d as Map),
                            ),
                          )
                          .toList(),
                    );
            },
          ),
          const SizedBox(height: 16),
          const Text(
            'Demo Project — Developed by BIT-WOLF',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 9, color: Color(0xff806b60)),
          ),
        ],
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric(this.title, this.value, this.icon);
  final String title;
  final String value;
  final IconData icon;
  @override
  Widget build(BuildContext context) => Card(
    margin: EdgeInsets.zero,
    child: Padding(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 20, color: const Color(0xffea580c)),
          const SizedBox(height: 14),
          Text(
            value,
            style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 5),
          Text(
            title,
            style: const TextStyle(fontSize: 11, color: Color(0xff806b60)),
          ),
        ],
      ),
    ),
  );
}

class HistoryScreen extends ConsumerStatefulWidget {
  const HistoryScreen({super.key});
  @override
  ConsumerState<HistoryScreen> createState() => _HistoryState();
}

class _HistoryState extends ConsumerState<HistoryScreen> {
  int page = 1;
  String status = 'all';
  String search = '';
  @override
  Widget build(BuildContext context) {
    final q = 'status=$status&page=$page&search=${Uri.encodeComponent(search)}';
    final data = ref.watch(deliveriesProvider(q));
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text(
          'Delivery history',
          style: TextStyle(
            fontSize: 26,
            fontWeight: FontWeight.w600,
            letterSpacing: -.7,
          ),
        ),
        const SizedBox(height: 20),
        TextField(
          decoration: const InputDecoration(
            labelText: 'Search delivery or recipient',
            prefixIcon: Icon(Icons.search),
          ),
          onChanged: (value) => setState(() {
            search = value;
            page = 1;
          }),
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: status,
          decoration: const InputDecoration(labelText: 'Status'),
          items:
              [
                    'all',
                    'active',
                    'requested',
                    'assigned',
                    'accepted',
                    'picked_up',
                    'in_transit',
                    'delivered',
                    'failed',
                    'cancelled',
                  ]
                  .map(
                    (s) =>
                        DropdownMenuItem(value: s, child: Text(statusLabel(s))),
                  )
                  .toList(),
          onChanged: (s) => setState(() {
            status = s!;
            page = 1;
          }),
        ),
        const SizedBox(height: 20),
        data.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, s) =>
              ErrorPanel(e, () => ref.invalidate(deliveriesProvider(q))),
          data: (result) {
            final items = result['items'] as List;
            return Column(
              children: [
                if (items.isEmpty)
                  const EmptyPanel(
                    'No matches',
                    'Try another search or status.',
                  ),
                ...items.map(
                  (d) => DeliveryCard(Map<String, dynamic>.from(d as Map)),
                ),
                Row(
                  children: [
                    OutlinedButton(
                      onPressed: page > 1 ? () => setState(() => page--) : null,
                      child: const Text('Previous'),
                    ),
                    Expanded(
                      child: Text(
                        'Page $page · ${result['total']} records',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 10),
                      ),
                    ),
                    OutlinedButton(
                      onPressed: page < (result['pages'] as int)
                          ? () => setState(() => page++)
                          : null,
                      child: const Text('Next'),
                    ),
                  ],
                ),
              ],
            );
          },
        ),
      ],
    );
  }
}

class NotificationsScreen extends ConsumerWidget {
  const NotificationsScreen({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = ref.watch(notificationsProvider);
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text(
          'Your updates',
          style: TextStyle(fontSize: 26, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 8),
        const Text(
          'Simulated in-app notifications only.',
          style: TextStyle(fontSize: 12, color: Color(0xff806b60)),
        ),
        const SizedBox(height: 15),
        Align(
          alignment: Alignment.centerRight,
          child: TextButton.icon(
            onPressed: (data.valueOrNull?['unread'] ?? 0) == 0
                ? null
                : () async {
                    try {
                      await ref.read(apiProvider).post('/notifications/read');
                      ref.invalidate(notificationsProvider);
                    } catch (e) {
                      if (context.mounted) {
                        showMessage(context, apiMessage(e));
                      }
                    }
                  },
            icon: const Icon(Icons.done_all, size: 16),
            label: const Text('Mark all as read'),
          ),
        ),
        data.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, s) =>
              ErrorPanel(e, () => ref.invalidate(notificationsProvider)),
          data: (result) {
            final items = result['items'] as List;
            if (items.isEmpty) {
              return const EmptyPanel(
                'You’re all caught up',
                'Delivery updates will appear here.',
              );
            }
            return Column(
              children: items
                  .map(
                    (n) => Card(
                      child: ListTile(
                        contentPadding: const EdgeInsets.all(16),
                        leading: Icon(
                          n['readAt'] == null
                              ? Icons.notifications_active_outlined
                              : Icons.notifications_none,
                          color: const Color(0xffea580c),
                        ),
                        title: Text(
                          n['title'] as String,
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        subtitle: Padding(
                          padding: const EdgeInsets.only(top: 7),
                          child: Text(
                            '${n['body']}\nSimulated · ${n['createdAt'].toString().substring(0, 16).replaceFirst('T', ' ')}',
                            style: const TextStyle(fontSize: 11, height: 1.7),
                          ),
                        ),
                      ),
                    ),
                  )
                  .toList(),
            );
          },
        ),
      ],
    );
  }
}

class CompletionChart extends StatelessWidget {
  const CompletionChart({
    super.key,
    required this.completed,
    required this.active,
  });
  final int completed;
  final int active;
  @override
  Widget build(BuildContext context) => SizedBox(
    height: 180,
    child: PieChart(
      PieChartData(
        centerSpaceRadius: 48,
        sections: [
          PieChartSectionData(
            value: completed.toDouble(),
            title: '$completed',
            color: const Color(0xff22a878),
            radius: 27,
            titleStyle: const TextStyle(color: Colors.white, fontSize: 11),
          ),
          PieChartSectionData(
            value: active.toDouble(),
            title: '$active',
            color: const Color(0xffea580c),
            radius: 27,
            titleStyle: const TextStyle(color: Colors.white, fontSize: 11),
          ),
        ],
      ),
    ),
  );
}
