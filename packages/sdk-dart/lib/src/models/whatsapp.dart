import '../json.dart';

/// How an agent behaves on a WhatsApp number.
class WhatsAppAccountSettings {
  /// Builds settings. Unset fields are left unchanged on update.
  const WhatsAppAccountSettings({
    this.messagingEnabled,
    this.voiceNoteReplies,
    this.typingIndicator,
    this.inactivityMinutes,
    this.offlineReply,
    this.humanPauseMinutes,
  });

  /// Parses the API's shape.
  factory WhatsAppAccountSettings.fromJson(Json json) =>
      WhatsAppAccountSettings(
        messagingEnabled: readBoolOrNull(json, 'messaging_enabled'),
        voiceNoteReplies: readBoolOrNull(json, 'voice_note_replies'),
        typingIndicator: readBoolOrNull(json, 'typing_indicator'),
        inactivityMinutes: readIntOrNull(json, 'inactivity_minutes'),
        offlineReply: readStringOrNull(json, 'offline_reply'),
        humanPauseMinutes: readIntOrNull(json, 'human_pause_minutes'),
      );

  /// Whether the agent answers messages.
  final bool? messagingEnabled;

  /// Answer a voice note with a voice note, on engines that can.
  final bool? voiceNoteReplies;

  /// Mark messages read and show "typing…" while the agent works.
  final bool? typingIndicator;

  /// Minutes of quiet after which a conversation closes.
  final int? inactivityMinutes;

  /// Sent instead of an AI reply when the balance is too low.
  final String? offlineReply;

  /// How long the agent waits after a person replies from the Business app.
  final int? humanPauseMinutes;

  /// The wire shape, without unset fields.
  Json toJson() => omitNulls({
        'messaging_enabled': messagingEnabled,
        'voice_note_replies': voiceNoteReplies,
        'typing_indicator': typingIndicator,
        'inactivity_minutes': inactivityMinutes,
        'offline_reply': offlineReply,
        'human_pause_minutes': humanPauseMinutes,
      });
}

/// A WhatsApp business number connected through Meta's Cloud API.
class WhatsAppAccount {
  /// Builds a record.
  const WhatsAppAccount({
    required this.id,
    required this.name,
    required this.displayPhoneNumber,
    required this.verifiedName,
    required this.phoneNumberId,
    required this.wabaId,
    required this.qualityRating,
    required this.connection,
    required this.coexistence,
    required this.status,
    required this.webhookStatus,
    required this.webhookUrl,
    required this.settings,
    required this.createdAt,
    this.messagingLimitTier,
    this.lastError,
    this.webhookLastReceivedAt,
    this.inboundAgentId,
    this.verifyToken,
  });

  /// Parses the API's shape.
  factory WhatsAppAccount.fromJson(Json json) {
    final webhook = readMap(json, 'webhook') ?? const {};
    return WhatsAppAccount(
      id: readString(json, 'id'),
      name: readString(json, 'name'),
      displayPhoneNumber: readString(json, 'display_phone_number'),
      verifiedName: readString(json, 'verified_name'),
      phoneNumberId: readString(json, 'phone_number_id'),
      wabaId: readString(json, 'waba_id'),
      qualityRating: readString(json, 'quality_rating'),
      messagingLimitTier: readStringOrNull(json, 'messaging_limit_tier'),
      connection: readString(json, 'connection'),
      coexistence: readBool(json, 'coexistence'),
      status: readString(json, 'status'),
      lastError: readStringOrNull(json, 'last_error'),
      webhookStatus: readString(webhook, 'status'),
      webhookLastReceivedAt: readDateTime(webhook, 'last_received_at'),
      webhookUrl: readString(webhook, 'url'),
      inboundAgentId: readStringOrNull(json, 'inbound_agent_id'),
      settings: WhatsAppAccountSettings.fromJson(
          readMap(json, 'settings') ?? const {}),
      createdAt: readDateTimeRequired(json, 'created_at'),
      verifyToken: readStringOrNull(json, 'verify_token'),
    );
  }

  /// The record's id.
  final String id;

  /// Your label.
  final String name;

  /// The number as WhatsApp shows it.
  final String displayPhoneNumber;

