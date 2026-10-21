import '../json.dart';
import 'voice.dart';

/// A voice agent: a prompt plus a voice engine, with one [mascot].
class Agent {
  /// Builds an agent record.
  const Agent({
    required this.id,
    required this.name,
    required this.systemPrompt,
    required this.voice,
    required this.language,
    required this.appointmentBookingEnabled,
    required this.createdAt,
    required this.mascot,
    this.openingMessage,
    this.knowledgeBaseId,
    this.outboundPhoneNumberId,
    this.mcpServerIds = const [],
    this.toolIds = const [],
  });

  /// Parses the API's shape.
  factory Agent.fromJson(Json json) => Agent(
        id: readString(json, 'id'),
        name: readString(json, 'name'),
        systemPrompt: readString(json, 'system_prompt'),
        openingMessage: readStringOrNull(json, 'opening_message'),
        voice: readObject(json, 'voice', VoiceConfig.fromJson) ??
            const VoiceConfig(),
        language: readString(json, 'language'),
        knowledgeBaseId: readStringOrNull(json, 'knowledge_base_id'),
        outboundPhoneNumberId:
            readStringOrNull(json, 'outbound_phone_number_id'),
        appointmentBookingEnabled:
            readBool(json, 'appointment_booking_enabled'),
        mcpServerIds: readStringList(json, 'mcp_server_ids'),
        toolIds: readStringList(json, 'tool_ids'),
        mascot: readObject(json, 'mascot', AgentMascot.fromJson) ??
            AgentMascot.empty,
        createdAt: readDateTimeRequired(json, 'created_at'),
      );

  /// The agent's id.
  final String id;

  /// A label for your own reference.
  final String name;

  /// The agent's instructions. Spoken conversation, so short and concrete.
  final String systemPrompt;

  /// Spoken as soon as the call connects. Supports `{{name}}` merge fields.
  final String? openingMessage;

  /// The voice engine.
  final VoiceConfig voice;

  /// BCP-47 tag for the conversation.
  final String language;

  /// A knowledge base the agent draws on, if any.
  final String? knowledgeBaseId;

  /// Default caller id for outbound calls placed with this agent.
  final String? outboundPhoneNumberId;

  /// Whether the agent may book appointments during a call.
  final bool appointmentBookingEnabled;

  /// MCP servers whose enabled tools the agent may use during a call.
  final List<String> mcpServerIds;

  /// Your own tools the agent may use.
  final List<String> toolIds;

  /// The agent's animated face. Every agent has one; an answer without it
  /// reads as [AgentMascot.empty].
  final AgentMascot mascot;

  /// When the agent was created. UTC.
  final DateTime createdAt;
}

/// How a mascot was first made.
enum MascotSourceType {
  /// Saved from a spec someone wrote or edited, or the default one.
  manual('manual'),

  /// Generated from a description.
  description('description'),

  /// Generated from a website.
  website('website'),

  /// Generated at random.
  surprise('surprise'),

  /// A value this version of the SDK does not know.
  unknown('unknown');

  const MascotSourceType(this.value);

  /// The wire value.
  final String value;

  /// Maps a wire value, falling back to [MascotSourceType.unknown].
  static MascotSourceType parse(String? raw) =>
      MascotSourceType.values.firstWhere((v) => v.value == raw,
          orElse: () => MascotSourceType.unknown);
}

/// An agent's mascot: one shape, two eyes and a smile, drawn live from
/// [spec], for the share link, the website widget and your own apps.
class AgentMascot {
  /// Builds a mascot record.
  const AgentMascot({
    required this.spec,
    required this.updatedAt,
    this.status = 'ready',
    this.statusDetail,
    this.errorCode,
    this.errorMessage,
    this.welcomeMessage,
    this.sourceType = MascotSourceType.unknown,
    this.sourceDescription,
    this.sourceUrl,
    this.brandColor,
    this.siteName,
    this.publicId,
    this.sharing = const <String, dynamic>{},
  });

  /// What an agent answer without a `mascot` reads as: no spec, `ready`.
  static final AgentMascot empty = AgentMascot(
    spec: const <String, dynamic>{},
    updatedAt: DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
  );

  /// Parses the API's shape.
  factory AgentMascot.fromJson(Json json) {
    final source = readMap(json, 'source') ?? const <String, dynamic>{};
    final error = readMap(json, 'error');
    final brand = readMap(json, 'brand') ?? const <String, dynamic>{};
    return AgentMascot(
      spec: readMap(json, 'spec') ?? const <String, dynamic>{},
      welcomeMessage: readStringOrNull(json, 'welcome_message'),
      status: readStringOrNull(json, 'status') ?? 'ready',
      statusDetail: readStringOrNull(json, 'status_detail'),
      errorCode: error == null ? null : readStringOrNull(error, 'code'),
      errorMessage: error == null ? null : readStringOrNull(error, 'message'),
      sourceType: MascotSourceType.parse(readStringOrNull(source, 'type')),
      sourceDescription: readStringOrNull(source, 'description'),
      sourceUrl: readStringOrNull(source, 'url'),
      brandColor: readStringOrNull(brand, 'primary_color'),
      siteName: readStringOrNull(brand, 'site_name'),
      publicId: readStringOrNull(json, 'public_id'),
      sharing: readMap(json, 'sharing') ?? const <String, dynamic>{},
      updatedAt: readDateTimeRequired(json, 'updated_at'),
    );
  }

