import type { AgentAudioChunk, Mascot } from './mascot';

/**
 * The handler shape of the Wixzel realtime client (`wixzel-voice/realtime`),
 * restated here so this package does not depend on the SDK.
 */
export interface VoiceHandlers {
    onStatus?: (status: string) => void;
    onLevel?: (peak: number) => void;
    onAgentSpeaking?: (speaking: boolean) => void;
    onAgentAudio?: (chunk: AgentAudioChunk) => void;
    onAgentAudioClear?: () => void;
    onTranscript?: (t: { role: 'user' | 'assistant'; text: string }) => void;
    onEnd?: (reason: never) => void;
}

/**
 * Wires a mascot to a realtime session: it listens while the user talks,
 * thinks while the agent prepares an answer, talks in sync with the agent's
 * audio, and gestures at what the agent says. Pass your own handlers as the
 * second argument; they still run.
 *
 *   const session = new RealtimeSession(info, withMascot(mascot, { onTranscript: show }));
 */
export function withMascot<H extends VoiceHandlers>(mascot: Mascot, handlers: H = {} as H): H {
    let greeted = false;
    return {
        ...handlers,
        onStatus(status: string) {
            if (status === 'connecting' || status === 'requesting-mic') mascot.setState('thinking');
            if (status === 'live') {
                mascot.setState('listening');
                if (!greeted) { greeted = true; mascot.play('hello'); }
            }
            if (status === 'ended') mascot.setState('idle');
            handlers.onStatus?.(status);
        },
        onLevel(peak: number) {
            // The mic peak runs hot; scale so ordinary speech reaches about 1.
            mascot.setMicLevel(Math.min(1, peak * 2.5));
            handlers.onLevel?.(peak);
        },
        onAgentSpeaking(speaking: boolean) {
            mascot.setState(speaking ? 'speaking' : 'listening');
            handlers.onAgentSpeaking?.(speaking);
        },
        onAgentAudio(chunk: AgentAudioChunk) {
            mascot.feedAudio(chunk);
            handlers.onAgentAudio?.(chunk);
        },
        onAgentAudioClear() {
            mascot.clearAudio();
            handlers.onAgentAudioClear?.();
        },
        onTranscript(t: { role: 'user' | 'assistant'; text: string }) {
            if (t.role === 'assistant') mascot.react(t.text);
            else if (mascot.animator.currentState !== 'speaking') mascot.setState('thinking');
            handlers.onTranscript?.(t);
        },
        onEnd(reason: never) {
            mascot.setState('idle');
            handlers.onEnd?.(reason);
        },
    };
}
