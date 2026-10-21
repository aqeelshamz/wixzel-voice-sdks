import { applyMove, findMove, restPose } from './moves';
import type { EyeFrame, Frame } from './render';
import type { MascotSpec, MascotState, Move, MouthShape, Pose } from './types';

/**
 * Everything that decides how the mascot moves, with no drawing and no DOM:
 * give it the time, it gives back a Frame. Layers, bottom to top:
 *   1. the idle loop (floating, breathing)
 *   2. one move at a time (hello, happy, nod…), from code or from what the agent says
 *   3. life: blinks, glances, and body language for the current state
 *   4. the voice: squash, lift and jelly in time with the agent's audio
 *   5. springs, so every change overshoots and settles instead of snapping
 */

interface Spring {
    x: number;
    v: number;
}

const spring = (x = 0): Spring => ({ x, v: 0 });

function step(s: Spring, target: number, dt: number, k: number, c: number): void {
    // Semi-implicit Euler in small steps: stable even on a slow frame.
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
        s.v += (k * (target - s.x) - c * s.v) * h;
        s.x += s.v * h;
    }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const approach = (cur: number, target: number, dt: number, tau: number) => cur + (target - cur) * (1 - Math.exp(-dt / tau));

export interface AnimatorOptions {
    /** Extra moves (for example ones written from a description). */
    moves?: readonly Move[];
    /** Calmer motion for people who ask for less: no jelly, smaller moves. */
    reducedMotion?: boolean;
    /** Random source, so tests are repeatable. */
    random?: () => number;
}

export class MascotAnimator {
    spec: MascotSpec;
    private readonly moves: readonly Move[];
    private readonly reduced: boolean;
    private readonly rand: () => number;

    private state: MascotState = 'idle';
    private stateSince = 0;
    private action: { move: Move; start: number; weight: number } | null = null;
    private lastGesture = -Infinity;

    private nextBlink = 1.5;
    private blinkAt = -10;
    private gazeTarget = { x: 0, y: 0 };
    private gaze = { x: 0, y: 0 };
    private nextGlance = 1;
    /** Somewhere to look that wins over glances for a moment: a pointer, a tap. */
    private attention: { x: number; y: number; until: number } | null = null;

    private voice: MouthShape = { open: 0, wide: 0 };
    private voiceSlow = 0;
    private lastBeat = 0;
    private mic = 0;
    private micTalkStart = -1;
    private micQuietSince = -1;

    private readonly sx = spring(1);
    private readonly sy = spring(1);
    private readonly rot = spring(0);
    private readonly lagY = spring(0);
    private last = -1;

    constructor(spec: MascotSpec, opts: AnimatorOptions = {}) {
        this.spec = spec;
        this.moves = opts.moves ?? [];
        this.reduced = opts.reducedMotion ?? false;
        this.rand = opts.random ?? Math.random;
    }

    get currentState(): MascotState {
        return this.state;
    }

    setState(state: MascotState, now: number): void {
        if (state === this.state) return;
        this.state = state;
        this.stateSince = now;
        if (state === 'thinking') this.gazeTarget = { x: 0.6, y: -0.6 };
        if (state === 'listening') this.gazeTarget = { x: 0, y: -0.05 };
    }

    /** Plays a move by name. Returns false when there is no such move. */
    play(name: string, now: number, weight = 1): boolean {
        const move = findMove(name, this.moves);
        if (!move) return false;
        this.action = { move, start: now, weight: this.reduced ? weight * 0.5 : weight };
        return true;
    }

    /** A move chosen from speech, rate-limited so it never fidgets. */
    gesture(name: string, now: number): boolean {
        if (now - this.lastGesture < 2.5) return false;
        if (this.action && !this.action.move.loop && now - this.action.start < this.action.move.duration) return false;
        this.lastGesture = now;
        return this.play(name, now);
    }

    stop(): void {
        this.action = null;
    }

    /**
     * Look at a point, −1…1 on both axes (+y down), for `hold` seconds; the
     * eyes and face turn toward it instead of glancing around. Call it again
     * to keep looking (a pointer moving); null lets it look around on its own.
     */
    lookAt(target: { x: number; y: number } | null, now: number, hold = 1.5): void {
        this.attention = target ? { x: clamp(target.x, -1, 1), y: clamp(target.y, -1, 1), until: now + hold } : null;
    }

