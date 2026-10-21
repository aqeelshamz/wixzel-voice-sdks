import { BONES, BONE_GROUPS, type Bone, type BoneGroup, type Channel, type Ease, type Key, type Move, type Pose, type Track } from './types';

export function restChannel(): Channel {
    return { x: 0, y: 0, rot: 0, sx: 1, sy: 1, v: 0 };
}

export function restPose(): Pose {
    const pose = {} as Pose;
    for (const bone of BONES) pose[bone] = restChannel();
    return pose;
}

export function ease(kind: Ease | undefined, t: number): number {
    switch (kind) {
        case 'in': return t * t * t;
        case 'out': return 1 - (1 - t) ** 3;
        case 'inOut': return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
        case 'back': {
            // Ease-out with a small overshoot: pops and settles.
            const c1 = 1.70158, c3 = c1 + 1;
            return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2;
        }
        default: return t;
    }
}

/**
 * Value of a keyframe track at time t. The rest value is implied at 0 and at
 * the end, so a track only lists what moves; a key's ease shapes the
 * approach to it.
 */
export function sampleKeys<V extends number | readonly [number, number]>(
    keys: readonly Key<V>[], t: number, duration: number, rest: V,
): V {
    if (keys.length === 0) return rest;
    const all: Key<V>[] = [];
    if (keys[0]![0] > 0) all.push([0, rest]);
    all.push(...keys);
    if (keys[keys.length - 1]![0] < duration) all.push([duration, rest, 'inOut']);

    if (t <= all[0]![0]) return all[0]![1];
    for (let i = 1; i < all.length; i++) {
        const b = all[i]!;
        if (t <= b[0]) {
            const a = all[i - 1]!;
            const span = b[0] - a[0];
            return mix(a[1], b[1], ease(b[2], span > 0 ? (t - a[0]) / span : 1));
        }
    }
    return all[all.length - 1]![1];
}

function mix<V extends number | readonly [number, number]>(a: V, b: V, k: number): V {
    if (typeof a === 'number') return (a + ((b as number) - a) * k) as V;
    const pa = a as readonly [number, number], pb = b as readonly [number, number];
    return [pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k] as unknown as V;
}

function bonesOf(name: Bone | BoneGroup): readonly Bone[] {
    return (BONE_GROUPS as Record<string, readonly Bone[]>)[name] ?? [name as Bone];
}

/**
 * Adds a move's pose at time t onto `pose`, scaled by `weight` (1 = full).
 * Offsets add, scales multiply.
 */
export function applyMove(pose: Pose, move: Move, t: number, weight = 1): void {
    const time = move.loop ? ((t % move.duration) + move.duration) % move.duration : Math.min(Math.max(t, 0), move.duration);
    for (const [name, track] of Object.entries(move.tracks) as [Bone | BoneGroup, Track][]) {
        for (const bone of bonesOf(name)) {
            const ch = pose[bone];
            if (track.rot) ch.rot += sampleKeys(track.rot, time, move.duration, 0) * weight;
            if (track.v) ch.v += sampleKeys(track.v, time, move.duration, 0) * weight;
            if (track.pos) {
                const [x, y] = sampleKeys(track.pos, time, move.duration, [0, 0] as const);
                ch.x += x * weight;
                ch.y += y * weight;
            }
            if (track.scale) {
                const [sx, sy] = sampleKeys(track.scale, time, move.duration, [100, 100] as const);
                ch.sx *= 1 + (sx / 100 - 1) * weight;
                ch.sy *= 1 + (sy / 100 - 1) * weight;
            }
        }
    }
}

const s = (v: number, w = v) => [v, w] as const;

/**
 * The built-in moves. With no limbs and no mouth, everything is said with
 * the body (squash, stretch, hop, lean) and the eyes (blink, arc, droop,
 * widen, look).
 */
