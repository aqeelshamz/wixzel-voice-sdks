import type { Webhook } from './api.js';
import { WixzelError } from './errors.js';

export interface WebhookEvent {
    event: Webhook['events'][number];
    /** When it was sent, ISO 8601. */
    timestamp: string;
    /** Only on events sent with the test button or `webhook.test`. */
    isTest?: boolean;
    data: Record<string, unknown>;
}

/**
 * Check that an event came from your server, and read it. Throws a WixzelError with the code
 * `invalid_signature` when it did not.
 *
 * @param body       the body exactly as it arrived, before any JSON parsing
 * @param signature  the `X-IntelliCall-Signature` header
 * @param secret     the signing secret from Settings → Webhooks
 */
export async function verifyWebhook(body: string | Uint8Array, signature: string | null | undefined, secret: string): Promise<WebhookEvent> {
    if (!secret) throw new TypeError('secret is required: the signing secret from Settings → Webhooks');
    const bytes = typeof body === 'string' ? new TextEncoder().encode(body) : new Uint8Array(body);
    const sent = /^[0-9a-f]{64}$/i.test(signature ?? '') ? Uint8Array.from(signature!.match(/../g)!, (h) => parseInt(h, 16)) : null;
    const { subtle } = globalThis.crypto;
    const key = await subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    if (!sent || !(await subtle.verify('HMAC', key, sent, bytes))) throw new WixzelError(401, 'invalid_signature', 'The signature does not match this body and secret.');
    return JSON.parse(new TextDecoder().decode(bytes)) as WebhookEvent;
}
