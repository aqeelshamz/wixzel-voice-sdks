import { isSelfHosted } from '../site.js';
import type { ToolDef } from '../tooling.js';
import { agentTools } from './agents.js';
import { apiKeyTools } from './api-keys.js';
import { appointmentTools } from './appointments.js';
import { billingTools } from './billing.js';
import { callTools } from './calls.js';
import { callerTools } from './callers.js';
import { realtimeTools } from './realtime.js';
import { meetingTools } from './meetings.js';
import { campaignTools } from './campaigns.js';
import { engineTools } from './engines.js';
import { knowledgeBaseTools } from './knowledge-bases.js';
import { leadTools } from './leads.js';
import { mcpServerTools } from './mcp-servers.js';
import { toolTools } from './tools.js';
import { phoneNumberTools } from './phone-numbers.js';
import { sipTrunkTools } from './sip-trunks.js';
import { voiceTools } from './voices.js';
import { webhookTools } from './webhooks.js';
import { whatsappTools } from './whatsapp.js';

/** Every tool the server exposes, in the order a client lists them. */
export const allTools: ToolDef<any>[] = [
    ...engineTools,
    ...agentTools,
    ...callTools,
    ...callerTools,
    ...realtimeTools,
    ...meetingTools,
    ...sipTrunkTools,
    ...phoneNumberTools,
    ...leadTools,
    ...campaignTools,
    ...knowledgeBaseTools,
    ...appointmentTools,
    ...mcpServerTools,
    ...toolTools,
    ...voiceTools,
    ...whatsappTools,
    ...webhookTools,
    ...billingTools,
    ...apiKeyTools,
];

/** Tools with nothing to do on a self-hosted install, where no one buys credit. */
const HOSTED_ONLY = new Set(['create_topup']);

/**
 * Directory listings, each served on its own path (/<listing>/mcp) with the
 * tools its directory does not accept left out. Claude's connector directory
 * takes no connector that generates audio through AI models or moves money,
 * so voice cloning and top-ups stay on the full /mcp path only.
 */
export const LISTINGS = {
    claude: new Set(['list_voices', 'get_voice', 'preview_voice', 'create_voice_clone', 'update_voice', 'delete_voice', 'create_topup']),
} as const;

export type Listing = keyof typeof LISTINGS;

export function isListing(name: string): name is Listing {
    return Object.hasOwn(LISTINGS, name);
}

/** The tools this server registers, for the edition it runs as and the listing it serves, if any. */
export function toolsFor(env: NodeJS.ProcessEnv = process.env, listing?: Listing): ToolDef<any>[] {
    const leftOut: ReadonlySet<string> = listing ? LISTINGS[listing] : new Set();
    return allTools.filter((tool) => !(isSelfHosted(env) && HOSTED_ONLY.has(tool.name)) && !leftOut.has(tool.name));
}
