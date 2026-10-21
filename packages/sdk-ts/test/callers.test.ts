import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { WixzelVoice, WixzelError } from '../src/index.js';
import { apiError, fakeFetch } from './helpers/fake-fetch.js';

const api = fakeFetch();
const make = () => new WixzelVoice({ apiKey: 'wv_test_abc', baseUrl: 'https://api.example', fetch: api.fetchImpl, sleep: api.sleep });

const location = { city: 'Kochi', region: 'Kerala', country: 'IN' };
const platform = { source: 'share_link', browser: 'Chrome', os: 'Android 14', device: 'mobile' };
const caller = {
    id: '6a96a3ead6e886d42462dd3f',
    object: 'caller',
    agent_id: '6a96a3ead6e886d42462dd3e',
    kind: 'web',
    name: 'Meera',
    email: 'meera@example.com',
    phone: null,
    verified_by: 'google',
    location,
    platform,
    page_url: null,
    call_count: 3,
    blocked: false,
    blocked_at: null,
    first_seen_at: '2026-10-20T00:00:00.000Z',
    last_seen_at: '2026-10-21T00:00:00.000Z',
};

beforeEach(() => api.reset());

describe('callers', () => {
    test('list sends the agent and blocklist filters', async () => {
        const client = make();
        api.queue.push({ status: 200, body: { object: 'list', data: [caller], has_more: false, next_cursor: null } });
        const page = await client.callers.list({ agent_id: caller.agent_id, blocked: 'true', limit: 5 });
        const req = api.last();
        assert.equal(req.method, 'GET');
        assert.equal(req.path, '/v1/callers');
        assert.deepEqual(req.query, { agent_id: caller.agent_id, blocked: 'true', limit: '5' });
        assert.equal(page.data[0]!.verified_by, 'google');
        assert.equal(page.data[0]!.location.country, 'IN');
    });

    test('retrieve hits the caller path', async () => {
        const client = make();
        api.queue.push({ status: 200, body: caller });
        const got = await client.callers.retrieve(caller.id);
        assert.equal(api.last().method, 'GET');
        assert.equal(api.last().path, `/v1/callers/${caller.id}`);
        assert.equal(got.call_count, 3);
    });

    test('update blocks and unblocks with a PATCH', async () => {
        const client = make();
        api.queue.push({ status: 200, body: { ...caller, blocked: true, blocked_at: '2026-10-21T01:00:00.000Z' } });
        const blocked = await client.callers.update(caller.id, { blocked: true });
        assert.equal(api.last().method, 'PATCH');
        assert.equal(api.last().path, `/v1/callers/${caller.id}`);
        assert.deepEqual(api.last().body, { blocked: true });
        assert.equal(blocked.blocked, true);

        api.queue.push({ status: 200, body: caller });
        await client.callers.update(caller.id, { blocked: false });
        assert.deepEqual(api.last().body, { blocked: false });
    });

    test('calls.list filters by caller, and a call carries its caller', async () => {
        const client = make();
        const call = {
            id: '6a96a3ead6e886d42462dd40', object: 'call', status: 'completed', direction: 'inbound', channel: 'web',
            caller: { id: caller.id, name: 'Meera', email: 'meera@example.com', phone: null, verified_by: 'google', location, platform, page_url: null, blocked: false },
        };
        api.queue.push({ status: 200, body: { object: 'list', data: [call], has_more: false, next_cursor: null } });
        const page = await client.calls.list({ caller_id: caller.id });
        assert.deepEqual(api.last().query, { caller_id: caller.id });
        assert.equal(page.data[0]!.caller?.id, caller.id);
        assert.equal(page.data[0]!.caller?.platform.source, 'share_link');
    });

    test('an unknown caller is a WixzelError', async () => {
        const client = make();
        api.queue.push(apiError(404, 'not_found_error', 'not_found', 'No such caller.'));
        await assert.rejects(client.callers.retrieve('6a96a3ead6e886d42462dd99'), (err: unknown) => {
            assert.ok(err instanceof WixzelError);
            assert.equal(err.status, 404);
            return true;
        });
    });
});
