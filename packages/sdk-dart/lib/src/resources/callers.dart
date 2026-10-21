import '../models/caller.dart';
import '../page.dart';
import '../transport.dart';

/// Callers: who has called your agents, one record per person per agent,
/// and the blocklist.
class Callers {
  /// Binds the resource to a transport.
  const Callers(this._transport);

  final Transport _transport;

  /// Lists callers, newest first. Filter by [agentId], or set [blocked] to
  /// true for the blocklist.
  Future<Page<Caller>> list({
    int? limit,
    String? startingAfter,
    String? endingBefore,
    String? agentId,
    bool? blocked,
  }) =>
      _transport.list('/v1/callers', Caller.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
        'agent_id': agentId,
        'blocked': blocked,
      });

  /// Fetches one: their latest location and platform, and how many calls
  /// they made.
  Future<Caller> retrieve(String id) => _transport.request(
      'GET', '/v1/callers/${Uri.encodeComponent(id)}', Caller.fromJson);

  /// Blocks or unblocks one. A blocked caller cannot call that agent again:
  /// not from its share link, its website widget, the app, or by phone.
  Future<Caller> update(String id, UpdateCaller body) => _transport.request(
      'PATCH', '/v1/callers/${Uri.encodeComponent(id)}', Caller.fromJson,
      body: body.toJson());
}
