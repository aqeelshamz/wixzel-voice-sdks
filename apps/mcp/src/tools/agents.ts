import { z } from 'zod/v4';
import { annotate, compact, defineTool } from '../tooling.js';
import type { WixzelClient } from '../client.js';
import { e164, id, idempotencyKey, pagination, voiceConfig } from '../schemas.js';

const agentFields = {
    name: z.string().min(1).describe('A label for your own reference, e.g. "Support line".'),
    system_prompt: z
        .string()
        .min(1)
        .describe('The agent\'s instructions. This is a spoken conversation, so keep it short, concrete, and free of markdown.'),
    opening_message: z
        .string()
        .min(1)
        .describe('Spoken as soon as the call connects. Supports {{name}} style merge fields from the lead. Required: an agent without one answers in silence.'),
    voice: voiceConfig,
    language: z.string().optional().describe('BCP-47 tag for the conversation, e.g. "en-US" or "hi-IN".'),
    knowledge_base_id: z.string().optional().describe('A knowledge base the agent can draw on. See list_knowledge_bases.'),
    outbound_phone_number_id: z
        .string()
        .optional()
        .describe('Default caller id for outbound calls placed with this agent. See list_phone_numbers.'),
    appointment_booking_enabled: z
        .boolean()
        .optional()
        .describe('Let the agent book appointments during a call.'),
    mcp_server_ids: z
        .array(z.string())
        .max(5)
        .optional()
        .describe('MCP servers (connected apps) whose enabled tools the agent can use during calls. See list_mcp_servers. Replaces the list; [] removes all.'),
    tool_ids: z
        .array(z.string())
        .max(20)
        .optional()
        .describe('Your own tools (webhook and client) the agent can use during calls. See list_tools. Replaces the list; [] removes all.'),
    whatsapp: z
        .object({
            account_id: z.string().nullable().optional().describe('The WhatsApp number the agent sends from during phone calls. See list_whatsapp_accounts.'),
            tools: z.object({
                messages: z.boolean().optional().describe('Send the caller free text on WhatsApp, inside their 24-hour window.'),
                templates: z.boolean().optional().describe('Send approved templates from allowed_templates and the purpose templates.'),
                media: z.boolean().optional().describe('Send knowledge-base files whose original was kept.'),
                schedule: z.boolean().optional().describe('Schedule a reminder or follow-up template.'),
                interactive: z.boolean().optional().describe('Offer reply buttons and lists in a WhatsApp chat.'),
            }).optional(),
            templates: z.object({
                follow_up: z.object({ name: z.string(), language: z.string().nullable().optional() }).nullable().optional(),
                reminder: z.object({ name: z.string(), language: z.string().nullable().optional() }).nullable().optional(),
                booking_confirmation: z.object({ name: z.string(), language: z.string().nullable().optional() }).nullable().optional(),
            }).optional().describe('The approved template used for each purpose. See list_whatsapp_templates.'),
            allowed_templates: z.array(z.string()).max(20).optional().describe('Other template names the agent may send by its own choice.'),
            auto_booking_confirmation: z.boolean().optional().describe('Send booking_confirmation as soon as the agent books an appointment.'),
            auto_reminder_minutes: z.number().int().min(0).max(10080).optional().describe('Send reminder this many minutes before each appointment the agent books. 0 is off.'),
            chat_model: z.string().nullable().optional().describe('OpenRouter text model for WhatsApp chats, e.g. "openrouter/openai/gpt-6-luna".'),
            max_sends_per_call: z.number().int().min(1).max(10).optional(),
            allow_marketing: z.boolean().optional().describe('Allow marketing-category templates.'),
        })
        .optional()
        .describe('WhatsApp: the number it sends from on calls, and its WhatsApp tools (all off until turned on). Fields you leave out keep their value.'),
};

const mascotSpec = z
    .record(z.string(), z.unknown())
    .describe(
        'A mascot spec: { name, color: "#rrggbb", shape: { kind: circle|drop|triangle|cloud|pill|flower|squircle|blob|heart, rotation, aspect, seed }, ' +
            'eyes: { style: pill|round|block|line, color, width, height, gap, x, y, tilt, turn }, ' +
            'personality: { bounce: 0..1, energy: 0..1 } }. Sizes are in body units (the body is 2 units tall). ' +
            'The server drops unknown fields and clamps numbers; the answer shows the spec as saved. To edit one, start from get_agent\'s mascot.spec.',
    );

const welcomeMessage = z
    .string()
    .max(300)
    .describe('What the mascot\'s speech bubble says on the share page and website widget before a call. Empty uses the agent\'s opening line.');

