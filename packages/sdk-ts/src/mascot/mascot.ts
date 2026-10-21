import { MascotAnimator, type AnimatorOptions } from './animator';
import { gestureFor } from './gestures';
import { AnalyserLipSync, ChunkLipSync } from './lipsync';
import { drawMascot, type Viewport } from './render';
import { buildOutline, type Outline } from './shapes';
import { normalizeSpec } from './spec';
import type { MascotSpec, MascotState, MouthShape } from './types';

export interface MascotOptions extends AnimatorOptions {
    /** Draw the soft ground shadow. Default true. */
    shadow?: boolean;
    /** Fraction of the canvas height the body takes at rest. Default 0.5. */
    size?: number;
}

/** One chunk of agent audio as the Wixzel realtime client schedules it. */
export interface AgentAudioChunk {
    samples: Float32Array;
    sampleRate: number;
    /** AudioContext time the chunk starts playing. */
    playAt: number;
    /** AudioContext time when the chunk was scheduled. */
    currentTime: number;
}

/**
 * A mascot on a <canvas>. It sizes itself to the canvas's CSS box, pauses
 * when off-screen or in a hidden tab, and listens to whatever voice you
 * connect: scheduled agent audio (exact sync), any Web Audio node, or a
 * mouth shape you set by hand.
 */
export class Mascot {
    readonly animator: MascotAnimator;
    readonly lipsync = new ChunkLipSync();
    private outline: Outline;
    private readonly ctx: CanvasRenderingContext2D;
    private readonly opts: MascotOptions;
    private analyser: AnalyserLipSync | null = null;
    private manualMouth: MouthShape | null = null;
    /** performance clock minus audio clock, in seconds. */
    private clockOffset = 0;
    private raf = 0;
    private running = false;
    private visible = true;
    private readonly cleanups: (() => void)[] = [];
    private vp: Viewport = { width: 1, height: 1, dpr: 1 };

    constructor(readonly canvas: HTMLCanvasElement, spec: MascotSpec | unknown, opts: MascotOptions = {}) {
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D is not available.');
        this.ctx = ctx;
        this.opts = opts;
        const s = normalizeSpec(spec);
        this.outline = buildOutline(s.shape);
        const reducedMotion = opts.reducedMotion ?? (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
        this.animator = new MascotAnimator(s, { ...opts, reducedMotion });
        this.watch();
        this.start();
    }

    get spec(): MascotSpec {
        return this.animator.spec;
    }

    /** Swap the look without restarting: for a live editor. */
    setSpec(spec: MascotSpec | unknown): void {
        const s = normalizeSpec(spec);
        this.animator.spec = s;
        this.outline = buildOutline(s.shape);
    }

    play(move: string): boolean {
        return this.animator.play(move, now());
    }

    setState(state: MascotState): void {
        this.animator.setState(state, now());
    }

    /** Reacts to a line of speech with a fitting gesture, if one fits. */
    react(text: string): string | null {
        const move = gestureFor(text);
        return move && this.animator.gesture(move, now()) ? move : null;
    }

    /**
     * Look toward a point on the page (client coordinates), e.g. the pointer.
     * Points far from the mascot read as the edge of its view; null lets it
     * look around on its own again.
     */
    lookAt(point: { x: number; y: number } | null, hold = 1.5): void {
        if (!point) { this.animator.lookAt(null, now()); return; }
        const r = this.canvas.getBoundingClientRect();
        const reach = Math.max(120, Math.min(r.width, r.height) * 0.9);
        this.animator.lookAt({
            x: (point.x - (r.left + r.width / 2)) / reach,
            y: (point.y - (r.top + r.height / 2)) / reach,
        }, now(), hold);
    }

    /** The user's microphone level, 0–1: the mascot leans in and nods. */
    setMicLevel(level: number): void {
        this.animator.setMic(level);
    }

    /** Agent audio as it is scheduled: the mouth and body land exactly on time. */
    feedAudio(chunk: AgentAudioChunk): void {
        this.clockOffset = now() - chunk.currentTime;
        this.lipsync.feed(chunk.samples, chunk.sampleRate, chunk.playAt);
    }

    /** The agent was interrupted: forget audio that will never play. */
    clearAudio(): void {
        this.lipsync.clear();
    }

    /** Lip-sync to any Web Audio node instead (an <audio> element, a TTS player). */
    listenTo(ctx: BaseAudioContext, node: AudioNode): () => void {
        this.analyser?.disconnect();
        const a = new AnalyserLipSync(ctx, node);
        this.analyser = a;
        return () => {
            a.disconnect();
            if (this.analyser === a) this.analyser = null;
        };
    }

    /** Drive the mouth by hand (null hands it back to audio). */
    setMouth(shape: MouthShape | null): void {
        this.manualMouth = shape;
    }

    start(): void {
        if (this.running) return;
        this.running = true;
        this.tick();
    }

    stop(): void {
        this.running = false;
        if (this.raf) cancelAnimationFrame(this.raf);
        this.raf = 0;
    }

    destroy(): void {
        this.stop();
        this.analyser?.disconnect();
        for (const c of this.cleanups) c();
    }

    /** Draws one frame now; the loop calls this. */
    render(t = now()): void {
        const voice = this.manualMouth ?? this.analyser?.sample() ?? this.lipsync.sample(t - this.clockOffset);
        this.animator.setVoice(voice);
        const frame = this.animator.frame(t);
        drawMascot(this.ctx, this.animator.spec, this.outline, frame, { ...this.vp, shadow: this.opts.shadow ?? true, ...(this.opts.size ? { size: this.opts.size } : {}) });
    }

    private tick = () => {
        this.raf = 0;
        if (!this.running) return;
        if (this.visible && !document.hidden) this.render();
        this.raf = requestAnimationFrame(this.tick);
    };

    /** Keeps the backing store matched to the CSS size, and pauses when unseen. */
    private watch(): void {
        const resize = () => {
            // The layout size, not getBoundingClientRect: that one includes CSS
            // transforms, so a canvas first measured while scaled down (mid
            // animation) kept a too-small backing store and drew blurry.
            const r = this.canvas.getBoundingClientRect();
            const w = this.canvas.clientWidth || r.width;
            const h = this.canvas.clientHeight || r.height;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            this.vp = { width: Math.max(1, w), height: Math.max(1, h), dpr };
            this.canvas.width = Math.round(this.vp.width * dpr);
            this.canvas.height = Math.round(this.vp.height * dpr);
        };
        resize();
        if (typeof ResizeObserver !== 'undefined') {
            const ro = new ResizeObserver(resize);
            ro.observe(this.canvas);
            this.cleanups.push(() => ro.disconnect());
        }
        if (typeof IntersectionObserver !== 'undefined') {
            const io = new IntersectionObserver((entries) => {
                this.visible = entries.some((e) => e.isIntersecting);
            });
            io.observe(this.canvas);
            this.cleanups.push(() => io.disconnect());
        }
    }
}

function now(): number {
    return performance.now() / 1000;
}