  /// The whole mascot (`format: wixzel.mascot`), normalised by the API.
  /// Kept as JSON so a renderer reads it exactly as sent, including fields a
  /// newer spec version adds.
  final Map<String, dynamic> spec;

  /// What its speech bubble says before a call; null uses the agent's
  /// opening line.
  final String? welcomeMessage;

  /// `ready`, `building` (a generation is running; poll the agent until it
  /// is not) or `failed` (see [errorCode] and [errorMessage]).
  final String status;

  /// While building: `reading_website`, `designing`, `writing_knowledge` or
  /// `saving`.
  final String? statusDetail;

  /// Why the last build failed.
  final String? errorCode;

  /// Why the last build failed, in words.
  final String? errorMessage;

  /// How it was first made.
  final MascotSourceType sourceType;

  /// The description it was generated from, if any.
  final String? sourceDescription;

  /// The website it was generated from, if any.
  final String? sourceUrl;

  /// The colour read off its website, if it was made from one.
  final String? brandColor;

  /// The website's name, if it was made from one.
  final String? siteName;

  /// The id in its share link and embed code, once sharing has been on.
  final String? publicId;

  /// Public link and embed settings (`link`, `embed`, `embed_origins` and
  /// the caps), as JSON.
  final Map<String, dynamic> sharing;

  /// When it was last changed. UTC.
  final DateTime updatedAt;

  /// True while a generation runs.
  bool get building => status == 'building';

  /// True when the share link or the website widget is on.
  bool get shared => sharing['link'] == true || sharing['embed'] == true;
}

/// A mascot for `agents.create`. Leave it out for the default green Wixzel
/// mascot.
class AgentMascotInput {
  /// Builds a mascot for a new agent.
  const AgentMascotInput({this.spec, this.welcomeMessage});

  /// The mascot spec, as JSON. Normalised on the server.
  final Map<String, dynamic>? spec;

  /// What the speech bubble says before a call, up to 300 characters.
  final String? welcomeMessage;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'spec': spec,
        'welcome_message': welcomeMessage,
      });
}

/// The body of `agents.create`.
class CreateAgent {
  /// Builds a create-agent request.
  const CreateAgent({
    required this.name,
    required this.systemPrompt,
    required this.openingMessage,
    required this.voice,
    this.language,
    this.knowledgeBaseId,
    this.outboundPhoneNumberId,
    this.appointmentBookingEnabled,
    this.mcpServerIds,
    this.toolIds,
    this.mascot,
  });

  /// A label for your own reference.
  final String name;

  /// The agent's instructions.
  final String systemPrompt;

  /// Spoken as soon as the call connects. Required: an agent without one
  /// answers in silence.
  final String openingMessage;

  /// The voice engine. Pick models from `engines.list()`.
  final VoiceConfig voice;

  /// BCP-47 tag for the conversation.
  final String? language;

  /// A knowledge base the agent may draw on.
  final String? knowledgeBaseId;

  /// Default caller id for outbound calls.
  final String? outboundPhoneNumberId;

  /// Let the agent book appointments during a call.
  final bool? appointmentBookingEnabled;

  /// MCP servers the agent may use during a call, at most five.
  final List<String>? mcpServerIds;

  /// Your own tools the agent may use. Replaces the list.
  final List<String>? toolIds;

  /// Its mascot. Without it the agent gets the default green Wixzel mascot.
  final AgentMascotInput? mascot;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'system_prompt': systemPrompt,
        'opening_message': openingMessage,
        'voice': voice.toJson(),
        'language': language,
        'knowledge_base_id': knowledgeBaseId,
        'outbound_phone_number_id': outboundPhoneNumberId,
        'appointment_booking_enabled': appointmentBookingEnabled,
        'mcp_server_ids': mcpServerIds,
        'tool_ids': toolIds,
        'mascot': mascot?.toJson(),
      });
}

/// The body of `agents.update`. Only the fields you set are changed.
class UpdateAgent {
  /// Builds a partial update.
  const UpdateAgent({
    this.name,
    this.systemPrompt,
    this.openingMessage,
    this.voice,
    this.language,
    this.knowledgeBaseId,
    this.outboundPhoneNumberId,
    this.appointmentBookingEnabled,
    this.mcpServerIds,
    this.toolIds,
    this.clearKnowledgeBase = false,
  });

