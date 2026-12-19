#!/usr/bin/env node
/**
 * Connects an AI app that only starts local programs to the MCP server built into a Wixzel Voice
 * server: messages arrive on stdin, go to <server>/api/mcp, and the answers are written to stdout.
 * The tools come from the server, so they always match its version.
 */
import { createInterface } from 'node:readline';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

const HELP = `wixzel-voice-mcp ${version}

Connects Claude Desktop, Cursor and other AI apps to your own Wixzel Voice server.

  WIXZEL_API_BASE_URL   your server's address, such as https://your-domain.com (required)
  WIXZEL_API_KEY        a key from Developers in your dashboard, starting with vk_ (required)

  --toolsets calls,leads   only these groups of tools
  --readonly               only tools that look and change nothing
`;

/** `https://x.com`, `https://x.com/api/v1` and `https://x.com/api/mcp` all mean the same server. */
export function mcpUrl(baseUrl, { toolsets, readonly } = {}) {
    const url = new URL(baseUrl);
    url.pathname = `${url.pathname.replace(/\/+$/, '').replace(/\/api(\/v1|\/mcp)?$/, '')}/api/mcp`;
    if (toolsets) url.searchParams.set('toolsets', toolsets);
    if (readonly) url.searchParams.set('readonly', 'true');
    return url;
}

/** Send one message on. Resolves to the answer, or null when there is none (a notification). */
export function bridge({ url, apiKey, timeoutMs = 300_000 }) {
    let protocolVersion;
    return async (message) => {
        const wantsAnswer = message?.id !== undefined && message?.method !== undefined;
        const fail = (text) => (wantsAnswer ? { jsonrpc: '2.0', id: message.id, error: { code: -32000, message: text } } : null);
        let res, text;
        try {
            res = await fetch(url, {
                method: 'POST',
                redirect: 'manual',
                signal: AbortSignal.timeout(timeoutMs),
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                    Accept: 'application/json, text/event-stream',
                    ...(protocolVersion && message.method !== 'initialize' ? { 'MCP-Protocol-Version': protocolVersion } : {}),
                },
                body: JSON.stringify(message),
            });
            text = await res.text();
        } catch (err) {
            return fail(err.name === 'TimeoutError'
                ? `${url.host} did not answer in time. If you asked for a call or a change, check whether it happened before trying again.`
                : `Could not reach ${url.host}. Check WIXZEL_API_BASE_URL and that the server is running.`);
        }
        if (res.status === 202) return null;
        if (res.status >= 300 && res.status < 400) return fail(`${url.origin} redirects to ${res.headers.get('location')}. Use that server as WIXZEL_API_BASE_URL.`);
        let body;
        try { body = JSON.parse(text); } catch { /* handled below */ }
        if (body?.jsonrpc) {
            if (message.method === 'initialize') protocolVersion = body.result?.protocolVersion;
            return body;
        }
        if (body?.error?.message) return fail(body.error.message);
        return fail(`${url} did not answer like a Wixzel Voice server (${res.status}). Check WIXZEL_API_BASE_URL: Developers in your dashboard shows the address. It needs Wixzel Voice 17 or later.`);
    };
}

function settings() {
    const stop = (text) => { process.stderr.write(`wixzel-voice-mcp: ${text}\n`); process.exit(1); };
    let args;
    try {
        args = parseArgs({ options: { toolsets: { type: 'string' }, readonly: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' } } }).values;
    } catch (err) {
        if (process.argv.includes('--http')) stop('--http is gone: your Wixzel Voice server has an MCP server built in, at https://your-domain.com/api/mcp.');
        stop(`${err.message}\n\n${HELP}`);
    }
    if (args.help || args.version) { process.stdout.write(args.help ? HELP : `${version}\n`); process.exit(0); }
    const { WIXZEL_API_BASE_URL: baseUrl, WIXZEL_API_KEY: apiKey } = process.env;
    if (apiKey?.startsWith('wv_')) stop('this key is from the earlier hosted Wixzel Voice. This version connects to your own server: make a key under Developers in your dashboard. It starts with vk_.');
    if (!baseUrl || !apiKey) stop(`${baseUrl ? 'WIXZEL_API_KEY' : 'WIXZEL_API_BASE_URL'} is not set.\n\n${HELP}`);
    if (!URL.canParse(baseUrl) || !/^https?:/.test(baseUrl)) stop('WIXZEL_API_BASE_URL must be an address such as https://your-domain.com');
    return { url: mcpUrl(baseUrl, args), apiKey };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const send = bridge(settings());
    const write = (message) => { if (message) process.stdout.write(`${JSON.stringify(message)}\n`); };
    process.stdout.on('error', () => process.exit(0)); // the app closed
    createInterface({ input: process.stdin }).on('line', async (line) => {
        if (!line.trim()) return;
        let message;
        try { message = JSON.parse(line); } catch { return write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'That was not JSON.' } }); }
        write(await send(message));
    });
}
