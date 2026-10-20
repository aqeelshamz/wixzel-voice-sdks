import '../json.dart';

/// A question an agent can answer verbatim.
class KnowledgeBaseFaq {
  /// Builds a question and answer pair.
  const KnowledgeBaseFaq({required this.question, required this.answer});

  /// Parses the API's shape.
  factory KnowledgeBaseFaq.fromJson(Json json) => KnowledgeBaseFaq(
        question: readString(json, 'question'),
        answer: readString(json, 'answer'),
      );

  /// What a caller might ask.
  final String question;

  /// What the agent should say.
  final String answer;

  /// The API's shape.
  Json toJson() => {'question': question, 'answer': answer};
}

/// Facts and FAQs an agent draws on during calls.
class KnowledgeBase {
  /// Builds a knowledge base record.
  const KnowledgeBase({
    required this.id,
    required this.name,
    required this.faqs,
    required this.createdAt,
    this.updatedAt,
    this.description,
    this.basicInfo,
    this.otherInfo,
    this.sourceUrl,
  });

  /// Parses the API's shape.
  factory KnowledgeBase.fromJson(Json json) => KnowledgeBase(
        id: readString(json, 'id'),
        name: readString(json, 'name'),
        description: readStringOrNull(json, 'description'),
        basicInfo: readStringOrNull(json, 'basic_info'),
        faqs: readList(json, 'faqs', KnowledgeBaseFaq.fromJson),
        otherInfo: readStringOrNull(json, 'other_info'),
        sourceUrl: readStringOrNull(json, 'source_url'),
        createdAt: readDateTimeRequired(json, 'created_at'),
        updatedAt: readDateTime(json, 'updated_at'),
      );

  /// The knowledge base's id.
  final String id;

  /// A label for your own reference.
  final String name;

  /// What it covers.
  final String? description;

  /// Free text the agent should know: hours, address, pricing, policies.
  final String? basicInfo;

  /// Questions the agent can answer verbatim.
  final List<KnowledgeBaseFaq> faqs;

  /// Anything else.
  final String? otherInfo;

  /// The website it was imported from, or null when written by hand.
  final String? sourceUrl;

  /// When it was created. UTC.
  final DateTime createdAt;

  /// When it last changed. UTC. Null from servers older than 2026-10-20.
  final DateTime? updatedAt;
}

/// A knowledge base read from a website by `knowledgeBases.importFromWebsite`.
/// Not saved: review it, then pass it to `knowledgeBases.create`.
class KnowledgeBaseDraft {
  /// Builds a draft.
  const KnowledgeBaseDraft({
    required this.name,
    required this.description,
    required this.basicInfo,
    required this.faqs,
    required this.otherInfo,
    required this.sourceUrl,
  });

  /// Parses the API's shape.
  factory KnowledgeBaseDraft.fromJson(Json json) => KnowledgeBaseDraft(
        name: readString(json, 'name'),
        description: readString(json, 'description'),
        basicInfo: readString(json, 'basic_info'),
        faqs: readList(json, 'faqs', KnowledgeBaseFaq.fromJson),
        otherInfo: readString(json, 'other_info'),
        sourceUrl: readStringOrNull(json, 'source_url'),
      );

  /// The business's name, as the website gives it.
  final String name;

  /// Where it came from.
  final String description;

  /// What the business is and does.
  final String basicInfo;

  /// Up to 15 questions callers ask, answered from the website.
  final List<KnowledgeBaseFaq> faqs;

  /// Prices, policies and other facts.
  final String otherInfo;

  /// The website that was read; null for a draft from a file.
  final String? sourceUrl;

  /// The body that saves it as a knowledge base.
  CreateKnowledgeBase toCreate() => CreateKnowledgeBase(
        name: name,
        description: description,
        basicInfo: basicInfo,
        faqs: faqs,
        otherInfo: otherInfo,
        sourceUrl: sourceUrl,
      );
}

