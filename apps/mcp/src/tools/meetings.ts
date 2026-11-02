import { z } from 'zod/v4';
import { annotate, compact, defineTool } from '../tooling.js';
import { arbitraryFields, id, idempotencyKey, pagination } from '../schemas.js';

export const meetingTools = [
    defineTool({
        name: 'get_meeting_integration',
        endpoint: 'GET /v1/meetings/integration',
        title: 'Retrieve the meeting integration',
        description:
            'The Attendee account agents join meetings through: its URL, the last four characters of its key, and whether a webhook secret is stored. ' +
            'A not_found error means none is connected yet: use connect_meeting_integration first.',
        input: {},
        annotations: annotate.read,
        scope: 'calls:read',
        handler: (client) => client.get('/v1/meetings/integration'),
    }),
    defineTool({
        name: 'connect_meeting_integration',
        endpoint: 'POST /v1/meetings/integration',
        title: 'Connect Attendee for meetings',
        description:
            'Store the user\'s own Attendee account (attendee.dev), which agents join Zoom, Google Meet and Teams meetings through. ' +
            'Bring your own key: the user signs up at app.attendee.dev (or runs Attendee themselves) and creates an API key in their project there. Attendee bills the user for bot hours directly. ' +
            'The key is checked with Attendee before it is saved and is never returned. Calling this again replaces what is stored. ' +
            'For Zoom meetings the user\'s Attendee project also needs Zoom Meeting SDK credentials, set up in Attendee.',
        input: {
            api_key: z.string().optional().describe('An API key from the user\'s Attendee project. Needed the first time and when base_url changes; omit to keep the stored key.'),
            base_url: z.string().optional().describe('Their Attendee: https://app.attendee.dev (the default) or the address of their own install.'),
            webhook_secret: z.string().nullable().optional()
                .describe('Optional: the Attendee project\'s webhook secret (Settings > Webhooks there), so bot state webhooks are signature-checked. null removes it.'),
            signed_in_bots: z.object({
                google_meet: z.boolean().describe('Sign in before joining Google Meet. Needs a Google Workspace bot login set up in Attendee.'),
                teams: z.boolean().describe('Sign in before joining Teams. Needs a Microsoft 365 bot login set up in Attendee.'),
                login_group: z.string().nullable().optional().describe('Attendee bot login group; null uses the oldest.'),
            }).optional().describe('Signed-in bots show as a named account instead of an anonymous guest that Meet labels "appears to be a bot". Omit to keep what is stored. Not for Zoom.'),
        },
        // Reaches the user's Attendee to check the key, spending nothing.
        annotations: annotate.probe,
        scope: 'calls:write',
        handler: (client, args) => client.post('/v1/meetings/integration', compact({ provider: 'attendee', ...args })),
    }),
    defineTool({
        name: 'delete_meeting_integration',
        endpoint: 'DELETE /v1/meetings/integration',
        title: 'Disconnect Attendee',
        description: 'Forget the stored Attendee URL and key. Meetings already running carry on; new ones cannot be joined until it is connected again.',
        input: {},
        annotations: annotate.destructive,
        scope: 'calls:write',
        handler: async (client) => {
            await client.delete('/v1/meetings/integration');
            return { deleted: true };
        },
    }),
    defineTool({
        name: 'join_meeting',
        endpoint: 'POST /v1/meetings',
        title: 'Send an agent to a meeting',
        description:
            'The agent joins a Zoom, Google Meet or Microsoft Teams meeting as a named participant (bot_name, default the agent\'s name), through the user\'s Attendee (connect_meeting_integration first). ' +
            'THIS PUTS A BOT INTO A REAL MEETING AND SPENDS CREDIT ONCE IT IS LET IN: confirm with the user before calling it. ' +
            'By default the agent speaks only when someone says its name (respond_when "addressed"); use "always" for a one-to-one meeting. ' +
            'Nothing is charged while the bot joins or waits to be admitted; once in, it is billed like a realtime session until it leaves. ' +
            'Returns the meeting with status joining; poll get_meeting for waiting_room, in_meeting, ended or failed (with error). The transcript is on get_call with the same id.',
        input: {
            agent_id: z.string().describe('The agent that joins.'),
            meeting_url: z.string().describe('The meeting\'s join link, e.g. https://meet.google.com/abc-defg-hij, https://zoom.us/j/123?pwd=…, or a Teams meetup-join link.'),
            bot_name: z.string().optional().describe('The name shown in the meeting. Defaults to the agent\'s name.'),
            respond_when: z.enum(['addressed', 'always']).optional().describe('"addressed" (default): speak only after its name is said, and briefly after it last spoke. "always": answer whatever it hears.'),
            wake_names: z.array(z.string()).max(5).optional().describe('Extra names that address the agent, e.g. how people shorten it.'),
            signed_in: z.boolean().optional().describe('Sign the bot in before it joins (Meet and Teams). Defaults to the integration\'s signed_in_bots setting; true on Zoom is refused.'),
            lead_id: z.string().optional().describe('Existing lead to attribute the meeting to.'),
            metadata: arbitraryFields.describe('Echoed on the call and its callCompleted webhook. Not shown to the model.'),
            max_duration_seconds: z.number().int().min(60).max(14400).optional().describe('Cap on time in the meeting once admitted. Default 3600.'),
            waiting_room_timeout_seconds: z.number().int().min(30).max(3600).optional().describe('How long to wait to be admitted. Default 600.'),
            idempotency_key: idempotencyKey,
        },
        annotations: annotate.spend,
        scope: 'calls:write',
        handler: (client, { idempotency_key, ...body }) =>
            client.post('/v1/meetings', compact(body), { idempotencyKey: idempotency_key, idempotent: true }),
    }),
    defineTool({
        name: 'list_meetings',
        endpoint: 'GET /v1/meetings',
        title: 'List meetings',
        description: 'Meetings agents were sent to, newest first, with their status (joining, waiting_room, in_meeting, ended, failed).',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'calls:read',
        handler: (client, args) => client.get('/v1/meetings', args),
    }),
    defineTool({
        name: 'get_meeting',
        endpoint: 'GET /v1/meetings/{id}',
        title: 'Retrieve a meeting',
        description: 'Where the bot is, or how it ended: status, bot_state (Attendee\'s own), end_reason, error, duration_seconds and cost_micros. Use get_call with the same id for the transcript.',
        input: { id: id.describe('The meeting id returned by join_meeting.') },
        annotations: annotate.read,
        scope: 'calls:read',
        handler: (client, { id }) => client.get(`/v1/meetings/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'leave_meeting',
        endpoint: 'POST /v1/meetings/{id}/leave',
        title: 'Leave a meeting',
        description: 'The agent leaves the meeting now. A bot still joining or waiting is called off. Billing stops when it leaves.',
        input: { id: id.describe('The meeting id.') },
        annotations: annotate.overwriteIdempotent,
        scope: 'calls:write',
        handler: (client, { id }) => client.post(`/v1/meetings/${encodeURIComponent(id)}/leave`, {}),
    }),
];
