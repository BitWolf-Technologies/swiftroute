import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/providers.dart';
import '../core/api.dart';
import '../core/domain.dart';
import '../widgets/common.dart';
import '../widgets/dialogs.dart';

class DeliveryScreen extends ConsumerStatefulWidget {
  const DeliveryScreen({super.key, required this.id});
  final String id;
  @override
  ConsumerState<DeliveryScreen> createState() => _DeliveryState();
}

class _DeliveryState extends ConsumerState<DeliveryScreen> {
  bool busy = false;
  Future<void> action(String endpoint, Map<String, dynamic> body) async {
    setState(() => busy = true);
    try {
      await ref
          .read(apiProvider)
          .post('/deliveries/${widget.id}/$endpoint', body);
      ref.read(revisionProvider.notifier).state++;
      if (mounted) {
        showMessage(context, 'Delivery updated');
      }
    } catch (e) {
      if (mounted) {
        showMessage(context, apiMessage(e));
      }
    } finally {
      if (mounted) {
        setState(() => busy = false);
      }
    }
  }

  Future<void> confirm(String status) async {
    final body = await showDialog<Map<String, dynamic>>(
      context: context,
      builder: (context) => DeliveryActionDialog(status: status),
    );
    if (body != null && mounted) await action('transition', body);
  }

