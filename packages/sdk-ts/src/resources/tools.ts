import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { CreateTool, PaginationQuery, TestTool, Tool, ToolTestResult, UpdateTool } from '../types.js';

const enc = encodeURIComponent;

/**
 * Tools: your own actions for agents to take during a call. A `webhook` tool
 * calls your server; a `client` tool runs in the caller's app (see the
 * `tools` option of `wixzel-voice/realtime`). Attach them with `tool_ids`.
 */
export class Tools {
    constructor(private readonly http: Http) {}

    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<Tool>> {
        return this.http.list<Tool>('/v1/tools', query, opts);
    }

    create(body: CreateTool, opts?: RequestOptions): Promise<Tool> {
        return this.http.request<Tool>('POST', '/v1/tools', { ...opts, body });
    }

    retrieve(id: string, opts?: RequestOptions): Promise<Tool> {
        return this.http.request<Tool>('GET', `/v1/tools/${enc(id)}`, opts);
    }

    /** Only the fields sent are changed. The type cannot change. */
    update(id: string, body: UpdateTool, opts?: RequestOptions): Promise<Tool> {
        return this.http.request<Tool>('PATCH', `/v1/tools/${enc(id)}`, { ...opts, body });
    }

    delete(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/tools/${enc(id)}`, opts);
    }

    /** Run a webhook tool once with these arguments; answers with what the agent would hear. */
    test(id: string, body: TestTool = { arguments: {} }, opts?: RequestOptions): Promise<ToolTestResult> {
        return this.http.request<ToolTestResult>('POST', `/v1/tools/${enc(id)}/test`, { ...opts, body });
    }
}
