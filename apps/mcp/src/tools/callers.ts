import { z } from 'zod/v4';
import { annotate, defineTool } from '../tooling.js';
import { id, pagination } from '../schemas.js';

export const callerTools = [
    defineTool({
        name: 'list_callers',
        endpoint: 'GET /v1/callers',
        title: 'List callers',
        description:
            'Who has called the account\'s agents, newest first, one record per person per agent: by Google sign-in, app account, phone number or browser. ' +
            'Each has a name, email and phone when the caller gave them, verified_by (google, app, form, or null), their latest location and platform, ' +
            'call_count, and whether they are blocked. Filter by agent_id, or set blocked to true for an agent\'s blocklist. ' +
            'For one caller\'s calls, use list_calls with caller_id.',
        input: {
            ...pagination,
            agent_id: z.string().optional().describe('Only callers of this agent.'),
            blocked: z.boolean().optional().describe('true for the blocklist, false for callers who are not blocked.'),
        },
        annotations: annotate.read,
        scope: 'calls:read',
        handler: (client, args) => client.get('/v1/callers', args),
    }),
    defineTool({
        name: 'get_caller',
        endpoint: 'GET /v1/callers/{id}',
        title: 'Retrieve a caller',
        description:
            'One caller: their name and contact, how those were learned, where and on what they last called from, how many calls they made, and whether they are blocked. ' +
            'For their calls, use list_calls with caller_id.',
        input: { id: id.describe('The caller id, from list_callers or a call\'s caller.id.') },
        annotations: annotate.read,
        scope: 'calls:read',
        handler: (client, { id }) => client.get(`/v1/callers/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'update_caller',
        endpoint: 'PATCH /v1/callers/{id}',
        title: 'Block or unblock a caller',
        description:
            'Block or unblock one caller for the agent they called. Blocking stops that person calling the agent: not from its share link, ' +
            'its website widget, the app, or by phone. They are told only that they cannot call. Confirm with the user before blocking someone. ' +
            'Set blocked to false to unblock them, which lets them call again. Other agents on the account are not affected.',
        input: {
            id: id.describe('The caller id, from list_callers or a call\'s caller.id.'),
            blocked: z.boolean().describe('true to block this caller, false to unblock them.'),
        },
        annotations: annotate.overwriteIdempotent,
        scope: 'calls:write',
        handler: (client, { id, blocked }) => client.patch(`/v1/callers/${encodeURIComponent(id)}`, { blocked }),
    }),
];
