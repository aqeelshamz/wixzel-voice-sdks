import 'package:test/test.dart';
import 'package:wixzel_voice/wixzel_voice.dart';

import 'helpers.dart';

const _id = '6a96a3ead6e886d42462dd3e';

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
  'spec': _spec,
  'welcome_message': 'Tap Call to talk to me.',
  'status': 'ready',
  'status_detail': null,
  'error': null,
  'source': {
    'type': 'website',
    'description': 'Calm',
    'url': 'https://smile.example'
  },
  'brand': {'primary_color': '#0fa3a3', 'site_name': 'Smile Dental'},
  'public_id': 'm_4fT9qLx2Bv8K',
  'sharing': {
    'link': true,
    'embed': false,
    'embed_origins': <String>[],
    'max_call_seconds': 300,
    'daily_minutes': 60,
    'calls_per_visitor_daily': 3,
    'max_concurrent_calls': 2,
  },
  'updated_at': '2026-10-21T00:00:00.000Z',
};

Map<String, dynamic> _agent([Map<String, dynamic> mascot = _mascot]) => {
      'id': _id,
      'object': 'agent',
      'name': 'Peak',
      'system_prompt': 'Be brief.',
      'opening_message': 'Hi',
      'voice': {
        'realtime': {'model': 'google/gemini-live'}
      },
      'language': 'en-US',
      'knowledge_base_id': null,
      'outbound_phone_number_id': null,
      'appointment_booking_enabled': false,
      'mcp_server_ids': <String>[],
      'tool_ids': <String>[],
      'mascot': mascot,
      'created_at': '2026-10-21T00:00:00.000Z',
    };

void main() {
  final api = FakeApi();
  setUp(api.reset);

  group('agent mascots', () {
    test('an agent parses its mascot', () {
      final agent = Agent.fromJson(_agent());
      final m = agent.mascot;
      expect((m.spec['shape'] as Map)['kind'], 'triangle');
      expect(m.welcomeMessage, 'Tap Call to talk to me.');
      expect(m.status, 'ready');
      expect(m.building, isFalse);
      expect(m.sourceType, MascotSourceType.website);
      expect(m.sourceUrl, 'https://smile.example');
      expect(m.brandColor, '#0fa3a3');
      expect(m.siteName, 'Smile Dental');
      expect(m.publicId, 'm_4fT9qLx2Bv8K');
      expect(m.shared, isTrue);
      expect(m.updatedAt.isUtc, isTrue);
    });

    test('a failed build carries its error', () {
      final agent = Agent.fromJson(_agent({
        ..._mascot,
        'status': 'failed',
        'error': {'code': 'website_unreachable', 'message': 'No answer'},
      }));
      expect(agent.mascot.status, 'failed');
      expect(agent.mascot.errorCode, 'website_unreachable');
      expect(agent.mascot.errorMessage, 'No answer');
    });

    test('an agent without a mascot still parses', () {
      final json = _agent()..remove('mascot');
      final agent = Agent.fromJson(json);
      expect(agent.mascot.spec, isEmpty);
      expect(agent.mascot.status, 'ready');
      expect(agent.mascot.shared, isFalse);
    });

    test('create sends a mascot when given one', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(status: 201, body: _agent()));
      await client.agents.create(const CreateAgent(
        name: 'Peak',
        systemPrompt: 'Be brief.',
        openingMessage: 'Hi',
        voice: VoiceConfig(),
        mascot: AgentMascotInput(spec: _spec, welcomeMessage: 'Tap Call'),
      ));
      expect(api.last.path, '/v1/agents');
      expect(api.last.body!['mascot'],
          {'spec': _spec, 'welcome_message': 'Tap Call'});
    });

    test('generate sends the brief and parses the building agent', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(
          status: 202,
          body: _agent({
            ..._mascot,
            'status': 'building',
            'status_detail': 'reading_website'
          })));
      final agent = await client.agents.generate(const GenerateAgent(
          websiteUrl: 'https://smile.example', role: 'receptionist'));
      expect(api.last.method, 'POST');
      expect(api.last.path, '/v1/agents/generate');
      expect(api.last.body,
          {'website_url': 'https://smile.example', 'role': 'receptionist'});
      expect(agent.mascot.building, isTrue);
      expect(agent.mascot.statusDetail, 'reading_website');
    });

    test('generate with nothing sends an empty body', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(status: 202, body: _agent()));
      await client.agents.generate();
      expect(api.last.body, <String, dynamic>{});
    });

    test('updateMascot sends only what changed', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: _agent()));
      await client.agents.updateMascot(
          _id,
          const UpdateAgentMascot(
              welcomeMessage: 'Hello', sharing: {'link': true}));
      expect(api.last.method, 'PATCH');
      expect(api.last.path, '/v1/agents/$_id/mascot');
      expect(api.last.body, {
        'welcome_message': 'Hello',
        'sharing': {'link': true}
      });
    });

    test('updateMascot can clear the welcome message', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: _agent()));
      await client.agents.updateMascot(
          _id, const UpdateAgentMascot(clearWelcomeMessage: true));
      expect(api.last.body, {'welcome_message': null});
    });

    test('generateMascot and rotateMascotPublicId go to the agent', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(status: 202, body: _agent()));
      api.queue.add(Scripted(body: _agent({..._mascot, 'public_id': 'm_new'})));
      await client.agents.generateMascot(
          _id,
          const GenerateAgentMascot(
              description: 'Teal and calm', refreshKnowledge: false));
      expect(api.last.method, 'POST');
      expect(api.last.path, '/v1/agents/$_id/mascot/generate');
      expect(api.last.body,
          {'description': 'Teal and calm', 'refresh_knowledge': false});
      final rotated = await client.agents.rotateMascotPublicId(_id);
      expect(api.last.method, 'POST');
      expect(api.last.path, '/v1/agents/$_id/mascot/rotate-public-id');
      expect(rotated.mascot.publicId, 'm_new');
    });
  });
}
