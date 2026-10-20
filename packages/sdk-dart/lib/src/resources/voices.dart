import 'dart:typed_data';

import '../models/cloned_voice.dart';
import '../page.dart';
import '../transport.dart';

/// Voices: clones of a real person's voice, for an agent's `TtsConfig.voice`.
class Voices {
  /// Binds the resource to a transport.
  const Voices(this._transport);

  final Transport _transport;

  /// Lists your cloned voices.
  Future<Page<Voice>> list(
          {int? limit, String? startingAfter, String? endingBefore}) =>
      _transport.list('/v1/voices', Voice.fromJson, query: {
        'limit': limit,
        'starting_after': startingAfter,
        'ending_before': endingBefore,
      });

  /// Makes a clone, and charges a one-off fee from credit.
  ///
  /// Recordings given as files go up as `multipart/form-data`; links go as
  /// JSON. There is no idempotency key, so the SDK does not retry this on an
  /// ambiguous failure: list the voices before trying again.
  Future<Voice> create(CreateVoice body) {
    final files = body.files;
    if (files == null) {
      return _transport.request('POST', '/v1/voices', Voice.fromJson,
          body: body.toJson());
    }
    return _transport.request('POST', '/v1/voices', Voice.fromJson,
        multipart: MultipartBody(fields: body.toFields(), files: [
          for (final sample in files)
            MultipartFilePart(
              field: 'files',
              bytes: sample.bytes,
              filename: sample.filename,
              contentType: sample.contentType ??
                  _sniff(sample.bytes) ??
                  _fromExtension(sample.filename),
            ),
        ]));
  }

  /// Fetches one.
  Future<Voice> retrieve(String id) => _transport.request(
      'GET', '/v1/voices/${Uri.encodeComponent(id)}', Voice.fromJson);

  /// The voice saying a short line, as mp3 bytes. Not charged.
  ///
  /// [language] picks the language of the line, e.g. `hi-IN`; it defaults to
  /// the language of the recording.
  Future<Uint8List> preview(String id, {String? language}) => _transport
      .requestBytes('GET', '/v1/voices/${Uri.encodeComponent(id)}/preview',
          query: {'language': language});

  /// Renames one or changes its description. Only the fields you set are
  /// changed.
  Future<Voice> update(String id, UpdateVoice body) => _transport.request(
      'PATCH', '/v1/voices/${Uri.encodeComponent(id)}', Voice.fromJson,
      body: body.toJson());

  /// Deletes one, at the provider too. Refused with `voice_in_use` while an
  /// agent speaks in it. The cloning fee is not refunded.
  Future<void> delete(String id) =>
      _transport.requestVoid('DELETE', '/v1/voices/${Uri.encodeComponent(id)}');
}

/// The API takes a recording when its type is audio, so the type is read
/// from the first bytes when the caller did not give one.
String? _sniff(List<int> bytes) {
  bool ascii(int from, String text) {
    if (bytes.length < from + text.length) return false;
    for (var i = 0; i < text.length; i++) {
      if (bytes[from + i] != text.codeUnitAt(i)) return false;
    }
    return true;
  }

  if (ascii(0, 'RIFF') && ascii(8, 'WAVE')) return 'audio/wav';
  if (ascii(0, 'ID3') ||
      (bytes.length > 1 && bytes[0] == 0xff && (bytes[1] & 0xe0) == 0xe0)) {
    return 'audio/mpeg';
  }
  if (ascii(0, 'fLaC')) return 'audio/flac';
  if (ascii(0, 'OggS')) return 'audio/ogg';
  if (ascii(4, 'ftyp')) return 'audio/mp4';
  if (bytes.length > 3 &&
      bytes[0] == 0x1a &&
      bytes[1] == 0x45 &&
      bytes[2] == 0xdf &&
      bytes[3] == 0xa3) {
    return 'audio/webm';
  }
  return null;
}

const _byExtension = {
  'mp3': 'audio/mpeg',
  'wav': 'audio/wav',
  'm4a': 'audio/mp4',
  'mp4': 'audio/mp4',
  'ogg': 'audio/ogg',
  'oga': 'audio/ogg',
  'opus': 'audio/ogg',
  'webm': 'audio/webm',
  'flac': 'audio/flac',
};

String? _fromExtension(String filename) {
  final dot = filename.lastIndexOf('.');
  if (dot < 0) return null;
  return _byExtension[filename.substring(dot + 1).toLowerCase()];
}
