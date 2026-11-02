import { z } from 'zod/v4';
import { annotate, compact, defineTool } from '../tooling.js';
import { e164, id, idempotencyKey, pagination } from '../schemas.js';

export const phoneNumberTools = [
    defineTool({
        name: 'list_phone_numbers',
        endpoint: 'GET /v1/phone-numbers',
        title: 'List phone numbers',
        description: 'List the phone numbers registered on this account, with the SIP trunk each rides on and the agent (if any) answering inbound calls.',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'phone_numbers:read',
        handler: (client, args) => client.get('/v1/phone-numbers', args),
    }),
    defineTool({
        name: 'get_phone_number',
        endpoint: 'GET /v1/phone-numbers/{id}',
        title: 'Retrieve a phone number',
        description: 'Fetch one phone number record by id.',
        input: { id },
        annotations: annotate.read,
        scope: 'phone_numbers:read',
        handler: (client, { id }) => client.get(`/v1/phone-numbers/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'create_phone_number',
        endpoint: 'POST /v1/phone-numbers',
        title: 'Register a phone number',
        description:
            'Register a number you already own with your carrier, on one of your SIP trunks. ' +
            'Set inbound_agent_id to have an agent answer calls to it; without it inbound calls are rejected. ' +
            'On a trunk whose carrier was connected in one step (it has a carrier), this also points the number at Wixzel Voice at the carrier, and the number must be on that account (see list_carrier_numbers). ' +
            'On a trunk added by hand, the carrier must also be pointed at the trunk\'s origination_uri (see get_sip_trunk). ' +
            'To buy a new number instead, use search_available_numbers and purchase_phone_number.',
        input: {
            phone_number: e164,
            sip_trunk_id: z.string().describe('The trunk this number is routed through. See list_sip_trunks.'),
            name: z.string().optional().describe('A label, e.g. "Main line".'),
            inbound_agent_id: z.string().optional().describe('Agent that answers inbound calls to this number.'),
        },
        annotations: annotate.overwrite,
        scope: 'phone_numbers:write',
        handler: (client, args) => client.post('/v1/phone-numbers', compact(args)),
    }),
    defineTool({
        name: 'purchase_phone_number',
        endpoint: 'POST /v1/phone-numbers/purchase',
        title: 'Buy a phone number',
        description:
            'Buy a number on the user\'s own carrier account, point it at the trunk, and register it. The CARRIER CHARGES THE USER\'S ACCOUNT at its own price; Wixzel sells no numbers and adds nothing. ' +
            'Only on a trunk with can_buy_numbers. Find the number with search_available_numbers first, then tell the user the number and its monthly_cost and upfront_cost in its currency, and buy only after they say yes. ' +
            'Pass the country and type you searched with. An approved regulatory bundle or compliance application already on the carrier account is attached automatically; if the carrier still refuses, relay its message, which says where to get one. ' +
            'purchase_status "pending" means the carrier is still processing the order. Needs the phone_numbers:purchase scope, which the user grants separately.',
        input: {
            sip_trunk_id: z.string().describe('A trunk with can_buy_numbers. See list_sip_trunks.'),
            phone_number: e164.describe('A number from search_available_numbers.'),
            country: z.string().describe('Two-letter country code you searched in, e.g. "IN".'),
            type: z.enum(['local', 'mobile', 'toll_free']).describe('The type you searched for.'),
            name: z.string().optional().describe('A label, e.g. "Main line".'),
            inbound_agent_id: z.string().optional().describe('Agent that answers inbound calls to the number. Also becomes its caller id if it has none.'),
            idempotency_key: idempotencyKey,
        },
        annotations: annotate.spend,
        scope: 'phone_numbers:purchase',
        handler: (client, { idempotency_key, ...body }) =>
            client.post('/v1/phone-numbers/purchase', compact(body), { idempotencyKey: idempotency_key, idempotent: true }),
    }),
    defineTool({
        name: 'update_phone_number',
        endpoint: 'PATCH /v1/phone-numbers/{id}',
        title: 'Update a phone number',
        description: 'Change a phone number\'s label, trunk or inbound agent. Only the fields you send are changed.',
        input: {
            id,
            phone_number: e164.optional(),
            sip_trunk_id: z.string().optional(),
            name: z.string().optional(),
            inbound_agent_id: z.string().optional(),
        },
        annotations: annotate.overwrite,
        scope: 'phone_numbers:write',
        handler: (client, { id, ...rest }) =>
            client.patch(`/v1/phone-numbers/${encodeURIComponent(id)}`, compact(rest)),
    }),
    defineTool({
        name: 'delete_phone_number',
        endpoint: 'DELETE /v1/phone-numbers/{id}',
        title: 'Delete a phone number',
        description: 'Remove a phone number from the account. Agents using it as their outbound number can no longer place calls. Not reversible.',
        input: { id },
        annotations: annotate.destructive,
        scope: 'phone_numbers:write',
        handler: async (client, { id }) => {
            await client.delete(`/v1/phone-numbers/${encodeURIComponent(id)}`);
            return { deleted: true, id };
        },
    }),
];
