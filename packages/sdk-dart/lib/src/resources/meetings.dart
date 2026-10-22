import '../models/meeting.dart';
import '../page.dart';
import '../transport.dart';

/// Meetings: an agent joins a Zoom, Google Meet or Teams meeting as a named
/// participant, through your own Attendee account (attendee.dev).
///
/// Connect Attendee once with [connectIntegration]; then [create] sends a bot.
/// Attendee bills you for bot hours; the conversation is billed like a
/// realtime session from the moment the bot is let in.
class Meetings {
  /// Binds the resource to a transport.
  const Meetings(this._transport);

  final Transport _transport;

  /// The stored Attendee connection. Throws a 404 when none is connected.
  Future<MeetingIntegration> retrieveIntegration() => _transport.request(
      'GET', '/v1/meetings/integration', MeetingIntegration.fromJson);

  /// Stores (or replaces) your Attendee URL and key, checked with Attendee first.
  Future<MeetingIntegration> connectIntegration(
          ConnectMeetingIntegration body) =>
      _transport.request(
          'POST', '/v1/meetings/integration', MeetingIntegration.fromJson,
          body: body.toJson());

  /// Forgets the stored Attendee URL and key.
  Future<void> deleteIntegration() =>
      _transport.requestVoid('DELETE', '/v1/meetings/integration');

  /// Sends an agent to a meeting. Returns at once with status `joining`.
  Future<Meeting> create(CreateMeeting body) => _transport
      .request('POST', '/v1/meetings', Meeting.fromJson, body: body.toJson());

  /// Lists meetings, newest first.
  Future<Page<Meeting>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/meetings', Meeting.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Fetches one.
  Future<Meeting> retrieve(String id) => _transport.request(
      'GET', '/v1/meetings/${Uri.encodeComponent(id)}', Meeting.fromJson);

  /// The agent leaves now; a bot still joining or waiting is called off.
  Future<Meeting> leave(String id) => _transport.request('POST',
      '/v1/meetings/${Uri.encodeComponent(id)}/leave', Meeting.fromJson);
}
