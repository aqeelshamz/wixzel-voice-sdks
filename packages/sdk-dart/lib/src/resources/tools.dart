import '../models/tool.dart';
import '../page.dart';
import '../transport.dart';

/// Tools: your own actions for agents to take during a call.
class Tools {
  /// Binds the resource to a transport.
  const Tools(this._transport);

  final Transport _transport;

  /// Lists tools.
  Future<Page<Tool>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/tools', Tool.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Creates one.
  Future<Tool> create(CreateTool body) => _transport
      .request('POST', '/v1/tools', Tool.fromJson, body: body.toJson());

  /// Fetches one.
  Future<Tool> retrieve(String id) => _transport.request(
      'GET', '/v1/tools/${Uri.encodeComponent(id)}', Tool.fromJson);

  /// Changes one. Only the fields you set are changed.
  Future<Tool> update(String id, UpdateTool body) => _transport.request(
      'PATCH', '/v1/tools/${Uri.encodeComponent(id)}', Tool.fromJson,
      body: body.toJson());

  /// Deletes one. Agents using it lose it.
  Future<void> delete(String id) =>
      _transport.requestVoid('DELETE', '/v1/tools/${Uri.encodeComponent(id)}');

  /// Runs a webhook tool once with these arguments.
  Future<ToolTestResult> test(String id,
          {Map<String, dynamic> arguments = const {}}) =>
      _transport.request('POST', '/v1/tools/${Uri.encodeComponent(id)}/test',
          ToolTestResult.fromJson,
          body: {'arguments': arguments});
}
