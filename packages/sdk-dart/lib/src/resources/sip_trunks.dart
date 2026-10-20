import '../json.dart';
import '../models/telephony.dart';
import '../page.dart';
import '../transport.dart';

/// SIP trunks: your own carrier, connected.
class SipTrunks {
  /// Binds the resource to a transport.
  const SipTrunks(this._transport);

  final Transport _transport;

  /// Lists trunks. Each carries `platformIp` (allowlist it for outbound)
  /// and `originationUri` (point the carrier at it for inbound).
  Future<Page<SipTrunk>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/sip-trunks', SipTrunk.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Connects a carrier. The password is stored encrypted and never
  /// returned.
  Future<SipTrunk> create(CreateSipTrunk body) =>
      _transport.request('POST', '/v1/sip-trunks', SipTrunk.fromJson,
          body: body.toJson());

  /// Fetches one trunk.
  Future<SipTrunk> retrieve(String id) => _transport.request(
      'GET', '/v1/sip-trunks/${Uri.encodeComponent(id)}', SipTrunk.fromJson);

  /// Changes a trunk. Only the fields you set are changed.
  Future<SipTrunk> update(String id, UpdateSipTrunk body) => _transport.request(
      'PATCH', '/v1/sip-trunks/${Uri.encodeComponent(id)}', SipTrunk.fromJson,
      body: body.toJson());

  /// Deletes a trunk. Numbers on it can no longer make or take calls.
  Future<void> delete(String id) => _transport.requestVoid(
      'DELETE', '/v1/sip-trunks/${Uri.encodeComponent(id)}');

  /// Asterisk's own view and a live probe, side by side. Free and
  /// read-only; start here when calls fail.
  Future<SipTrunkStatus> status(String id) => _transport.request(
      'GET',
      '/v1/sip-trunks/${Uri.encodeComponent(id)}/status',
      SipTrunkStatus.fromJson);

  /// Recent SIP events. Poll with [sinceId] set to the previous `lastId`.
  Future<SipLogList> logs(String id, {int? sinceId, int? limit}) =>
      _transport.request(
        'GET',
        '/v1/sip-trunks/${Uri.encodeComponent(id)}/logs',
        SipLogList.fromJson,
        query: {'since_id': sinceId, 'limit': limit},
      );

  /// Sends an unauthenticated probe to the carrier. A negative result is
  /// not proof the trunk is broken.
  Future<SipTrunkTest> test(String id) => _transport.request('POST',
      '/v1/sip-trunks/${Uri.encodeComponent(id)}/test', SipTrunkTest.fromJson);

  /// Every number on the carrier account behind a trunk connected in one
  /// step, marked with whether it rings here yet.
  Future<List<CarrierNumber>> listCarrierNumbers(String id) =>
      _transport.request(
        'GET',
        '/v1/sip-trunks/${Uri.encodeComponent(id)}/carrier-numbers',
        (json) => readList(json, 'data', CarrierNumber.fromJson),
      );

  /// Numbers the trunk's carrier will sell, with its own prices in its own
  /// currency. Free. Buy one with `phoneNumbers.purchase`.
  Future<List<AvailablePhoneNumber>> searchAvailableNumbers(String id,
          {required String country,
          NumberType? type,
          String? contains,
          String? areaCode,
          int? limit}) =>
      _transport.request(
        'GET',
        '/v1/sip-trunks/${Uri.encodeComponent(id)}/available-numbers',
        (json) => readList(json, 'data', AvailablePhoneNumber.fromJson),
        query: {
          'country': country,
          'type': type?.value,
          'contains': contains,
          'area_code': areaCode,
          'limit': limit,
        },
      );
}
