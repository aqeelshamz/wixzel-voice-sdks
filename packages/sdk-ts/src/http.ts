import { WixzelConnectionError, WixzelError } from './errors.js';

export interface ClientOptions {
    /** An API key from the Developers page of your dashboard. It starts with `vk_`. Keep it on your server. */
    apiKey: string;
    /** Your server's address, such as `https://your-domain.com`. The Developers page shows it. */
    baseUrl: string;
    /** How long one attempt may take. Default 60000. */
    timeoutMs?: number;
    /** How often to try again after the first attempt. Default 2. */
    maxRetries?: number;
    /** Your own fetch. */
    fetch?: typeof fetch;
}

export interface RequestOptions {
    /** For requests that create or do something. Sending the same key within a day returns the first answer. Made for you when left out. */
    idempotencyKey?: string;
    signal?: AbortSignal;
    timeoutMs?: number;
    maxRetries?: number;
}

export interface Page<T> {
    data: T[];
    hasMore: boolean;
    /** Send as `cursor` to get the next page. */
    nextCursor: string | null;
}

const MAX_WAIT_MS = 30_000;
const sleep = (ms: number, signal?: AbortSignal) => new Promise<void>((done, fail) => {
    const stop = () => { clearTimeout(timer); fail(signal!.reason); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', stop); done(); }, ms);
    signal?.addEventListener('abort', stop, { once: true });
});

/** `https://x.com`, `https://x.com/api` and `https://x.com/api/v1/` all mean the same server. */
function apiRoot(baseUrl: string): string {
    let url: URL;
    try {
        url = new URL(baseUrl);
    } catch {
        throw new TypeError('baseUrl must be your server\'s address, such as https://your-domain.com');
    }
    return url.origin + url.pathname.replace(/\/+$/, '').replace(/\/api(\/v1)?$/, '') + '/api/v1';
}

export class Http {
    readonly root: string;
    private readonly options: ClientOptions;

    constructor(options: ClientOptions) {
        if (!options?.apiKey) throw new TypeError('apiKey is required. Make one on the Developers page of your dashboard.');
        if (options.apiKey.startsWith('wv_')) throw new TypeError('This key is from the earlier Wixzel Voice API. Make a new one on the Developers page of your dashboard; it starts with vk_.');
        if (!options.baseUrl) throw new TypeError('baseUrl is required: your server\'s address, such as https://your-domain.com');
        this.options = options;
        this.root = apiRoot(options.baseUrl);
    }

    async one<T>(method: string, path: string, input?: object, options?: RequestOptions, idempotent = false): Promise<T> {
        const res = await this.send(method, path, input, options, idempotent);
        return (await this.json<{ data: T }>(res)).data;
    }

    list<T>(path: string, input?: object, options?: RequestOptions): List<T> {
        return new List<T>(async (cursor) => this.json<Page<T>>(await this.send('GET', path, cursor ? { ...input, cursor } : input, options)));
    }

    file(path: string, options?: RequestOptions): Promise<Response> {
        return this.send('GET', path, undefined, options);
    }

    private async json<T>(res: Response): Promise<T> {
        try {
            return await res.json() as T;
        } catch {
            throw new WixzelError(res.status, 'unexpected_response', `${this.root} did not answer like the API. Check baseUrl: the Developers page shows the right address.`);
        }
    }

    private async send(method: string, path: string, input?: object, options: RequestOptions = {}, idempotent = false): Promise<Response> {
        const url = new URL(this.root + path);
        const headers: Record<string, string> = { Authorization: `Bearer ${this.options.apiKey}`, Accept: 'application/json' };
        const init: RequestInit = { method, headers, redirect: 'manual' };
        if (method === 'GET' || method === 'DELETE') {
            for (const [k, v] of Object.entries(input ?? {})) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
        } else if (input) {
            headers['Content-Type'] = 'application/json';
            init.body = JSON.stringify(input);
        }
        if (idempotent) headers['Idempotency-Key'] = options.idempotencyKey ?? globalThis.crypto.randomUUID();
        // Safe to send again when it is unclear whether the first one arrived.
        const repeatable = idempotent || method === 'GET' || method === 'PUT';
        const retries = options.maxRetries ?? this.options.maxRetries ?? 2;
        const timeoutMs = options.timeoutMs ?? this.options.timeoutMs ?? 60_000;

        for (let attempt = 0; ; attempt++) {
            options.signal?.throwIfAborted();
            const backoff = Math.min(500 * 2 ** attempt, 8_000) * (0.75 + Math.random() / 2);
            let res: Response;
            try {
                const timeout = AbortSignal.timeout(timeoutMs);
                res = await (this.options.fetch ?? fetch)(url, { ...init, signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout });
            } catch (err) {
                options.signal?.throwIfAborted();
                if (repeatable && attempt < retries) { await sleep(backoff, options.signal); continue; }
                const timedOut = (err as Error)?.name === 'TimeoutError';
                throw new WixzelConnectionError(timedOut ? `${url.host} did not answer within ${timeoutMs / 1000} seconds.` : `Could not reach ${url.host}.`, { cause: err });
            }
            if (res.ok) return res;
            if (res.status >= 300 && res.status < 400) throw new WixzelError(res.status, 'redirected', `${this.root} redirects to ${res.headers.get('location')}. Use that server as baseUrl.`);

            const error = await WixzelError.from(res, this.root);
            const again = res.status === 429 || (repeatable && (res.status >= 502 && res.status <= 504 || error.code === 'request_in_progress'));
            const after = Number(res.headers.get('retry-after')) * 1000;
            if (!again || attempt >= retries || after > MAX_WAIT_MS) throw error;
            await sleep(after || backoff, options.signal);
        }
    }
}

/**
 * A list. Await it for one page, or loop over it for every item, page after page:
 *
 *     const page = await voice.calls.list({ limit: 10 });
 *     for await (const call of voice.calls.list()) console.log(call.id);
 */
export class List<T> implements PromiseLike<Page<T>>, AsyncIterable<T> {
    private first?: Promise<Page<T>>;

    constructor(private readonly load: (cursor?: string) => Promise<Page<T>>) {}

    then<A = Page<T>, B = never>(done?: ((page: Page<T>) => A | PromiseLike<A>) | null, failed?: ((reason: unknown) => B | PromiseLike<B>) | null): Promise<A | B> {
        return (this.first ??= this.load()).then(done, failed);
    }

    async *[Symbol.asyncIterator](): AsyncIterator<T> {
        let page = await this.then((p) => p);
        for (;;) {
            yield* page.data;
            if (!page.nextCursor) return;
            page = await this.load(page.nextCursor);
        }
    }
}
