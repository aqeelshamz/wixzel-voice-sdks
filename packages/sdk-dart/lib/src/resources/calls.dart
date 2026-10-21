import '../models/call.dart';
import '../page.dart';
import '../response.dart';
import '../transport.dart';

/// Calls: placing, watching and reading them.
class Calls {
  /// Binds the resource to a transport.
  const Calls(this._transport);

  final Transport _transport;

  /// Dials a real number over your SIP trunk and connects an agent.
  ///
  /// Spends credit. An `Idempotency-Key` is generated unless
  /// [idempotencyKey] is given; retrying with the same key returns the
  /// original call rather than dialling twice.
  Future<Call> create(CreateCall body, {String? idempotencyKey}) =>
      _transport.request(
        'POST',
        '/v1/calls',
        Call.fromJson,
        body: body.toJson(),
        idempotent: true,
        idempotencyKey: idempotencyKey,
      );

  /// As [create], but keeps the request id and whether the server replayed
  /// an earlier request rather than placing a new call.
  Future<WixzelResponse<Call>> createWithResponse(CreateCall body,
          {String? idempotencyKey}) =>
      _transport.requestWithResponse(
        'POST',
        '/v1/calls',
        Call.fromJson,
        body: body.toJson(),
        idempotent: true,
        idempotencyKey: idempotencyKey,
      );

  /// Lists calls in summary form. Use [retrieve] for the transcript.
  /// [callerId] gives one caller's calls; see `callers`.
  ///
  /// [search] matches the caller's name, email and phone, the numbers on
  /// either end, the approximate place and the browser, OS and device, without
  /// regard to case. [sources] keeps calls from those places (the share link,
  /// the website widget, the app or a phone). [location] matches the city,
  /// region or country, [platform] the browser or OS, and [email] the email
  /// the caller gave. [channel] is `phone` for SIP calls or `web` for talks
  /// from a browser or app.
  Future<Page<Call>> list({
    int? limit,
    String? startingAfter,
    String? endingBefore,
    CallStatus? status,
    CallDirection? direction,
    String? channel,
    String? agentId,
    String? campaignId,
    String? engine,
    DateTime? startedAfter,
    DateTime? startedBefore,
    bool? failedOnly,
    String? phoneNumber,
    String? callerId,
    String? search,
    List<CallerSource>? sources,
    String? location,
    String? device,
    String? platform,
    String? email,
  }) =>
      _transport.list('/v1/calls', Call.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
        'status': status?.value,
        'direction': direction?.value,
        'channel': channel,
        'agent_id': agentId,
        'campaign_id': campaignId,
        'engine': engine,
        'started_after': startedAfter,
        'started_before': startedBefore,
        'failed_only': failedOnly,
        'phone_number': phoneNumber,
        'caller_id': callerId,
        'search': search,
        'source': sources == null || sources.isEmpty ? null : sources.map((s) => s.value).join(','),
        'location': location,
        'device': device,
        'platform': platform,
        'email': email,
      });

  /// The full record: transcript, recording, transfers, provider errors,
  /// and `failureCode`/`failureReason` when the call did not connect.
  Future<CallDetail> retrieve(String id) => _transport.request(
      'GET', '/v1/calls/${Uri.encodeComponent(id)}', CallDetail.fromJson);

  /// Removes the log, transcript and recording. Usage rows are kept. A live
  /// call cannot be deleted; hang it up first.
  Future<void> delete(String id) =>
      _transport.requestVoid('DELETE', '/v1/calls/${Uri.encodeComponent(id)}');

  /// Ends a call in progress. Billing stops when it ends.
  Future<Call> hangup(String id) => _transport.request(
      'POST', '/v1/calls/${Uri.encodeComponent(id)}/hangup', Call.fromJson);

  /// Just the transcript.
  Future<Transcript> transcript(String id) => _transport.request('GET',
      '/v1/calls/${Uri.encodeComponent(id)}/transcript', Transcript.fromJson);
}