  /// A label for your own reference.
  final String? name;

  /// The agent's instructions.
  final String? systemPrompt;

  /// Spoken as soon as the call connects.
  final String? openingMessage;

  /// True to stop the agent using a knowledge base. Wins over
  /// [knowledgeBaseId].
  final bool clearKnowledgeBase;

  /// The voice engine. Sending this replaces the whole object.
  final VoiceConfig? voice;

  /// BCP-47 tag for the conversation.
  final String? language;

  /// A knowledge base the agent may draw on.
  final String? knowledgeBaseId;

  /// Default caller id for outbound calls.
  final String? outboundPhoneNumberId;

  /// Whether the agent may book appointments.
  final bool? appointmentBookingEnabled;

  /// MCP servers the agent may use during a call. Replaces the list; send
  /// an empty list to remove them all.
  final List<String>? mcpServerIds;

  /// Your own tools the agent may use. Replaces the list.
  final List<String>? toolIds;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'system_prompt': systemPrompt,
        'opening_message': openingMessage,
        'voice': voice?.toJson(),
        'language': language,
        'knowledge_base_id': knowledgeBaseId,
        'outbound_phone_number_id': outboundPhoneNumberId,
        'appointment_booking_enabled': appointmentBookingEnabled,
        'mcp_server_ids': mcpServerIds,
        'tool_ids': toolIds,
      })
        ..addAll(clearKnowledgeBase ? {'knowledge_base_id': null} : {});
}

/// A test call: ring a number and have the agent speak one phrase.
///
/// A probe, not a conversation. It answers "is the trunk configured and does
/// this agent sound right" in seconds, and it rings a real phone and spends
/// real credit doing it.
class TestCall {
  /// Builds a test-call request.
  const TestCall({
    required this.to,
    this.fromNumberId,
    this.phrase,
  });

  /// Destination in E.164 form, e.g. `+14155551234`. A real phone rings.
  final String to;

  /// Defaults to the agent's own outbound number.
  final String? fromNumberId;

  /// What to say. Defaults to the agent's opening message, which is usually
  /// what you want to hear.
  final String? phrase;

  /// The API's wire shape.
  Json toJson() => omitNulls({
        'to': to,
        'from_number_id': fromNumberId,
        'phrase': phrase,
      });
}

/// The body of `agents.generate`. Set a website, a description, or both.
class GenerateAgent {
  /// Builds a generate request.
  const GenerateAgent(
      {this.websiteUrl, this.description, this.name, this.role});

  /// A website to take the business's name, colour, tone and facts from.
  /// Its pages become the agent's knowledge base.
  final String? websiteUrl;

  /// The business and how it should come across: the brand, its tone, a
  /// colour.
  final String? description;

  /// What the agent calls itself. Without it, the generator picks a name.
  final String? name;

  /// `receptionist`, `support`, `sales`, `guide` or your own words.
  final String? role;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'website_url': websiteUrl,
        'description': description,
        'name': name,
        'role': role,
      });
}

/// The body of `agents.updateMascot`. Only the fields you set are changed.
class UpdateAgentMascot {
  /// Builds a partial update.
  const UpdateAgentMascot({
    this.spec,
    this.welcomeMessage,
    this.clearWelcomeMessage = false,
    this.sharing,
  });

  /// A whole new spec; it replaces the old one.
  final Map<String, dynamic>? spec;

  /// What its speech bubble says before a call, up to 300 characters.
  final String? welcomeMessage;

  /// True to go back to the agent's opening line. Wins over
  /// [welcomeMessage].
  final bool clearWelcomeMessage;

  /// Public link and embed settings (`link`, `embed`, `embed_origins`,
  /// caps). Turning either on lets anyone call the agent on your credit;
  /// needs `calls:write`.
  final Map<String, dynamic>? sharing;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'spec': spec,
        'welcome_message': welcomeMessage,
        'sharing': sharing,
      })
        ..addAll(clearWelcomeMessage ? {'welcome_message': null} : {});
}

/// The body of `agents.generateMascot`. Set a website, a description, or
/// both; set neither for a random look. The agent's prompt is not changed.
class GenerateAgentMascot {
  /// Builds a generate request.
  const GenerateAgentMascot(
      {this.websiteUrl, this.description, this.refreshKnowledge});

  /// A website to take the brand's name, colour and tone from.
  final String? websiteUrl;

  /// What the mascot should feel like: the brand, its tone, a colour.
  final String? description;

  /// With [websiteUrl]: rewrite the agent's knowledge base from the website.
  /// This also changes what it says on phone calls.
  final bool? refreshKnowledge;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'website_url': websiteUrl,
        'description': description,
        'refresh_knowledge': refreshKnowledge,
      });
}
