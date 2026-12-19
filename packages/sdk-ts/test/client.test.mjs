import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { WixzelConnectionError, WixzelError, WixzelVoice, verifyWebhook } from 'wixzel-voice';

const json = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers });
/** A client whose requests are answered by `answers`, in order. The last one repeats. */
function client(answers, options = {}) {
    const sent = [];
    const voice = new WixzelVoice({
        apiKey: 'vk_test', baseUrl: 'https://x.test', ...options,
        fetch: async (url, init) => {
            sent.push({ url: String(url), ...init });
            const answer = answers[Math.min(sent.length, answers.length) - 1];
            if (answer instanceof Error) throw answer;
            return typeof answer === 'function' ? answer(init) : answer.clone();
        },
    });
    return { voice, sent };
}
const call = { data: { id: 'c1' } };

test('loads with require too', () => {
    assert.equal(typeof createRequire(import.meta.url)('wixzel-voice').WixzelVoice, 'function');
});

test('takes the address in any of its forms', async () => {
    for (const baseUrl of ['https://x.test', 'https://x.test/', 'https://x.test/api', 'https://x.test/api/v1/']) {
        const { voice, sent } = client([json(200, { data: {} })], { baseUrl });
        await voice.account.get();
        assert.equal(sent[0].url, 'https://x.test/api/v1/account');
        assert.equal(sent[0].headers.Authorization, 'Bearer vk_test');
    }
    assert.throws(() => new WixzelVoice({ apiKey: 'vk_x' }), /baseUrl is required/);
    assert.throws(() => new WixzelVoice({ apiKey: 'vk_x', baseUrl: 'x.test' }), /such as https/);
    assert.throws(() => new WixzelVoice({ apiKey: 'wv_live_x', baseUrl: 'https://x.test' }), /earlier Wixzel Voice API/);
});

test('a retried call carries the same idempotency key', async () => {
    const { voice, sent } = client([new TypeError('reset'), json(503, {}), json(201, call)]);
    assert.equal((await voice.calls.create({ agentId: 'a', to: '+14155550100' })).id, 'c1');
    assert.equal(sent.length, 3);
    assert.equal(new Set(sent.map((s) => s.headers['Idempotency-Key'])).size, 1);
    const own = client([json(201, call)]);
    await own.voice.calls.create({ agentId: 'a' }, { idempotencyKey: 'order-1' });
    assert.equal(own.sent[0].headers['Idempotency-Key'], 'order-1');
});

test('a change is not repeated when it is unclear whether it arrived', async () => {
    for (const run of [(v) => v.leads.update('l', { name: 'Sam' }), (v) => v.leads.delete('l'), (v) => v.webhook.rotateSecret()]) {
        const { voice, sent } = client([new TypeError('reset')]);
        await assert.rejects(run(voice), WixzelConnectionError);
        assert.equal(sent.length, 1);
    }
});

test('waits when told to slow down, and gives up when the wait is long', async () => {
    const limited = (after) => json(429, { error: { code: 'rate_limited', message: 'Slow down.' } }, { 'Retry-After': after });
    const short = client([limited('0.01'), json(200, { data: {} })]);
    await short.voice.account.get();
    assert.equal(short.sent.length, 2);
    const long = client([limited('3600')]);
    await assert.rejects(long.voice.account.get(), (e) => e.code === 'rate_limited');
    assert.equal(long.sent.length, 1);
});

test('errors say what is wrong', async () => {
    const { voice, sent } = client([json(400, { error: { code: 'invalid_request', message: 'Bad number.', details: [{ field: 'to', message: 'Start with +.' }], requestId: 'req_1' } })]);
    await assert.rejects(voice.calls.create({ agentId: 'a' }), (e) => e instanceof WixzelError && e.status === 400 && e.code === 'invalid_request' && e.details[0].field === 'to' && e.requestId === 'req_1');
    assert.equal(sent.length, 1);
    await assert.rejects(client([new Response('<html>', { status: 200 })]).voice.account.get(), /Check baseUrl/);
    await assert.rejects(client([new Response('<html>', { status: 404 })]).voice.account.get(), /17 or later/);
    await assert.rejects(client([new Response(null, { status: 308, headers: { location: 'https://y.test/api/v1/account' } })]).voice.account.get(), /y\.test/);
});

test('stops when asked', async () => {
    const { voice, sent } = client([json(429, { error: { code: 'rate_limited' } }, { 'Retry-After': '20' })]);
    const stop = new AbortController();
    setTimeout(() => stop.abort(), 20);
    const started = Date.now();
    await assert.rejects(voice.account.get({ signal: stop.signal }), { name: 'AbortError' });
    assert.ok(Date.now() - started < 2000);
    assert.equal(sent.length, 1);
    const slow = client([({ signal }) => new Promise((_, fail) => signal.addEventListener('abort', () => fail(signal.reason)))], { timeoutMs: 20, maxRetries: 0 });
    const keepAlive = setTimeout(() => {}, 1000); // timeouts alone do not keep Node running
    await assert.rejects(slow.voice.account.get(), /did not answer within/);
    clearTimeout(keepAlive);
});

test('a list is one page when awaited and everything when looped over', async () => {
    const pages = [json(200, { data: [1, 2], hasMore: true, nextCursor: 'n' }), json(200, { data: [3], hasMore: false, nextCursor: null })];
    const { voice, sent } = client(pages);
    const all = [];
    for await (const lead of voice.leads.list({ limit: 2, search: undefined })) all.push(lead);
    assert.deepEqual(all, [1, 2, 3]);
    assert.deepEqual(sent.map((s) => new URL(s.url).search), ['?limit=2', '?limit=2&cursor=n']);
    assert.deepEqual(await client(pages).voice.leads.list(), { data: [1, 2], hasMore: true, nextCursor: 'n' });
});

test('checks webhook signatures', async () => {
    const body = JSON.stringify({ event: 'callCompleted', timestamp: '2027-01-15T10:00:00.000Z', data: { name: 'Zoë' } });
    const good = createHmac('sha256', 's').update(body).digest('hex');
    assert.equal((await verifyWebhook(body, good, 's')).data.name, 'Zoë');
    assert.equal((await verifyWebhook(Buffer.from(body), good, 's')).event, 'callCompleted');
    for (const [b, sig, secret] of [[`${body} `, good, 's'], [body, good, 'other'], [body, undefined, 's'], [body, 'zz', 's'], [body, good.slice(2), 's']]) {
        await assert.rejects(verifyWebhook(b, sig, secret), { code: 'invalid_signature' });
    }
});
