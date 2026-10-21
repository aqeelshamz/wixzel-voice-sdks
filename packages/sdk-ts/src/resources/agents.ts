import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type {
    Agent, Call, CreateAgent, GenerateAgent, GenerateAgentMascot, PaginationQuery, TestCall, UpdateAgent, UpdateAgentMascot,
} from '../types.js';

const enc = encodeURIComponent;

/**
 * Voice agents: a prompt plus a voice engine. Every agent also has one mascot,
 * its animated face, as `agent.mascot`; draw `agent.mascot.spec` with the
 * mascot runtime.
 */
export class Agents {
    constructor(private readonly http: Http) {}

    /** List agents, newest first. Iterate the result to walk every page. */
    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<Agent>> {
        return this.http.list<Agent>('/v1/agents', query, opts);
    }

    /**
     * Create an agent. Pick models from `engines.list()`; an unknown model is
     * refused with `unsupported_model`. Without `mascot` it gets the default
     * green Wixzel mascot.
     */
    create(body: CreateAgent, opts?: RequestOptions): Promise<Agent> {
        return this.http.request<Agent>('POST', '/v1/agents', { ...opts, body });
    }

    /**
     * Make an agent on the server from a `website_url`, a `description`, or
     * both, with the `role` it plays. Answers at once with
     * `mascot.status: 'building'`; pass the result to `waitForAgent`, or poll
     * `retrieve`, until the mascot is `ready` or `failed`.
     */
    generate(body: GenerateAgent = {}, opts?: RequestOptions): Promise<Agent> {
        return this.http.request<Agent>('POST', '/v1/agents/generate', { ...opts, body });
    }

    retrieve(id: string, opts?: RequestOptions): Promise<Agent> {
        return this.http.request<Agent>('GET', `/v1/agents/${enc(id)}`, opts);
    }

    /** Only the fields sent are changed. Sending `voice` replaces the whole voice object. */
    update(id: string, body: UpdateAgent, opts?: RequestOptions): Promise<Agent> {
        return this.http.request<Agent>('PATCH', `/v1/agents/${enc(id)}`, { ...opts, body });
    }

    /**
     * Change the mascot's look, its speech bubble, or its `sharing`. A `spec`
     * replaces the whole spec. Turning on the share link or the widget also
     * needs `calls:write`.
     */
    updateMascot(id: string, body: UpdateAgentMascot, opts?: RequestOptions): Promise<Agent> {
        return this.http.request<Agent>('PATCH', `/v1/agents/${enc(id)}/mascot`, { ...opts, body });
    }

    /**
     * A new look for the mascot from a `website_url`, a `description`, or
     * both; nothing for a random one. The agent's prompt is not changed.
     * Answers at once with `mascot.status: 'building'`; use `waitForAgent`.
     */
    generateMascot(id: string, body: GenerateAgentMascot = {}, opts?: RequestOptions): Promise<Agent> {
        return this.http.request<Agent>('POST', `/v1/agents/${enc(id)}/mascot/generate`, { ...opts, body });
    }

    /** A new mascot share id: the old share link and embed code stop working. */
    rotateMascotPublicId(id: string, opts?: RequestOptions): Promise<Agent> {
        return this.http.request<Agent>('POST', `/v1/agents/${enc(id)}/mascot/rotate-public-id`, opts);
    }

    /**
     * Ring a number and have the agent speak one phrase, then hang up.
     *
     * A probe, not a conversation — it answers "is the trunk configured and does
     * this agent sound right". It rings a real phone and spends real credit, so
     * an `Idempotency-Key` is generated unless `opts.idempotencyKey` supplies
     * one. Human transfer is not offered during a test call.
     */
    testCall(id: string, body: TestCall, opts?: RequestOptions): Promise<Call> {
        return this.http.request<Call>('POST', `/v1/agents/${enc(id)}/test-call`, { ...opts, body, idempotent: true });
    }

    /** Permanent, and deletes its mascot too. Numbers and campaigns pointing at the agent stop working. */
    delete(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/agents/${enc(id)}`, opts);
    }
}

/**
 * Polls an agent until its mascot is no longer `building` (default: up to two
 * minutes), e.g. `await waitForAgent(client.agents, await client.agents.generate({ website_url }))`.
 * A plain function, not a method: every method on a resource is one API call.
 */
export async function waitForAgent(
    agents: Pick<Agents, 'retrieve'>,
    agent: Agent | string,
    opts: { timeoutMs?: number; intervalMs?: number } = {},
): Promise<Agent> {
    const id = typeof agent === 'string' ? agent : agent.id;
    const deadline = Date.now() + (opts.timeoutMs ?? 120_000);
    for (;;) {
        const a = await agents.retrieve(id);
        if (a.mascot?.status !== 'building' || Date.now() > deadline) return a;
        await new Promise((r) => setTimeout(r, opts.intervalMs ?? 2000));
    }
}