/** How long the generate tools wait for a mascot build, and how often they look. */
const BUILD_WAIT_MS = 90_000;
const BUILD_POLL_MS = 2_000;

type Built = { id: string; mascot?: { status?: string } };

/** Polls the agent until its mascot is no longer building, or the wait is over. */
async function waitForBuild(client: WixzelClient, agent: Built): Promise<Built> {
    const deadline = Date.now() + BUILD_WAIT_MS;
    while (agent.mascot?.status === 'building' && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, BUILD_POLL_MS));
        agent = await client.get<Built>(`/v1/agents/${encodeURIComponent(agent.id)}`);
    }
    return agent;
}

export const agentTools = [
    defineTool({
        name: 'list_agents',
        endpoint: 'GET /v1/agents',
        title: 'List agents',
        description: 'List the voice agents on this account. Cursor-paginated: pass next_cursor as starting_after for the next page.',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'agents:read',
        handler: (client, args) => client.get('/v1/agents', args),
    }),
    defineTool({
        name: 'get_agent',
        endpoint: 'GET /v1/agents/{id}',
        title: 'Retrieve an agent',
        description: 'Fetch one agent by id, including its full voice configuration, prompt and mascot.',
        input: { id },
        annotations: annotate.read,
        scope: 'agents:read',
        handler: (client, { id }) => client.get(`/v1/agents/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'create_agent',
        endpoint: 'POST /v1/agents',
        title: 'Create an agent',
        description:
            'Create a voice agent. Pick models with list_engines first: an unavailable or mistyped model is rejected with unsupported_model. ' +
            'voice is either a composed pipeline {stt, llm, tts} or a single {realtime} model, never both; an openai/ realtime model (GPT-Live) may also carry {llm} for the model that answers behind it. ' +
            'Every agent gets the default green Wixzel mascot unless mascot is given. To build an agent from a website instead, use generate_agent.',
        input: {
            ...agentFields,
            mascot: z
                .object({ spec: mascotSpec.optional(), welcome_message: welcomeMessage.min(1).optional() })
                .optional()
                .describe('The agent\'s mascot. Omit for the default green Wixzel mascot; change it later with update_agent_mascot.'),
        },
        annotations: annotate.write,
        scope: 'agents:write',
        handler: (client, args) => client.post('/v1/agents', compact(args)),
    }),
    defineTool({
        name: 'generate_agent',
        endpoint: 'POST /v1/agents/generate',
        title: 'Generate an agent',
        description:
            'Build an agent on the server from the business\'s website_url (its pages become the agent\'s knowledge base, its colour and ' +
            'tone the mascot), a description, or both, and the role it plays, e.g. "receptionist". Takes up to a minute; this tool waits ' +
            'for it and returns the finished agent (mascot.status ready, or failed with mascot.error; a failed build leaves the agent with ' +
            'the default mascot). Charged for the model tokens it spends. One build at a time per account, and builds from a website or description are rate ' +
            'limited. Also needs knowledge_bases:write when a website is given.',
        input: {
            website_url: z.string().url().max(2048).optional().describe('The business\'s website. Read once, not stored.'),
            description: z.string().min(1).max(1000).optional().describe('e.g. "A calm receptionist for a dental clinic in Kochi. Teal."'),
            name: z.string().min(1).max(40).optional().describe('What the agent calls itself. Without it, the generator picks a name.'),
            role: z.string().min(1).max(120).optional().describe('receptionist, support, sales, guide, or your own words.'),
        },
        annotations: { ...annotate.write, openWorldHint: true },
        scope: 'agents:write',
        handler: async (client, args) => waitForBuild(client, await client.post<Built>('/v1/agents/generate', compact(args))),
    }),
    defineTool({
        name: 'test_call_agent',
        endpoint: 'POST /v1/agents/{id}/test-call',
        title: 'Place a test call',
        description:
            'Ring a number and have the agent speak one phrase, then hang up. A probe, not a conversation: it answers ' +
            '"is the trunk configured and does this agent sound right" in seconds. For a real conversation use place_call. ' +
            'THIS RINGS A REAL PHONE AND SPENDS REAL CREDIT — the meter runs on a test call exactly as on any other, so ' +
            'confirm the number with the user first. Human transfer is not offered during a test call, so this cannot check ' +
            'that a transfer destination answers. Needs calls:write.',
        input: {
            id,
            to: e164.describe('Destination in E.164 form, e.g. "+14155551234". A real phone will ring.'),
            from_number_id: z.string().optional().describe("Defaults to the agent's own outbound number. See list_phone_numbers."),
            phrase: z.string().optional().describe("What to say. Defaults to the agent's opening message, which is usually what you want to hear."),
            idempotency_key: idempotencyKey,
        },
        annotations: annotate.spend,
        scope: 'calls:write',
        handler: (client, { id, idempotency_key, ...body }) =>
            client.post(`/v1/agents/${encodeURIComponent(id)}/test-call`, compact(body), { idempotencyKey: idempotency_key, idempotent: true }),
    }),
    defineTool({
        name: 'update_agent',
        endpoint: 'PATCH /v1/agents/{id}',
        title: 'Update an agent',
        description: 'Change an agent. Only the fields you send are changed; omit the rest. Sending voice replaces the whole voice object.',
        input: {
            id,
            ...Object.fromEntries(Object.entries(agentFields).map(([k, v]) => [k, v.optional()])),
        } as { id: typeof id } & { [K in keyof typeof agentFields]: z.ZodOptional<(typeof agentFields)[K]> },
        annotations: annotate.overwrite,
        scope: 'agents:write',
        handler: (client, { id, ...rest }) => client.patch(`/v1/agents/${encodeURIComponent(id)}`, compact(rest)),
    }),
    defineTool({
        name: 'update_agent_mascot',
        endpoint: 'PATCH /v1/agents/{id}/mascot',
        title: 'Update an agent\'s mascot',
        description:
            'Replace an agent\'s mascot spec or change its welcome message. A spec replaces the old one whole, so send the full spec with ' +
            'your changes in it. Sharing the mascot publicly (which lets strangers call the agent on the account\'s credit) is done in the ' +
            'console, not here. For a new look made on the server, use generate_agent_mascot.',
        input: {
            id,
            spec: mascotSpec.optional(),
            welcome_message: welcomeMessage.optional(),
        },
        annotations: annotate.overwrite,
        scope: 'agents:write',
        handler: (client, { id, ...rest }) => client.patch(`/v1/agents/${encodeURIComponent(id)}/mascot`, compact(rest)),
    }),
    defineTool({
        name: 'generate_agent_mascot',
        endpoint: 'POST /v1/agents/{id}/mascot/generate',
        title: 'Generate a new mascot look',
        description:
            'Give an agent\'s mascot a new look made on the server, from a website_url, a description, or both; neither for a random one. ' +
            'The agent\'s prompt is not changed. Takes up to a minute; this tool waits for it and returns the agent (mascot.status ready, ' +
            'or failed with mascot.error and the old look). Charged for the model tokens it spends. Same limits as generate_agent. Also needs knowledge_bases:write ' +
            'when a knowledge base is made or rewritten.',
        input: {
            id,
            website_url: z.string().url().max(2048).optional().describe('The business\'s website. Read once, not stored.'),
            description: z.string().min(1).max(1000).optional().describe('The brand, its tone, a colour.'),
            refresh_knowledge: z.boolean().optional().describe(
                'With website_url: rewrite the agent\'s knowledge base from the website. Changes what it says on phone calls too; ask first. ' +
                'Without it the website only sets the look, and gives the agent a knowledge base if it has none.'),
        },
        annotations: { ...annotate.write, openWorldHint: true },
        scope: 'agents:write',
        handler: async (client, { id, ...rest }) =>
            waitForBuild(client, await client.post<Built>(`/v1/agents/${encodeURIComponent(id)}/mascot/generate`, compact(rest))),
    }),
    defineTool({
        name: 'rotate_agent_mascot_share_id',
        endpoint: 'POST /v1/agents/{id}/mascot/rotate-public-id',
        title: 'Change a mascot\'s share link',
        description:
            'Give the agent\'s mascot a new public_id. Its old share link and website embed code stop working at once. Also needs calls:write.',
        input: { id },
        annotations: annotate.overwrite,
        scope: 'agents:write',
        handler: (client, { id }) => client.post(`/v1/agents/${encodeURIComponent(id)}/mascot/rotate-public-id`),
    }),
    defineTool({
        name: 'delete_agent',
        endpoint: 'DELETE /v1/agents/{id}',
        title: 'Delete an agent',
        description: 'Permanently delete an agent and its mascot. Phone numbers and campaigns pointing at it stop working. Not reversible.',
        input: { id },
        annotations: annotate.destructive,
        scope: 'agents:write',
        handler: async (client, { id }) => {
            await client.delete(`/v1/agents/${encodeURIComponent(id)}`);
            return { deleted: true, id };
        },
    }),
];
