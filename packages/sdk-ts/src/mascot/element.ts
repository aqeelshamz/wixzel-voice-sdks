/**
 * `wixzel-voice/mascot`: draw an agent's mascot in your own web page, and
 * have it lip-sync to a live realtime call.
 *
 *     import { mountMascot } from 'wixzel-voice/mascot';
 *
 *     const face = mountMascot(document.getElementById('face')!, { agent, size: 240 });
 *     face.play('hello');
 *
 *     // your server mints the session: wixzel.realtime.createSession({ agent_id })
 *     const call = await face.connect(session, { onTranscript: (t) => show(t.text) });
 *     // later: call.end(); face.destroy();
 *
 * Browser-only once mounted (it draws on a <canvas>); importing it on a
 * server is harmless. The main `wixzel-voice` entry never imports this file,
 * so server code pays nothing for it.
 *
 * Everything else in this folder is a byte-for-byte copy of the mascot
 * runtime (packages/mascot/src in the monorepo); test/mascot-copy.test.ts
 * keeps it that way. This file is the only one written for the SDK.
 */

import { DEFAULT_MASCOT, Mascot, withMascot, type MascotSpec, type MascotState, type MouthShape } from './index.js';
import { RealtimeSession, type RealtimeHandlers, type RealtimeSessionInfo } from '../realtime.js';
import type { Agent, MascotSpec as ApiMascotSpec } from '../types.js';

export * from './index.js';

export interface MountMascotOptions {
    /** The look to draw. Anything is accepted and normalised; without one, `agent`'s, then the default. */
    spec?: MascotSpec | ApiMascotSpec;
    /** An agent from the API: its `mascot.spec` is drawn. */
    agent?: Pick<Agent, 'mascot'> | { mascot?: { spec?: unknown } | null };
    /**
     * Width and height of the canvas in CSS pixels. Without it the canvas
     * fills `target` (240 px square when `target` has no size of its own).
     */
    size?: number;
    /** Fraction of the canvas height the body takes at rest. Default 0.5. */
    scale?: number;
    /** Draw the soft ground shadow. Default true. */
    shadow?: boolean;
    /** Eyes follow the pointer anywhere on the page. Default false. */
    followPointer?: boolean;
    /** Calmer motion. Default: the visitor's `prefers-reduced-motion` setting. */
    reducedMotion?: boolean;
}

export interface MascotController {
    /** The canvas it draws on. */
    readonly canvas: HTMLCanvasElement;
    /** The full runtime object, for anything this controller does not cover. */
    readonly mascot: Mascot;
    /** The normalised spec being drawn now. */
    readonly spec: MascotSpec;
    /** Play a move by name (`hello`, `happy`, `nod`, …; see `MOVE_NAMES`). False when there is no such move. */
    play(move: string): boolean;
    /** Look toward a point on the page, in client coordinates, for `hold` seconds (default 1.5). */
    lookAt(x: number, y: number, hold?: number): void;
    /** Stop looking at a point and look around on its own again. */
    lookAround(): void;
    /** Set the body language by hand: `idle`, `listening`, `thinking` or `speaking`. */
    setState(state: MascotState): void;
    /** Drive the mouth by hand; null hands it back to audio. */
    setMouth(shape: MouthShape | null): void;
    /** Swap the look without restarting. */
    setSpec(spec: MascotSpec | ApiMascotSpec): void;
    /**
     * Realtime handlers wired to this mascot: it thinks while connecting,
     * listens while the user talks, lip-syncs to the agent's audio and
     * gestures at what the agent says. Your own handlers still run.
     *
     *     const call = new RealtimeSession(face.handlers({ onEnd }));
     */
    handlers(own?: RealtimeHandlers): RealtimeHandlers;
    /** `RealtimeSession.connect(session, face.handlers(own))`: ask for the mic, connect, and animate. */
    connect(session: RealtimeSessionInfo, own?: RealtimeHandlers): Promise<RealtimeSession>;
    /** Stop drawing, drop listeners, and remove the canvas this created. */
    destroy(): void;
}

/**
 * Draws a mascot inside `target`. Pass a <canvas> to draw on it directly;
 * any other element gets a canvas appended to it.
 */
export function mountMascot(target: HTMLElement, opts: MountMascotOptions = {}): MascotController {
    const own = isCanvas(target);
    const canvas = own ? target : target.ownerDocument.createElement('canvas');
    if (!own) {
        canvas.style.display = 'block';
        const fallback = !opts.size && !target.clientWidth && !target.clientHeight;
        const side = opts.size ? `${opts.size}px` : fallback ? '240px' : '100%';
        canvas.style.width = side;
        canvas.style.height = side;
        target.appendChild(canvas);
    } else if (opts.size) {
        canvas.style.width = `${opts.size}px`;
        canvas.style.height = `${opts.size}px`;
    }

    const spec = opts.spec ?? opts.agent?.mascot?.spec ?? DEFAULT_MASCOT;
    const mascot = new Mascot(canvas, spec, {
        ...(opts.scale !== undefined ? { size: opts.scale } : {}),
        ...(opts.shadow !== undefined ? { shadow: opts.shadow } : {}),
        ...(opts.reducedMotion !== undefined ? { reducedMotion: opts.reducedMotion } : {}),
    });

    let unfollow: (() => void) | null = null;
    if (opts.followPointer) {
        const view = target.ownerDocument.defaultView;
        const onMove = (e: PointerEvent) => mascot.lookAt({ x: e.clientX, y: e.clientY });
        view?.addEventListener('pointermove', onMove, { passive: true });
        unfollow = () => view?.removeEventListener('pointermove', onMove);
    }

    const handlers = (mine: RealtimeHandlers = {}): RealtimeHandlers =>
        // withMascot states the handler shape loosely so the runtime need not
        // depend on the SDK; the two agree on every field it touches.
        withMascot(mascot, mine as never) as RealtimeHandlers;

    return {
        canvas,
        mascot,
        get spec() { return mascot.spec; },
        play: (move) => mascot.play(move),
        lookAt: (x, y, hold) => mascot.lookAt({ x, y }, hold),
        lookAround: () => mascot.lookAt(null),
        setState: (state) => mascot.setState(state),
        setMouth: (shape) => mascot.setMouth(shape),
        setSpec: (s) => mascot.setSpec(s),
        handlers,
        connect: (session, mine) => RealtimeSession.connect(session, handlers(mine)),
        destroy() {
            unfollow?.();
            mascot.destroy();
            if (!own) canvas.remove();
        },
    };
}

function isCanvas(el: HTMLElement): el is HTMLCanvasElement {
    return el.tagName === 'CANVAS';
}
