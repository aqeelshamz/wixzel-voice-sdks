import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { ConnectMeetingIntegration, CreateMeeting, Meeting, MeetingIntegration, PaginationQuery } from '../types.js';

const enc = encodeURIComponent;

/**
 * Meetings: an agent joins a Zoom, Google Meet or Teams meeting as a named
 * participant, through your own Attendee account (attendee.dev).
 *
 * Connect Attendee once with `connectIntegration`; then `create` sends a bot.
 * Attendee bills you for bot hours; the conversation is billed like a realtime
 * session from the moment the bot is let in.
 */
export class Meetings {
    constructor(private readonly http: Http) {}

    /** The stored Attendee connection. A 404 means none is connected. */
    retrieveIntegration(opts?: RequestOptions): Promise<MeetingIntegration> {
        return this.http.request<MeetingIntegration>('GET', '/v1/meetings/integration', opts);
    }

    /** Store (or replace) your Attendee URL and API key. The key is checked with Attendee first. */
    connectIntegration(body: ConnectMeetingIntegration, opts?: RequestOptions): Promise<MeetingIntegration> {
        return this.http.request<MeetingIntegration>('POST', '/v1/meetings/integration', { ...opts, body });
    }

    deleteIntegration(opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', '/v1/meetings/integration', opts);
    }

    /** Send an agent to a meeting. Returns at once with `status: 'joining'`. */
    create(body: CreateMeeting, opts?: RequestOptions): Promise<Meeting> {
        return this.http.request<Meeting>('POST', '/v1/meetings', { ...opts, body });
    }

    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<Meeting>> {
        return this.http.list<Meeting>('/v1/meetings', query, opts);
    }

    retrieve(id: string, opts?: RequestOptions): Promise<Meeting> {
        return this.http.request<Meeting>('GET', `/v1/meetings/${enc(id)}`, opts);
    }

    /** The agent leaves now; a bot still joining or waiting is called off. */
    leave(id: string, opts?: RequestOptions): Promise<Meeting> {
        return this.http.request<Meeting>('POST', `/v1/meetings/${enc(id)}/leave`, opts);
    }
}