  @override
  Widget build(BuildContext context) {
    final q = ref.watch(detailProvider(widget.id));
    final user = ref.watch(sessionProvider).valueOrNull;
    return Scaffold(
      appBar: AppBar(
        title: Text(
          q.valueOrNull?['trackingNumber'] as String? ?? 'Delivery details',
        ),
      ),
      body: q.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, s) =>
            ErrorPanel(e, () => ref.invalidate(detailProvider(widget.id))),
        data: (d) {
          final status = d['status'] as String;
          final driver = user?['role'] == 'driver';
          final location = d['location'] is Map
              ? Map<String, dynamic>.from(d['location'] as Map)
              : null;
          final history = d['history'] as List;
          return Center(
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 680),
              child: RefreshIndicator(
                onRefresh: () async {
                  ref.invalidate(detailProvider(widget.id));
                },
                child: ListView(
                  padding: const EdgeInsets.all(20),
                  children: [
                    Row(
                      children: [
                        StatusBadge(status),
                        const Spacer(),
                        Text(
                          money(d['feeCents'] as num),
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                      ],
                    ),
                    const SizedBox(height: 20),
                    CityMap(location: location),
                    const SizedBox(height: 23),
                    _Address(
                      'Pickup',
                      d['pickup'] as Map,
                      Icons.circle_outlined,
                    ),
                    const SizedBox(height: 22),
                    _Address(
                      'Destination',
                      d['destination'] as Map,
                      Icons.location_on_outlined,
                    ),
                    const Divider(height: 36),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.inventory_2_outlined),
                      title: Text(
                        d['package']['description'] as String,
                        style: const TextStyle(fontSize: 14),
                      ),
                      subtitle: Text(
                        '${d['package']['size']} · ${d['package']['weightKg']} kg · ${d['etaMinutes']} min service target',
                        style: const TextStyle(fontSize: 11),
                      ),
                    ),
                    ListTile(
                      contentPadding: EdgeInsets.zero,
                      leading: const Icon(Icons.delivery_dining),
                      title: Text(
                        d['driver']?['name'] as String? ??
                            'Awaiting driver assignment',
                        style: const TextStyle(fontSize: 14),
                      ),
                      subtitle: Text(
                        d['driver']?['vehicle']?['type'] as String? ??
                            'An administrator will assign an available driver.',
                        style: const TextStyle(fontSize: 11),
                      ),
                    ),
                    const SizedBox(height: 15),
                    if (driver) ...[
                      if (status == 'assigned') ...[
                        FilledButton(
                          onPressed: busy
                              ? null
                              : () => action('transition', {
                                  'status': 'accepted',
                                }),
                          child: const Text('Accept assignment'),
                        ),
                        TextButton(
                          onPressed: busy ? null : () => confirm('requested'),
                          child: const Text('Reject assignment'),
                        ),
                      ],
                      if (status == 'accepted')
                        FilledButton(
                          onPressed: busy
                              ? null
                              : () => action('transition', {
                                  'status': 'picked_up',
                                }),
                          child: const Text('Confirm pickup'),
                        ),
                      if (status == 'picked_up')
                        FilledButton(
                          onPressed: busy
                              ? null
                              : () => action('transition', {
                                  'status': 'in_transit',
                                }),
                          child: const Text('Start delivery'),
                        ),
                      if (status == 'in_transit') ...[
                        OutlinedButton.icon(
                          onPressed: busy || location?['running'] == true
                              ? null
                              : () => action('tracking', {}),
                          icon: const Icon(Icons.near_me_outlined),
                          label: Text(
                            location?['running'] == true
                                ? 'GPS simulation running'
                                : 'Start simulated tracking',
                          ),
                        ),
                        const SizedBox(height: 10),
                        FilledButton(
                          onPressed: busy ? null : () => confirm('delivered'),
                          child: const Text('Complete delivery'),
                        ),
                      ],
                      if ([
                        'accepted',
                        'picked_up',
                        'in_transit',
                      ].contains(status))
                        TextButton(
                          onPressed: busy ? null : () => confirm('failed'),
                          child: const Text('Report delivery issue'),
                        ),
                      if (![
                        'delivered',
                        'cancelled',
                        'failed',
                      ].contains(status))
                        TextButton.icon(
                          onPressed: () => showDialog<void>(
                            context: context,
                            builder: (context) => AlertDialog(
                              title: const Text('Simulated navigation'),
                              content: Text(
                                'Follow the fictional blue route from ${d['pickup']['label']} to ${d['destination']['label']}. No real maps or device location are used.',
                              ),
                              actions: [
                                TextButton(
                                  onPressed: () => Navigator.pop(context),
                                  child: const Text('Got it'),
                                ),
                              ],
                            ),
                          ),
                          icon: const Icon(Icons.navigation_outlined, size: 17),
                          label: const Text('Navigation instructions'),
                        ),
                    ],
                    if (!driver && ['requested', 'assigned'].contains(status))
                      OutlinedButton(
                        onPressed: busy ? null : () => confirm('cancelled'),
                        child: const Text('Cancel delivery'),
                      ),
                    if (d['proof'] != null)
                      Container(
                        margin: const EdgeInsets.only(top: 16),
                        padding: const EdgeInsets.all(17),
                        decoration: BoxDecoration(
                          color: const Color(0xffe9f7f0),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          'Delivery confirmed\nReceived by ${d['proof']['recipient']} · Simulated proof',
                          style: const TextStyle(
                            color: Color(0xff168059),
                            height: 1.8,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    const SizedBox(height: 28),
                    const Text(
                      'Delivery timeline',
                      style: TextStyle(
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 14),
                    ...history.map(
                      (h) => ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(
                          Icons.check_circle_outline,
                          color: Color(0xff22a878),
                          size: 20,
                        ),
                        title: Text(
                          statusLabel(h['status'] as String),
                          style: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        subtitle: Text(
                          '${h['note']}\n${h['createdAt'].toString().substring(0, 16).replaceFirst('T', ' ')}',
                          style: const TextStyle(fontSize: 10, height: 1.8),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _Address extends StatelessWidget {
  const _Address(this.label, this.address, this.icon);
  final String label;
  final Map address;
  final IconData icon;
  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Icon(icon, size: 20, color: const Color(0xffea580c)),
      const SizedBox(width: 13),
      Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: const TextStyle(fontSize: 10, color: Color(0xff806b60)),
            ),
            const SizedBox(height: 6),
            Text(
              address['label'] as String,
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 5),
            Text(
              '${address['contact']} · ${address['zone']}',
              style: const TextStyle(fontSize: 12),
            ),
            const SizedBox(height: 4),
            Text(
              address['instructions'] as String? ?? '',
              style: const TextStyle(
                fontSize: 11,
                color: Color(0xff806b60),
                height: 1.6,
              ),
            ),
          ],
        ),
      ),
    ],
  );
}
