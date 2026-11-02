import { z } from 'zod/v4';
import { annotate, compact, defineTool } from '../tooling.js';
import { id, pagination } from '../schemas.js';

const auth = z
    .object({
        type: z.enum(['none', 'headers', 'oauth']).describe('none for a public server; headers to send an API key; oauth for a server that signs in.'),
        headers: z
            .array(z.object({ name: z.string(), value: z.string().optional() }))
            .optional()
            .describe('For type headers, e.g. [{"name":"Authorization","value":"Bearer ..."}]. Values are write-only. On update, omit a value to keep the stored one.'),
        oauth: z
            .object({ client_id: z.string().optional(), client_secret: z.string().optional(), scope: z.string().optional() })
            .optional()
            .describe('Only for servers that do not allow dynamic client registration, or to ask for specific scopes.'),
    })
    .describe('How to authenticate to the server. Replaced as a whole when sent.');

const serverFields = {
    name: z.string().min(1).describe('The app\'s name as a caller would say it, e.g. "HubSpot". The agent is told this name.'),
    url: z.string().describe('The remote MCP endpoint, e.g. https://mcp.example.com/mcp. Must be public https (or http) on port 443 or 80.'),
    transport: z.enum(['auto', 'streamable_http', 'sse']).optional().describe('Leave as auto unless the server only speaks one.'),
    auth: auth.optional(),
    enabled_tools: z
        .array(z.string())
        .optional()
        .describe('Names of the tools agents may call. Replaced as a whole. When never set, only tools the server marks read-only are enabled.'),
};

export const mcpServerTools = [
    defineTool({
        name: 'list_mcp_servers',
        endpoint: 'GET /v1/mcp-servers',
        title: 'List MCP servers',
        description: 'List the MCP servers (connected apps) whose tools agents can use during calls, with each one\'s status and tools.',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'mcp_servers:read',
        handler: (client, args) => client.get('/v1/mcp-servers', args),
    }),
    defineTool({
        name: 'get_mcp_server',
        endpoint: 'GET /v1/mcp-servers/{id}',
        title: 'Retrieve an MCP server',
        description: 'Fetch one MCP server: its status, last error, and every tool it offers with whether it is enabled.',
        input: { id },
        annotations: annotate.read,
        scope: 'mcp_servers:read',
        handler: (client, { id }) => client.get(`/v1/mcp-servers/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'create_mcp_server',
        endpoint: 'POST /v1/mcp-servers',
        title: 'Connect an MCP server',
        description:
            'Connect another app\'s remote MCP server so agents can look things up and make changes in it during calls. ' +
            'Its tools are read straight away; only read-only ones are enabled until you choose otherwise. ' +
            'For an OAuth server, follow with connect_mcp_server_oauth. Attach it to an agent with mcp_server_ids on update_agent.',
        input: serverFields,
        annotations: annotate.write,
        scope: 'mcp_servers:write',
        handler: (client, args) => client.post('/v1/mcp-servers', compact(args)),
    }),
    defineTool({
        name: 'update_mcp_server',
        endpoint: 'PATCH /v1/mcp-servers/{id}',
        title: 'Update an MCP server',
        description: 'Change an MCP server, or which of its tools agents may call. Only the fields you send are changed.',
        input: { id, ...serverFields, name: serverFields.name.optional(), url: serverFields.url.optional() },
        annotations: annotate.overwrite,
        scope: 'mcp_servers:write',
        handler: (client, { id, ...rest }) => client.patch(`/v1/mcp-servers/${encodeURIComponent(id)}`, compact(rest)),
    }),
    defineTool({
        name: 'delete_mcp_server',
        endpoint: 'DELETE /v1/mcp-servers/{id}',
        title: 'Delete an MCP server',
        description: 'Disconnect an MCP server. Every agent using it loses its tools. Not reversible.',
        input: { id },
        annotations: annotate.destructive,
        scope: 'mcp_servers:write',
        handler: async (client, { id }) => {
            await client.delete(`/v1/mcp-servers/${encodeURIComponent(id)}`);
            return { deleted: true, id };
        },
    }),
    defineTool({
        name: 'refresh_mcp_server',
        endpoint: 'POST /v1/mcp-servers/{id}/refresh',
        title: 'Refresh an MCP server',
        description: 'Reconnect to the server and read its tools again. The answer\'s status and last_error say whether it is reachable.',
        input: { id },
        annotations: annotate.probe,
        scope: 'mcp_servers:write',
        handler: (client, { id }) => client.post(`/v1/mcp-servers/${encodeURIComponent(id)}/refresh`),
    }),
    defineTool({
        name: 'connect_mcp_server_oauth',
        endpoint: 'POST /v1/mcp-servers/{id}/oauth/start',
        title: 'Sign in to an MCP server',
        description:
            'Start signing in to an MCP server whose auth type is oauth. Give the user the authorization_url to open in their ' +
            'browser; once they sign in the server is connected. The link expires in ten minutes.',
        input: { id },
        annotations: annotate.probe,
        scope: 'mcp_servers:write',
        handler: (client, { id }) => client.post(`/v1/mcp-servers/${encodeURIComponent(id)}/oauth/start`),
    }),
];
