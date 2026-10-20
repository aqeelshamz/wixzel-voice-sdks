import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { WixzelVoice, waitForMascot } from '../src/index.js';
import { fakeFetch } from './helpers/fake-fetch.js';

const api = fakeFetch();
const make = () => new WixzelVoice({ apiKey: 'wv_test_abc', baseUrl: 'https://api.example', fetch: api.fetchImpl, sleep: api.sleep });

const spec = {
    format: 'wixzel.mascot', version: 1, name: 'Peak', color: '#1388ff',
    shape: { kind: 'triangle', rotation: 0, aspect: 1 },
    eyes: { style: 'pill', color: '#ffffff', width: 0.14, height: 0.32, gap: 0.42, x: 0, y: 0.22, tilt: 0, turn: 0 },
    personality: { bounce: 0.5, energy: 0.6 },
};
const mascot = {
    id: '6a96a3ead6e886d42462dd3f', object: 'mascot', name: 'Peak', spec, role: null, status: 'ready',
    status_detail: null, error: null, agent_id: null, knowledge_base_id: null, public_id: null,
    brand: { primary_color: null, site_name: null },
    sharing: { link: false, embed: false, embed_origins: [], max_call_seconds: 300, daily_minutes: 60, calls_per_visitor_daily: 3, max_concurrent_calls: 2 },
    source: { type: 'surprise', description: null, url: null },
    created_at: '2026-10-19T00:00:00.000Z', updated_at: '2026-10-19T00:00:00.000Z',
};

beforeEach(() => api.reset());

describe('mascots', () => {
    test('generate sends the brief and returns the saved mascot', async () => {
        const client = make();
        api.queue.push({ status: 201, body: { ...mascot, source: { type: 'website', description: 'Calm', url: 'https://smile.example' } } });
        const made = await client.mascots.generate({ description: 'Calm', website_url: 'https://smile.example' });
        const req = api.last();
        assert.equal(req.method, 'POST');
        assert.equal(req.path, '/v1/mascots/generate');
        assert.deepEqual(req.body, { description: 'Calm', website_url: 'https://smile.example' });
        assert.equal(made.spec.shape.kind, 'triangle');
    });

    test('generate with nothing asks for a surprise', async () => {
        const client = make();
        api.queue.push({ status: 201, body: mascot });
        await client.mascots.generate();
        assert.deepEqual(api.last().body, {});
    });

    test('create, update and delete go to the mascot', async () => {
        const client = make();
        api.queue.push({ status: 201, body: mascot }, { status: 200, body: { ...mascot, name: 'Summit' } }, { status: 204, body: '' });
        await client.mascots.create({ spec: { shape: { kind: 'circle' }, eyes: { style: 'round' } } });
        assert.equal(api.last().path, '/v1/mascots');
        const updated = await client.mascots.update(mascot.id, { name: 'Summit' });
        assert.equal(api.last().method, 'PATCH');
        assert.equal(api.last().path, `/v1/mascots/${mascot.id}`);
        assert.equal(updated.name, 'Summit');
        await client.mascots.delete(mascot.id);
        assert.equal(api.last().method, 'DELETE');
    });

    test('waitForMascot polls until the build is over', async () => {
        const client = make();
        api.queue.push(
            { status: 200, body: { ...mascot, status: 'building', status_detail: 'reading_website' } },
            { status: 200, body: { ...mascot, status: 'ready' } },
        );
        const done = await waitForMascot(client.mascots, mascot.id, { intervalMs: 1 });
        assert.equal(done.status, 'ready');
        assert.equal(api.last().path, `/v1/mascots/${mascot.id}`);
    });
});
