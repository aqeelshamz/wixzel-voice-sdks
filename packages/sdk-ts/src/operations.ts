/**
 * Every operation in the OpenAPI document, and the SDK method that wraps it.
 *
 * Not used at runtime. The spec-coverage test compares this table against
 * `docs/openapi.json` in both directions and checks each named method exists
 * and calls what it claims, so an endpoint added to the API fails the build
 * here until it gets a method, and a method cannot claim an endpoint that is
 * not there. The Dart SDK carries the same table with the same names.
 */
export const OPERATIONS = {
    'GET /v1/webhook': 'webhooks.retrieve',
    'PATCH /v1/webhook': 'webhooks.update',
    'POST /v1/webhook/rotate-secret': 'webhooks.rotateSecret',
    'POST /v1/webhook/test': 'webhooks.test',
    'GET /v1/webhook/deliveries': 'webhooks.deliveries',

    'GET /v1/engines': 'engines.list',
    'GET /v1/engines/{engine}/languages': 'engines.languages',
    'GET /v1/engines/{engine}/voices': 'engines.voices',

    'GET /v1/agents': 'agents.list',
    'POST /v1/agents': 'agents.create',
    'GET /v1/agents/{id}': 'agents.retrieve',
    'PATCH /v1/agents/{id}': 'agents.update',
    'DELETE /v1/agents/{id}': 'agents.delete',
    'POST /v1/agents/{id}/test-call': 'agents.testCall',
    'POST /v1/agents/generate': 'agents.generate',
    'PATCH /v1/agents/{id}/mascot': 'agents.updateMascot',
    'POST /v1/agents/{id}/mascot/generate': 'agents.generateMascot',
    'POST /v1/agents/{id}/mascot/rotate-public-id': 'agents.rotateMascotPublicId',

    'POST /v1/calls': 'calls.create',
    'GET /v1/calls': 'calls.list',
    'GET /v1/calls/{id}': 'calls.retrieve',
    'DELETE /v1/calls/{id}': 'calls.delete',
    'POST /v1/calls/{id}/hangup': 'calls.hangup',
    'GET /v1/calls/{id}/transcript': 'calls.transcript',

    'GET /v1/callers': 'callers.list',
    'GET /v1/callers/{id}': 'callers.retrieve',
    'PATCH /v1/callers/{id}': 'callers.update',

    'POST /v1/realtime/sessions': 'realtime.createSession',

    'GET /v1/meetings/integration': 'meetings.retrieveIntegration',
    'POST /v1/meetings/integration': 'meetings.connectIntegration',
    'DELETE /v1/meetings/integration': 'meetings.deleteIntegration',
    'POST /v1/meetings': 'meetings.create',
    'GET /v1/meetings': 'meetings.list',
    'GET /v1/meetings/{id}': 'meetings.retrieve',
    'POST /v1/meetings/{id}/leave': 'meetings.leave',

    'GET /v1/leads': 'leads.list',
    'POST /v1/leads': 'leads.create',
    'POST /v1/leads/bulk': 'leads.bulkCreate',
    'GET /v1/leads/{id}': 'leads.retrieve',
    'PATCH /v1/leads/{id}': 'leads.update',
    'DELETE /v1/leads/{id}': 'leads.delete',

    'GET /v1/campaigns': 'campaigns.list',
    'POST /v1/campaigns': 'campaigns.create',
    'GET /v1/campaigns/{id}': 'campaigns.retrieve',
    'DELETE /v1/campaigns/{id}': 'campaigns.delete',
    'POST /v1/campaigns/{id}/start': 'campaigns.start',
    'POST /v1/campaigns/{id}/pause': 'campaigns.pause',

    'GET /v1/knowledge-bases': 'knowledgeBases.list',
    'POST /v1/knowledge-bases': 'knowledgeBases.create',
    'POST /v1/knowledge-bases/import': 'knowledgeBases.importFromWebsite',
    'POST /v1/knowledge-bases/import-file': 'knowledgeBases.importFile',
    'GET /v1/knowledge-bases/{id}/files': 'knowledgeBases.listFiles',
    'POST /v1/knowledge-bases/{id}/files': 'knowledgeBases.addFiles',
    'GET /v1/knowledge-bases/{id}/files/{fileId}': 'knowledgeBases.retrieveFile',
    'DELETE /v1/knowledge-bases/{id}/files/{fileId}': 'knowledgeBases.deleteFile',
    'GET /v1/knowledge-bases/{id}': 'knowledgeBases.retrieve',
    'PATCH /v1/knowledge-bases/{id}': 'knowledgeBases.update',
    'DELETE /v1/knowledge-bases/{id}': 'knowledgeBases.delete',

    'GET /v1/phone-numbers': 'phoneNumbers.list',
    'POST /v1/phone-numbers': 'phoneNumbers.create',
    'POST /v1/phone-numbers/purchase': 'phoneNumbers.purchase',
    'GET /v1/phone-numbers/{id}': 'phoneNumbers.retrieve',
    'PATCH /v1/phone-numbers/{id}': 'phoneNumbers.update',
    'DELETE /v1/phone-numbers/{id}': 'phoneNumbers.delete',

    'GET /v1/sip-trunks': 'sipTrunks.list',
    'POST /v1/sip-trunks': 'sipTrunks.create',
    'GET /v1/sip-trunks/{id}': 'sipTrunks.retrieve',
    'PATCH /v1/sip-trunks/{id}': 'sipTrunks.update',
    'DELETE /v1/sip-trunks/{id}': 'sipTrunks.delete',
    'GET /v1/sip-trunks/{id}/status': 'sipTrunks.status',
    'GET /v1/sip-trunks/{id}/logs': 'sipTrunks.logs',
    'POST /v1/sip-trunks/{id}/test': 'sipTrunks.test',
    'GET /v1/sip-trunks/{id}/carrier-numbers': 'sipTrunks.listCarrierNumbers',
    'GET /v1/sip-trunks/{id}/available-numbers': 'sipTrunks.searchAvailableNumbers',

    'GET /v1/mcp-servers': 'mcpServers.list',
    'POST /v1/mcp-servers': 'mcpServers.create',
    'GET /v1/mcp-servers/{id}': 'mcpServers.retrieve',
    'PATCH /v1/mcp-servers/{id}': 'mcpServers.update',
    'DELETE /v1/mcp-servers/{id}': 'mcpServers.delete',
    'POST /v1/mcp-servers/{id}/refresh': 'mcpServers.refresh',
    'POST /v1/mcp-servers/{id}/oauth/start': 'mcpServers.startOAuth',
    'GET /v1/tools': 'tools.list',
    'POST /v1/tools': 'tools.create',
    'GET /v1/tools/{id}': 'tools.retrieve',
    'PATCH /v1/tools/{id}': 'tools.update',
    'DELETE /v1/tools/{id}': 'tools.delete',
    'POST /v1/tools/{id}/test': 'tools.test',

    'GET /v1/voices': 'voices.list',
    'POST /v1/voices': 'voices.create',
    'GET /v1/voices/{id}': 'voices.retrieve',
    'GET /v1/voices/{id}/preview': 'voices.preview',
    'PATCH /v1/voices/{id}': 'voices.update',
    'DELETE /v1/voices/{id}': 'voices.delete',

    'GET /v1/whatsapp/accounts': 'whatsapp.listAccounts',
    'POST /v1/whatsapp/accounts': 'whatsapp.createAccount',
    'GET /v1/whatsapp/accounts/{id}': 'whatsapp.retrieveAccount',
    'PATCH /v1/whatsapp/accounts/{id}': 'whatsapp.updateAccount',
    'DELETE /v1/whatsapp/accounts/{id}': 'whatsapp.deleteAccount',
    'POST /v1/whatsapp/accounts/{id}/refresh': 'whatsapp.refreshAccount',
    'GET /v1/whatsapp/templates': 'whatsapp.listTemplates',
    'POST /v1/whatsapp/templates/sync': 'whatsapp.syncTemplates',
    'POST /v1/whatsapp/templates': 'whatsapp.createTemplate',
    'DELETE /v1/whatsapp/templates/{id}': 'whatsapp.deleteTemplate',
    'POST /v1/whatsapp/messages': 'whatsapp.send',
    'GET /v1/whatsapp/conversations': 'whatsapp.listConversations',
    'GET /v1/whatsapp/conversations/{id}': 'whatsapp.retrieveConversation',
    'GET /v1/whatsapp/scheduled-messages': 'whatsapp.listScheduled',
    'DELETE /v1/whatsapp/scheduled-messages/{id}': 'whatsapp.cancelScheduled',

    'GET /v1/appointments': 'appointments.list',
    'POST /v1/appointments': 'appointments.create',
    'GET /v1/appointments/{id}': 'appointments.retrieve',
    'PATCH /v1/appointments/{id}': 'appointments.update',
    'DELETE /v1/appointments/{id}': 'appointments.delete',

    'GET /v1/usage/events': 'usage.events',
    'GET /v1/usage/summary': 'usage.summary',

    'GET /v1/billing/balance': 'billing.balance',
    'GET /v1/billing/ledger': 'billing.ledger',
    'POST /v1/billing/topups': 'billing.createTopup',

    'GET /v1/api-keys': 'apiKeys.list',
    'POST /v1/api-keys': 'apiKeys.create',
    'DELETE /v1/api-keys/{id}': 'apiKeys.revoke',
    'POST /v1/api-keys/{id}/rotate': 'apiKeys.rotate',
} as const;

export type Operation = keyof typeof OPERATIONS;

/** Every API key scope, in the API's own order. Verified against the spec by a test. */
export const SCOPES = [
    'agents:read', 'agents:write',
    'calls:read', 'calls:write',
    'leads:read', 'leads:write',
    'campaigns:read', 'campaigns:write',
    'knowledge_bases:read', 'knowledge_bases:write',
    'phone_numbers:read', 'phone_numbers:write', 'phone_numbers:purchase',
    'sip_trunks:read', 'sip_trunks:write',
    'appointments:read', 'appointments:write',
    'mcp_servers:read', 'mcp_servers:write',
    'tools:read', 'tools:write',
    'voices:read', 'voices:write',
    'whatsapp:read', 'whatsapp:write',
    'webhooks:read', 'webhooks:write',
    'api_keys:read', 'api_keys:write',
    'usage:read', 'billing:read', 'billing:write',
] as const;
