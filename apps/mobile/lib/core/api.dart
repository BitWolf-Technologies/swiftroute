import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

const apiBase = String.fromEnvironment(
  'API_URL',
  defaultValue: 'http://localhost:4000',
);

class SwiftApi {
  SwiftApi()
    : dio = Dio(
        BaseOptions(
          baseUrl: '$apiBase/api',
          connectTimeout: const Duration(seconds: 15),
          receiveTimeout: const Duration(seconds: 30),
        ),
      );
  final Dio dio;
  final FlutterSecureStorage storage = const FlutterSecureStorage();
  String? token;
  io.Socket? socket;
  Future<dynamic> get(String path) async => (await dio.get<dynamic>(path)).data;
  Future<dynamic> post(String path, [Map<String, dynamic>? body]) async =>
      (await dio.post<dynamic>(path, data: body ?? {})).data;
  Future<dynamic> patch(String path, Map<String, dynamic> body) async =>
      (await dio.patch<dynamic>(path, data: body)).data;
  Future<void> setToken(String? value) async {
    token = value;
    if (value == null) {
      dio.options.headers.remove('Authorization');
    } else {
      dio.options.headers['Authorization'] = 'Bearer $value';
    }
    // Browser sessions deliberately keep bearer credentials in memory only.
    if (!kIsWeb) {
      if (value == null) {
        await storage.delete(key: 'sr_session');
      } else {
        await storage.write(key: 'sr_session', value: value);
      }
    }
  }

  Future<void> restore() async {
    if (!kIsWeb) {
      await setToken(await storage.read(key: 'sr_session'));
    }
  }

  void connect(void Function() changed, void Function(bool) connectivity) {
    disconnect();
    connectivity(false);
    socket = io.io(
      apiBase,
      io.OptionBuilder()
          .setTransports(['websocket'])
          .setAuth({'token': token})
          .enableForceNew()
          .disableAutoConnect()
          .enableReconnection()
          .build(),
    );
    socket!.onConnect((_) {
      connectivity(true);
      changed();
    });
    socket!.onDisconnect((_) => connectivity(false));
    socket!.onConnectError((_) => connectivity(false));
    socket!.on('sync', (_) => changed());
    socket!.connect();
  }

  void disconnect() {
    // Provider disposal must not invoke callbacks against the disposed container.
    socket?.clearListeners();
    socket?.dispose();
    socket = null;
  }
}

String apiMessage(Object error) {
  if (error is DioException) {
    final data = error.response?.data;
    if (data is Map && data['issues'] is List) {
      return (data['issues'] as List)
          .map((i) => '${i['path']}: ${i['message']}')
          .join('\n');
    }
    if (data is Map && data['error'] is String) {
      return data['error'] as String;
    }
    return 'Unable to reach SwiftRoute. Check your connection and try again.';
  }
  return 'Something interrupted this action. Please try again.';
}
