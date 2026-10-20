import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { WixzelVoice, WixzelError, lastResponse } from '../src/index.js';
import { apiError, fakeFetch } from './helpers/fake-fetch.js';

const api = fakeFetch();
const make = () => new WixzelVoice({ apiKey: 'wv_test_abc', baseUrl: 'https://api.example', fetch: api.fetchImpl, sleep: api.sleep });

const voice = {
    id: '6a96a3ead6e886d42462dd3e',
    object: 'voice',
    name: 'Meera',
    description: null,
    provider: 'elevenlabs',
    provider_voice_id: 'c38kUX8pkfYO2kHyqfFy',
    engines: ['classic', 'deepgram_agent'],
    language: null,
    created_at: '2026-10-08T00:00:00.000Z',
    updated_at: '2026-10-08T00:00:00.000Z',
};

// The first bytes of each format, which is all the SDK reads to name a bare buffer.
const MP3 = new Uint8Array([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
const WAV = new Uint8Array([...'RIFF'].map((c) => c.charCodeAt(0)).concat([0, 0, 0, 0], [...'WAVE'].map((c) => c.charCodeAt(0))));

beforeEach(() => api.reset());

describe('voices', () => {
    test('create with audio_urls sends JSON', async () => {
        const client = make();
        api.queue.push({ status: 201, body: voice });
        const created = await client.voices.create({
            name: 'Meera',
            consent: true,
            audio_urls: ['https://cdn.example/meera.mp3'],
        });
        const req = api.last();
        assert.equal(req.method, 'POST');
        assert.equal(req.path, '/v1/voices');
        assert.equal(req.headers['content-type'], 'application/json');
        assert.deepEqual(req.body, { name: 'Meera', consent: true, audio_urls: ['https://cdn.example/meera.mp3'] });
        assert.equal(created.provider_voice_id, 'c38kUX8pkfYO2kHyqfFy');
        // Spends credit and takes no key, so nothing is generated for it.
        assert.equal(req.headers['idempotency-key'], undefined);
    });

    test('create with files sends multipart and leaves the content type to fetch', async () => {
        const client = make();
        api.queue.push({ status: 201, body: { ...voice, provider: 'sarvam', engines: ['sarvam'], language: 'ml-IN' } });
        await client.voices.create({
            name: 'Meera',
            provider: 'sarvam',
            language: 'ml-IN',
            remove_background_noise: false,
            consent: true,
            files: [Buffer.from(MP3)],
        });
        const req = api.last();
        assert.equal(req.method, 'POST');
        assert.equal(req.path, '/v1/voices');
        assert.equal(req.headers['content-type'], undefined, 'fetch must write the multipart boundary itself');
        assert.ok(req.rawBody instanceof FormData);
        const form = req.rawBody as FormData;
        assert.equal(form.get('name'), 'Meera');
        assert.equal(form.get('provider'), 'sarvam');
        assert.equal(form.get('language'), 'ml-IN');
        assert.equal(form.get('remove_background_noise'), 'false');
        assert.equal(form.get('consent'), 'true');
        const files = form.getAll('files') as File[];
        assert.equal(files.length, 1);
        assert.equal(files[0]!.name, 'sample-1.mp3');
        assert.equal(files[0]!.type, 'audio/mpeg');
        assert.deepEqual(new Uint8Array(await files[0]!.arrayBuffer()), MP3);
    });

    test('create keeps a given filename and type, and names Blobs from their bytes', async () => {
        const client = make();
        api.queue.push({ status: 201, body: voice });
        await client.voices.create({
            name: 'Meera',
            consent: true,
            files: [
                { data: new Uint8Array([1, 2, 3]), filename: 'take-one.m4a', contentType: 'audio/mp4' },
                new Blob([WAV]),
                new File([MP3], 'kept.mp3', { type: 'audio/mpeg' }),
            ],
        });
        const files = (api.last().rawBody as FormData).getAll('files') as File[];
        assert.deepEqual(files.map((f) => [f.name, f.type]), [
            ['take-one.m4a', 'audio/mp4'],
            ['sample-2.wav', 'audio/wav'],
            ['kept.mp3', 'audio/mpeg'],
        ]);
        assert.deepEqual(new Uint8Array(await files[0]!.arrayBuffer()), new Uint8Array([1, 2, 3]));
    });

    test('a Buffer from the shared pool sends only its own bytes', async () => {
        const client = make();
        api.queue.push({ status: 201, body: voice });
        // Small Buffers are views on one pooled ArrayBuffer; the rest of it must not leak into the upload.
        const pooled = Buffer.from(MP3);
        assert.ok(pooled.buffer.byteLength > pooled.byteLength, 'expected a pooled Buffer');
        await client.voices.create({ name: 'Meera', consent: true, files: [pooled] });
        const [file] = (api.last().rawBody as FormData).getAll('files') as File[];
        assert.equal(file!.size, MP3.byteLength);
    });

    test('preview returns the clip as bytes, with the response metadata', async () => {
        const client = make();
        const clip = new Uint8Array([0xff, 0xfb, 0x90, 0x00, 1, 2, 3]);
        api.queue.push({ status: 200, bytes: clip, headers: { 'content-type': 'audio/mpeg', 'x-request-id': 'req_p' } });
        const bytes = await client.voices.preview('6a96a3ead6e886d42462dd3e', { language: 'hi-IN' });
        const req = api.last();
        assert.equal(req.method, 'GET');
        assert.equal(req.path, '/v1/voices/6a96a3ead6e886d42462dd3e/preview');
        assert.deepEqual(req.query, { language: 'hi-IN' });
        assert.equal(req.headers.accept, '*/*');
        assert.ok(bytes instanceof Uint8Array);
        assert.deepEqual(bytes, clip);
        assert.equal(lastResponse(bytes)?.requestId, 'req_p');
    });

    test('a failed preview is still a WixzelError', async () => {
        const client = make();
        api.queue.push(apiError(404, 'not_found_error', 'not_found', 'No such voice.'));
        await assert.rejects(client.voices.preview('nope'), (err: unknown) => {
            assert.ok(err instanceof WixzelError);
            assert.equal(err.code, 'not_found');
            return true;
        });
    });

    test('list, retrieve, update and delete hit their paths', async () => {
        const client = make();
        api.queue.push({ status: 200, body: { object: 'list', data: [voice], has_more: false, next_cursor: null } });
        const page = await client.voices.list({ limit: 3 });
        assert.equal(page.data[0]!.id, voice.id);
        assert.deepEqual(api.last().query, { limit: '3' });

        api.queue.push({ status: 200, body: voice });
        await client.voices.retrieve(voice.id);
        assert.equal(api.last().path, `/v1/voices/${voice.id}`);

        api.queue.push({ status: 200, body: { ...voice, name: 'Dr. Meera' } });
        await client.voices.update(voice.id, { name: 'Dr. Meera', description: null });
        assert.equal(api.last().method, 'PATCH');
        assert.deepEqual(api.last().body, { name: 'Dr. Meera', description: null });

        api.queue.push({ status: 204 });
        assert.equal(await client.voices.delete(voice.id), undefined);
        assert.equal(api.last().method, 'DELETE');
    });

    test('a failed create is not retried on a transient error', async () => {
        const client = make();
        api.queue.push({ status: 503, body: { error: { type: 'api_error', code: 'voice_capacity', message: 'Full.' } } });
        await assert.rejects(client.voices.create({ name: 'Meera', consent: true, audio_urls: ['https://cdn.example/a.mp3'] }));
        assert.equal(api.requests.length, 1);
    });
});
