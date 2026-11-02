import { z } from 'zod/v4';
import { annotate, compact, defineTool } from '../tooling.js';
import { id, pagination } from '../schemas.js';

const parameters = z
    .record(z.string(), z.unknown())
    .describe(
        'What the agent passes, as a JSON Schema object, e.g. {"type":"object","properties":{"order_id":{"type":"string","description":"The order number"}},"required":["order_id"]}. ' +
        'Describe each property: the agent reads the descriptions. At most 30 properties, three levels deep.',
    );

const headers = z
    .array(z.object({ name: z.string(), value: z.string().optional() }))
    .describe('Headers to send, e.g. [{"name":"Authorization","value":"Bearer ..."}]. Values are write-only. On update, omit a value to keep the stored one. Replaced as a whole.');

const webhookConfig = z.object({
    url: z.string().describe('Your HTTPS endpoint. Public, port 443 or 80.'),
    method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']).optional().describe('Defaults to POST. The arguments are the JSON body, or query parameters for GET and DELETE.'),
    headers: headers.optional(),
    timeout_ms: z.number().int().min(1000).max(30000).optional().describe('How long the agent waits, default 10000.'),
});

const clientConfig = z.object({
    wait_for_result: z.boolean().optional().describe('Wait for the app\'s answer (default), or tell the agent it is done at once, for actions such as opening a page.'),
    timeout_ms: z.number().int().min(1000).max(30000).optional(),
});

export const toolTools = [
    defineTool({
        name: 'list_tools',
        endpoint: 'GET /v1/tools',
        title: 'List tools',
        description: 'List the account\'s own tools (webhook and client) that agents can use during calls. Attach them with tool_ids on create_agent or update_agent.',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'tools:read',
        handler: (client, args) => client.get('/v1/tools', args),
    }),
    defineTool({
        name: 'get_tool',
        endpoint: 'GET /v1/tools/{id}',
        title: 'Retrieve a tool',
        description: 'Fetch one tool with its parameters and settings. Header values are never returned.',
        input: { id },
        annotations: annotate.read,
        scope: 'tools:read',
        handler: (client, { id }) => client.get(`/v1/tools/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'create_tool',
        endpoint: 'POST /v1/tools',
        title: 'Create a tool',
        description:
            'Create an action an agent can take during a call. type webhook: the agent\'s arguments go to your endpoint and its answer comes back to the agent; works on phone and web calls. ' +
            'type client: the caller\'s app or website runs it (registered in the realtime SDK\'s tools option, or on the agent\'s mascot in the website widget); never offered on phone calls. ' +
            'Then attach it with tool_ids on update_agent. Test a webhook tool with test_tool.',
        input: {
            name: z.string().describe('What the agent calls it: letters, digits and underscores, starting with a letter, e.g. check_order_status. Unique in the account.'),
            description: z.string().describe('What it does and when to use it, e.g. "Look up where an order is. Use it when the caller asks about a delivery."'),
            type: z.enum(['webhook', 'client']),
            parameters: parameters.optional(),
            webhook: webhookConfig.optional().describe('Required for type webhook.'),
            client: clientConfig.optional().describe('For type client.'),
        },
        annotations: annotate.write,
        scope: 'tools:write',
        handler: (client, args) => client.post('/v1/tools', compact(args)),
    }),
    defineTool({
        name: 'update_tool',
        endpoint: 'PATCH /v1/tools/{id}',
        title: 'Update a tool',
        description: 'Change a tool. Only the fields you send change; the type cannot.',
        input: {
            id,
            name: z.string().optional(),
            description: z.string().optional(),
            parameters: parameters.optional(),
            webhook: webhookConfig.partial().optional(),
            client: clientConfig.optional(),
        },
        annotations: annotate.overwrite,
        scope: 'tools:write',
        handler: (client, { id, ...rest }) => client.patch(`/v1/tools/${encodeURIComponent(id)}`, compact(rest)),
    }),
    defineTool({
        name: 'delete_tool',
        endpoint: 'DELETE /v1/tools/{id}',
        title: 'Delete a tool',
        description: 'Permanently delete a tool. Agents using it lose it. Not reversible.',
        input: { id },
        annotations: annotate.destructive,
        scope: 'tools:write',
        handler: async (client, { id }) => {
            await client.delete(`/v1/tools/${encodeURIComponent(id)}`);
            return { deleted: true, id };
        },
    }),
    defineTool({
        name: 'test_tool',
        endpoint: 'POST /v1/tools/{id}/test',
        title: 'Test a webhook tool',
        description: 'Run a webhook tool once with sample arguments and see what the agent would hear back: the status, the time and the answer. The request is signed exactly like a call\'s.',
        input: { id, arguments: z.record(z.string(), z.unknown()).optional().describe('What the agent would pass.') },
        annotations: { ...annotate.write, openWorldHint: true },
        scope: 'tools:write',
        handler: (client, { id, arguments: a }) => client.post(`/v1/tools/${encodeURIComponent(id)}/test`, { arguments: a ?? {} }),
    }),
];
