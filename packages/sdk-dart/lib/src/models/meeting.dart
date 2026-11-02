import '../json.dart';

/// Signed-in bots: the bot logs into an account (set up in your Attendee's
/// Bot Logins) before joining, so Google Meet and Teams show a named
/// participant instead of an anonymous guest. Not available for Zoom.
class SignedInBots {
  /// Describes which platforms sign in.
  const SignedInBots({
    this.googleMeet = false,
    this.teams = false,
    this.loginGroup,
  });

  /// Maps the API's JSON.
  factory SignedInBots.fromJson(Json json) => SignedInBots(
        googleMeet: readBool(json, 'google_meet'),
        teams: readBool(json, 'teams'),
        loginGroup: readStringOrNull(json, 'login_group'),
      );

  /// Sign in before joining Google Meet.
  final bool googleMeet;

  /// Sign in before joining Teams.
  final bool teams;

  /// The Attendee bot login group. Null uses the oldest for the platform.
  final String? loginGroup;

  /// The request body.
  Json toJson() => {
        'google_meet': googleMeet,
        'teams': teams,
        'login_group': loginGroup,
      };
}

/// What to store with `meetings.connectIntegration`: your own Attendee account.
class ConnectMeetingIntegration {
  /// Describes the Attendee account to connect.
  const ConnectMeetingIntegration({
    this.apiKey,
    this.baseUrl,
    this.webhookSecret,
    this.removeWebhookSecret = false,
    this.signedInBots,
  });

  /// An API key from your Attendee project. Checked with Attendee, never
  /// returned. Needed the first time and when [baseUrl] changes; null keeps
  /// the stored key.
  final String? apiKey;

  /// `https://app.attendee.dev` (the default) or your own Attendee install.
  final String? baseUrl;

  /// Your Attendee project's webhook secret, so state webhooks are signature-checked.
  final String? webhookSecret;

  /// Removes a stored webhook secret.
  final bool removeWebhookSecret;

  /// Which platforms sign the bot in. Null keeps what is stored.
  final SignedInBots? signedInBots;

  /// The request body.
  Json toJson() => {
        'provider': 'attendee',
        if (apiKey != null) 'api_key': apiKey,
        if (baseUrl != null) 'base_url': baseUrl,
        if (removeWebhookSecret)
          'webhook_secret': null
        else if (webhookSecret != null)
          'webhook_secret': webhookSecret,
        if (signedInBots != null) 'signed_in_bots': signedInBots!.toJson(),
      };
}

/// The Attendee account your agents join meetings through.
class MeetingIntegration {
  /// Builds an integration from its parts.
  const MeetingIntegration({
    required this.provider,
    required this.baseUrl,
    required this.apiKeyLast4,
    required this.webhookSecretSet,
    this.signedInBots = const SignedInBots(),
    required this.status,
    this.lastError,
    this.verifiedAt,
    this.createdAt,
    this.updatedAt,
  });

  /// Maps the API's JSON.
  factory MeetingIntegration.fromJson(Json json) => MeetingIntegration(
        provider: readString(json, 'provider'),
        baseUrl: readString(json, 'base_url'),
        apiKeyLast4: readString(json, 'api_key_last4'),
        webhookSecretSet: readBool(json, 'webhook_secret_set'),
        signedInBots:
            readObject(json, 'signed_in_bots', SignedInBots.fromJson) ??
                const SignedInBots(),
        status: readString(json, 'status'),
        lastError: readStringOrNull(json, 'last_error'),
        verifiedAt: readDateTime(json, 'verified_at'),
        createdAt: readDateTime(json, 'created_at'),
        updatedAt: readDateTime(json, 'updated_at'),
      );

  /// Always `attendee` today.
  final String provider;

  /// Your Attendee's address.
  final String baseUrl;

  /// The end of the stored key.
  final String apiKeyLast4;

  /// Whether a webhook secret is stored.
  final bool webhookSecretSet;

  /// Which platforms sign the bot in.
  final SignedInBots signedInBots;

  /// `connected` or `error`.
  final String status;

  /// What went wrong, when [status] is `error`.
  final String? lastError;

  /// When Attendee last accepted the key.
  final DateTime? verifiedAt;

  /// When it was first connected.
  final DateTime? createdAt;

  /// When it last changed.
  final DateTime? updatedAt;
}

/// What to send with `meetings.create`.
class CreateMeeting {
  /// Describes a meeting for an agent to join.
  const CreateMeeting({
    required this.agentId,
    required this.meetingUrl,
    this.botName,
    this.respondWhen,
    this.signedIn,
    this.wakeNames,
    this.leadId,
    this.metadata,
    this.maxDurationSeconds,
    this.waitingRoomTimeoutSeconds,
  });

