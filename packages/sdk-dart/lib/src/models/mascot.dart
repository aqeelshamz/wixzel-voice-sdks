import '../json.dart';

/// How a mascot was first made.
enum MascotSourceType {
  /// Saved from a spec someone wrote or edited.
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

/// An animated character with an agent behind it: one shape, two eyes and a
/// smile, drawn live from [spec].
class Mascot {
  /// Builds a mascot record.
  const Mascot({
    required this.id,
    required this.name,
    required this.spec,
    required this.sourceType,
    required this.createdAt,
    required this.updatedAt,
    this.status = 'ready',
    this.statusDetail,
    this.errorCode,
    this.errorMessage,
    this.role,
    this.welcomeMessage,
    this.agentId,
    this.knowledgeBaseId,
    this.publicId,
    this.sharing = const <String, dynamic>{},
    this.brandColor,
    this.siteName,
    this.sourceDescription,
    this.sourceUrl,
  });

  /// Parses the API's shape.
  factory Mascot.fromJson(Json json) {
    final source = readMap(json, 'source') ?? const <String, dynamic>{};
    final error = readMap(json, 'error');
    final brand = readMap(json, 'brand') ?? const <String, dynamic>{};
    return Mascot(
      status: readStringOrNull(json, 'status') ?? 'ready',
      statusDetail: readStringOrNull(json, 'status_detail'),
      errorCode: error == null ? null : readStringOrNull(error, 'code'),
      errorMessage: error == null ? null : readStringOrNull(error, 'message'),
      role: readStringOrNull(json, 'role'),
      welcomeMessage: readStringOrNull(json, 'welcome_message'),
      agentId: readStringOrNull(json, 'agent_id'),
      knowledgeBaseId: readStringOrNull(json, 'knowledge_base_id'),
      publicId: readStringOrNull(json, 'public_id'),
      sharing: readMap(json, 'sharing') ?? const <String, dynamic>{},
      brandColor: readStringOrNull(brand, 'primary_color'),
      siteName: readStringOrNull(brand, 'site_name'),
      id: readString(json, 'id'),
      name: readString(json, 'name'),
      spec: readMap(json, 'spec') ?? const <String, dynamic>{},
      sourceType: MascotSourceType.parse(readStringOrNull(source, 'type')),
      sourceDescription: readStringOrNull(source, 'description'),
      sourceUrl: readStringOrNull(source, 'url'),
      createdAt: readDateTimeRequired(json, 'created_at'),
      updatedAt: readDateTimeRequired(json, 'updated_at'),
    );
  }

  /// The mascot's id.
  final String id;

  /// `ready`, `building` (a generation is running; poll until it is not) or
  /// `failed` (see [errorCode] and [errorMessage]).
  final String status;

  /// While building: `reading_website`, `designing`, `writing_knowledge` or `saving`.
  final String? statusDetail;

  /// Why a build failed.
  final String? errorCode;

  /// Why a build failed, in words.
  final String? errorMessage;

  /// What it does for the business, e.g. `receptionist`.
  final String? role;

  /// What its speech bubble says before a call; null uses the agent's opening line.
  final String? welcomeMessage;

  /// The agent that talks for it. Start a realtime session with this.
  final String? agentId;

  /// What it knows.
  final String? knowledgeBaseId;

  /// The id in its share link and embed code, once sharing has been on.
  final String? publicId;

  /// Public link and embed settings, as JSON.
  final Map<String, dynamic> sharing;

  /// The colour read off its website, if it was made from one.
  final String? brandColor;

  /// The website's name, if it was made from one.
  final String? siteName;

  /// Its name.
  final String name;

  /// The whole mascot (`format: wixzel.mascot`), normalised by the API.
  /// Kept as JSON so a renderer reads it exactly as sent, including fields a
  /// newer spec version adds.
  final Map<String, dynamic> spec;

  /// How it was first made.
  final MascotSourceType sourceType;

  /// The description it was generated from, if any.
  final String? sourceDescription;

  /// The website it was generated from, if any.
  final String? sourceUrl;

  /// When it was made. UTC.
  final DateTime createdAt;

  /// When it was last changed. UTC.
  final DateTime updatedAt;
}

/// The body of `mascots.create`: a spec you wrote or edited.
class CreateMascot {
  /// Builds a create request. The spec is normalised on the server. Without
  /// [agentId], an agent and knowledge base are made for it.
  const CreateMascot(
      {required this.spec,
      this.name,
      this.role,
      this.welcomeMessage,
      this.agentId,
      this.agent,
      this.knowledge});

  /// The mascot spec, as JSON.
  final Map<String, dynamic> spec;

  /// Overrides the spec's own name.
  final String? name;

  /// What it does: `receptionist`, `support`, `sales`, `guide` or your own words.
  final String? role;

  /// What the speech bubble says before anyone talks, up to 300 characters.
  final String? welcomeMessage;

  /// Talk through an agent you already have.
  final String? agentId;

  /// `name`, `opening_message`, `persona`, `language` for the new agent.
  final Map<String, dynamic>? agent;

  /// `business_name`, `basic_info`, `faqs`, `other_info` for the new knowledge base.
  final Map<String, dynamic>? knowledge;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'spec': spec,
        'role': role,
        'welcome_message': welcomeMessage,
        'agent_id': agentId,
        'agent': agent,
        'knowledge': knowledge,
      });
}

/// The body of `mascots.update`. Only the fields you set are changed.
class UpdateMascot {
  /// Builds a partial update.
  const UpdateMascot(
      {this.name,
      this.spec,
      this.role,
      this.welcomeMessage,
      this.agentId,
      this.sharing});

  /// What its speech bubble says before a call. An empty string clears it.
  final String? welcomeMessage;

  /// A new name.
  final String? name;

  /// A whole new spec; it replaces the old one.
  final Map<String, dynamic>? spec;

  /// A new role.
  final String? role;

  /// Talk through this agent instead.
  final String? agentId;

  /// Public link and embed settings (`link`, `embed`, `embed_origins`, caps).
  /// Turning either on lets anyone call it on your credit; needs `calls:write`.
  final Map<String, dynamic>? sharing;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'spec': spec,
        'role': role,
        'welcome_message': welcomeMessage,
        'agent_id': agentId,
        'sharing': sharing,
      });
}

/// The body of `mascots.generate`. Set a description, a website, or both;
/// set neither for a random one.
class GenerateMascot {
  /// Builds a generate request.
  const GenerateMascot(
      {this.description,
      this.websiteUrl,
      this.name,
      this.role,
      this.agentId,
      this.refreshKnowledge});

  /// One of your agents to talk for the mascot. It keeps its knowledge base
  /// and the website sets only the look, unless [refreshKnowledge] is true.
  final String? agentId;

  /// With [agentId] and [websiteUrl]: rewrite that agent's knowledge base
  /// from the website. Changes what it says on phone calls too.
  final bool? refreshKnowledge;

  /// What it does: `receptionist`, `support`, `sales`, `guide` or your own words.
  final String? role;

  /// What the mascot should feel like: the brand, its tone, a colour.
  final String? description;

  /// A website to take the brand's name, colour and tone from.
  final String? websiteUrl;

  /// Overrides the name the generator picks.
  final String? name;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'description': description,
        'website_url': websiteUrl,
        'name': name,
        'role': role,
        'agent_id': agentId,
        'refresh_knowledge': refreshKnowledge,
      });
}
