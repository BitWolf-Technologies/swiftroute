import 'package:material_ui/material_ui.dart';

import '../core/api.dart';
import '../core/domain.dart';

class ErrorPanel extends StatelessWidget {
  const ErrorPanel(this.error, this.retry, {super.key});
  final Object error;
  final VoidCallback retry;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.all(28),
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(Icons.cloud_off_outlined, size: 34),
        const SizedBox(height: 12),
        Text(apiMessage(error), textAlign: TextAlign.center),
        const SizedBox(height: 16),
        OutlinedButton(onPressed: retry, child: const Text('Try again')),
      ],
    ),
  );
}

class EmptyPanel extends StatelessWidget {
  const EmptyPanel(this.title, this.message, {super.key});
  final String title;
  final String message;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.all(38),
    child: Column(
      children: [
        const Icon(
          Icons.inventory_2_outlined,
          size: 38,
          color: Color(0xff806b60),
        ),
        const SizedBox(height: 16),
        Text(title, style: Theme.of(context).textTheme.titleMedium),
        const SizedBox(height: 9),
        Text(
          message,
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodySmall,
        ),
      ],
    ),
  );
}

class StatusBadge extends StatelessWidget {
  const StatusBadge(this.status, {super.key});
  final String status;
  @override
  Widget build(BuildContext context) {
    final color = status == 'delivered'
        ? const Color(0xff15805b)
        : status == 'failed'
        ? const Color(0xffb2434b)
        : status == 'requested'
        ? const Color(0xffa47322)
        : const Color(0xffea580c);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: color.withValues(alpha: .09),
        borderRadius: BorderRadius.circular(5),
      ),
      child: Text(
        statusLabel(status),
        style: TextStyle(
          color: color,
          fontSize: 11,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

void showMessage(BuildContext context, String message) =>
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message), behavior: SnackBarBehavior.floating),
    );

class CityMap extends StatelessWidget {
  const CityMap({super.key, this.location});
  final Map<String, dynamic>? location;
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(12),
    child: SizedBox(
      height: 245,
      child: Stack(
        children: [
          Positioned.fill(
            child: Semantics(
              label: 'Fictional Westhaven map. Simulated GPS location.',
              child: CustomPaint(painter: CityPainter(location)),
            ),
          ),
          Positioned(
            top: 12,
            left: 12,
            child: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(5),
              ),
              child: const Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    Icons.radio_button_checked,
                    size: 12,
                    color: Color(0xff16a36c),
                  ),
                  SizedBox(width: 5),
                  Text(
                    'Simulated GPS Tracking',
                    style: TextStyle(fontSize: 10, color: Color(0xff344256)),
                  ),
                ],
              ),
            ),
          ),
          const Positioned(
            bottom: 10,
            right: 12,
            child: Text(
              'WESTHAVEN · FICTIONAL CITY',
              style: TextStyle(fontSize: 8, color: Color(0xff68817b)),
            ),
          ),
        ],
      ),
    ),
  );
}

class CityPainter extends CustomPainter {
  CityPainter(this.location);
  final Map<String, dynamic>? location;
  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(
      Offset.zero & size,
      Paint()..color = const Color(0xfff3e9db),
    );
    final blocks = Paint()..color = const Color(0xffe7d7c3);
    for (double x = -20; x < size.width; x += 45) {
      for (double y = 0; y < size.height; y += 39) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(x + 5, y + 5, 33, 27),
            const Radius.circular(3),
          ),
          blocks,
        );
      }
    }
    final river = Path()
      ..moveTo(-20, size.height * .7)
      ..cubicTo(
        size.width * .3,
        size.height * .1,
        size.width * .5,
        size.height * .9,
        size.width + 20,
        size.height * .2,
      );
    canvas.drawPath(
      river,
      Paint()
        ..color = const Color(0xfffed7aa)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 36,
    );
    canvas.drawLine(
      Offset(0, size.height * .2),
      Offset(size.width, size.height * .8),
      Paint()
        ..color = Colors.white
        ..strokeWidth = 9,
    );
    canvas.drawLine(
      Offset(size.width * .3, 0),
      Offset(size.width * .65, size.height),
      Paint()
        ..color = Colors.white
        ..strokeWidth = 9,
    );
    Offset point((double, double) p) =>
        Offset(p.$1 / 100 * size.width, p.$2 / 100 * size.height);
    final path = Path()..moveTo(point(route.first).dx, point(route.first).dy);
    for (final p in route.skip(1)) {
      path.lineTo(point(p).dx, point(p).dy);
    }
    canvas.drawPath(
      path,
      Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeWidth = 7,
    );
    canvas.drawPath(
      path,
      Paint()
        ..color = const Color(0xffea580c)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3,
    );
    for (final p in [route.first, route.last]) {
      canvas.drawCircle(point(p), 7, Paint()..color = Colors.white);
      canvas.drawCircle(point(p), 4, Paint()..color = const Color(0xffea580c));
    }
    final pos = Offset(
      ((location?['x'] as num?)?.toDouble() ?? 23) / 100 * size.width,
      ((location?['y'] as num?)?.toDouble() ?? 69) / 100 * size.height,
    );
    canvas.drawCircle(
      pos,
      16,
      Paint()..color = const Color(0xffea580c).withValues(alpha: .12),
    );
    canvas.drawCircle(pos, 8, Paint()..color = const Color(0xffea580c));
    canvas.drawCircle(pos, 3, Paint()..color = Colors.white);
  }

  @override
  bool shouldRepaint(covariant CityPainter oldDelegate) =>
      oldDelegate.location != location;
}
