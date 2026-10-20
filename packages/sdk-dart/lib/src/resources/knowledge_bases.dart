import '../models/knowledge_base.dart';
import '../page.dart';
import '../json.dart';
import '../transport.dart';

List<KnowledgeFile> _files(Json json) =>
    readList(json, 'data', KnowledgeFile.fromJson);

/// Knowledge bases: facts and FAQs an agent can draw on.
class KnowledgeBases {
  /// Binds the resource to a transport.
  const KnowledgeBases(this._transport);

  final Transport _transport;

  /// Lists knowledge bases.
  Future<Page<KnowledgeBase>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/knowledge-bases', KnowledgeBase.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Creates one.
  Future<KnowledgeBase> create(CreateKnowledgeBase body) =>
      _transport.request('POST', '/v1/knowledge-bases', KnowledgeBase.fromJson,
          body: body.toJson());

  /// Reads a website and returns a draft. Nothing is saved: review it, then
  /// save it with [create] (see [KnowledgeBaseDraft.toCreate]).
  Future<KnowledgeBaseDraft> importFromWebsite(String url) =>
      _transport.request(
          'POST', '/v1/knowledge-bases/import', KnowledgeBaseDraft.fromJson,
          body: {'url': url});

  /// Reads one document into a draft of the three fields. Nothing is saved.
  Future<KnowledgeBaseDraft> importFile(KnowledgeDocument file) =>
      _transport.request('POST', '/v1/knowledge-bases/import-file',
          KnowledgeBaseDraft.fromJson,
          multipart: MultipartBody(files: [
            MultipartFilePart(
                field: 'file',
                bytes: file.bytes,
                filename: file.filename,
                contentType: file.contentType),
          ]));

  /// The knowledge base's documents, with their status.
  Future<List<KnowledgeFile>> listFiles(String id) => _transport.request(
      'GET', '/v1/knowledge-bases/${Uri.encodeComponent(id)}/files', _files);

  /// Adds documents, up to 5 per call. Each comes back `processing`; poll
  /// [retrieveFile] until it is `ready`.
  Future<List<KnowledgeFile>> addFiles(
          String id, List<KnowledgeDocument> files) =>
      _transport.request('POST',
          '/v1/knowledge-bases/${Uri.encodeComponent(id)}/files', _files,
          multipart: MultipartBody(files: [
            for (final f in files)
              MultipartFilePart(
                  field: 'files',
                  bytes: f.bytes,
                  filename: f.filename,
                  contentType: f.contentType),
          ]));

  /// Adds a document from a public URL.
  Future<List<KnowledgeFile>> addFileFromUrl(String id, String url,
          {String? name}) =>
      _transport.request('POST',
          '/v1/knowledge-bases/${Uri.encodeComponent(id)}/files', _files,
          body: {'url': url, if (name != null) 'name': name});

  /// Fetches one file.
  Future<KnowledgeFile> retrieveFile(String id, String fileId) =>
      _transport.request(
          'GET',
          '/v1/knowledge-bases/${Uri.encodeComponent(id)}/files/${Uri.encodeComponent(fileId)}',
          KnowledgeFile.fromJson);

  /// Removes a file and what agents could find in it.
  Future<void> deleteFile(String id, String fileId) => _transport.requestVoid(
      'DELETE',
      '/v1/knowledge-bases/${Uri.encodeComponent(id)}/files/${Uri.encodeComponent(fileId)}');

  /// Fetches one.
  Future<KnowledgeBase> retrieve(String id) => _transport.request('GET',
      '/v1/knowledge-bases/${Uri.encodeComponent(id)}', KnowledgeBase.fromJson);

  /// Changes one. Only the fields you set are changed.
  Future<KnowledgeBase> update(String id, UpdateKnowledgeBase body) =>
      _transport.request(
          'PATCH',
          '/v1/knowledge-bases/${Uri.encodeComponent(id)}',
          KnowledgeBase.fromJson,
          body: body.toJson());

  /// Deletes one.
  Future<void> delete(String id) => _transport.requestVoid(
      'DELETE', '/v1/knowledge-bases/${Uri.encodeComponent(id)}');
}
