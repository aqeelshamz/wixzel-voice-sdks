import { z } from 'zod/v4';
import { annotate, audio, compact, defineTool } from '../tooling.js';
import { id, pagination } from '../schemas.js';
import type { BinaryBody } from '../client.js';

const provider = z
    .enum(['elevenlabs', 'sarvam'])
    .describe(
        'Where the clone is made, which decides the engines it speaks on: elevenlabs for the classic and deepgram_agent engines, ' +
            'sarvam for the sarvam engine (the one for Indian languages). Default elevenlabs. Gemini Live and OpenAI GPT-Live cannot use a cloned voice.',
    );

const language = z
    .string()
    .regex(/^[a-z]{2}-[A-Z]{2}$/, 'a code such as hi-IN or ml-IN')
    .describe('The language spoken in the recording, e.g. "ml-IN". Required for sarvam.');

export const voiceTools = [
    defineTool({
        name: 'list_voices',
        endpoint: 'GET /v1/voices',
        title: 'List cloned voices',
        description:
            'List the account\'s cloned voices. Each one\'s provider_voice_id goes in an agent\'s voice.tts.voice, ' +
            'on one of the engines in its engines list.',
        input: { ...pagination },
        annotations: annotate.read,
        scope: 'voices:read',
        handler: (client, args) => client.get('/v1/voices', args),
    }),
    defineTool({
        name: 'get_voice',
        endpoint: 'GET /v1/voices/{id}',
        title: 'Retrieve a cloned voice',
        description: 'Fetch one cloned voice: its provider, provider_voice_id, the engines that can speak in it, and the language of the recording.',
        input: { id },
        annotations: annotate.read,
        scope: 'voices:read',
        handler: (client, { id }) => client.get(`/v1/voices/${encodeURIComponent(id)}`),
    }),
    defineTool({
        name: 'preview_voice',
        endpoint: 'GET /v1/voices/{id}/preview',
        title: 'Hear a cloned voice',
        description:
            'The cloned voice saying a short line, returned as mp3 audio for the user to play. ' +
            'Clients that cannot play audio only see a line of text saying a clip came back.',
        input: {
            id,
            language: z
                .string()
                .optional()
                .describe('The language of the line, e.g. "hi-IN". Defaults to the language of the recording.'),
        },
        annotations: annotate.read,
        scope: 'voices:read',
        handler: async (client, { id, language }) => {
            const clip = await client.get<BinaryBody>(`/v1/voices/${encodeURIComponent(id)}/preview`, { language }, { binary: true });
            const mimeType = clip.contentType.split(';')[0]!.trim() || 'audio/mpeg';
            return audio(clip.data, mimeType, `Preview of voice ${id}${language ? ` in ${language}` : ''}: ${clip.data.byteLength} bytes of ${mimeType}.`);
        },
    }),
    defineTool({
        name: 'create_voice_clone',
        endpoint: 'POST /v1/voices',
        title: 'Clone a voice',
        description:
            'Make a cloned voice from recordings of one person speaking. THIS SPENDS MONEY: a one-off fee ($1.00 on the hosted service) is taken from credit, ' +
            'and it is not refunded when the voice is deleted. Confirm with the user before calling it. ' +
            'Set consent to true only after the user has told you, in this conversation, that the voice is their own or that the speaker ' +
            'has given permission to clone it and use it on calls; never assume it. ' +
            'The recordings go in as audio_urls: public https links the API downloads once and does not keep. This tool cannot upload ' +
            'files; for a file on disk, use the dashboard or the SDKs, or host it at a public link first. ' +
            '30 seconds to a few minutes of one person speaking clearly, no music or other voices; mp3, wav, m4a, ogg, webm or flac, ' +
            'up to 10 MB each. elevenlabs takes 1 to 5 recordings; sarvam takes exactly 1 (10 to 30 seconds is enough) and needs language. ' +
            'An account holds at most 3 voices (account_limit_reached). There is no idempotency key: after a timeout, call list_voices ' +
            'before trying again, or the user may pay for two clones. ' +
            'To use the result, put its provider_voice_id in an agent\'s voice.tts.voice on one of its engines.',
        input: {
            name: z.string().min(1).max(100).describe('A name the user will recognise, e.g. "Dr. Meera, front desk".'),
            description: z.string().max(500).optional(),
            provider: provider.optional(),
            language: language.optional(),
            remove_background_noise: z
                .boolean()
                .optional()
                .describe('elevenlabs only. Cleans up a noisy recording; it can make a clean one worse.'),
            consent: z
                .literal(true)
                .describe('Must be true, and only once the user has confirmed the voice is theirs or the speaker has given permission.'),
            audio_urls: z
                .array(z.string().url().max(2048))
                .min(1)
                .max(5)
                .describe('Public https links to the recordings.'),
        },
        annotations: annotate.spend,
        scope: 'voices:write',
        handler: (client, args) => client.post('/v1/voices', compact(args)),
    }),
    defineTool({
        name: 'update_voice',
        endpoint: 'PATCH /v1/voices/{id}',
        title: 'Update a cloned voice',
        description: 'Rename a cloned voice or change its description. Only the fields you send are changed. The voice itself stays as it is.',
        input: {
            id,
            name: z.string().min(1).max(100).optional(),
            description: z.string().max(500).nullable().optional().describe('null clears it.'),
        },
        annotations: annotate.overwrite,
        scope: 'voices:write',
        handler: (client, { id, ...rest }) => client.patch(`/v1/voices/${encodeURIComponent(id)}`, compact(rest)),
    }),
    defineTool({
        name: 'delete_voice',
        endpoint: 'DELETE /v1/voices/{id}',
        title: 'Delete a cloned voice',
        description:
            'Delete a cloned voice, at the provider too. Not reversible, and the cloning fee is not refunded. ' +
            'Refused with voice_in_use while an agent speaks in it: give that agent another voice first.',
        input: { id },
        annotations: annotate.destructive,
        scope: 'voices:write',
        handler: async (client, { id }) => {
            await client.delete(`/v1/voices/${encodeURIComponent(id)}`);
            return { deleted: true, id };
        },
    }),
];
