import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type {
    WhatsAppAccount, CreateWhatsAppAccount, CreatedWhatsAppAccount, UpdateWhatsAppAccount,
    WhatsAppTemplate, WhatsAppTemplateList, WhatsAppTemplatesQuery, SyncWhatsAppTemplates, CreateWhatsAppTemplate,
    SendWhatsAppMessage, WhatsAppSendResult,
    WhatsAppConversation, WhatsAppConversationsQuery,
    ScheduledWhatsAppMessage, ScheduledWhatsAppMessagesQuery, PaginationQuery,
} from '../types.js';

const enc = encodeURIComponent;

/**
 * WhatsApp: business numbers connected through Meta's Cloud API, their
 * templates and chats, and sending messages.
 *
 * Free text and files can be sent only within 24 hours of the person's last
 * message; outside that window, send an approved template.
 */
export class WhatsApp {
    constructor(private readonly http: Http) {}

    listAccounts(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<WhatsAppAccount>> {
        return this.http.list<WhatsAppAccount>('/v1/whatsapp/accounts', query, opts);
    }

    /**
     * Connect a number with your own Meta app's token. The result's
     * `webhook.url` and `verify_token` (shown once) go into the app's WhatsApp
     * webhook settings.
     */
    createAccount(body: CreateWhatsAppAccount, opts?: RequestOptions): Promise<CreatedWhatsAppAccount> {
        return this.http.request<CreatedWhatsAppAccount>('POST', '/v1/whatsapp/accounts', { ...opts, body });
    }

    retrieveAccount(id: string, opts?: RequestOptions): Promise<WhatsAppAccount> {
        return this.http.request<WhatsAppAccount>('GET', `/v1/whatsapp/accounts/${enc(id)}`, opts);
    }

    /** Set the answering agent (`inbound_agent_id`) or settings. Only the fields sent are changed. */
    updateAccount(id: string, body: UpdateWhatsAppAccount, opts?: RequestOptions): Promise<WhatsAppAccount> {
        return this.http.request<WhatsAppAccount>('PATCH', `/v1/whatsapp/accounts/${enc(id)}`, { ...opts, body });
    }

    /** Disconnect the number. Its chats kept in Wixzel Voice are deleted. */
    deleteAccount(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/whatsapp/accounts/${enc(id)}`, opts);
    }

    /** Read the number's name, quality and messaging limit from Meta again. */
    refreshAccount(id: string, opts?: RequestOptions): Promise<WhatsAppAccount> {
        return this.http.request<WhatsAppAccount>('POST', `/v1/whatsapp/accounts/${enc(id)}/refresh`, opts);
    }

    listTemplates(query: WhatsAppTemplatesQuery, opts?: RequestOptions): Promise<WhatsAppTemplateList> {
        return this.http.request<WhatsAppTemplateList>('GET', '/v1/whatsapp/templates', { ...opts, query });
    }

    syncTemplates(body: SyncWhatsAppTemplates, opts?: RequestOptions): Promise<WhatsAppTemplateList> {
        return this.http.request<WhatsAppTemplateList>('POST', '/v1/whatsapp/templates/sync', { ...opts, body });
    }

    /** Write a template and submit it to Meta for review. It is PENDING until Meta decides. */
    createTemplate(body: CreateWhatsAppTemplate, opts?: RequestOptions): Promise<WhatsAppTemplate> {
        return this.http.request<WhatsAppTemplate>('POST', '/v1/whatsapp/templates', { ...opts, body });
    }

    /** Delete one template from WhatsApp Manager and from Wixzel Voice. */
    deleteTemplate(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/whatsapp/templates/${enc(id)}`, opts);
    }

    /**
     * Send one message now, or later with `send_at`. Charges the message fee.
     * An `Idempotency-Key` is generated unless `opts.idempotencyKey` is given.
     */
    send(body: SendWhatsAppMessage, opts?: RequestOptions): Promise<WhatsAppSendResult> {
        return this.http.request<WhatsAppSendResult>('POST', '/v1/whatsapp/messages', { ...opts, body, idempotent: true });
    }

    listConversations(query: WhatsAppConversationsQuery = {}, opts?: RequestOptions): Promise<Page<WhatsAppConversation>> {
        return this.http.list<WhatsAppConversation>('/v1/whatsapp/conversations', query, opts);
    }

    /** One conversation with its messages, oldest first. */
    retrieveConversation(id: string, opts?: RequestOptions): Promise<WhatsAppConversation> {
        return this.http.request<WhatsAppConversation>('GET', `/v1/whatsapp/conversations/${enc(id)}`, opts);
    }

    listScheduled(query: ScheduledWhatsAppMessagesQuery = {}, opts?: RequestOptions): Promise<Page<ScheduledWhatsAppMessage>> {
        return this.http.list<ScheduledWhatsAppMessage>('/v1/whatsapp/scheduled-messages', query, opts);
    }

    /** Cancel a scheduled message that has not been sent. */
    cancelScheduled(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/whatsapp/scheduled-messages/${enc(id)}`, opts);
    }
}