    /** The agent's mouth for this frame, from lip-sync. */
    setVoice(shape: MouthShape): void {
        this.voice = shape;
    }

    /** The user's microphone level, 0–1. */
    setMic(level: number): void {
        this.mic = level;
    }

    frame(now: number): Frame {
        const dt = this.last < 0 ? 1 / 60 : clamp(now - this.last, 0, 0.1);
        this.last = now;
        const p = this.spec.personality ?? { bounce: 0.6, energy: 0.5 };
        const bounce = this.reduced ? 0 : p.bounce;
        const energy = this.reduced ? 0.2 : p.energy;
        const pose: Pose = restPose();

        // 1. Idle: always running underneath; calmer while talking.
        const idle = findMove('idle', this.moves)!;
        applyMove(pose, idle, now, (this.state === 'speaking' ? 0.5 : 1) * (0.5 + energy));

        // 2. The current move.
        if (this.action) {
            const { move, start, weight } = this.action;
            const t = now - start;
            if (!move.loop && t > move.duration) this.action = null;
            else applyMove(pose, move, t, weight * Math.min(1, t / 0.08 + 0.2));
        }

        // 3a. Blinks, sometimes doubled; fewer while thinking.
        if (now >= this.nextBlink) {
            this.blinkAt = now;
            const thinking = this.state === 'thinking';
            this.nextBlink = now + (this.rand() < 0.2 ? 0.32 : (thinking ? 3.5 : 2.2) + this.rand() * 3.3);
        }
        const blink = findMove('blink', this.moves)!;
        if (now - this.blinkAt < blink.duration) applyMove(pose, blink, now - this.blinkAt);

        // 3b. Glances: quick eye moves to a new spot, then holding still.
        if (this.attention && now < this.attention.until) {
            this.gazeTarget = { x: this.attention.x, y: this.attention.y };
            this.nextGlance = now + 0.8;
        } else if (now >= this.nextGlance) {
            this.nextGlance = now + 1.1 + this.rand() * 2.6;
            const r = () => this.rand() * 2 - 1;
            switch (this.state) {
                case 'idle': this.gazeTarget = this.rand() < 0.35 ? { x: 0, y: 0 } : { x: r() * 0.5, y: r() * 0.3 }; break;
                case 'listening': this.gazeTarget = { x: r() * 0.08, y: -0.05 + r() * 0.05 }; break;
                case 'thinking': this.gazeTarget = { x: 0.55 + r() * 0.2, y: -0.65 + r() * 0.15 }; break;
                case 'speaking': this.gazeTarget = { x: r() * 0.18, y: r() * 0.1 }; break;
            }
        }
        this.gaze.x = approach(this.gaze.x, this.gazeTarget.x, dt, 0.045);
        this.gaze.y = approach(this.gaze.y, this.gazeTarget.y, dt, 0.045);
        pose.gaze.x += this.gaze.x;
        pose.gaze.y += this.gaze.y;

        // 3c. State body language.
        const since = now - this.stateSince;
        const ease = Math.min(1, since / 0.35);
        if (this.state === 'thinking') {
            pose.body.rot += 5 * ease;
            pose.eyeL.sy *= 1 - 0.15 * ease;
            pose.eyeR.sy *= 1 - 0.15 * ease;
        }
        this.mic = clamp(this.mic, 0, 1);
        if (this.state === 'listening' || this.state === 'idle') {
            // Leans in and widens its eyes while the user talks; nods when they pause.
            pose.eyeL.sx *= 1 + 0.06 * this.mic; pose.eyeL.sy *= 1 + 0.08 * this.mic;
            pose.eyeR.sx *= 1 + 0.06 * this.mic; pose.eyeR.sy *= 1 + 0.08 * this.mic;
            pose.body.sy *= 1 + 0.02 * this.mic;
            if (this.mic > 0.08) {
                if (this.micTalkStart < 0) this.micTalkStart = now;
                this.micQuietSince = -1;
            } else if (this.micTalkStart >= 0) {
                if (this.micQuietSince < 0) this.micQuietSince = now;
                if (now - this.micQuietSince > 0.35) {
                    if (this.micQuietSince - this.micTalkStart > 0.9 && !this.action && this.rand() < 0.45) this.play('nod', now, 0.55);
                    this.micTalkStart = -1;
                }
            }
        }

        // 4. Voice: the body pulses with the agent's audio.
        const v = clamp(this.voice.open, 0, 1);
        this.voiceSlow = approach(this.voiceSlow, v, dt, 0.25);
        if (v > 0.02 || this.state === 'speaking') {
            const amp = 0.6 + 0.7 * bounce;
            pose.body.sy *= 1 + 0.07 * v * amp;
            pose.body.sx *= 1 - 0.035 * v * amp;
            pose.body.y -= 0.045 * v;
            pose.eyeL.y -= 0.02 * v; pose.eyeR.y -= 0.02 * v;
            pose.eyeL.sy *= 1 + 0.05 * v; pose.eyeR.sy *= 1 + 0.05 * v;
            pose.body.rot += Math.sin(now * 2.4) * 1.5 * energy * Math.min(1, this.voiceSlow * 4);
            // A stressed syllable kicks the springs: a small bob and tilt.
            if (v - this.voiceSlow > 0.32 && now - this.lastBeat > 0.3) {
                this.lastBeat = now;
                this.sy.v += 1.4 * (0.3 + bounce);
                this.rot.v += (this.rand() * 2 - 1) * 40 * energy;
            }
        }
        pose.mouth.v = Math.max(pose.mouth.v, v);

        // 5. Springs on the body's shape and tilt; the eyes trail a hop.
        const k = 600 - 340 * bounce;
        const zeta = 0.85 - 0.4 * bounce;
        const c = 2 * zeta * Math.sqrt(k);
        step(this.sx, pose.body.sx, dt, k, c);
        step(this.sy, pose.body.sy, dt, k, c);
        step(this.rot, pose.body.rot, dt, k * 0.6, c * 0.8);
        step(this.lagY, pose.body.y, dt, k * 0.5, c * 0.6);
        const wobble = this.reduced ? 0 : 0.005 + bounce * (0.009 + pose.wobble.v * 0.016 + Math.min(0.02, Math.abs(this.sy.v) * 0.008) + v * 0.006);

        const eyeLag = clamp((this.lagY.x - pose.body.y) * 0.35, -0.12, 0.12);
        return {
            x: pose.body.x, y: pose.body.y, rot: this.rot.x,
            sx: this.sx.x, sy: this.sy.x,
            wobble, time: now,
            eyes: this.eyes(pose, eyeLag),
            mouth: this.spec.mouth && this.spec.mouth.style !== 'none'
                ? { open: clamp(pose.mouth.v, 0, 1), wide: this.voice.wide, x: this.spec.eyes.x + pose.gaze.x * 0.12, y: (this.spec.mouth.y ?? 0.32) + pose.gaze.y * 0.06 + eyeLag }
                : null,
        };
    }

    /**
     * Places both eyes. Looking sideways slides the pair, squeezes them
     * together and narrows the eye on the far side, which reads as the whole
     * body turning: cheap 3D.
     */
    private eyes(pose: Pose, lag: number): [EyeFrame, EyeFrame] {
        const e = this.spec.eyes;
        const gx = clamp(pose.gaze.x, -1, 1), gy = clamp(pose.gaze.y, -1, 1);
        const turn = e.turn ?? 0;
        const make = (side: -1 | 1): EyeFrame => {
            const ch = side < 0 ? pose.eyeL : pose.eyeR;
            const far = Math.sign(gx) === side ? Math.abs(gx) : 0;
            const shrink = (1 - 0.22 * far) * (1 - 0.5 * Math.max(0, side * turn));
            return {
                x: e.x + gx * 0.16 + side * (e.gap / 2) * (1 - 0.18 * Math.abs(gx)) + ch.x,
                y: e.y + gy * 0.12 + ch.y + lag,
                w: e.width * ch.sx * shrink,
                h: e.height * ch.sy * (1 - 0.5 * Math.max(0, side * turn)),
                rot: e.tilt + ch.rot,
                happy: clamp(ch.v, 0, 1),
            };
        };
        return [make(-1), make(1)];
    }
}
