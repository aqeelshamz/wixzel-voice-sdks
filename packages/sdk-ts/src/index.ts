import { Api } from './api.js';
import { Http, type ClientOptions } from './http.js';

/**
 * A client for the API of your own Wixzel Voice server.
 *
 *     const voice = new WixzelVoice({ baseUrl: 'https://your-domain.com', apiKey: process.env.WIXZEL_API_KEY! });
 *     const call = await voice.calls.create({ agentId, to: '+14155550123' });
 */
export class WixzelVoice extends Api {
    constructor(options: ClientOptions) {
        super(new Http(options));
    }
}

export default WixzelVoice;
export * from './api.js';
export { WixzelConnectionError, WixzelError, type ErrorDetail } from './errors.js';
export { List, type ClientOptions, type Page, type RequestOptions } from './http.js';
export { verifyWebhook, type WebhookEvent } from './webhooks.js';
