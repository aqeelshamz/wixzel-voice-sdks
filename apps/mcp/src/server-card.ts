/**
 * The server card, served at /.well-known/mcp/server-card.json.
 *
 * A server card lets a client or a crawler learn what an MCP server is, and
 * where to connect, without opening an MCP session. As of September 2026 the
 * format is not settled: SEP-1649 proposed this path, SEP-2127 superseded it as
 * a draft extension with a card shaped like the registry's server.json, and
 * deployed cards mostly sit here. Until one of them is final, the card is
 * server.json itself, the document the MCP Registry already accepts for this
 * server, so there is one description of it rather than two that can disagree.
 *
 * It is written out here rather than read from ../server.json because the npm
 * package ships dist/ and not server.json, and `wixzel-voice-mcp --http` has to
 * serve its card from an install that has nothing else. A test holds the two
 * equal, so neither can change without the other.
 */

import { VERSION } from './version.js';

export const SERVER_CARD_PATH = '/.well-known/mcp/server-card.json';

/** The hosted server's endpoint, as server.json lists it under `remotes`. */
export const HOSTED_REMOTE_URL = 'https://mcp.voice.wixzel.com/mcp';

/** apps/mcp/server.json, field for field. */
export const SERVER_JSON = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
    name: 'com.wixzel/voice',
    title: 'Wixzel Voice',
    description: 'Lets Claude, Cursor or any MCP client build voice agents and place real phone calls.',
    version: VERSION,
    websiteUrl: 'https://voice.wixzel.com/solutions/ai-agents-mcp',
    repository: {
        url: 'https://github.com/aqeelshamz/wixzel-voice-sdks',
        source: 'github',
        subfolder: 'apps/mcp',
    },
    icons: [
        { src: 'https://voice.wixzel.com/icon-192.png', mimeType: 'image/png', sizes: ['192x192'] },
        { src: 'https://voice.wixzel.com/icon-512.png', mimeType: 'image/png', sizes: ['512x512'] },
    ],
    packages: [
        {
            registryType: 'npm',
            registryBaseUrl: 'https://registry.npmjs.org',
            identifier: 'wixzel-voice-mcp',
            version: VERSION,
            runtimeHint: 'npx',
            transport: { type: 'stdio' },
            environmentVariables: [
                {
                    name: 'WIXZEL_API_KEY',
                    description: 'Your Wixzel Voice API key, wv_live_... or wv_test_..., from https://voice.wixzel.com/connect',
                    format: 'string',
                    isRequired: true,
                    isSecret: true,
                },
            ],
        },
    ],
    remotes: [{ type: 'streamable-http', url: HOSTED_REMOTE_URL }],
};

export interface ServerCardOptions {
    /** The URL clients connect to on this process, e.g. https://mcp.voice.wixzel.com/mcp */
    publicUrl: string;
    /** Whether this process may link the product site; false on a buyer's own server. */
    productLinks: boolean;
}

/**
 * server.json as-is on the hosted server. Anywhere else (a self-hosted install,
 * a laptop running --http) the card names that process's own endpoint, since a
 * card that sent its reader to our server would describe a different one, and
 * it drops the product page, as the landing page does.
 */
export function serverCard({ publicUrl, productLinks }: ServerCardOptions): Record<string, unknown> {
    const hosted = publicUrl.replace(/\/+$/, '') === HOSTED_REMOTE_URL;
    if (hosted && productLinks) return SERVER_JSON;
    const card: Record<string, unknown> = { ...SERVER_JSON };
    if (!productLinks) delete card.websiteUrl;
    if (!hosted) card.remotes = [{ type: 'streamable-http', url: publicUrl.replace(/\/+$/, '') }];
    return card;
}