  /// The business name WhatsApp shows.
  final String verifiedName;

  /// Meta's id for the number.
  final String phoneNumberId;

  /// Meta's id for the WhatsApp Business Account.
  final String wabaId;

  /// GREEN, YELLOW, RED or UNKNOWN.
  final String qualityRating;

  /// How many people it may start conversations with per day.
  final String? messagingLimitTier;

  /// `embedded_signup` or `manual`.
  final String connection;

  /// Whether the number also stays on the WhatsApp Business app.
  final bool coexistence;

  /// `connected`, `error` or `disconnected`.
  final String status;

  /// What went wrong last, in words.
  final String? lastError;

  /// `ok` once Meta's webhooks have arrived.
  final String webhookStatus;

  /// When the last webhook arrived. UTC.
  final DateTime? webhookLastReceivedAt;

  /// Where Meta sends this number's webhooks.
  final String webhookUrl;

  /// The agent that answers it, if any.
  final String? inboundAgentId;

  /// How the agent behaves on it.
  final WhatsAppAccountSettings settings;

  /// When it was connected. UTC.
  final DateTime createdAt;

  /// Shown once, when a manual account is created.
  final String? verifyToken;
}

/// Connecting a number with your own Meta app.
class CreateWhatsAppAccount {
  /// Builds the request.
  const CreateWhatsAppAccount({
    required this.accessToken,
    required this.phoneNumberId,
    required this.wabaId,
    required this.appSecret,
    this.name,
    this.inboundAgentId,
  });

  /// A permanent access token.
  final String accessToken;

  /// The number's id from WhatsApp > API Setup.
  final String phoneNumberId;

  /// The WhatsApp Business Account id.
  final String wabaId;

  /// The Meta app's secret.
  final String appSecret;

  /// A label.
  final String? name;

  /// The agent that answers it.
  final String? inboundAgentId;

  /// The wire shape.
  Json toJson() => omitNulls({
        'access_token': accessToken,
        'phone_number_id': phoneNumberId,
        'waba_id': wabaId,
        'app_secret': appSecret,
        'name': name,
        'inbound_agent_id': inboundAgentId,
      });
}

/// Changing a WhatsApp number. Unset fields are left as they are.
class UpdateWhatsAppAccount {
  /// Builds the request. Set [clearInboundAgent] to stop answering.
  const UpdateWhatsAppAccount(
      {this.name,
      this.inboundAgentId,
      this.clearInboundAgent = false,
      this.settings});

  /// A label.
  final String? name;

  /// The agent that answers it.
  final String? inboundAgentId;

  /// Send `inbound_agent_id: null`.
  final bool clearInboundAgent;

  /// Settings to change.
  final WhatsAppAccountSettings? settings;

  /// The wire shape.
  Json toJson() => {
        ...omitNulls({'name': name, 'inbound_agent_id': inboundAgentId}),
        if (clearInboundAgent) 'inbound_agent_id': null,
        if (settings != null) 'settings': settings!.toJson(),
      };
}

/// A message template, approved in WhatsApp Manager.
class WhatsAppTemplate {
  /// Builds a record.
  const WhatsAppTemplate({
    required this.id,
    required this.name,
    required this.language,
    required this.body,
    required this.parameterCount,
    this.category,
    this.status,
  });

  /// Parses the API's shape.
  factory WhatsAppTemplate.fromJson(Json json) => WhatsAppTemplate(
        id: readString(json, 'id'),
        name: readString(json, 'name'),
        language: readString(json, 'language'),
        category: readStringOrNull(json, 'category'),
        status: readStringOrNull(json, 'status'),
        body: readString(json, 'body'),
        parameterCount: readInt(json, 'parameter_count'),
      );

  /// The record's id.
  final String id;

  /// The template's name.
  final String name;

  /// Its language code, e.g. `en_US`.
  final String language;

  /// MARKETING, UTILITY or AUTHENTICATION.
  final String? category;

  /// APPROVED, PENDING, REJECTED…
  final String? status;

  /// The body, with placeholders.
  final String body;

  /// How many values the body takes.
  final int parameterCount;
}

/// A template to send.
class WhatsAppTemplateSend {
  /// Builds one.
  const WhatsAppTemplateSend(
      {required this.name, this.language, this.parameters});