  /// The agent that joins.
  final String agentId;

  /// A Zoom, Google Meet or Microsoft Teams join link.
  final String meetingUrl;

  /// The name shown in the meeting. Defaults to the agent's name.
  final String? botName;

  /// `addressed` (the default): speak only after its name is said.
  /// `always`: answer whatever it hears.
  final String? respondWhen;

  /// Sign the bot in before it joins (Meet and Teams). Defaults to the
  /// integration's setting for the platform; true on Zoom is refused.
  final bool? signedIn;

  /// Extra names that address the agent.
  final List<String>? wakeNames;

  /// Existing lead to attribute the meeting to.
  final String? leadId;

  /// Your own identifiers, echoed on the call and its webhooks.
  final Map<String, String>? metadata;

  /// Cap on time in the meeting once admitted, 60–14400 seconds. Defaults to 3600.
  final int? maxDurationSeconds;

  /// How long the bot waits to be admitted, 30–3600 seconds. Defaults to 600.
  final int? waitingRoomTimeoutSeconds;

  /// The request body.
  Json toJson() => omitNulls({
        'agent_id': agentId,
        'meeting_url': meetingUrl,
        'bot_name': botName,
        'respond_when': respondWhen,
        'signed_in': signedIn,
        'wake_names': wakeNames,
        'lead_id': leadId,
        'metadata': metadata,
        'max_duration_seconds': maxDurationSeconds,
        'waiting_room_timeout_seconds': waitingRoomTimeoutSeconds,
      });
}

/// An agent sent to a meeting, and where its bot is.
class Meeting {
  /// Builds a meeting from its parts.
  const Meeting({
    required this.id,
    required this.sessionId,
    required this.status,
    required this.agentId,
    required this.meetingUrl,
    required this.platform,
    required this.botName,
    required this.respondWhen,
    this.signedIn = false,
    this.leadId,
    this.botId,
    this.botState,
    this.endReason,
    this.error,
    this.durationSeconds,
    this.costMicros,
    this.metadata,
    this.createdAt,
    this.joinedAt,
    this.endedAt,
  });

  /// Maps the API's JSON.
  factory Meeting.fromJson(Json json) => Meeting(
        id: readString(json, 'id'),
        sessionId: readString(json, 'session_id'),
        status: readString(json, 'status'),
        agentId: readString(json, 'agent_id'),
        meetingUrl: readString(json, 'meeting_url'),
        platform: readString(json, 'platform'),
        botName: readString(json, 'bot_name'),
        respondWhen: readString(json, 'respond_when'),
        signedIn: readBool(json, 'signed_in'),
        leadId: readStringOrNull(json, 'lead_id'),
        botId: readStringOrNull(json, 'bot_id'),
        botState: readStringOrNull(json, 'bot_state'),
        endReason: readStringOrNull(json, 'end_reason'),
        error: readStringOrNull(json, 'error'),
        durationSeconds: readIntOrNull(json, 'duration_seconds'),
        costMicros: readIntOrNull(json, 'cost_micros'),
        metadata: readMap(json, 'metadata'),
        createdAt: readDateTime(json, 'created_at'),
        joinedAt: readDateTime(json, 'joined_at'),
        endedAt: readDateTime(json, 'ended_at'),
      );

  /// The meeting's call id: `calls.retrieve` returns the same call, with its transcript.
  final String id;

  /// `mt-…`, the call's session id.
  final String sessionId;

  /// `joining`, `waiting_room`, `in_meeting`, `ended` or `failed`.
  final String status;

  /// The agent.
  final String agentId;

  /// The join link.
  final String meetingUrl;

  /// `zoom`, `google_meet` or `teams`.
  final String platform;

  /// The name shown in the meeting.
  final String botName;

  /// `addressed` or `always`.
  final String respondWhen;

  /// Whether the bot was sent signed in.
  final bool signedIn;

  /// The lead it is attributed to.
  final String? leadId;

  /// The bot's id at your Attendee.
  final String? botId;

  /// Attendee's own last state for the bot.
  final String? botState;

  /// Why it ended.
  final String? endReason;

  /// What went wrong, when it failed.
  final String? error;

  /// Billed seconds, from when the bot was let in to the end.
  final int? durationSeconds;

  /// What it cost, once settled. Micro-USD.
  final int? costMicros;

  /// Your own identifiers.
  final Map<String, dynamic>? metadata;

  /// When it was created.
  final DateTime? createdAt;

  /// When the bot got into the meeting.
  final DateTime? joinedAt;

  /// When it ended.
  final DateTime? endedAt;
}
