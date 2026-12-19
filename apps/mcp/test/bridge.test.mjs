import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bridge, mcpUrl } from '../index.mjs';

const program = fileURLToPath(new URL('../index.mjs', import.meta.url));

async function server(t, answer) {
    const seen = [];
    const s = createServer((req, res) => { let b = ''; req.on('data', (c) => { b += c; }).on('end', () => { seen.push({ headers: req.headers, url: req.url, body: JSON.parse(b) }); answer(res, JSON.parse(b)); }); });
    await new Promise((r) => s.listen(0, '127.0.0.1', r));
    t.after(() => s.close());
    return { seen, url: `http://127.0.0.1:${s.address().port}` };
}

/** Run the program, write the lines to it, and return what it wrote. */
const run = (env, lines, args = []) => new Promise((done) => {
    const p = spawn(process.execPath, [program, ...args], { env: { PATH: process.env.PATH, ...env } });
    let out = '', err = '';
    p.stdout.on('data', (c) => { out += c; }); p.stderr.on('data', (c) => { err += c; });
    p.stdin.on('error', () => {});
    p.on('close', (code) => done({ code, err, out: out.split('\n').filter(Boolean).map((l) => JSON.parse(l)) }));
    p.stdin.end(lines.join('\n'));
});

test('takes the address in any of its forms', () => {
    for (const a of ['https://x.test', 'https://x.test/', 'https://x.test/api/v1', 'https://x.test/api/mcp/']) assert.equal(mcpUrl(a).href, 'https://x.test/api/mcp');
    assert.equal(mcpUrl('https://x.test', { toolsets: 'calls', readonly: true }).search, '?toolsets=calls&readonly=true');
});

test('passes messages on, and finishes the ones under way when the app closes', async (t) => {
    const { url, seen } = await server(t, (res, m) => {
        if (m.id === undefined) return res.writeHead(202).end();
        setTimeout(() => res.end(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: m.method === 'initialize' ? { protocolVersion: '2025-11-25' } : {} })), 50);
    });
    const { code, out } = await run({ WIXZEL_API_BASE_URL: url, WIXZEL_API_KEY: 'vk_k' }, ['{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}', '{"jsonrpc":"2.0","method":"notifications/initialized"}', 'nonsense'], ['--readonly']);
    assert.equal(code, 0);
    assert.deepEqual(out.map((m) => m.id ?? m.error.code).sort(), [-32700, 1]);
    assert.equal(seen[0].headers.authorization, 'Bearer vk_k');
    assert.equal(seen[0].url, '/api/mcp?readonly=true');
});

test('keeps to the protocol version the server chose', async (t) => {
    const { url, seen } = await server(t, (res, m) => res.end(JSON.stringify({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: '2025-11-25' } })));
    const send = bridge({ url: mcpUrl(url), apiKey: 'vk_k' });
    await send({ jsonrpc: '2.0', id: 1, method: 'initialize' });
    await send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    assert.deepEqual(seen.map((s) => s.headers['mcp-protocol-version']), [undefined, '2025-11-25']);
});

test('says what is wrong, in an answer the app can show', async (t) => {
    const ask = (url) => bridge({ url: mcpUrl(url), apiKey: 'vk_k', timeoutMs: 200 })({ jsonrpc: '2.0', id: 7, method: 'tools/list' }).then((m) => { assert.equal(m.id, 7); return m.error.message; });
    assert.match(await ask((await server(t, (res) => res.writeHead(401).end('{"error":{"code":"invalid_api_key","message":"This key does not work."}}'))).url), /This key does not work/);
    assert.match(await ask((await server(t, (res) => res.writeHead(404).end('<html>'))).url), /17 or later/);
    assert.match(await ask((await server(t, (res) => res.writeHead(301, { location: 'https://y.test/' }).end())).url), /y\.test/);
    assert.match(await ask((await server(t, () => {})).url), /did not answer in time/);
    assert.match(await ask('http://127.0.0.1:1'), /Could not reach/);
});

test('stops with a reason when it is not set up', async () => {
    assert.match((await run({ WIXZEL_API_KEY: 'vk_k' }, [])).err, /WIXZEL_API_BASE_URL is not set/);
    assert.match((await run({ WIXZEL_API_BASE_URL: 'https://x.test' }, [])).err, /WIXZEL_API_KEY is not set/);
    const old = await run({ WIXZEL_API_KEY: 'wv_live_x' }, []);
    assert.equal(old.code, 1);
    assert.match(old.err, /earlier hosted Wixzel Voice/);
});
