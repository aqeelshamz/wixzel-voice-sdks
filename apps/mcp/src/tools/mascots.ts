import { z } from 'zod/v4';
import { annotate, compact, defineTool } from '../tooling.js';
import { id, pagination } from '../schemas.js';

const spec = z
    .record(z.string(), z.unknown())
    .describe(
        'A mascot spec: { name, color: "#rrggbb", shape: { kind: circle|drop|triangle|cloud|pill|flower|squircle|blob|heart, rotation, aspect, seed }, ' +
            'eyes: { style: pill|round|block|line, color, width, height, gap, x, y, tilt, turn }, mouth?: { style: none|dot|smile }, ' +
            'personality: { bounce: 0..1, energy: 0..1 } }. Sizes are in body units (the body is 2 units tall). ' +
            'The server drops unknown fields and clamps numbers; the answer shows the spec as saved. To edit one, start from get_mascot\'s spec.',
    );

/** How long generate_mascot waits for a build, and how often it looks. */
const BUILD_WAIT_MS = 90_000;
const BUILD_POLL_MS = 2_000;

export const mascotTools = [
    defineTool({
        name: 'list_mascots',
        endpoint: 'GET /v1/mascots',
        title: 'List mascots',
        description: 'List the account\'s mascots: animated characters (one shape, two eyes) that clients draw live from each one\'s spec.',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'mascots:read',
        handler: (client, args) => client.get('/v1/mascots', args),
    }),
    defineTool({
        name: 'get_mascot',
        endpoint: 'GET /v1/mascots/{id}',
        title: 'Retrieve a mascot',
        description: 'Fetch one mascot with its full spec and how it was made.',
        input: { id },
        annotations: annotate.read,
        scope: 'mascots:read',
        handler: (client, { id }) => client.get(`/v1/mascots/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'generate_mascot',
        endpoint: 'POST /v1/mascots/generate',
        title: 'Generate a mascot',
        description:
            'Build a mascot on the server: an animated character with a voice agent and knowledge base (new ones, or pass agent_id for an existing agent). Give the business\'s ' +
            'website_url (its colour, name and pages become the look and what the agent knows) and the role it plays, e.g. ' +
            '"receptionist"; or a description; or nothing for a random look. Takes up to a minute; this tool waits for it and returns ' +
            'the finished mascot (status ready, or failed with error). Not charged. One build at a time per account, and 5 from a ' +
            'website or description, then one a minute. Also needs agents:write and knowledge_bases:write.',
        input: {
            website_url: z.string().url().max(2048).optional().describe('The business\'s website. Read once, not stored.'),
            role: z.string().min(1).max(120).optional().describe('receptionist, support, sales, guide, or your own words.'),
            description: z.string().min(1).max(1000).optional().describe('e.g. "A calm receptionist for a dental clinic in Kochi. Teal."'),
            name: z.string().min(1).max(40).optional().describe('Overrides the name the generator picks.'),
            agent_id: z.string().optional().describe(
                'One of the user\'s agents to talk for the mascot instead of a new one. It keeps its knowledge base and the website sets only ' +
                'the look; an agent with no knowledge base gets one made from the website.'),
            refresh_knowledge: z.boolean().optional().describe(
                'With agent_id and website_url: rewrite that agent\'s knowledge base from the website. Changes what it says on phone calls too; ask first.'),
        },
        annotations: { ...annotate.write, openWorldHint: true },
        scope: 'mascots:write',
        handler: async (client, args) => {
            let mascot = await client.post<{ id: string; status: string }>('/v1/mascots/generate', compact(args));
            const deadline = Date.now() + BUILD_WAIT_MS;
            while (mascot.status === 'building' && Date.now() < deadline) {
                await new Promise((r) => setTimeout(r, BUILD_POLL_MS));
                mascot = await client.get(`/v1/mascots/${encodeURIComponent(mascot.id)}`);
            }
            return mascot;
        },
    }),
    defineTool({
        name: 'create_mascot',
        endpoint: 'POST /v1/mascots',
        title: 'Save a mascot',
        description:
            'Save a mascot from a spec you wrote or edited, with an agent and knowledge base made for it from role and knowledge ' +
            '(or pass agent_id to use an agent the account already has). To have one built from a website, use generate_mascot instead.',
        input: {
            spec,
            name: z.string().min(1).max(40).optional().describe('Defaults to the spec\'s own name.'),
            role: z.string().min(1).max(120).optional().describe('receptionist, support, sales, guide, or your own words.'),
            agent_id: id.optional().describe('Talk through this existing agent instead of making a new one.'),
            knowledge: z.object({
                business_name: z.string().max(200).optional(),
                basic_info: z.string().max(20000).optional(),
                faqs: z.array(z.object({ question: z.string().min(1), answer: z.string().min(1) })).max(200).optional(),
                other_info: z.string().max(20000).optional(),
            }).optional().describe('What the new agent knows about the business.'),
        },
        annotations: annotate.write,
        scope: 'mascots:write',
        handler: (client, args) => client.post('/v1/mascots', compact(args)),
    }),
    defineTool({
        name: 'update_mascot',
        endpoint: 'PATCH /v1/mascots/{id}',
        title: 'Update a mascot',
        description:
            'Rename a mascot, change its role, or replace its spec. A spec replaces the old one whole, so send the full spec with your ' +
            'changes in it. Sharing it publicly (which lets strangers call it on the account\'s credit) is done in the console, not here. ' +
            'To change what it knows or says, update its agent (agent_id) and knowledge base (knowledge_base_id).',
        input: {
            id,
            name: z.string().min(1).max(40).optional(),
            role: z.string().min(1).max(120).optional(),
            welcome_message: z.string().max(300).optional()
                .describe('What its speech bubble says on the share page and website widget before a call. Empty uses the agent\'s opening line.'),
            spec: spec.optional(),
        },
        annotations: annotate.write,
        scope: 'mascots:write',
        handler: (client, { id, ...rest }) => client.patch(`/v1/mascots/${encodeURIComponent(id)}`, compact(rest)),
    }),
    defineTool({
        name: 'delete_mascot',
        endpoint: 'DELETE /v1/mascots/{id}',
        title: 'Delete a mascot',
        description:
            'Delete a mascot, and the agent and knowledge base it made unless a phone number or unfinished campaign uses the agent. ' +
            'Not reversible.',
        input: { id },
        annotations: annotate.destructive,
        scope: 'mascots:write',
        handler: async (client, { id }) => {
            await client.delete(`/v1/mascots/${encodeURIComponent(id)}`);
            return { deleted: true, id };
        },
    }),
    defineTool({
        name: 'give_mascot_agent',
        endpoint: 'POST /v1/mascots/{id}/agent',
        title: 'Give a mascot an agent',
        description: 'Make an agent and knowledge base for a mascot that has none (agent_id is null), so it can talk.',
        input: { id },
        annotations: annotate.write,
        scope: 'mascots:write',
        handler: (client, { id }) => client.post(`/v1/mascots/${encodeURIComponent(id)}/agent`),
    }),
    defineTool({
        name: 'rotate_mascot_share_id',
        endpoint: 'POST /v1/mascots/{id}/rotate-public-id',
        title: 'Change a mascot\'s share link',
        description: 'Give the mascot a new public_id. Its old share link and website embed code stop working at once. Also needs calls:write.',
        input: { id },
        annotations: annotate.write,
        scope: 'mascots:write',
        handler: (client, { id }) => client.post(`/v1/mascots/${encodeURIComponent(id)}/rotate-public-id`),
    }),
];