  /// The template's name.
  final String name;

  /// Its language code.
  final String? language;

  /// Values for its placeholders, in order.
  final List<String>? parameters;

  /// The wire shape.
  Json toJson() =>
      omitNulls({'name': name, 'language': language, 'parameters': parameters});
}

/// Sending one WhatsApp message: exactly one of [text], [template] or
/// [knowledgeFileId].
class SendWhatsAppMessage {
  /// Builds the request.
  const SendWhatsAppMessage({
    required this.accountId,
    required this.to,
    this.text,
    this.template,
    this.knowledgeFileId,
    this.caption,
    this.sendAt,
  });

  /// The number to send from.
  final String accountId;

  /// The recipient, with country code.
  final String to;

  /// Free text, inside the 24-hour window.
  final String? text;

  /// An approved template.
  final WhatsAppTemplateSend? template;

  /// A knowledge-base file whose original was kept.
  final String? knowledgeFileId;

  /// A line sent with a file.
  final String? caption;

  /// When to send it, to schedule it.
  final DateTime? sendAt;

  /// The wire shape.
  Json toJson() => omitNulls({
        'account_id': accountId,
        'to': to,
        'text': text,
        'template': template?.toJson(),
        'knowledge_file_id': knowledgeFileId,
        'caption': caption,
        'send_at': sendAt == null ? null : isoUtc(sendAt!),
      });
}

/// A template to write and submit to Meta for review.
class CreateWhatsAppTemplate {
  /// Builds the request.
  const CreateWhatsAppTemplate({
    required this.accountId,
    required this.name,
    required this.category,
    required this.body,
    this.language,
    this.header,
    this.examples = const [],
    this.footer,
  });

  /// The number whose account will own the template.
  final String accountId;

  /// Lowercase letters, digits and underscores, e.g. `visit_reminder`.
  final String name;

  /// `UTILITY` or `MARKETING`.
  final String category;

  /// The message, with `{{1}}`, `{{2}}`, … for values.
  final String body;

  /// A WhatsApp language code; `en_US` when null.
  final String? language;

  /// An optional bold first line.
  final String? header;

  /// One sample value per placeholder, in order.
  final List<String> examples;

  /// An optional small last line.
  final String? footer;

  /// The wire shape.
  Json toJson() => omitNulls({
        'account_id': accountId,
        'name': name,
        'category': category,
        'body': body,
        'language': language,
        'header': header,
        'examples': examples,
        'footer': footer,
      });
}

/// One WhatsApp message, in or out.
class WhatsAppMessage {
  /// Builds a record.
  const WhatsAppMessage({
    required this.id,
    required this.direction,
    required this.type,
    required this.text,
    required this.origin,
    required this.status,
    required this.metaCostMicros,
    required this.chargedMicros,
    required this.createdAt,
    this.conversationId,
    this.transcript,
  });

  /// Parses the API's shape.
  factory WhatsAppMessage.fromJson(Json json) => WhatsAppMessage(
        id: readString(json, 'id'),
        conversationId: readStringOrNull(json, 'conversation_id'),
        direction: readString(json, 'direction'),
        type: readString(json, 'type'),
        text: readString(json, 'text'),
        transcript: readStringOrNull(json, 'transcript'),
        origin: readString(json, 'origin'),
        status: readString(json, 'status'),
        metaCostMicros: readInt(json, 'meta_cost_micros'),
        chargedMicros: readInt(json, 'charged_micros'),
        createdAt: readDateTimeRequired(json, 'created_at'),
      );

  /// The record's id.
  final String id;

  /// The conversation it belongs to.
  final String? conversationId;

  /// `in` or `out`.
  final String direction;

  /// text, image, audio, template…
  final String type;

  /// Its text or caption.
  final String text;

  /// A voice note's transcript, or the option tapped.
  final String? transcript;

  /// Who sent it.
  final String origin;

  /// received, accepted, sent, delivered, read or failed.
  final String status;

  /// Meta's list rate for it, as an estimate. Micro-USD.
  final int metaCostMicros;

  /// What was taken from credit for it. Micro-USD.
  final int chargedMicros;

  /// When it was stored. UTC.
  final DateTime createdAt;
}

