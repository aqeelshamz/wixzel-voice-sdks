import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { CreateMascot, GenerateMascot, Mascot, PaginationQuery, UpdateMascot } from '../types.js';

const enc = encodeURIComponent;

/**
 * Mascots: animated characters for your agents, drawn live from a small spec.
 * Specs are designed on the server (`generate`); save and edit them here, and
 * draw `mascot.spec` with the mascot runtime.
 */
export class Mascots {
    constructor(private readonly http: Http) {}

    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<Mascot>> {
        return this.http.list<Mascot>('/v1/mascots', query, opts);
    }

    /** Save a spec you wrote or edited. It is normalised on the server; the result shows it as saved. */
    create(body: CreateMascot, opts?: RequestOptions): Promise<Mascot> {
        return this.http.request<Mascot>('POST', '/v1/mascots', { ...opts, body });
    }

    /**
     * Build one on the server: from a `website_url`, a `description`, or both,
     * with the `role` it plays; nothing for a random look. Answers at once with
     * `status: 'building'`; pass the result to `waitForMascot`, or poll
     * `retrieve`, until it is `ready` or `failed`.
     */
    generate(body: GenerateMascot = {}, opts?: RequestOptions): Promise<Mascot> {
        return this.http.request<Mascot>('POST', '/v1/mascots/generate', { ...opts, body });
    }

    /** Make an agent and knowledge base for a mascot that has none. */
    createAgent(id: string, opts?: RequestOptions): Promise<Mascot> {
        return this.http.request<Mascot>('POST', `/v1/mascots/${enc(id)}/agent`, opts);
    }

    /** A new share id: the old share link and embed code stop working. */
    rotatePublicId(id: string, opts?: RequestOptions): Promise<Mascot> {
        return this.http.request<Mascot>('POST', `/v1/mascots/${enc(id)}/rotate-public-id`, opts);
    }

    retrieve(id: string, opts?: RequestOptions): Promise<Mascot> {
        return this.http.request<Mascot>('GET', `/v1/mascots/${enc(id)}`, opts);
    }

    /** Rename it, or replace its spec as a whole. */
    update(id: string, body: UpdateMascot, opts?: RequestOptions): Promise<Mascot> {
        return this.http.request<Mascot>('PATCH', `/v1/mascots/${enc(id)}`, { ...opts, body });
    }

    delete(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/mascots/${enc(id)}`, opts);
    }
}

/**
 * Polls a building mascot until it is `ready` or `failed` (default: up to two
 * minutes), e.g. `await waitForMascot(client.mascots, await client.mascots.generate({ website_url }))`.
 * A plain function, not a method: every method on a resource is one API call.
 */
export async function waitForMascot(
    mascots: Pick<Mascots, 'retrieve'>,
    mascot: Mascot | string,
    opts: { timeoutMs?: number; intervalMs?: number } = {},
): Promise<Mascot> {
    const id = typeof mascot === 'string' ? mascot : mascot.id;
    const deadline = Date.now() + (opts.timeoutMs ?? 120_000);
    for (;;) {
        const m = await mascots.retrieve(id);
        if (m.status !== 'building' || Date.now() > deadline) return m;
        await new Promise((r) => setTimeout(r, opts.intervalMs ?? 2000));
    }
}
