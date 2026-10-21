import 'package:test/test.dart';
import 'package:wixzel_voice/wixzel_voice.dart';

import 'helpers.dart';

const _location = {'city': 'Kochi', 'region': 'Kerala', 'country': 'IN'};
const _platform = {
  'source': 'share_link',
  'browser': 'Chrome',
  'os': 'Android 14',
  'device': 'mobile',
};

const _caller = {
  'id': '6a96a3ead6e886d42462dd3f',
  'object': 'caller',
  'agent_id': '6a96a3ead6e886d42462dd3e',
  'kind': 'web',
  'name': 'Meera',
  'email': 'meera@example.com',
  'phone': null,
  'verified_by': 'google',
  'location': _location,
  'platform': _platform,
  'page_url': null,
  'call_count': 3,
  'blocked': false,
  'blocked_at': null,
  'first_seen_at': '2026-10-20T00:00:00.000Z',
  'last_seen_at': '2026-10-21T00:00:00.000Z',
};

const _callCaller = {
  'id': '6a96a3ead6e886d42462dd3f',
  'name': 'Meera',
  'email': 'meera@example.com',
  'phone': null,
  'verified_by': 'form',
  'location': _location,
  'platform': _platform,
  'page_url': 'https://smile.example/contact',
  'blocked': true,
};

const _call = {
  'id': '6a96a3ead6e886d42462dd40',
  'object': 'call',
  'session_id': 'sess_1',
  'status': 'completed',
  'direction': 'inbound',
  'channel': 'web',
  'caller': _callCaller,
};

void main() {
  final api = FakeApi();
  setUp(api.reset);

  group('callers', () {
    test('list sends the agent and blocklist filters', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: {
        'object': 'list',
        'data': [_caller],
        'has_more': false,
        'next_cursor': null,
      }));
      final page = await client.callers
          .list(agentId: '6a96a3ead6e886d42462dd3e', blocked: true, limit: 5);

      expect(api.last.method, 'GET');
      expect(api.last.path, '/v1/callers');
      expect(api.last.query, {
        'agent_id': '6a96a3ead6e886d42462dd3e',
        'blocked': 'true',
        'limit': '5',
      });
      final caller = page.data.single;
      expect(caller.kind, CallerKind.web);
      expect(caller.verifiedBy, CallerVerification.google);
      expect(caller.location.country, 'IN');
      expect(caller.platform.source, CallerSource.shareLink);
      expect(caller.platform.device, 'mobile');
      expect(caller.callCount, 3);
      expect(caller.blockedAt, isNull);
      expect(caller.lastSeenAt, DateTime.utc(2026, 10, 21));
    });

    test('retrieve hits the caller path', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: _caller));
      final caller = await client.callers.retrieve('6a96a3ead6e886d42462dd3f');
      expect(api.last.method, 'GET');
      expect(api.last.path, '/v1/callers/6a96a3ead6e886d42462dd3f');
      expect(caller.name, 'Meera');
    });

    test('update blocks and unblocks with a PATCH', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: {
        ..._caller,
        'blocked': true,
        'blocked_at': '2026-10-21T01:00:00.000Z',
      }));
      final blocked = await client.callers.update(
          '6a96a3ead6e886d42462dd3f', const UpdateCaller(blocked: true));
      expect(api.last.method, 'PATCH');
      expect(api.last.path, '/v1/callers/6a96a3ead6e886d42462dd3f');
      expect(api.last.body, {'blocked': true});
      expect(blocked.blocked, isTrue);
      expect(blocked.blockedAt, DateTime.utc(2026, 10, 21, 1));

      api.queue.add(Scripted(body: _caller));
      await client.callers.update(
          '6a96a3ead6e886d42462dd3f', const UpdateCaller(blocked: false));
      expect(api.last.body, {'blocked': false});
    });

    test('a caller with missing or unknown fields still parses', () {
      final caller = Caller.fromJson(const {
        'id': 'c1',
        'kind': 'carrier_pigeon',
        'verified_by': 'telepathy',
        'platform': {'source': 'fax'},
      });
      expect(caller.kind, CallerKind.unknown);
      expect(caller.verifiedBy, CallerVerification.unknown);
      expect(caller.platform.source, CallerSource.unknown);
      expect(caller.location.city, isNull);
      expect(caller.callCount, 0);
      expect(caller.blocked, isFalse);
    });
  });

  group('calls and their caller', () {
    test('list filters by caller, and each call carries its caller', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: {
        'object': 'list',
        'data': [_call],
        'has_more': false,
        'next_cursor': null,
      }));
      final page =
          await client.calls.list(callerId: '6a96a3ead6e886d42462dd3f');
      expect(api.last.query, {'caller_id': '6a96a3ead6e886d42462dd3f'});
      final caller = page.data.single.caller!;
      expect(caller.id, '6a96a3ead6e886d42462dd3f');
      expect(caller.verifiedBy, CallerVerification.form);
      expect(caller.pageUrl, 'https://smile.example/contact');
      expect(caller.blocked, isTrue);
    });

    test('retrieve keeps the caller on the detail', () async {
      final client = api.wixzel();
      api.queue.add(Scripted(body: {..._call, 'transcript': <Object>[]}));
      final detail = await client.calls.retrieve('6a96a3ead6e886d42462dd40');
      expect(detail.caller?.name, 'Meera');
      expect(detail.caller?.platform.source, CallerSource.shareLink);
    });

    test('an outbound call has no caller, and verified_by null stays null', () {
      expect(Call.fromJson(const {'id': 'c', 'caller': null}).caller, isNull);
      expect(Call.fromJson(const {'id': 'c'}).caller, isNull);
      final caller = CallCaller.fromJson(const {'verified_by': null});
      expect(caller.verifiedBy, isNull);
      expect(caller.platform.source, isNull);
    });
  });
}
