import '../json.dart';
import 'call.dart';

/// How a caller reached the agent.
enum CallerKind {
  /// From a browser: the share link or the website widget.
  web('web'),

  /// From the Wixzel Voice app.
  app('app'),

  /// By phone, to one of your numbers.
  phone('phone'),

  /// A value this version of the SDK does not know.
  unknown('unknown');

  const CallerKind(this.value);

  /// The wire value.
  final String value;

  /// Maps a wire value, falling back to [CallerKind.unknown].
  static CallerKind parse(String? raw) => CallerKind.values
      .firstWhere((v) => v.value == raw, orElse: () => CallerKind.unknown);
}

/// One person who called one agent: by Google sign-in, app account, phone
/// number or browser. Their calls are `calls.list(callerId: id)`.
class Caller {
  /// Builds a caller record.
  const Caller({
    required this.id,
    required this.agentId,
    required this.kind,
    this.name,
    this.email,
    this.phone,
    this.verifiedBy,
    this.location = const CallerLocation(),
    this.platform = const CallerPlatform(),
    this.pageUrl,
    this.callCount = 0,
    this.blocked = false,
    this.blockedAt,
    this.firstSeenAt,
    this.lastSeenAt,
  });

  /// Parses the API's shape.
  factory Caller.fromJson(Json json) => Caller(
        id: readString(json, 'id'),
        agentId: readString(json, 'agent_id'),
        kind: CallerKind.parse(readStringOrNull(json, 'kind')),
        name: readStringOrNull(json, 'name'),
        email: readStringOrNull(json, 'email'),
        phone: readStringOrNull(json, 'phone'),
        verifiedBy:
            CallerVerification.parse(readStringOrNull(json, 'verified_by')),
        location: readObject(json, 'location', CallerLocation.fromJson) ??
            const CallerLocation(),
        platform: readObject(json, 'platform', CallerPlatform.fromJson) ??
            const CallerPlatform(),
        pageUrl: readStringOrNull(json, 'page_url'),
        callCount: readInt(json, 'call_count'),
        blocked: readBool(json, 'blocked'),
        blockedAt: readDateTime(json, 'blocked_at'),
        firstSeenAt: readDateTime(json, 'first_seen_at'),
        lastSeenAt: readDateTime(json, 'last_seen_at'),
      );

  /// The caller's id.
  final String id;

  /// The agent they called.
  final String agentId;

  /// From a browser, the app, or a phone.
  final CallerKind kind;

  /// Their name, when they gave one.
  final String? name;

  /// Their email, when they gave one.
  final String? email;

  /// Their phone number, when known.
  final String? phone;

  /// How the name and contact were learned. Null when they gave none.
  final CallerVerification? verifiedBy;

  /// Roughly where they last called from.
  final CallerLocation location;

  /// What they last called on.
  final CallerPlatform platform;

  /// The page their last website widget call was made from.
  final String? pageUrl;

  /// How many calls they have made to this agent.
  final int callCount;

  /// A blocked caller cannot call this agent again: not from its share
  /// link, its website widget, the app, or by phone.
  final bool blocked;

  /// When they were blocked. UTC.
  final DateTime? blockedAt;

  /// Their first call. UTC.
  final DateTime? firstSeenAt;

  /// Their latest call. UTC.
  final DateTime? lastSeenAt;
}

/// The body of `callers.update`: block or unblock a caller.
class UpdateCaller {
  /// Builds the update. `blocked: true` blocks the caller for its agent.
  const UpdateCaller({required this.blocked});

  /// Block (true) or unblock (false).
  final bool blocked;

  /// The API's shape.
  Json toJson() => {'blocked': blocked};
}