/// The body of `knowledgeBases.create`.
class CreateKnowledgeBase {
  /// Builds a create request.
  const CreateKnowledgeBase({
    required this.name,
    this.description,
    this.basicInfo,
    this.faqs,
    this.otherInfo,
    this.sourceUrl,
  });

  /// The website the content came from, when it was imported.
  final String? sourceUrl;

  /// A label for your own reference.
  final String name;

  /// What it covers.
  final String? description;

  /// Free text the agent should know.
  final String? basicInfo;

  /// Questions the agent can answer verbatim.
  final List<KnowledgeBaseFaq>? faqs;

  /// Anything else.
  final String? otherInfo;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'description': description,
        'basic_info': basicInfo,
        'faqs': faqs?.map((f) => f.toJson()).toList(),
        'other_info': otherInfo,
        'source_url': sourceUrl,
      });
}

/// The body of `knowledgeBases.update`. Only the fields you set are changed;
/// sending [faqs] replaces the whole list.
class UpdateKnowledgeBase {
  /// Builds a partial update.
  const UpdateKnowledgeBase({
    this.name,
    this.description,
    this.basicInfo,
    this.faqs,
    this.otherInfo,
  });

  /// A label for your own reference.
  final String? name;

  /// What it covers.
  final String? description;

  /// Free text the agent should know.
  final String? basicInfo;

  /// Questions the agent can answer verbatim. Replaces the whole list.
  final List<KnowledgeBaseFaq>? faqs;

  /// Anything else.
  final String? otherInfo;

  /// The API's shape, without the nulls.
  Json toJson() => omitNulls({
        'name': name,
        'description': description,
        'basic_info': basicInfo,
        'faqs': faqs?.map((f) => f.toJson()).toList(),
        'other_info': otherInfo,
      });
}

/// A document to add to a knowledge base. The [filename]'s extension decides
/// how it is read: .pdf, .docx, .txt, .md, .csv or .html.
class KnowledgeDocument {
  /// Builds a document from its bytes.
  const KnowledgeDocument(
      {required this.bytes, required this.filename, this.contentType});

  /// The file's contents.
  final List<int> bytes;

  /// Its name, with the extension.
  final String filename;

  /// Its media type, when known.
  final String? contentType;
}

/// A document in a knowledge base, which agents search during calls.
class KnowledgeFile {
  /// Builds a file record.
  const KnowledgeFile({
    required this.id,
    required this.knowledgeBaseId,
    required this.name,
    required this.kind,
    required this.bytes,
    required this.chars,
    required this.chunks,
    required this.status,
    required this.createdAt,
    this.pages,
    this.error,
    this.sourceUrl,
  });

  /// Parses the API's shape.
  factory KnowledgeFile.fromJson(Json json) => KnowledgeFile(
        id: readString(json, 'id'),
        knowledgeBaseId: readString(json, 'knowledge_base_id'),
        name: readString(json, 'name'),
        kind: readString(json, 'kind'),
        bytes: readInt(json, 'bytes'),
        pages: readIntOrNull(json, 'pages'),
        chars: readInt(json, 'chars'),
        chunks: readInt(json, 'chunks'),
        status: readString(json, 'status'),
        error: readStringOrNull(json, 'error'),
        sourceUrl: readStringOrNull(json, 'source_url'),
        createdAt: readDateTimeRequired(json, 'created_at'),
      );

  /// The file's id.
  final String id;

  /// The knowledge base it is in.
  final String knowledgeBaseId;

  /// Its name.
  final String name;

  /// pdf, docx, txt, md, csv or html.
  final String kind;

  /// Its size.
  final int bytes;

  /// Its page count, for paged formats.
  final int? pages;

  /// Characters of text read from it.
  final int chars;

  /// Passages the agent can search.
  final int chunks;

  /// `processing`, `ready` or `failed`.
  final String status;

  /// Why it failed, or a note on a ready file.
  final String? error;

  /// Where it was fetched from, when added by URL.
  final String? sourceUrl;

  /// When it was added. UTC.
  final DateTime createdAt;
}
