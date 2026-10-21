import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { WixzelVoice, waitForAgent } from '../src/index.js';
import { fakeFetch } from './helpers/fake-fetch.js';

const api = fakeFetch();
const make = () => new WixzelVoice({ apiKey: 'wv_test_abc', baseUrl: 'https://api.example', fetch: api.fetchImpl, sleep: api.sleep });

const spec = {
    format: 'wixzel.mascot', version: 1, name: 'Peak', color: '#1388ff',
    shape: { kind: 'triangle', rotation: 0, aspect: 1 },
    eyes: { style: 'pill', color: '#ffffff', width: 0.14, height: 0.32, gap: 0.42, x: 0, y: 0.22, tilt: 0, turn: 0 },
    mouth: { style: 'smile' },
    personality: { bounce: 0.5, energy: 0.6 },
};
const mascot = {
    spec, welcome_message: null, status: 'ready', status_detail: null, error: null,
    source: { type: 'surprise', description: null, url: null },
    brand: { primary_color: null, site_name: null },
    public_id: null,
    sharing: { link: false, embed: false, embed_origins: [], max_call_seconds: 300, daily_minutes: 60, calls_per_visitor_daily: 3, max_concurrent_calls: 2 },
    updated_at: '2026-10-21T00:00:00.000Z',
};
const agent = {
    id: '6a96a3ead6e886d42462dd3e', object: 'agent', name: 'Peak', system_prompt: 'Be brief.', opening_message: 'Hi',
    voice: { realtime: { model: 'google/gemini-live' } }, language: 'en-US', knowledge_base_id: null,
    outbound_phone_number_id: null, appointment_booking_enabled: false, human_transfer: { enabled: false },
    mcp_server_ids: [], tool_ids: [], mascot, created_at: '2026-10-21T00:00:00.000Z',
};
const building = { ...agent, mascot: { ...mascot, status: 'building', status_detail: 'reading_website' } };

beforeEach(() => api.reset());

describe('agent mascots', () => {
    test('generate sends the brief and returns the building agent', async () => {
        const client = make();
        api.queue.push({ status: 202, body: building });
        const made = await client.agents.generate({ website_url: 'https://smile.example', role: 'receptionist' });
        const req = api.last();
        assert.equal(req.method, 'POST');
        assert.equal(req.path, '/v1/agents/generate');
        assert.deepEqual(req.body, { website_url: 'https://smile.example', role: 'receptionist' });
        assert.equal(made.mascot.status, 'building');
    });

    test('generate with nothing sends an empty body', async () => {
        const client = make();
        api.queue.push({ status: 202, body: building });
        await client.agents.generate();
        assert.deepEqual(api.last().body, {});
    });

    test('create passes a mascot through', async () => {
        const client = make();
        api.queue.push({ status: 201, body: agent });
        await client.agents.create({
            name: 'Peak', system_prompt: 'Be brief.', opening_message: 'Hi',
            voice: { realtime: { model: 'google/gemini-live' } },
            mascot: { spec: { shape: { kind: 'circle' }, eyes: { style: 'round' } }, welcome_message: 'Tap Call' },
        });
        const body = api.last().body as { mascot: { welcome_message: string } };
        assert.equal(api.last().path, '/v1/agents');
        assert.equal(body.mascot.welcome_message, 'Tap Call');
    });

    test('updateMascot patches the mascot and returns the agent', async () => {
        const client = make();
        api.queue.push({ status: 200, body: { ...agent, mascot: { ...mascot, welcome_message: 'Hello' } } });
        const updated = await client.agents.updateMascot(agent.id, { welcome_message: 'Hello', sharing: { link: true } });
        const req = api.last();
        assert.equal(req.method, 'PATCH');
        assert.equal(req.path, `/v1/agents/${agent.id}/mascot`);
        assert.deepEqual(req.body, { welcome_message: 'Hello', sharing: { link: true } });
        assert.equal(updated.mascot.welcome_message, 'Hello');
    });

    test('updateMascot can clear the welcome message with null', async () => {
        const client = make();
        api.queue.push({ status: 200, body: agent });
        await client.agents.updateMascot(agent.id, { welcome_message: null });
        assert.deepEqual(api.last().body, { welcome_message: null });
    });

    test('generateMascot and rotateMascotPublicId go to the agent', async () => {
        const client = make();
        api.queue.push({ status: 202, body: building }, { status: 200, body: { ...agent, mascot: { ...mascot, public_id: 'm_new' } } });
        await client.agents.generateMascot(agent.id, { description: 'Teal and calm', refresh_knowledge: false });
        assert.equal(api.last().method, 'POST');
        assert.equal(api.last().path, `/v1/agents/${agent.id}/mascot/generate`);
        assert.deepEqual(api.last().body, { description: 'Teal and calm', refresh_knowledge: false });
        const rotated = await client.agents.rotateMascotPublicId(agent.id);
        assert.equal(api.last().path, `/v1/agents/${agent.id}/mascot/rotate-public-id`);
        assert.equal(rotated.mascot.public_id, 'm_new');
    });

    test('waitForAgent polls until the mascot is built', async () => {
        const client = make();
        api.queue.push({ status: 200, body: building }, { status: 200, body: agent });
        const done = await waitForAgent(client.agents, building as never, { intervalMs: 1 });
        assert.equal(done.mascot.status, 'ready');
        assert.equal(api.requests.length, 2);
        assert.equal(api.last().path, `/v1/agents/${agent.id}`);
    });

    test('waitForAgent stops on a failed build', async () => {
        const client = make();
        api.queue.push({ status: 200, body: { ...agent, mascot: { ...mascot, status: 'failed', error: { code: 'website_unreachable', message: 'No answer' } } } });
        const done = await waitForAgent(client.agents, agent.id, { intervalMs: 1 });
        assert.equal(done.mascot.status, 'failed');
        assert.equal(api.requests.length, 1);
    });
});
