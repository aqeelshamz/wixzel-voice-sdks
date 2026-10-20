import '../json.dart';

/// Where a clone is made, which decides the engines it speaks on.
enum VoiceProvider {
  /// ElevenLabs: speaks on the `classic` and `deepgram_agent` engines.
  elevenlabs('elevenlabs'),

  /// Sarvam: speaks on the `sarvam` engine, the one for Indian languages.
  sarvam('sarvam'),

  /// A value this version of the SDK does not know.
  unknown('unknown');

  const VoiceProvider(this.value);

  /// The wire value.
  final String value;

  /// Maps a wire value, falling back to [VoiceProvider.unknown].
  static VoiceProvider parse(String? raw) => VoiceProvider.values
      .firstWhere((v) => v.value == raw, orElse: () => VoiceProvider.unknown);
}

/// A clone of one person's voice, made from recordings.
///
/// To make an agent speak in it, put [providerVoiceId] in its
/// `TtsConfig.voice`, on one of the [engines].
class Voice {
  /// Builds a voice record.
  const Voice({
    required this.id,
    required this.name,
    required this.provider,
    required this.providerVoiceId,
    required this.engines,
    required this.createdAt,
    required this.updatedAt,
    this.description,
    this.language,
  });

  /// Parses the API's shape.
  factory Voice.fromJson(Json json) => Voice(
        id: readString(json, 'id'),
        name: readString(json, 'name'),
        description: readStringOrNull(json, 'description'),
        provider: VoiceProvider.parse(readStringOrNull(json, 'provider')),
        providerVoiceId: readString(json, 'provider_voice_id'),
        engines: readStringList(json, 'engines'),
        language: readStringOrNull(json, 'language'),
        createdAt: readDateTimeRequired(json, 'created_at'),
        updatedAt: readDateTimeRequired(json, 'updated_at'),
      );

  /// The voice's id.
  final String id;

  /// A name you will recognise.
  final String name;

  /// What it is for, if you said.
  final String? description;

  /// Where the clone was made.
  final VoiceProvider provider;

  /// The value for an agent's `TtsConfig.voice`.
  final String providerVoiceId;

  /// The engines that can speak in it.
  final List<String> engines;

  /// The language of the recording. Sarvam clones can still speak every
  /// language Sarvam supports.
  final String? language;

  /// When it was made. UTC.
  final DateTime createdAt;

  /// When it was last changed. UTC.
  final DateTime updatedAt;
}

/// One recording for `voices.create`.
///
/// 30 seconds to a few minutes of one person speaking clearly, with no music
/// or other voices. mp3, wav, m4a, ogg, webm or flac, up to 10 MB.
class VoiceSample {
  /// Wraps a recording. When [contentType] is null it is worked out from the
  /// file's first bytes, then from the extension of [filename].
  const VoiceSample({
    required this.bytes,
    required this.filename,
    this.contentType,
  });

  /// The file's contents.
  final List<int> bytes;

  /// Its name, e.g. `meera.mp3`.
  final String filename;

  /// Its media type, e.g. `audio/mpeg`.
  final String? contentType;
}

/// The body of `voices.create`.
///
/// The recordings go either as [files], sent as `multipart/form-data`, or as
/// [audioUrls], public https links the API downloads, sent as JSON. Use
/// [CreateVoice.files] or [CreateVoice.urls] to build one.
class CreateVoice {
  const CreateVoice._({
    required this.name,
    required this.consent,
    this.description,
    this.provider,
    this.language,
    this.removeBackgroundNoise,
    this.files,
    this.audioUrls,
  });

  /// A clone from recordings you have in memory. ElevenLabs takes 1 to 5;
  /// Sarvam takes exactly 1, and 10 to 30 seconds is enough.
  const CreateVoice.files({
    required String name,
    required bool consent,
    required List<VoiceSample> files,
    String? description,
    VoiceProvider? provider,
    String? language,
    bool? removeBackgroundNoise,
  }) : this._(
          name: name,
          consent: consent,
          files: files,
          description: description,
          provider: provider,
          language: language,
          removeBackgroundNoise: removeBackgroundNoise,
        );

  /// A clone from recordings at public https links.
  const CreateVoice.urls({
    required String name,
    required bool consent,
    required List<String> audioUrls,
    String? description,
    VoiceProvider? provider,
    String? language,
    bool? removeBackgroundNoise,
  }) : this._(
          name: name,
          consent: consent,
          audioUrls: audioUrls,
          description: description,
          provider: provider,
          language: language,
          removeBackgroundNoise: removeBackgroundNoise,
        );

  /// A name you will recognise, e.g. `Dr. Meera, front desk`.
  final String name;

  /// Must be true: you confirm the voice is yours, or that the speaker has
  /// given you permission to clone it and use it on calls. Recorded with the
  /// time and your account.
  final bool consent;

  /// What it is for.
  final String? description;

  /// [VoiceProvider.elevenlabs] (the default) or [VoiceProvider.sarvam].
  final VoiceProvider? provider;

  /// The language spoken in the recording, e.g. `ml-IN`. Required for Sarvam.
  final String? language;

  /// ElevenLabs only. Cleans up a noisy recording; it can make a clean one
  /// worse.
  final bool? removeBackgroundNoise;

  /// The recordings themselves, for a multipart request.
  final List<VoiceSample>? files;

  /// Links to the recordings, for a JSON request.
  final List<String>? audioUrls;

  /// The JSON shape, for a request with [audioUrls].
  Json toJson() => omitNulls({
        'name': name,
        'description': description,
        'provider': provider?.value,
        'language': language,
        'remove_background_noise': removeBackgroundNoise,
        'consent': consent,
        'audio_urls': audioUrls,
      });

  /// The text fields of the multipart shape, for a request with [files].
  Map<String, String> toFields() => {
        for (final entry in toJson().entries)
          if (entry.key != 'audio_urls') entry.key: '${entry.value}',
      };
}

/// The body of `voices.update`. Only the fields you set are changed.
class UpdateVoice {
  /// Builds a partial update. Set [clearDescription] to remove the
  /// description; a null [description] leaves it as it is.
  const UpdateVoice(
      {this.name, this.description, this.clearDescription = false});

  /// A new name.
  final String? name;

  /// A new description.
  final String? description;

  /// Remove the description.
  final bool clearDescription;

  /// The API's shape, without the nulls.
  Json toJson() => {
        ...omitNulls({'name': name, 'description': description}),
        if (clearDescription) 'description': null,
      };
}
