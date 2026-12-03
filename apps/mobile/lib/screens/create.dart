import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../core/providers.dart';
import '../core/domain.dart';
import '../core/api.dart';
import '../widgets/common.dart';

class CreateDeliveryScreen extends ConsumerStatefulWidget {
  const CreateDeliveryScreen({super.key});
  @override
  ConsumerState<CreateDeliveryScreen> createState() => _CreateState();
}

class _CreateState extends ConsumerState<CreateDeliveryScreen> {
  final form = GlobalKey<FormState>();
  final pickup = TextEditingController(text: '18 Foundry Lane');
  final sender = TextEditingController(text: 'Paper & Pine Studio');
  final destination = TextEditingController(text: '42 Harbour Road');
  final recipient = TextEditingController(text: 'Jamie Taylor');
  final description = TextEditingController(text: 'Architectural sample kit');
  final weight = TextEditingController(text: '2');
  final pickupNote = TextEditingController(text: 'Collect from reception.');
  final destinationNote = TextEditingController(text: 'Use the main entrance.');
  String pickupZone = 'Westhaven',
      destinationZone = 'Riverside',
      size = 'small',
      priority = 'standard';
  bool busy = false;
  @override
  void dispose() {
    for (final c in [
      pickup,
      sender,
      destination,
      recipient,
      description,
      weight,
      pickupNote,
      destinationNote,
    ]) {
      c.dispose();
    }
    super.dispose();
  }

  Widget field(
    String label,
    TextEditingController controller, {
    bool numeric = false,
    int max = 120,
  }) => Padding(
    padding: const EdgeInsets.only(bottom: 15),
    child: TextFormField(
      controller: controller,
      decoration: InputDecoration(labelText: label),
      keyboardType: numeric
          ? const TextInputType.numberWithOptions(decimal: true)
          : TextInputType.text,
      maxLength: max,
      buildCounter: (
        context, {
        required currentLength,
        required isFocused,
        maxLength,
      }) => null,
      validator: (value) {
        if (numeric) {
          final n = double.tryParse(value ?? '');
          return n == null || n <= 0 || n > 30
              ? 'Use a weight between 0 and 30 kg'
              : null;
        }
        return (value?.trim().length ?? 0) < 3
            ? 'Enter at least three characters'
            : null;
      },
    ),
  );
  Widget district(String label, String value, void Function(String) change) =>
      Padding(
        padding: const EdgeInsets.only(bottom: 20),
        child: DropdownButtonFormField<String>(
          initialValue: value,
          decoration: InputDecoration(labelText: label),
          items: zones
              .map((s) => DropdownMenuItem(value: s, child: Text(s)))
              .toList(),
          onChanged: (s) => change(s!),
        ),
      );
  Future<void> submit() async {
    if (!form.currentState!.validate()) {
      return;
    }
    setState(() => busy = true);
    try {
      final d = await ref.read(apiProvider).post('/deliveries', {
        'pickup': {
          'label': pickup.text.trim(),
          'contact': sender.text.trim(),
          'zone': pickupZone,
          'instructions': pickupNote.text.trim(),
        },
        'destination': {
          'label': destination.text.trim(),
          'contact': recipient.text.trim(),
          'zone': destinationZone,
          'instructions': destinationNote.text.trim(),
        },
        'package': {
          'description': description.text.trim(),
          'size': size,
          'weightKg': double.parse(weight.text),
        },
        'priority': priority,
        'notes': 'Created in the Flutter demo',
      });
      ref.read(revisionProvider.notifier).state++;
      if (mounted) {
        showMessage(context, 'Delivery ${d['trackingNumber']} created');
        context.replace('/delivery/${d['_id']}');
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

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(sessionProvider).valueOrNull;
    return Scaffold(
      appBar: AppBar(title: const Text('New delivery')),
      body: user?['role'] != 'customer'
          ? const EmptyPanel(
              'Customer access required',
              'Return home and choose a customer demo account.',
            )
          : Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 640),
                child: Form(
                  key: form,
                  child: ListView(
                    padding: const EdgeInsets.all(22),
                    children: [
                      const Text(
                        'Use our fictional addresses. No real recipient information is needed.',
                        style: TextStyle(
                          fontSize: 12,
                          color: Color(0xff806b60),
                          height: 1.6,
                        ),
                      ),
                      const SizedBox(height: 24),
                      const Text(
                        '1 · Pickup',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 17),
                      field('Pickup address', pickup),
                      field('Sender / business', sender, max: 60),
                      district(
                        'Pickup district',
                        pickupZone,
                        (s) => setState(() => pickupZone = s),
                      ),
                      field('Pickup instructions', pickupNote, max: 300),
                      const SizedBox(height: 9),
                      const Text(
                        '2 · Destination',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 17),
                      field('Delivery address', destination),
                      field('Recipient', recipient, max: 60),
                      district(
                        'Delivery district',
                        destinationZone,
                        (s) => setState(() => destinationZone = s),
                      ),
                      field('Delivery instructions', destinationNote, max: 300),
                      const SizedBox(height: 9),
                      const Text(
                        '3 · Package',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 17),
                      field('Package description', description, max: 160),
                      field('Weight (kg)', weight, numeric: true, max: 6),
                      DropdownButtonFormField<String>(
                        initialValue: size,
                        decoration: const InputDecoration(
                          labelText: 'Package size',
                        ),
                        items: ['small', 'medium', 'large']
                            .map(
                              (s) => DropdownMenuItem(
                                value: s,
                                child: Text(statusLabel(s)),
                              ),
                            )
                            .toList(),
                        onChanged: (s) => setState(() => size = s!),
                      ),
                      const SizedBox(height: 15),
                      DropdownButtonFormField<String>(
                        initialValue: priority,
                        decoration: const InputDecoration(labelText: 'Service'),
                        items: const [
                          DropdownMenuItem(
                            value: 'standard',
                            child: Text('Standard · 45 minutes'),
                          ),
                          DropdownMenuItem(
                            value: 'express',
                            child: Text('Express · 25 minutes'),
                          ),
                        ],
                        onChanged: (s) => setState(() => priority = s!),
                      ),
                      const SizedBox(height: 27),
                      Row(
                        children: [
                          const Expanded(child: Text('Estimated delivery fee')),
                          Text(
                            money(quoteFee(size, priority)),
                            style: const TextStyle(
                              fontSize: 26,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 7),
                      const Text(
                        'Simulated fee · no payment collected',
                        style: TextStyle(
                          fontSize: 10,
                          color: Color(0xff806b60),
                        ),
                      ),
                      const SizedBox(height: 22),
                      FilledButton.icon(
                        onPressed: busy ? null : submit,
                        icon: const Icon(Icons.arrow_forward, size: 18),
                        label: Text(
                          busy ? 'Creating request…' : 'Confirm delivery',
                        ),
                      ),
                      const SizedBox(height: 20),
                    ],
                  ),
                ),
              ),
            ),
    );
  }
}