/// The result of sending: sent now, or scheduled.
class WhatsAppSendResult {
  /// Builds a result.
  const WhatsAppSendResult(
      {required this.status, this.message, this.scheduledMessage});

  /// Parses the API's shape.
  factory WhatsAppSendResult.fromJson(Json json) => WhatsAppSendResult(
        status: readString(json, 'status'),
        message: readObject(json, 'message', WhatsAppMessage.fromJson),
        scheduledMessage: readObject(
            json, 'scheduled_message', ScheduledWhatsAppMessage.fromJson),
      );

  /// `sent` or `scheduled`.
  final String status;

  /// The message, when sent now.
  final WhatsAppMessage? message;

  /// The scheduled send, when scheduled.
  final ScheduledWhatsAppMessage? scheduledMessage;
}

/// One chat between a person and an agent.
class WhatsAppConversation {
  /// Builds a record.
  const WhatsAppConversation({
    required this.id,
    required this.accountId,
    required this.contactWaId,
    required this.contactName,
    required this.status,
    required this.startedAt,
    required this.lastMessageAt,
    required this.messageCount,
    required this.chargedMicros,
    required this.metaCostMicros,
    required this.messages,
    this.agentId,
    this.closedReason,
  });

  /// Parses the API's shape.
  factory WhatsAppConversation.fromJson(Json json) {
    final contact = readMap(json, 'contact') ?? const {};
    return WhatsAppConversation(
      id: readString(json, 'id'),
      accountId: readString(json, 'account_id'),
      agentId: readStringOrNull(json, 'agent_id'),
      contactWaId: readString(contact, 'wa_id'),
      contactName: readString(contact, 'name'),
      status: readString(json, 'status'),
      startedAt: readDateTimeRequired(json, 'started_at'),
      lastMessageAt: readDateTimeRequired(json, 'last_message_at'),
      closedReason: readStringOrNull(json, 'closed_reason'),
      messageCount: readInt(json, 'message_count'),
      chargedMicros: readInt(json, 'charged_micros'),
      metaCostMicros: readInt(json, 'meta_cost_micros'),
      messages: readList(json, 'messages', WhatsAppMessage.fromJson),
    );
  }

  /// The record's id.
  final String id;

  /// The number it is on.
  final String accountId;

  /// The agent that answered.
  final String? agentId;

  /// The person's WhatsApp number.
  final String contactWaId;

  /// The name on their WhatsApp profile.
  final String contactName;

  /// `open` or `closed`.
  final String status;

  /// When it started. UTC.
  final DateTime startedAt;

  /// When the last message was. UTC.
  final DateTime lastMessageAt;

  /// Why it closed.
  final String? closedReason;

  /// How many messages it has.
  final int messageCount;

  /// What it cost from credit. Micro-USD.
  final int chargedMicros;

  /// Meta's estimated fee. Micro-USD.
  final int metaCostMicros;

  /// Its messages, oldest first, when fetched one at a time.
  final List<WhatsAppMessage> messages;
}

/// A WhatsApp message waiting to be sent.
class ScheduledWhatsAppMessage {
  /// Builds a record.
  const ScheduledWhatsAppMessage({
    required this.id,
    required this.to,
    required this.purpose,
    required this.sendAt,
    required this.status,
    this.lastError,
    this.text,
  });

  /// Parses the API's shape.
  factory ScheduledWhatsAppMessage.fromJson(Json json) =>
      ScheduledWhatsAppMessage(
        id: readString(json, 'id'),
        to: readString(json, 'to'),
        purpose: readString(json, 'purpose'),
        sendAt: readDateTimeRequired(json, 'send_at'),
        status: readString(json, 'status'),
        lastError: readStringOrNull(json, 'last_error'),
        text: readStringOrNull(json, 'text'),
      );

  /// The record's id.
  final String id;

  /// The recipient.
  final String to;

  /// reminder, follow_up, booking_confirmation or api.
  final String purpose;

  /// When it goes. UTC.
  final DateTime sendAt;

  /// pending, sending, sent, failed or canceled.
  final String status;

  /// Why it failed.
  final String? lastError;

  /// Its text, when it is free text.
  final String? text;
}
