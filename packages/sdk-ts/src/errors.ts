export interface ErrorDetail {
    field?: string;
    message: string;
}

/** The API said no. Check `code`, which stays the same; `message` is for people and may be reworded. */
export class WixzelError extends Error {
    override readonly name = 'WixzelError';

    constructor(
        readonly status: number,
        readonly code: string,
        message: string,
        /** What is wrong, field by field. */
        readonly details: ErrorDetail[] = [],
        /** Quote it when you ask for help. */
        readonly requestId: string | null = null,
    ) {
        super(message);
    }

    static async from(res: Response, root: string): Promise<WixzelError> {
        const body = await res.json().catch(() => null) as { error?: { code?: string; message?: string; details?: ErrorDetail[]; requestId?: string } } | null;
        const e = body?.error;
        if (e?.code) return new WixzelError(res.status, e.code, e.message ?? e.code, e.details, e.requestId);
        return new WixzelError(res.status, 'unexpected_response', res.status >= 500
            ? `${new URL(root).host} answered with ${res.status}. Is the server running?`
            : `${root} answered with ${res.status}, but not like the API. Check baseUrl: the Developers page shows the right address. The API needs Wixzel Voice 17 or later.`);
    }
}

/** No answer arrived, after the retries. */
export class WixzelConnectionError extends Error {
    override readonly name = 'WixzelConnectionError';
}
