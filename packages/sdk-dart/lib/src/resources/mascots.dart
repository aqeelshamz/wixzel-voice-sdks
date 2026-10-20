import '../models/mascot.dart';
import '../page.dart';
import '../transport.dart';

/// Mascots: animated characters for agents, designed on the server and drawn
/// live from their spec.
class Mascots {
  /// Binds the resource to a transport.
  const Mascots(this._transport);

  final Transport _transport;

  /// Lists mascots, newest first.
  Future<Page<Mascot>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/mascots', Mascot.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Saves a spec you wrote or edited. The result shows it as saved.
  Future<Mascot> create(CreateMascot body) => _transport
      .request('POST', '/v1/mascots', Mascot.fromJson, body: body.toJson());

  /// Builds one on the server: from a website, a description, or both, with
  /// the role it plays; neither for a random look. Comes back at once with
  /// [Mascot.status] `building`; poll [retrieve] until it is `ready` or
  /// `failed`.
  Future<Mascot> generate([GenerateMascot body = const GenerateMascot()]) =>
      _transport.request('POST', '/v1/mascots/generate', Mascot.fromJson,
          body: body.toJson());

  /// Fetches one.
  Future<Mascot> retrieve(String id) => _transport.request(
      'GET', '/v1/mascots/${Uri.encodeComponent(id)}', Mascot.fromJson);

  /// Renames one, or replaces its spec.
  Future<Mascot> update(String id, UpdateMascot body) => _transport.request(
      'PATCH', '/v1/mascots/${Uri.encodeComponent(id)}', Mascot.fromJson,
      body: body.toJson());

  /// Deletes one.
  Future<void> delete(String id) => _transport.requestVoid(
      'DELETE', '/v1/mascots/${Uri.encodeComponent(id)}');

  /// Makes an agent and knowledge base for a mascot that has none.
  Future<Mascot> createAgent(String id) => _transport.request(
      'POST', '/v1/mascots/${Uri.encodeComponent(id)}/agent', Mascot.fromJson);

  /// Gives it a new share id; the old share link and embed code stop working.
  Future<Mascot> rotatePublicId(String id) => _transport.request(
      'POST',
      '/v1/mascots/${Uri.encodeComponent(id)}/rotate-public-id',
      Mascot.fromJson);
}