export const MOVES: readonly Move[] = [
    {
        name: 'idle', label: 'Idle', description: 'Floats and breathes. The resting loop.',
        duration: 3.4, loop: true,
        tracks: {
            body: {
                pos: [[1.7, [0, -0.035], 'inOut'], [3.4, [0, 0], 'inOut']],
                scale: [[0.85, [100.8, 99.2], 'inOut'], [1.7, [99.4, 100.8], 'inOut'], [2.55, [100.8, 99.2], 'inOut'], [3.4, s(100), 'inOut']],
            },
        },
    },
    {
        name: 'blink', label: 'Blink', description: 'One quick blink.',
        duration: 0.24, loop: false,
        tracks: { eyes: { scale: [[0.07, [108, 8], 'in'], [0.1, [108, 8]], [0.24, s(100), 'out']] } },
    },
    {
        name: 'hello', label: 'Hello', description: 'A happy hop and a side-to-side wave of the whole body.',
        duration: 1.8, loop: false,
        tracks: {
            body: {
                pos: [[0.12, [0, 0.02], 'out'], [0.3, [0, -0.22], 'out'], [0.5, [0, 0], 'in'], [1.6, [0, 0]]],
                scale: [[0.12, [108, 92], 'out'], [0.3, [94, 107], 'out'], [0.5, [106, 94], 'in'], [0.62, s(100), 'out']],
                rot: [[0.7, -10, 'inOut'], [0.95, 10, 'inOut'], [1.2, -8, 'inOut'], [1.45, 6, 'inOut'], [1.7, 0, 'inOut']],
            },
            eyes: { v: [[0.25, 1, 'out'], [1.5, 1], [1.8, 0, 'inOut']] },
            wobble: { v: [[0.5, 1, 'out'], [1.2, 0.3, 'inOut']] },
        },
    },
    {
        name: 'jump', label: 'Jump', description: 'Crouch, leap, squash on landing.',
        duration: 1.1, loop: false,
        tracks: {
            body: {
                pos: [[0.2, [0, 0]], [0.32, [0, -0.06], 'out'], [0.55, [0, -0.6], 'out'], [0.8, [0, 0], 'in'], [1.1, [0, 0]]],
                scale: [[0.2, [116, 84], 'inOut'], [0.32, [90, 113], 'out'], [0.55, s(100), 'out'], [0.8, [96, 104], 'in'], [0.87, [118, 82], 'out'], [0.98, [97, 103], 'inOut'], [1.1, s(100), 'inOut']],
            },
            eyes: { scale: [[0.2, [104, 40], 'inOut'], [0.42, s(112), 'out'], [0.87, [104, 60], 'out'], [1.1, s(100), 'inOut']] },
            gaze: { pos: [[0.3, [0, -0.6], 'out'], [0.7, [0, 0.3], 'inOut'], [1.1, [0, 0], 'inOut']] },
            wobble: { v: [[0.9, 1, 'out'], [1.1, 0.4]] },
        },
    },
    {
        name: 'happy', label: 'Happy', description: 'Eyes curve into ^ ^ and it bounces.',
        duration: 1.6, loop: false,
        tracks: {
            body: {
                pos: [[0.17, [0, -0.16], 'out'], [0.34, [0, 0], 'in'], [0.51, [0, -0.16], 'out'], [0.68, [0, 0], 'in'], [0.85, [0, -0.16], 'out'], [1.02, [0, 0], 'in']],
                scale: [[0.34, [109, 91], 'in'], [0.42, s(100), 'out'], [0.68, [109, 91], 'in'], [0.76, s(100), 'out'], [1.02, [109, 91], 'in'], [1.12, s(100), 'out']],
            },
            eyes: { v: [[0.12, 1, 'out'], [1.35, 1], [1.6, 0, 'inOut']] },
            wobble: { v: [[0.3, 0.8, 'out'], [1.3, 0.8]] },
        },
    },
    {
        name: 'sad', label: 'Sad', description: 'Sinks, eyes droop and look down, then recovers.',
        duration: 2.4, loop: false,
        tracks: {
            body: { pos: [[0.6, [0, 0.05], 'inOut'], [2, [0, 0.05]]], scale: [[0.6, [105, 93], 'inOut'], [2, [105, 93]]], rot: [[0.6, 4, 'inOut'], [2, 4]] },
            eyeL: { rot: [[0.6, -16, 'inOut'], [2, -16]], scale: [[0.6, [100, 62], 'inOut'], [2, [100, 62]]] },
            eyeR: { rot: [[0.6, 16, 'inOut'], [2, 16]], scale: [[0.6, [100, 62], 'inOut'], [2, [100, 62]]] },
            gaze: { pos: [[0.6, [-0.15, 0.8], 'inOut'], [2, [-0.15, 0.8]]] },
        },
    },
    {
        name: 'dance', label: 'Dance', description: 'Bops side to side, happy eyes.',
        duration: 1.6, loop: true,
        tracks: {
            body: {
                pos: [[0.2, [-0.08, -0.12], 'out'], [0.4, [-0.1, 0], 'in'], [0.6, [0, -0.12], 'out'], [0.8, [0, 0], 'in'], [1, [0.08, -0.12], 'out'], [1.2, [0.1, 0], 'in'], [1.4, [0, -0.12], 'out'], [1.6, [0, 0], 'in']],
                rot: [[0.4, -9, 'inOut'], [0.8, 0, 'inOut'], [1.2, 9, 'inOut'], [1.6, 0, 'inOut']],
                scale: [[0.4, [107, 93], 'in'], [0.48, s(100), 'out'], [0.8, [107, 93], 'in'], [0.88, s(100), 'out'], [1.2, [107, 93], 'in'], [1.28, s(100), 'out'], [1.6, [107, 93], 'in']],
            },
            eyes: { v: [[0.2, 1, 'out'], [1.6, 1]] },
            gaze: { pos: [[0.4, [-0.4, 0], 'inOut'], [1.2, [0.4, 0], 'inOut'], [1.6, [0, 0], 'inOut']] },
            wobble: { v: [[0.2, 0.7], [1.6, 0.7]] },
        },
    },
    {
        name: 'nod', label: 'Nod (yes)', description: 'Two nods.',
        duration: 0.95, loop: false,
        tracks: {
            body: { scale: [[0.17, [103, 95], 'inOut'], [0.38, s(100), 'inOut'], [0.6, [103, 95], 'inOut'], [0.82, s(100), 'inOut']], pos: [[0.17, [0, 0.02], 'inOut'], [0.38, [0, -0.01], 'inOut'], [0.6, [0, 0.02], 'inOut'], [0.82, [0, 0], 'inOut']] },
            gaze: { pos: [[0.17, [0, 0.7], 'inOut'], [0.38, [0, -0.1], 'inOut'], [0.6, [0, 0.7], 'inOut'], [0.82, [0, 0], 'inOut']] },
        },
    },
    {
        name: 'shake', label: 'Shake (no)', description: 'Shakes its head.',
        duration: 1, loop: false,
        tracks: {
            gaze: { pos: [[0.13, [-0.9, 0], 'inOut'], [0.32, [0.9, 0], 'inOut'], [0.51, [-0.9, 0], 'inOut'], [0.7, [0.7, 0], 'inOut'], [0.9, [0, 0], 'inOut']] },
            body: { rot: [[0.13, -4, 'inOut'], [0.32, 4, 'inOut'], [0.51, -4, 'inOut'], [0.7, 3, 'inOut'], [0.9, 0, 'inOut']] },
            eyes: { scale: [[0.15, [100, 85], 'inOut'], [0.85, [100, 85]]] },
        },
    },
    {
        name: 'wiggle', label: 'Wiggle', description: 'A jelly wiggle on the spot, loops.',
        duration: 0.9, loop: true,
        tracks: {
            body: {
                rot: [[0.225, -8, 'inOut'], [0.45, 0, 'inOut'], [0.675, 8, 'inOut'], [0.9, 0, 'inOut']],
                scale: [[0.225, [104, 97], 'inOut'], [0.45, [97, 104], 'inOut'], [0.675, [104, 97], 'inOut'], [0.9, s(100), 'inOut']],
            },
            wobble: { v: [[0.1, 1], [0.9, 1]] },
            eyes: { v: [[0.1, 0.6], [0.9, 0.6]] },
        },
    },
    {
        name: 'surprised', label: 'Surprised', description: 'Startled hop, stretched tall, eyes wide.',
        duration: 1.4, loop: false,
        tracks: {
            body: {
                pos: [[0.05, [0, 0]], [0.18, [0, -0.2], 'out'], [0.36, [0, 0], 'in']],
                scale: [[0.05, s(100)], [0.18, [90, 114], 'out'], [0.36, [108, 93], 'in'], [0.5, [97, 104], 'out'], [1.05, [97, 104]], [1.4, s(100), 'inOut']],
            },
            eyes: { scale: [[0.14, s(135), 'back'], [1.05, s(135)], [1.4, s(100), 'inOut']] },
            gaze: { pos: [[0.14, [0, -0.3], 'out'], [1.05, [0, -0.3]]] },
            mouth: { v: [[0.14, 0.8, 'back'], [1.05, 0.8], [1.4, 0, 'inOut']] },
            wobble: { v: [[0.4, 1, 'out'], [0.8, 0.2]] },
        },
    },
    {
        name: 'think', label: 'Think', description: 'Tilts, looks up and away, one eye narrowed.',
        duration: 2.4, loop: false,
        tracks: {
            body: { rot: [[0.4, 7, 'inOut'], [2, 7]], pos: [[0.4, [0.02, -0.02], 'inOut'], [2, [0.02, -0.02]]] },
            gaze: { pos: [[0.35, [0.75, -0.75], 'inOut'], [1.3, [0.55, -0.8], 'inOut'], [2, [0.75, -0.75], 'inOut']] },
            eyeL: { scale: [[0.35, [100, 70], 'inOut'], [2, [100, 70]]] },
        },
    },
    {
        name: 'shrug', label: 'Shrug', description: 'Squash up, tilt, uneven eyes: not sure.',
        duration: 1.6, loop: false,
        tracks: {
            body: { scale: [[0.22, [95, 107], 'back'], [1.2, [95, 107]]], rot: [[0.22, -7, 'inOut'], [1.2, -7]] },
            eyeL: { scale: [[0.22, s(112), 'back'], [1.2, s(112)]] },
            eyeR: { scale: [[0.22, [95, 70], 'back'], [1.2, [95, 70]]] },
            gaze: { pos: [[0.22, [-0.5, -0.4], 'inOut'], [1.2, [-0.5, -0.4]]] },
        },
    },
    {
        name: 'look', label: 'Look around', description: 'Turns to one side, then the other, then back.',
        duration: 2.6, loop: false,
        tracks: {
            gaze: { pos: [[0.35, [-1, 0], 'inOut'], [1.1, [-1, 0]], [1.5, [1, -0.1], 'inOut'], [2.2, [1, -0.1]]] },
            body: { rot: [[0.35, -3, 'inOut'], [1.1, -3], [1.5, 3, 'inOut'], [2.2, 3]] },
        },
    },
];

export const MOVE_NAMES = MOVES.map((m) => m.name);

export function findMove(name: string, extra: readonly Move[] = []): Move | undefined {
    return extra.find((m) => m.name === name) ?? MOVES.find((m) => m.name === name);
}
