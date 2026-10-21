import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { Caller, CallerListQuery, UpdateCaller } from '../types.js';

const enc = encodeURIComponent;

/**
 * Callers: who has called your agents, one record per person per agent, and
 * the blocklist. A caller's calls are `calls.list({ caller_id })`.
 */
export class Callers {
    constructor(private readonly http: Http) {}

    /** Newest first. Filter by `agent_id`, or pass `blocked: 'true'` for the blocklist. */
    list(query: CallerListQuery = {}, opts?: RequestOptions): Promise<Page<Caller>> {
        return this.http.list<Caller>('/v1/callers', query, opts);
    }

    /** Their latest location and platform, and how many calls they made. */
    retrieve(id: string, opts?: RequestOptions): Promise<Caller> {
        return this.http.request<Caller>('GET', `/v1/callers/${enc(id)}`, opts);
    }

    /**
     * Block or unblock. A blocked caller cannot call that agent again: not
     * from its share link, its website widget, the app, or by phone.
     */
    update(id: string, body: UpdateCaller, opts?: RequestOptions): Promise<Caller> {
        return this.http.request<Caller>('PATCH', `/v1/callers/${enc(id)}`, { ...opts, body });
    }
}
