import type { Http, RequestOptions } from '../core/http.js';
import type { Page } from '../core/page.js';
import type { CreateVoiceParams, PaginationQuery, UpdateVoice, Voice, VoicePreviewQuery, VoiceSample } from '../types.js';

const enc = encodeURIComponent;

/**
 * Voices: clones of a real person's voice, made from recordings. Put a
 * voice's `provider_voice_id` in an agent's `voice.tts.voice`, on one of the
 * engines in its `engines` list.
 */
export class Voices {
    constructor(private readonly http: Http) {}

    list(query: PaginationQuery = {}, opts?: RequestOptions): Promise<Page<Voice>> {
        return this.http.list<Voice>('/v1/voices', query, opts);
    }

    /**
     * Make a clone. Charges a one-off fee from credit, so it is not retried on
     * an ambiguous failure: list the voices before trying again.
     *
     * Pass the recordings as `files` (sent as multipart) or as `audio_urls`,
     * public https links the API downloads (sent as JSON). `consent: true`
     * records that the voice is yours or the speaker agreed to it being cloned.
     */
    async create(body: CreateVoiceParams, opts?: RequestOptions): Promise<Voice> {
        const payload = 'files' in body ? await toFormData(body) : body;
        return this.http.request<Voice>('POST', '/v1/voices', { ...opts, body: payload });
    }

    retrieve(id: string, opts?: RequestOptions): Promise<Voice> {
        return this.http.request<Voice>('GET', `/v1/voices/${enc(id)}`, opts);
    }

    /** The voice saying a short line, as mp3 bytes. Not charged. */
    preview(id: string, query: VoicePreviewQuery = {}, opts?: RequestOptions): Promise<Uint8Array> {
        return this.http.request<Uint8Array>('GET', `/v1/voices/${enc(id)}/preview`, { ...opts, query, responseType: 'bytes' });
    }

    /** Rename it or change its description. Only the fields sent are changed. */
    update(id: string, body: UpdateVoice, opts?: RequestOptions): Promise<Voice> {
        return this.http.request<Voice>('PATCH', `/v1/voices/${enc(id)}`, { ...opts, body });
    }

    /** Deletes the clone at the provider too. Refused with `voice_in_use` while an agent speaks in it. */
    delete(id: string, opts?: RequestOptions): Promise<void> {
        return this.http.request<void>('DELETE', `/v1/voices/${enc(id)}`, opts);
    }
}

/** The multipart form of a create: text fields as strings, then each recording under `files`. */
async function toFormData(body: Extract<CreateVoiceParams, { files: VoiceSample[] }>): Promise<FormData> {
    const { files, ...fields } = body;
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) {
        if (value === undefined || value === null) continue;
        form.append(key, String(value));
    }
    for (const [i, sample] of files.entries()) {
        const { blob, filename } = await toBlob(sample, i);
        form.append('files', blob, filename);
    }
    return form;
}

/**
 * The API accepts a recording when its type is audio, or when it is
 * octet-stream and its name ends in an audio extension. Bare bytes carry
 * neither, so the format is read from the first bytes to give them both.
 */
async function toBlob(sample: VoiceSample, index: number): Promise<{ blob: Blob; filename: string }> {
    const fallbackName = `sample-${index + 1}`;
    if (isNamed(sample)) {
        const data = sample.data instanceof Blob ? sample.data : new Blob([copy(sample.data)]);
        const type = sample.contentType ?? (data.type || (await sniff(data))?.type || 'application/octet-stream');
        return { blob: new Blob([data], { type }), filename: sample.filename };
    }
    if (sample instanceof Blob) {
        const named = (sample as Blob & { name?: unknown }).name;
        const known = await sniff(sample);
        const filename = typeof named === 'string' && named ? named : `${fallbackName}${known?.ext ?? ''}`;
        const type = sample.type || known?.type || 'application/octet-stream';
        return { blob: sample.type ? sample : new Blob([sample], { type }), filename };
    }
    const blob = new Blob([copy(sample)]);
    const known = await sniff(blob);
    return {
        blob: new Blob([blob], { type: known?.type ?? 'application/octet-stream' }),
        filename: `${fallbackName}${known?.ext ?? ''}`,
    };
}

function isNamed(sample: VoiceSample): sample is Extract<VoiceSample, { filename: string }> {
    return typeof sample === 'object' && sample !== null && 'filename' in sample && 'data' in sample;
}

/**
 * The bytes in an ArrayBuffer of their own. A Node Buffer is often a view on
 * a shared pool, so its `.buffer` holds other data too; `new Uint8Array(view)`
 * copies just the view.
 */
function copy(data: Uint8Array | ArrayBuffer): ArrayBuffer {
    if (data instanceof ArrayBuffer) return data;
    return new Uint8Array(data).buffer as ArrayBuffer;
}

async function sniff(blob: Blob): Promise<{ type: string; ext: string } | null> {
    const head = new Uint8Array(await blob.slice(0, 12).arrayBuffer());
    const ascii = (from: number, to: number) => String.fromCharCode(...head.subarray(from, to));
    if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WAVE') return { type: 'audio/wav', ext: '.wav' };
    if (ascii(0, 3) === 'ID3' || (head[0] === 0xff && ((head[1] ?? 0) & 0xe0) === 0xe0)) return { type: 'audio/mpeg', ext: '.mp3' };
    if (ascii(0, 4) === 'fLaC') return { type: 'audio/flac', ext: '.flac' };
    if (ascii(0, 4) === 'OggS') return { type: 'audio/ogg', ext: '.ogg' };
    if (ascii(4, 8) === 'ftyp') return { type: 'audio/mp4', ext: '.m4a' };
    if (head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3) return { type: 'audio/webm', ext: '.webm' };
    return null;
}
