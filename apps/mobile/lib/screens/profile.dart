import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/providers.dart';
import '../core/api.dart';
import '../widgets/common.dart';
import '../widgets/dialogs.dart';
import 'home.dart';

class ProfileScreen extends ConsumerStatefulWidget {
  const ProfileScreen({super.key});
  @override
  ConsumerState<ProfileScreen> createState() => _ProfileState();
}

class _ProfileState extends ConsumerState<ProfileScreen> {
  bool busy = false;
  Future<void> run(Future<void> Function() task) async {
    setState(() => busy = true);
    try {
      await task();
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

  Future<void> edit(String current) async {
    final name = await showDialog<String>(
      context: context,
      builder: (context) => EditNameDialog(current: current),
    );
    if (name != null && mounted) {
      await run(() => ref.read(sessionProvider.notifier).profile(name));
    }
  }

  Future<void> reset() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Reset this workspace?'),
        content: const Text(
          'All changes in this workspace will be removed. Other visitors are unaffected. You will get fresh fictional data.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Keep my data'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Reset demo'),
          ),
        ],
      ),
    );
    if (ok == true && mounted) {
      await run(() => ref.read(sessionProvider.notifier).reset());
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(sessionProvider).valueOrNull;
    if (user == null) {
      return const SizedBox.shrink();
    }
    final completed =
        ref
                .watch(deliveriesProvider('status=delivered&limit=1'))
                .valueOrNull?['total']
            as int? ??
        0;
    final active =
        ref
                .watch(deliveriesProvider('status=active&limit=1'))
                .valueOrNull?['total']
            as int? ??
        0;
    return ListView(
      padding: const EdgeInsets.all(22),
      children: [
        const Text(
          'Your profile',
          style: TextStyle(fontSize: 26, fontWeight: FontWeight.w600),
        ),
        const SizedBox(height: 22),
        Card(
          child: ListTile(
            contentPadding: const EdgeInsets.all(18),
            leading: CircleAvatar(
              child: Text(user['name'].toString().substring(0, 1)),
            ),
            title: Text(user['name'] as String),
            subtitle: Text(
              '${user['email']}\n${user['role']} demo account',
              style: const TextStyle(fontSize: 11, height: 1.7),
            ),
            trailing: IconButton(
              onPressed: busy ? null : () => edit(user['name'] as String),
              tooltip: 'Edit profile',
              icon: const Icon(Icons.edit_outlined, size: 19),
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              const Padding(
                padding: EdgeInsets.only(top: 20),
                child: Text(
                  'Your delivery activity',
                  style: TextStyle(fontWeight: FontWeight.w600),
                ),
              ),
              if (completed + active > 0)
                CompletionChart(completed: completed, active: active),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Text(
                  '$completed completed · $active active',
                  style: const TextStyle(fontSize: 12),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Column(
            children: [
              SwitchListTile(
                title: const Text(
                  'Dark appearance',
                  style: TextStyle(fontSize: 13),
                ),
                value: ref.watch(themeProvider) == ThemeMode.dark,
                onChanged: (_) => ref.read(themeProvider.notifier).toggle(),
              ),
              ListTile(
                title: const Text(
                  'Switch demo role',
                  style: TextStyle(fontSize: 13),
                ),
                subtitle: const Text(
                  'Customer and driver share this workspace.',
                  style: TextStyle(fontSize: 10),
                ),
                trailing: DropdownButton<String>(
                  value: user['role'] == 'driver' ? 'driver' : 'customer',
                  items: const [
                    DropdownMenuItem(
                      value: 'customer',
                      child: Text('Customer'),
                    ),
                    DropdownMenuItem(value: 'driver', child: Text('Driver')),
                  ],
                  onChanged: busy
                      ? null
                      : (value) => run(
                          () => ref
                              .read(sessionProvider.notifier)
                              .switchRole(value!),
                        ),
                ),
              ),
              ListTile(
                title: const Text(
                  'Workspace ID',
                  style: TextStyle(fontSize: 13),
                ),
                subtitle: SelectableText(
                  user['workspaceId'] as String,
                  style: const TextStyle(fontSize: 10),
                ),
                trailing: IconButton(
                  tooltip: 'Copy workspace ID',
                  onPressed: () async {
                    await Clipboard.setData(
                      ClipboardData(text: user['workspaceId'] as String),
                    );
                    if (context.mounted) {
                      showMessage(context, 'Workspace ID copied');
                    }
                  },
                  icon: const Icon(Icons.copy, size: 17),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        const Text(
          'Simulated GPS, fictional addresses and in-app notifications only. No real location access or external services. Workspaces expire after 24 hours. Demo proof code: 4826.',
          style: TextStyle(fontSize: 11, color: Color(0xff806b60), height: 1.8),
        ),
        const SizedBox(height: 20),
        OutlinedButton(
          onPressed: busy ? null : reset,
          child: const Text('Reset demo data'),
        ),
        TextButton.icon(
          onPressed: busy
              ? null
              : () => run(() => ref.read(sessionProvider.notifier).logout()),
          icon: const Icon(Icons.logout, size: 17),
          label: const Text('Sign out'),
        ),
        const SizedBox(height: 20),
        const Text(
          'Demo Project — Developed by BIT-WOLF',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 9, color: Color(0xff806b60)),
        ),
      ],
    );
  }
}
