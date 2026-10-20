import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { request } from 'node:http';
import { MCP_ONE_LINER, resolveHttpOptions, startHttp, type RunningHttpServer } from '../src/http.js';
import { SERVER_CARD_PATH, SERVER_JSON, serverCard } from '../src/server-card.js';
import { DEFAULT_CONSOLE_URL } from '../src/site.js';

/**
 * The server card and the landing page's metadata: what a crawler or a client
 * learns about this server without opening an MCP session.
 */

const serverJson = JSON.parse(readFileSync(new URL('../server.json', import.meta.url), 'utf8'));
const noApi = (async () => new Response('{}', { status: 200 })) as typeof fetch;

/** fetch() will not let a caller set Host; nginx does, so these requests do it the long way. */
function get(port: number, path: string, host: string, method = 'GET'): Promise<{ status: number; headers: Record<string, string | string[] | undefined>; body: string }> {
    return new Promise((resolve, reject) => {
        const req = request({ host: '127.0.0.1', port, path, method, headers: { host } }, (res) => {
            let body = '';
            res.setEncoding('utf8');
            res.on('data', (chunk) => (body += chunk));
            res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, body }));
        });
        req.on('error', reject);
        req.end();
    });
}

function jsonLd(html: string): Record<string, unknown>[] {
    return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]!));
}

describe('the server card', () => {
    test('is server.json, field for field', () => {
        assert.deepEqual(SERVER_JSON, serverJson);
        assert.equal(SERVER_CARD_PATH, '/.well-known/mcp/server-card.json');
    });

    test('names this process\'s own endpoint anywhere but the hosted server', () => {
        assert.deepEqual(serverCard({ publicUrl: 'https://mcp.voice.wixzel.com/mcp', productLinks: true }), serverJson);
        const own = serverCard({ publicUrl: 'https://mcp.voice.acme.test/mcp/', productLinks: false });
        assert.deepEqual(own.remotes, [{ type: 'streamable-http', url: 'https://mcp.voice.acme.test/mcp' }]);
        assert.equal(own.websiteUrl, undefined, 'no product page on a buyer\'s server');
        assert.equal(own.name, serverJson.name);
        assert.equal(own.version, serverJson.version);
        assert.deepEqual(own.packages, serverJson.packages);
    });
});

describe('the hosted server', () => {
    let running: RunningHttpServer;

    before(async () => {
        running = await startHttp({
            ...resolveHttpOptions({ MCP_PUBLIC_URL: 'https://mcp.voice.wixzel.com/mcp' }),
            port: 0,
            consoleUrl: DEFAULT_CONSOLE_URL,
            fetch: noApi,
            log: () => { },
        });
    });

    after(async () => {
        await running.close();
    });

    test('serves server.json at the card path, on both of its names', async () => {
        for (const host of ['mcp.voice.wixzel.com', 'mcp.phone.wixzel.com']) {
            const res = await get(running.port, SERVER_CARD_PATH, host);
            assert.equal(res.status, 200, host);
            assert.match(String(res.headers['content-type']), /^application\/json/);
            assert.equal(res.headers['access-control-allow-origin'], '*', 'readable by browser-based clients');
            assert.match(String(res.headers['cache-control']), /public/);
            assert.deepEqual(JSON.parse(res.body), serverJson);
        }
    });

    test('answers HEAD without a body and refuses other methods', async () => {
        const head = await get(running.port, SERVER_CARD_PATH, 'mcp.voice.wixzel.com', 'HEAD');
        assert.equal(head.status, 200);
        assert.equal(head.body, '');
        assert.equal((await get(running.port, SERVER_CARD_PATH, 'mcp.voice.wixzel.com', 'POST')).status, 404);
    });

    test('the landing page describes the server and points search engines at its current name', async () => {
        const res = await get(running.port, '/', 'mcp.phone.wixzel.com');
        assert.equal(res.status, 200);
        assert.ok(res.body.includes(`<meta name="description" content="${MCP_ONE_LINER}">`));
        assert.equal(
            MCP_ONE_LINER,
            'The Wixzel Voice MCP server lets Claude, Cursor or any MCP client build voice agents and place real phone calls over your own SIP trunk.',
        );
        assert.match(res.body, /<link rel="canonical" href="https:\/\/mcp\.voice\.wixzel\.com\/">/);
        assert.match(res.body, /href="https:\/\/voice\.wixzel\.com\/solutions\/ai-agents-mcp"/);
        assert.match(res.body, /href="https:\/\/voice\.wixzel\.com"/);
        assert.doesNotMatch(res.body, /Wixzel Phone|phone\.wixzel\.com/);
    });

    test('the landing page carries SoftwareApplication structured data tied to the product site', async () => {
        const [ld, ...rest] = jsonLd((await get(running.port, '/', 'mcp.voice.wixzel.com')).body);
        assert.equal(rest.length, 0);
        assert.ok(ld);
        assert.equal(ld['@context'], 'https://schema.org');
        assert.equal(ld['@type'], 'SoftwareApplication');
        assert.equal(ld.name, 'Wixzel Voice MCP server');
        assert.equal(ld.description, MCP_ONE_LINER);
        assert.equal(ld.url, 'https://mcp.voice.wixzel.com/');
        assert.equal(ld.softwareVersion, serverJson.version);
        assert.deepEqual(ld.isPartOf, { '@id': 'https://voice.wixzel.com/#software' });
        assert.equal((ld.publisher as Record<string, unknown>)['@id'], 'https://voice.wixzel.com/#organization');
    });
});

describe('a self-hosted server', () => {
    let running: RunningHttpServer;

    before(async () => {
        running = await startHttp({
            port: 0,
            bind: '127.0.0.1',
            publicUrl: 'https://mcp.voice.acme.test/mcp',
            apiBaseUrl: 'https://api.voice.acme.test',
            consoleUrl: 'https://voice.acme.test',
            fetch: noApi,
            log: () => undefined,
        });
    });

    after(async () => {
        await running.close();
    });

    test('its card names its own endpoint and no product page', async () => {
        const card = JSON.parse((await get(running.port, SERVER_CARD_PATH, 'mcp.voice.acme.test')).body);
        assert.deepEqual(card.remotes, [{ type: 'streamable-http', url: 'https://mcp.voice.acme.test/mcp' }]);
        assert.equal(card.websiteUrl, undefined);
    });

    test('its landing page is canonical to itself and carries no structured data about our product', async () => {
        const html = (await get(running.port, '/', 'mcp.voice.acme.test')).body;
        assert.match(html, /<link rel="canonical" href="https:\/\/mcp\.voice\.acme\.test\/">/);
        assert.deepEqual(jsonLd(html), []);
        assert.doesNotMatch(html, /voice\.wixzel\.com\/(solutions|connect|#)/);
    });
});
