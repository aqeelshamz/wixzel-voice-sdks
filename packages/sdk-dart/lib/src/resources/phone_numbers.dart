import '../models/telephony.dart';
import '../page.dart';
import '../transport.dart';

/// Phone numbers you own at your carrier, registered on a SIP trunk.
class PhoneNumbers {
  /// Binds the resource to a transport.
  const PhoneNumbers(this._transport);

  final Transport _transport;

  /// Lists phone numbers.
  Future<Page<PhoneNumber>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/phone-numbers', PhoneNumber.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Creates one.
  Future<PhoneNumber> create(CreatePhoneNumber body) =>
      _transport.request('POST', '/v1/phone-numbers', PhoneNumber.fromJson,
          body: body.toJson());

  /// Buys a number on your own carrier account, points it at the trunk and
  /// registers it. The carrier charges your account; Wixzel adds nothing.
  ///
  /// An `Idempotency-Key` is generated unless [idempotencyKey] is given;
  /// retrying with the same key never buys twice. Needs the
  /// `phone_numbers:purchase` scope.
  Future<PurchasedPhoneNumber> purchase(PurchasePhoneNumber body,
          {String? idempotencyKey}) =>
      _transport.request(
        'POST',
        '/v1/phone-numbers/purchase',
        PurchasedPhoneNumber.fromJson,
        body: body.toJson(),
        idempotent: true,
        idempotencyKey: idempotencyKey,
      );

  /// Fetches one.
  Future<PhoneNumber> retrieve(String id) => _transport.request('GET',
      '/v1/phone-numbers/${Uri.encodeComponent(id)}', PhoneNumber.fromJson);

  /// Changes one. Only the fields you set are changed.
  Future<PhoneNumber> update(String id, UpdatePhoneNumber body) =>
      _transport.request('PATCH',
          '/v1/phone-numbers/${Uri.encodeComponent(id)}', PhoneNumber.fromJson,
          body: body.toJson());

  /// Deletes one.
  Future<void> delete(String id) => _transport.requestVoid(
      'DELETE', '/v1/phone-numbers/${Uri.encodeComponent(id)}');
}
