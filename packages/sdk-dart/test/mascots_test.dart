import 'package:test/test.dart';
import 'package:wixzel_voice/wixzel_voice.dart';

import 'helpers.dart';

const _spec = {
  'format': 'wixzel.mascot',
  'version': 1,
  'name': 'Peak',
  'color': '#1388ff',
  'shape': {'kind': 'triangle', 'rotation': 0, 'aspect': 1},
  'eyes': {
    'style': 'pill',
    'color': '#ffffff',
    'width': 0.14,
    'height': 0.32,
    'gap': 0.42,
    'x': 0,
    'y': 0.22,
    'tilt': 0,
    'turn': 0,
  },
  'personality': {'bounce': 0.5, 'energy': 0.6},
};

const _mascot = {
  'id': '6a96a3ead6e886d42462dd3f',
  'object': 'mascot',
  'name': 'Peak',
  'spec': _spec,
  'source': {
    'type': 'website',
    'description': 'Calm',
    'url': 'https://smile.example'
  },
  'created_at': '2026-10-19T00:00:00.000Z',
  'updated_at': '2026-10-19T00:00:00.000Z',
};

void main() {
  final api = FakeApi();
  setUp(api.reset);

  group('mascots', () {
    test('generate sends the brief and parses the saved mascot', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(status: 201, body: _mascot));
      final mascot = await client.mascots.generate(const GenerateMascot(
          description: 'Calm', websiteUrl: 'https://smile.example'));
      expect(api.last.method, 'POST');
      expect(api.last.path, '/v1/mascots/generate');
      expect(api.last.body,
          {'description': 'Calm', 'website_url': 'https://smile.example'});
      expect(mascot.sourceType, MascotSourceType.website);
      expect(mascot.sourceUrl, 'https://smile.example');
      expect((mascot.spec['shape'] as Map)['kind'], 'triangle');
    });

    test('generate with nothing asks for a surprise', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(status: 201, body: _mascot));
      await client.mascots.generate();
      expect(api.last.body, <String, dynamic>{});
    });

    test('update sends only what changed', () async {
      final client = api.wixzel();
      api.queue
          .add(Scripted(status: 200, body: {..._mascot, 'name': 'Summit'}));
      final updated = await client.mascots.update(
          '6a96a3ead6e886d42462dd3f', const UpdateMascot(name: 'Summit'));
      expect(api.last.method, 'PATCH');
      expect(api.last.path, '/v1/mascots/6a96a3ead6e886d42462dd3f');
      expect(api.last.body, {'name': 'Summit'});
      expect(updated.name, 'Summit');
    });

    test('the scopes parse', () {
      expect(ApiScope.parse('mascots:write'), ApiScope.mascotsWrite);
    });
  });
}
