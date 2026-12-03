import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/providers.dart';
import '../core/api.dart';
import '../widgets/common.dart';
import '../widgets/dialogs.dart';

class WelcomeScreen extends ConsumerStatefulWidget {
  const WelcomeScreen({super.key});
  @override
  ConsumerState<WelcomeScreen> createState() => _WelcomeState();
}

class _WelcomeState extends ConsumerState<WelcomeScreen> {
  bool busy = false;
  String role = 'customer';
  Future<void> start() async {
    setState(() => busy = true);
    try {
      await ref.read(sessionProvider.notifier).start(role);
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

  Future<void> login() async {
    await showDialog<void>(
      context: context,
      builder: (context) => const LoginDialog(),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: ListView(
            padding: const EdgeInsets.all(26),
            children: [
              const SizedBox(height: 25),
              const Row(
                children: [
                  Icon(Icons.near_me, size: 32, color: Color(0xffea580c)),
                  SizedBox(width: 10),
                  Text(
                    'swiftroute',
                    style: TextStyle(
                      fontSize: 29,
                      fontWeight: FontWeight.w700,
                      letterSpacing: -1,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 45),
              const Text(
                'A smoother journey.\nFor every delivery.',
                style: TextStyle(
                  fontSize: 34,
                  fontWeight: FontWeight.w600,
                  height: 1.15,
                  letterSpacing: -1.2,
                ),
              ),
              const SizedBox(height: 14),
              const Text(
                'Request a delivery. Follow every mile. Bring it home.',
                style: TextStyle(color: Color(0xff806b60), height: 1.7),
              ),
              const SizedBox(height: 26),
              const CityMap(),
              const SizedBox(height: 24),
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(
                    value: 'customer',
                    icon: Icon(Icons.inventory_2_outlined),
                    label: Text('Customer'),
                  ),
                  ButtonSegment(
                    value: 'driver',
                    icon: Icon(Icons.delivery_dining),
                    label: Text('Driver'),
                  ),
                ],
                selected: {role},
                onSelectionChanged: busy
                    ? null
                    : (value) => setState(() => role = value.first),
              ),
              const SizedBox(height: 18),
              FilledButton.icon(
                onPressed: busy ? null : start,
                icon: const Icon(Icons.arrow_forward, size: 18),
                label: Text(
                  busy ? 'Preparing your workspace…' : 'Try Live Demo',
                ),
              ),
              TextButton(
                onPressed: busy ? null : login,
                child: const Text('Sign in to an existing workspace'),
              ),
              const SizedBox(height: 14),
              const Text(
                'Fictional addresses. Simulated GPS. No real messages or payments. No registration needed.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  fontSize: 11,
                  color: Color(0xff806b60),
                  height: 1.6,
                ),
              ),
              const SizedBox(height: 30),
              const Text(
                'Demo Project — Developed by BIT-WOLF',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 10, color: Color(0xff806b60)),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
