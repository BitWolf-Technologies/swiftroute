import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../core/api.dart';
import '../core/providers.dart';

/// Controllers live until the route's closing animation has actually unmounted.
class DeliveryActionDialog extends StatefulWidget {
  const DeliveryActionDialog({super.key, required this.status});
  final String status;
  @override
  State<DeliveryActionDialog> createState() => _DeliveryActionDialogState();
}

class _DeliveryActionDialogState extends State<DeliveryActionDialog> {
  final form = GlobalKey<FormState>();
  final recipient = TextEditingController(text: 'Jamie Taylor');
  final code = TextEditingController();
  final reason = TextEditingController();
  @override
  void dispose() {
    recipient.dispose();
    code.dispose();
    reason.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final proof = widget.status == 'delivered';
    return AlertDialog(
      title: Text(
        proof
            ? 'Simulated proof of delivery'
            : widget.status == 'requested'
            ? 'Reject assignment'
            : widget.status == 'cancelled'
            ? 'Cancel delivery'
            : 'Report delivery issue',
      ),
      content: Form(
        key: form,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: proof
              ? [
                  const Text('Use a fictional recipient and demo code 4826.'),
                  const SizedBox(height: 18),
                  TextFormField(
                    controller: recipient,
                    decoration: const InputDecoration(
                      labelText: 'Recipient name',
                    ),
                    maxLength: 60,
                    validator: (value) => (value?.trim().length ?? 0) < 2
                        ? 'Enter a recipient'
                        : null,
                  ),
                  const SizedBox(height: 12),
                  TextFormField(
                    controller: code,
                    keyboardType: TextInputType.number,
                    maxLength: 4,
                    decoration: const InputDecoration(
                      labelText: 'Confirmation code',
                    ),
                    validator: (value) =>
                        value != '4826' ? 'Use demo code 4826' : null,
                  ),
                ]
              : [
                  TextFormField(
                    controller: reason,
                    decoration: const InputDecoration(labelText: 'Reason'),
                    maxLines: 3,
                    maxLength: 300,
                    validator: (value) => (value?.trim().length ?? 0) < 5
                        ? 'Enter at least five characters'
                        : null,
                  ),
                ],
        ),
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: const Text('Go back'),
        ),
        FilledButton(
          onPressed: () {
            if (form.currentState!.validate()) {
              Navigator.pop(context, <String, dynamic>{
                'status': widget.status,
                if (proof)
                  'proof': {
                    'recipient': recipient.text.trim(),
                    'code': code.text,
                  },
                if (!proof) 'reason': reason.text.trim(),
              });
            }
          },
          child: const Text('Confirm'),
        ),
      ],
    );
  }
}

class EditNameDialog extends StatefulWidget {
  const EditNameDialog({super.key, required this.current});
  final String current;
  @override
  State<EditNameDialog> createState() => _EditNameDialogState();
}

class _EditNameDialogState extends State<EditNameDialog> {
  final form = GlobalKey<FormState>();
  late final TextEditingController controller;
  @override
  void initState() {
    super.initState();
    controller = TextEditingController(text: widget.current);
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Edit profile'),
    content: Form(
      key: form,
      child: TextFormField(
        controller: controller,
        maxLength: 60,
        decoration: const InputDecoration(labelText: 'Display name'),
        validator: (value) => (value?.trim().length ?? 0) < 2
            ? 'Enter at least two characters'
            : null,
      ),
    ),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(
        onPressed: () {
          if (form.currentState!.validate()) {
            Navigator.pop(context, controller.text.trim());
          }
        },
        child: const Text('Save'),
      ),
    ],
  );
}

class LoginDialog extends ConsumerStatefulWidget {
  const LoginDialog({super.key});
  @override
  ConsumerState<LoginDialog> createState() => _LoginDialogState();
}

class _LoginDialogState extends ConsumerState<LoginDialog> {
  final form = GlobalKey<FormState>();
  final workspace = TextEditingController();
  final email = TextEditingController(text: 'customer@swiftroute.demo');
  final password = TextEditingController(text: 'SwiftDemo!2026');
  bool busy = false;
  String? error;
  @override
  void dispose() {
    workspace.dispose();
    email.dispose();
    password.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await ref.read(sessionProvider.notifier).login({
        'workspaceId': workspace.text.trim(),
        'email': email.text.trim(),
        'password': password.text,
      });
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) setState(() => error = apiMessage(e));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
    title: const Text('Sign in to your workspace'),
    content: SingleChildScrollView(
      child: Form(
        key: form,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
              'Use the workspace ID from web Settings to share the same demo across devices.',
            ),
            const SizedBox(height: 16),
            TextFormField(
              controller: workspace,
              decoration: const InputDecoration(labelText: 'Workspace ID'),
              validator: (value) =>
                  RegExp(r'^[a-fA-F0-9]{24}$').hasMatch(value?.trim() ?? '')
                  ? null
                  : 'Enter a valid workspace ID',
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: email,
              decoration: const InputDecoration(labelText: 'Email'),
              keyboardType: TextInputType.emailAddress,
              validator: (value) =>
                  value?.contains('@') == true ? null : 'Enter an email',
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: password,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Password'),
              validator: (value) =>
                  value?.isNotEmpty == true ? null : 'Enter your password',
            ),
            if (error != null)
              Padding(
                padding: const EdgeInsets.only(top: 12),
                child: Text(error!, style: const TextStyle(color: Colors.red)),
              ),
          ],
        ),
      ),
    ),
    actions: [
      TextButton(
        onPressed: busy ? null : () => Navigator.pop(context),
        child: const Text('Cancel'),
      ),
      FilledButton(
        onPressed: busy ? null : submit,
        child: Text(busy ? 'Signing in…' : 'Sign in'),
      ),
    ],
  );
}
