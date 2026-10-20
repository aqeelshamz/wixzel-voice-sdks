import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { CreateMcpServer, McpServer, McpServerOAuthStart, PaginationQuery, UpdateMcpServer } from '../types.js';

const enc = encodeURIComponent;

/** MCP servers: other apps' tools, for agents to use while they are on a call. */
export class McpServers {
    constructor(private readonly http: Http) {}

    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<McpServer>> {
        return this.http.list<McpServer>('/v1/mcp-servers', query, opts);
    }

    /** Connects and reads the server's tools before answering. */
    create(body: CreateMcpServer, opts?: RequestOptions): Promise<McpServer> {
        return this.http.request<McpServer>('POST', '/v1/mcp-servers', { ...opts, body });
    }

    retrieve(id: string, opts?: RequestOptions): Promise<McpServer> {
        return this.http.request<McpServer>('GET', `/v1/mcp-servers/${enc(id)}`, opts);
    }

    /** Only the fields sent are changed. `auth` and `enabled_tools` are replaced as a whole. */
    update(id: string, body: UpdateMcpServer, opts?: RequestOptions): Promise<McpServer> {
        return this.http.request<McpServer>('PATCH', `/v1/mcp-servers/${enc(id)}`, { ...opts, body });
    }

    delete(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/mcp-servers/${enc(id)}`, opts);
    }

    /** Read the server's tools again. `status` and `last_error` say whether it was reachable. */
    refresh(id: string, opts?: RequestOptions): Promise<McpServer> {
        return this.http.request<McpServer>('POST', `/v1/mcp-servers/${enc(id)}/refresh`, opts);
    }

    /** Begin signing in to an OAuth server. Open `authorization_url` in a browser. */
    startOAuth(id: string, opts?: RequestOptions): Promise<McpServerOAuthStart> {
        return this.http.request<McpServerOAuthStart>('POST', `/v1/mcp-servers/${enc(id)}/oauth/start`, opts);
    }
}
