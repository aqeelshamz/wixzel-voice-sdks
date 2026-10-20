import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { CreatePhoneNumber, PhoneNumber, PaginationQuery, PurchasePhoneNumber, PurchasedPhoneNumber, UpdatePhoneNumber } from '../types.js';

const enc = encodeURIComponent;

/** Phone numbers you own at your carrier, registered on a SIP trunk. */
export class PhoneNumbers {
    constructor(private readonly http: Http) {}

    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<PhoneNumber>> {
        return this.http.list<PhoneNumber>('/v1/phone-numbers', query, opts);
    }

    create(body: CreatePhoneNumber, opts?: RequestOptions): Promise<PhoneNumber> {
        return this.http.request<PhoneNumber>('POST', '/v1/phone-numbers', { ...opts, body });
    }

    /**
     * Buy a number on your own carrier account, point it at the trunk and
     * register it. The carrier charges your account; Wixzel adds nothing. An
     * `Idempotency-Key` is generated unless `opts.idempotencyKey` is given, so
     * a retry with the same key never buys twice. Needs `phone_numbers:purchase`.
     */
    purchase(body: PurchasePhoneNumber, opts?: RequestOptions): Promise<PurchasedPhoneNumber> {
        return this.http.request<PurchasedPhoneNumber>('POST', '/v1/phone-numbers/purchase', { ...opts, body, idempotent: true });
    }

    retrieve(id: string, opts?: RequestOptions): Promise<PhoneNumber> {
        return this.http.request<PhoneNumber>('GET', `/v1/phone-numbers/${enc(id)}`, opts);
    }

    /** Only the fields sent are changed. */
    update(id: string, body: UpdatePhoneNumber, opts?: RequestOptions): Promise<PhoneNumber> {
        return this.http.request<PhoneNumber>('PATCH', `/v1/phone-numbers/${enc(id)}`, { ...opts, body });
    }

    delete(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/phone-numbers/${enc(id)}`, opts);
    }
}
