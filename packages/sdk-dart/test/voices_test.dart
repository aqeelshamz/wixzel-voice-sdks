import 'dart:convert';
import 'dart:typed_data';

import 'package:test/test.dart';
import 'package:wixzel_voice/wixzel_voice.dart';

import 'helpers.dart';

const _voice = {
  'id': '6a96a3ead6e886d42462dd3e',
  'object': 'voice',
  'name': 'Meera',
  'description': null,
  'provider': 'sarvam',
  'provider_voice_id': 'c38kUX8pkfYO2kHyqfFy',
  'engines': ['sarvam'],
  'language': 'ml-IN',
  'created_at': '2026-10-08T00:00:00.000Z',
  'updated_at': '2026-10-08T00:00:00.000Z',
};

// The first bytes of an mp3 with an ID3 tag, which is all the SDK reads.
final _mp3 = [0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 1, 2, 3, 4];

void main() {
  final api = FakeApi();
  setUp(api.reset);

  group('voices', () {
    test('create with audio urls sends JSON', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(status: 201, body: _voice));
      final voice = await client.voices.create(const CreateVoice.urls(
        name: 'Meera',
        consent: true,
        provider: VoiceProvider.sarvam,
        language: 'ml-IN',
        audioUrls: ['https://cdn.example/meera.mp3'],
      ));

      final req = api.last;
      expect(req.method, 'POST');
      expect(req.path, '/v1/voices');
      expect(req.headers['content-type'], startsWith('application/json'));
      expect(req.headers.containsKey('idempotency-key'), isFalse);
      expect(req.body, {
        'name': 'Meera',
        'provider': 'sarvam',
        'language': 'ml-IN',
        'consent': true,
        'audio_urls': ['https://cdn.example/meera.mp3'],
      });
      expect(voice.provider, VoiceProvider.sarvam);
      expect(voice.providerVoiceId, 'c38kUX8pkfYO2kHyqfFy');
      expect(voice.engines, ['sarvam']);
      expect(voice.description, isNull);
    });

    test('create with files sends multipart, typed from the bytes', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(status: 201, body: _voice));
      await client.voices.create(CreateVoice.files(
        name: 'Meera',
        consent: true,
        removeBackgroundNoise: false,
        files: [
          VoiceSample(bytes: _mp3, filename: 'take-one'),
          const VoiceSample(bytes: [9, 9], filename: 'take-two.wav'),
          const VoiceSample(
              bytes: [7], filename: 'take-three', contentType: 'audio/ogg'),
        ],
      ));

      final req = api.last;
      expect(req.method, 'POST');
      expect(req.path, '/v1/voices');
      expect(req.headers['content-type'],
          startsWith('multipart/form-data; boundary='));
      expect(req.body, isNull);
      final form = latin1.decode(req.bodyBytes);
      String field(String name) => RegExp('name="$name"\r\n\r\n([^\r]*)\r\n')
          .firstMatch(form)!
          .group(1)!;
      expect(field('name'), 'Meera');
      expect(field('consent'), 'true');
      expect(field('remove_background_noise'), 'false');
      expect(form, isNot(contains('name="provider"')));

      // package:http writes each file's content-type before its disposition.
      final parts = RegExp(
              'content-type: ([^\r]+)\r\n'
              'content-disposition: form-data; name="files"; filename="([^"]+)"',
              caseSensitive: false)
          .allMatches(form)
          .map((m) => '${m.group(2)} ${m.group(1)}')
          .toList();
      expect(parts, [
        'take-one audio/mpeg',
        'take-two.wav audio/wav',
        'take-three audio/ogg',
      ]);
      expect(form, contains(latin1.decode(_mp3)));
    });

    test('preview returns the clip as bytes', () async {
      final client = api.wixzel();
      final clip = [0xff, 0xfb, 0x90, 0x00, 1, 2, 3];
      api.queue.add(Scripted(bytes: clip, headers: {
        'content-type': 'audio/mpeg',
      }));
      final bytes = await client.voices
          .preview('6a96a3ead6e886d42462dd3e', language: 'hi-IN');

      final req = api.last;
      expect(req.method, 'GET');
      expect(req.path, '/v1/voices/6a96a3ead6e886d42462dd3e/preview');
      expect(req.query, {'language': 'hi-IN'});
      expect(req.headers['accept'], '*/*');
      expect(bytes, isA<Uint8List>());
      expect(bytes, clip);
    });

    test('a failed preview is still a WixzelException', () async {
      final client = api.wixzel();
      api.queue.add(apiError(404, 'not_found_error', 'not_found'));
      await expectLater(
        client.voices.preview('nope'),
        throwsA(
            isA<WixzelException>().having((e) => e.code, 'code', 'not_found')),
      );
    });

    test('list, retrieve, update and delete hit their paths', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: {
        'object': 'list',
        'data': [_voice],
        'has_more': false,
        'next_cursor': null,
      }));
      final page = await client.voices.list(limit: 3);
      expect(page.data.single.name, 'Meera');
      expect(api.last.query, {'limit': '3'});

      api.queue.add(Scripted(body: _voice));
      await client.voices.retrieve('6a96a3ead6e886d42462dd3e');
      expect(api.last.path, '/v1/voices/6a96a3ead6e886d42462dd3e');

      api.queue.add(Scripted(body: _voice));
      await client.voices.update('6a96a3ead6e886d42462dd3e',
          const UpdateVoice(name: 'Dr. Meera', clearDescription: true));
      expect(api.last.method, 'PATCH');
      expect(api.last.body, {'name': 'Dr. Meera', 'description': null});

      api.queue.add(Scripted(status: 204));
      await client.voices.delete('6a96a3ead6e886d42462dd3e');
      expect(api.last.method, 'DELETE');
    });

    test('a failed create is not retried on a transient error', () async {
      final client = api.wixzel();
      api.queue.add(apiError(503, 'api_error', 'voice_capacity'));
      await expectLater(
        client.voices.create(const CreateVoice.urls(
          name: 'Meera',
          consent: true,
          audioUrls: ['https://cdn.example/a.mp3'],
        )),
        throwsA(isA<WixzelException>()),
      );
      expect(api.requests, hasLength(1));
    });

    test('scopes and the usage component parse', () {
      expect(ApiScope.parse('voices:write'), ApiScope.voicesWrite);
      expect(UsageComponent.parse('voice_clone'), UsageComponent.voiceClone);
    });
  });
}
